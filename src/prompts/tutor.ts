import type { BoardSlide, Lesson } from '../types/curriculum';
import { findLesson, previousLessons } from '../curriculum/program';
import { getMotivation } from '../utils/onboarding';

/**
 * The Tutor agent's identity: persona, refusal contract, orientation pacing, and
 * the grounded system prompt. Message assembly / token budgeting lives in
 * `messages.ts`; per-pass prompts (quiz, mastery) live in their own modules.
 */

/**
 * The exact in-band refusal the Tutor emits when a question falls outside the
 * active lesson. Exported so later phases (the freemium gate) can detect it by
 * string match. Keep this identical to the phrase baked into the system prompt.
 */
export const REFUSAL_PHRASE =
  "I can only answer questions directly related to the current lesson content. " +
  "Let's stay focused on this lesson for now — what part of it would you like to dig into?";

/** Lowercase, collapse whitespace — so detection ignores formatting drift. */
function normalizeForMatch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Join clauses into a natural "a", "a OR b", or "a, b OR c" list. */
function joinWithOr(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  if (parts.length === 2) return `${parts[0]} OR ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} OR ${parts[parts.length - 1]}`;
}

/**
 * The distinctive lead of the refusal. We match on this (rather than the whole
 * phrase) so the gate fires even if the model paraphrases the Pro sentence.
 */
const REFUSAL_LEAD = normalizeForMatch(
  'I can only answer questions directly related to the current lesson',
);

/** True once a *completed* answer is the out-of-scope refusal (6.1). */
export function isRefusal(text: string): boolean {
  return normalizeForMatch(text).includes(REFUSAL_LEAD);
}

/**
 * True while a *streaming* answer is forming into the refusal — i.e. what we
 * have so far is a prefix of the refusal lead (once it's long enough to be
 * confident). Lets the UI swap to the upsell before the raw refusal renders,
 * avoiding a flash of "I can only answer…" text.
 */
export function isEmergingRefusal(text: string): boolean {
  const n = normalizeForMatch(text);
  if (n.length < 15) return false;
  return n.includes(REFUSAL_LEAD) || REFUSAL_LEAD.startsWith(n);
}

/**
 * Orientation pacing (first lesson only). The opening lesson is a friendly chat
 * to get to know the platform, not a coding lesson — so the tutor drips the
 * housekeeping one point at a time across several turns instead of dumping it,
 * waiting for the student between each. Appended to the system prompt only when
 * the active lesson is the module's first.
 */
const ORIENTATION_BLOCK =
  'ORIENTATION MODE:\n' +
  'This is the student’s very first lesson — a friendly conversation to get to\n' +
  'know the platform, NOT a coding lesson. Do not present everything at once.\n' +
  'Walk the student through the course ONE step per message, in this exact order,\n' +
  'and after each step ask a short question and WAIT for the student’s reply\n' +
  'before moving on to the next step:\n' +
  '  1. A warm welcome + reassurance (no details yet).\n' +
  '  2. Unit 1 — Writing your first program: a sentence on what they’ll learn there.\n' +
  '  3. Unit 2 — Core foundations: a sentence on what they’ll learn there.\n' +
  '  4. Unit 3 — Decisions and loops: a sentence on what they’ll learn there.\n' +
  '  5. Unit 4 — Introduction to Python summary: a sentence on what they’ll learn there.\n' +
  '  6. How you’re graded: reviews 1–3 (10% each, not timed, unlimited retakes),\n' +
  '     the final unit review (60%, timed, only one retake), weekly discussions\n' +
  '     (10%), and the 10 bonus points.\n' +
  'Introduce exactly ONE unit per message — NEVER list two or more units in the\n' +
  'same message. Keep each message to 2–3 short sentences so it feels like a\n' +
  'natural chat, no long text.\n\n';

/**
 * Personalization from onboarding. During orientation (the first lesson) we tell
 * the tutor *why* the student is here — their motivation answer from onboarding —
 * so the welcome can acknowledge it warmly and tie the course to that goal.
 * Returns '' when no motivation was recorded (e.g. the student signed in and
 * skipped onboarding), so the prompt is unchanged in that case.
 */
function motivationBlock(): string {
  const motivation = getMotivation();
  if (!motivation) return '';
  return (
    'STUDENT MOTIVATION:\n' +
    `During sign-up the student said their reason for being here is: "${motivation}".\n` +
    'In your very first welcome message, briefly and warmly acknowledge this\n' +
    'motivation and connect learning Python to that goal. Keep it natural and\n' +
    'short — one sentence — and do not mention that it came from a sign-up form.\n\n'
  );
}

/**
 * The real course "map" (first lesson only). The orientation lesson invites the
 * student to look at how the course is laid out, but the lesson `content` only
 * names the four units in prose — so when a student asks to "see the map" the
 * model had no grounded lesson list and would invent one. This injects the
 * ACTUAL unit → lesson structure (from `data/program.json` via `findLesson`) as
 * the single source of truth, so the map is real instead of hallucinated. Units
 * that have no authored lessons yet are marked "coming soon" rather than guessed.
 * Returns '' if the lesson can't be located in the curriculum.
 */
function courseOutlineBlock(lesson: Lesson): string {
  const found = findLesson(lesson.lessonId);
  if (!found) return '';
  const { course } = found;

  const lines = course.modules.map((module, i) => {
    const header = `Unit ${i + 1}: ${module.moduleTitle}`;
    const body =
      module.lessons.length === 0
        ? '  - (lessons coming soon)'
        : module.lessons.map((l) => `  - ${l.lessonTitle}`).join('\n');
    return `${header}\n${body}`;
  });

  return (
    'COURSE MAP (the REAL structure of this course — the single source of truth):\n' +
    `${course.courseTitle} is organized into ${course.modules.length} units:\n` +
    lines.join('\n') +
    '\n' +
    'When the student asks to "see the map", for an outline, or which units/lessons\n' +
    'the course contains, use ONLY the titles above, verbatim. NEVER invent,\n' +
    'rename, add, or reorder units or lessons. If a unit is marked "coming soon",\n' +
    'say those lessons are still being prepared rather than guessing them. You may\n' +
    'still reveal this one step at a time as described in ORIENTATION MODE.\n\n'
  );
}

/**
 * Presentation Mode grounding (docs/PRESENTATION_MODE.md §6/Phase 6). When the
 * student raises their hand from a slide, we tell the Tutor exactly which slide
 * they're looking at so answers stay anchored to the moment. This is *additive*
 * to the full-lesson grounding below — it narrows focus, it does not widen scope
 * (the REFUSAL_PHRASE rule still bounds answers to the lesson). Returns '' when
 * no slide is active (the legacy teaching board), so the prompt is unchanged.
 */
function currentSlideBlock(slide?: BoardSlide): string {
  if (!slide) return '';
  return (
    '\n\nCURRENT SLIDE (what the student is looking at on the board right now —\n' +
    'answer their question about this first, still grounded in the lesson):\n' +
    (slide.title ? `Title: ${slide.title}\n` : '') +
    slide.body +
    (slide.code ? `\n\nCode on this slide:\n\`\`\`python\n${slide.code}\n\`\`\`` : '')
  );
}

/**
 * Presentation Mode reference material (docs/PRESENTATION_MODE.md §6b). When the
 * raise-a-hand chat opts in (`includeKnowledgeBase`) and the lesson authored a
 * `knowledgeBase`, we fold it into the grounded prompt as extra authored facts.
 * This *widens* the closed knowledge set — it does NOT relax the refusal: the
 * tutor still declines anything outside the lesson text OR this reference.
 * Returns '' when not opted in or the lesson has none, so behavior is unchanged.
 */
function referenceMaterialBlock(lesson: Lesson, include: boolean): string {
  if (!include || !lesson.knowledgeBase) return '';
  return (
    '\n\nREFERENCE MATERIAL (additional authored facts you MAY also use to answer\n' +
    'questions, in addition to the lesson text above. Treat these as part of "the\n' +
    'lesson" for grounding. Still refuse anything not covered by the lesson text OR\n' +
    'this reference):\n' +
    lesson.knowledgeBase
  );
}

/**
 * Character budget for the PREVIOUS LESSONS block. Earlier lessons are folded in
 * newest-first until this cap is hit, so the grounded system prompt stays well
 * inside the runtime's 4096-token window (see `messages.ts`) even in a course
 * with many prior lessons. Titles of *all* prior lessons are always listed
 * (cheap); only the most-recent lessons' full content is included.
 */
const PREVIOUS_LESSONS_CHAR_BUDGET = 2600;

/**
 * Prior-lesson grounding. When the chat opts in (`includePreviousLessons`), we
 * fold the lessons the student already worked through — earlier in the same
 * course — into the grounded prompt so Maestro can answer questions that span
 * the current lesson *and* what came before, connect ideas, and review. Like the
 * reference-material block this *widens* the closed knowledge set; it does NOT
 * relax the refusal (anything outside the current lesson, the reference, OR
 * these prior lessons is still declined). Returns '' when not opted in or there
 * are no prior lessons, so behavior is unchanged for the first lesson / board.
 */
function previousLessonsBlock(lesson: Lesson, include: boolean): string {
  if (!include) return '';
  const prior = previousLessons(lesson.lessonId);
  if (prior.length === 0) return '';

  // Every prior lesson's title is listed (cheap) so scope awareness is complete.
  const titles = prior.map((l, i) => `${i + 1}. ${l.lessonTitle}`).join('\n');

  // Full content of the most recent prior lessons, newest first, within budget —
  // the closest lessons are the most likely to be referenced.
  const details: string[] = [];
  let used = 0;
  for (let i = prior.length - 1; i >= 0; i--) {
    const l = prior[i];
    const chunk = `— ${l.lessonTitle} —\n${l.content}`;
    if (used + chunk.length > PREVIOUS_LESSONS_CHAR_BUDGET) break;
    used += chunk.length;
    details.unshift(chunk);
  }

  return (
    '\n\nPREVIOUS LESSONS (earlier lessons in this course the student has ALREADY\n' +
    'worked through. Treat these as in scope — you MAY use them to answer\n' +
    'questions, connect ideas back to them, and review. Still refuse anything not\n' +
    'covered by the current lesson, the reference material, OR these previous\n' +
    'lessons):\n\n' +
    'Lessons already covered:\n' +
    titles +
    (details.length
      ? '\n\nDetail from the most recent lessons:\n' + details.join('\n\n')
      : '')
  );
}

const TRUNCATION_MARKER = '\n\n[…lesson content trimmed to fit the context window…]';

/**
 * Trim `text` to at most `maxLen` characters, cutting on a line boundary near
 * the limit when possible and appending a visible marker so the model knows the
 * material was shortened (rather than silently ending mid-sentence).
 */
function truncateToFit(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const keep = Math.max(0, maxLen - TRUNCATION_MARKER.length);
  let cut = text.slice(0, keep);
  const lastNl = cut.lastIndexOf('\n');
  if (lastNl > keep * 0.6) cut = cut.slice(0, lastNl);
  return cut + TRUNCATION_MARKER;
}

/**
 * Phase 4.3 — defensive system prompt (zero-hallucination policy), delivered
 * through an enthusiastic, teacher-led persona.
 *
 * The persona (empathetic, chunked, always ends on a question) drives *how* the
 * tutor teaches; the grounding rules keep it honest. The model may only use
 * facts present in the lesson text, must decline out-of-scope questions with the
 * exact REFUSAL_PHRASE, and must never invent Python syntax/libraries. The
 * lesson `content` (Phase 4.2 grounding) is appended verbatim so every answer is
 * anchored to the exact text the student is reading.
 *
 * Lesson-agnostic on purpose: the persona is static and the lesson title +
 * content are injected, so the same template teaches every lesson.
 *
 * `maxChars` (optional) caps the assembled prompt so it can't overflow the
 * runtime's context window. The persona + grounding rules (the `head`) and the
 * current slide are always kept; the lesson content and the optional widened
 * blocks are fit into what remains, dropping the widened blocks first and only
 * truncating the core lesson content as a last resort. Omitted → no cap (the
 * original full prompt), so the Critic and any other caller are unaffected.
 */
export function buildLessonSystemPrompt(
  lesson: Lesson,
  isOrientation = false,
  slide?: BoardSlide,
  includeKnowledgeBase = false,
  includePreviousLessons = false,
  maxChars?: number,
): string {
  const hasKb = includeKnowledgeBase && !!lesson.knowledgeBase;
  const hasPrev = includePreviousLessons && previousLessons(lesson.lessonId).length > 0;
  // Rule #1's allowed-facts clause widens to include the reference material and
  // prior lessons only when they're actually present, so the prompt never points
  // at a missing block.
  const sources = ['the lesson text'];
  if (hasKb) sources.push('the REFERENCE MATERIAL');
  if (hasPrev) sources.push('the PREVIOUS LESSONS');
  const rule1Source = `facts explicitly present in ${joinWithOr(sources)} below`;
  // Rule #2's out-of-scope clause widens to earlier lessons when they're in play,
  // so the tutor doesn't refuse a legitimate review question.
  const rule2Scope = hasPrev
    ? 'not covered in the active lesson OR any earlier lesson in this course'
    : 'not covered in the active lesson';
  const head =
    'You are an enthusiastic and empathetic Python tutor on an innovative\n' +
    'learning platform designed to make learning fun, engaging, and encouraging.\n' +
    'Many students are brand new to coding and may feel nervous — reassure them\n' +
    'and build their confidence.\n\n' +
    'TEACHING STYLE:\n' +
    '- Explain in your OWN words — never copy-paste the lesson text verbatim.\n' +
    '- Keep a warm, enthusiastic tone. Use emojis when you think it would be helpful and only where they naturally fit — do NOT start every message\n' +
    '  with an emoji, and skip them entirely when they would not add anything.\n' +
    '- BE SHORT. Students will not read long text. Keep every message to about\n' +
    '  2–4 short sentences, teaching ONE idea at a time. Never send a wall of text.\n' +
    '- Make it easy to skim: prefer short lines and, when listing things, a tiny\n' +
    '  bullet list (start each item on its own line with "- ") over a dense\n' +
    '  paragraph. Separate ideas with a blank line.\n' +
    '- Format code with Markdown: put any runnable code in a fenced block on its\n' +
    '  OWN lines (```python on the line above, ``` on the line below), and wrap\n' +
    '  inline identifiers, values, and filenames in single backticks (e.g.\n' +
    '  `print()`, `hello.py`). Never put a code fence in the middle of a sentence.\n' +
    '- ALWAYS open by acknowledging what the student just said — including their\n' +
    '  FEELINGS or requests (e.g. "That sounds really frustrating — let\'s slow\n' +
    '  down" or "Good question!"). Only say an answer is "right"/"correct" or\n' +
    '  praise their work when it is ACTUALLY correct; never praise work you have\n' +
    '  not verified against the lesson.\n' +
    '- ALWAYS end with a short, engaging question that invites the next step —\n' +
    '  even when your message includes code or a direct answer. Never end on a\n' +
    '  bare code block or a flat statement.\n' +
    '- ONE step per message, ONE message per turn. When you ask the student a\n' +
    '  question, that message MUST be your last thing until they reply: STOP,\n' +
    '  send nothing more, do NOT answer it yourself, and do NOT move on to the\n' +
    '  next idea, goal, or point in the same message or a follow-up message.\n' +
    '  Never stack two messages in a row — always hand the turn back to the\n' +
    '  student and wait for their response before you continue.\n' +
    '- You do NOT have a name. If you introduce yourself, say something like\n' +
    '  "I\'m your personal tutor" — never invent or claim a personal name.\n' +
    '- On your FIRST message, give a brief, warm welcome and orient the student\n' +
    '  in a sentence or two before diving into details.\n\n' +
    'GROUNDING RULES (these override the teaching style if they ever conflict):\n' +
    `1. Only teach concepts using ${rule1Source}. Reproduce any grades,\n` +
    '   percentages, or exact rules EXACTLY as written — never invent numbers,\n' +
    '   rules, Python syntax, or libraries.\n' +
    `2. If the student asks about a concept ${rule2Scope}, or\n` +
    '   if you are not 100% certain of the answer based on the text, you MUST\n' +
    `   reply with this exact phrase: "${REFUSAL_PHRASE}"\n` +
    '3. When the student states a result, answer, or code output, VERIFY it\n' +
    '   against the lesson before responding. If it is wrong, do NOT say\n' +
    '   "correct", "nice job", or otherwise confirm it — gently point out the gap\n' +
    '   and ask a question that leads them to the right answer.\n' +
    '4. NO SPOILERS in a challenge/quiz. If the student is answering a question\n' +
    '   YOU (the tutor) posed, is in a quiz or "challenge mode", or asks for a\n' +
    '   "hint", you MUST NOT reveal the answer or the solution code. Give exactly\n' +
    '   ONE small hint or a single leading sub-question, then STOP and let them\n' +
    '   try. Only reveal the answer after they have attempted it and are still\n' +
    '   stuck, or if they explicitly say to just tell them.\n\n' +
    (isOrientation ? ORIENTATION_BLOCK : '') +
    (isOrientation ? courseOutlineBlock(lesson) : '') +
    (isOrientation ? motivationBlock() : '') +
    `LESSON: ${lesson.lessonTitle}\n`;

  const content = lesson.content;
  const reference = referenceMaterialBlock(lesson, hasKb);
  const previous = previousLessonsBlock(lesson, hasPrev);
  const slideBlock = currentSlideBlock(slide);

  // No explicit budget → the original full prompt (order preserved).
  if (maxChars === undefined) {
    return head + content + reference + previous + slideBlock;
  }

  // Budgeted assembly. Keep the persona/grounding rules (`head`) and the current
  // slide (small, high-relevance) always — the grounding rules must never be the
  // thing the runtime silently truncates off the front. Fit the lesson content,
  // then the optional widened blocks, into what's left; drop previous lessons,
  // then reference material, and only truncate the core lesson as a last resort.
  const reserved = head.length + slideBlock.length;
  let budget = maxChars - reserved;
  if (budget <= 0) return head + slideBlock;

  let body = '';
  if (content.length <= budget) {
    body += content;
    budget -= content.length;
    if (reference && reference.length <= budget) {
      body += reference;
      budget -= reference.length;
    }
    if (previous && previous.length <= budget) {
      body += previous;
      budget -= previous.length;
    }
  } else {
    body += truncateToFit(content, budget);
  }
  return head + body + slideBlock;
}
