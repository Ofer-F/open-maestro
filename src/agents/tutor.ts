import type { ChatMessage } from '@sipphq/sipp';
import type { BoardSlide, Lesson } from '../types/curriculum';
import { buildLessonMessages, type HistoryTurn } from '../prompts/messages';
import type { Intent } from './types';

/**
 * Pass 2 of the pipeline (BUILD_PLAN 7.4) — the Tutor / Educator.
 * See `docs/AGENTIC_WORKFLOW.md` §"B. Tutor Agent".
 *
 * The grounded, persona-driven chat from Phase 4, now *specialized by intent*
 * (from the Router, or directly from a chip). The persona + full-lesson
 * grounding + history budgeting live in `prompts/` (`tutor.ts` / `messages.ts`);
 * this module layers the routed intent on top as a short directive.
 *
 * Streaming policy (per the doc): if a Critic pass will follow, the draft is
 * generated hidden + capped so the student never sees unverified text; otherwise
 * it streams straight to the UI. Phase 7.5 (Critic) is deferred, so today every
 * in-scope turn takes the fast streaming 2-pass path (the orchestrator in
 * `LessonScreen` owns the actual `streamChat`).
 */

/** A one-line steer appended to the grounded system prompt, per routed intent. */
const INTENT_DIRECTIVES: Record<Intent, string> = {
  explain:
    'INTENT: The student wants to understand a concept from this lesson. Explain ' +
    'it simply in your own words — a short everyday analogy helps — then check ' +
    'their understanding with a question.',
  quiz:
    'INTENT: The student wants to be quizzed. Ask ONE short question about this ' +
    'lesson, then wait for their answer before saying whether it is right.',
  code_breakdown:
    'INTENT: The student wants a code walkthrough. Show a short code example from ' +
    'this lesson in a fenced block, then explain what each line does, step by step.',
  general_qa:
    'INTENT: Answer the student’s question directly and briefly, strictly ' +
    'grounded in this lesson.',
};

/**
 * The "goals still to cover" steer (BUILD_PLAN F2.4). Turns the lesson's
 * still-unmastered `masteryOutcomes` into a soft agenda so the Tutor drives the
 * conversation toward finishing the lesson instead of teaching purely
 * reactively. Kept *soft* on purpose (answer the question first, then nudge) and
 * hidden from the student. Returns '' when nothing is left — so once every
 * outcome is mastered the prompt is unchanged and behavior is identical to
 * before this feature.
 */
export function buildGoalsDirective(goals: string[]): string {
  if (goals.length === 0) return '';
  return (
    'LESSON GOALS STILL TO COVER (internal — do NOT list these to the student).\n' +
    'These are the remaining goals in teaching ORDER; goals the student has\n' +
    'already mastered have been removed from this list. Answer the student’s\n' +
    'actual question first, then steer toward the FIRST goal below and work\n' +
    'through them IN ORDER, one at a time. If you ask the student a question,\n' +
    'wait for their reply before moving on to the next goal — never advance a\n' +
    'step within the same message. Once a goal here is covered it will drop off\n' +
    'the list — do NOT re-teach, re-quiz, or repeat a goal the student has\n' +
    'already mastered:\n' +
    goals.map((g, i) => `${i + 1}. ${g}`).join('\n')
  );
}

/**
 * Hint-only steer for challenge/quiz turns. When the app marks a turn as
 * happening *inside* a challenge (see `runTurnPipeline`'s `challengeActive`),
 * the student asking for help must get a nudge, not the solution — otherwise the
 * challenge is pointless. This is a hard behavioral contract, kept separate from
 * the normal intent directives so the orchestrator can swap the whole pass.
 */
const HINT_DIRECTIVE =
  'CHALLENGE MODE — HINT ONLY.\n' +
  'The student is in the middle of a challenge/quiz and is asking for help. You\n' +
  'MUST NOT reveal the answer: do not state the solution, name the correct\n' +
  'option, confirm or deny a specific answer, or show solution code. Reply with\n' +
  'exactly ONE short hint OR one leading question that nudges their thinking (1–2\n' +
  'sentences), then STOP. Do not walk through the full concept or give an example\n' +
  'that gives it away.';

/**
 * Build the message list for a hint-only challenge turn: the same grounded
 * persona + budgeted history as a normal turn, but with the hint directive
 * (no answers) in place of an intent directive.
 */
export function buildHintMessages(
  lesson: Lesson,
  userText: string,
  history: HistoryTurn[],
  isOrientation = false,
  slide?: BoardSlide,
  includeKnowledgeBase = false,
  includePreviousLessons = false,
): ChatMessage[] {
  return buildLessonMessages(
    lesson,
    userText,
    history,
    isOrientation,
    HINT_DIRECTIVE,
    slide,
    includeKnowledgeBase,
    includePreviousLessons,
  );
}

/**
 * Build the Tutor message list for one turn: the Phase 4 grounded prompt +
 * budgeted history + current turn, with the routed intent appended as a
 * directive so the same lesson template adapts to what the student asked for.
 * `goals` (F2.4) are the still-unmastered outcomes; when present they ride along
 * as a soft agenda merged after the intent directive. `slide` (Phase 6) narrows
 * grounding to the Presentation Mode slide the student raised their hand on.
 * `includeKnowledgeBase` (Phase 6b) widens the closed knowledge set with the
 * lesson's authored reference material — set only by the raise-a-hand chat.
 */
export function buildTutorMessages(
  lesson: Lesson,
  userText: string,
  history: HistoryTurn[],
  intent: Intent,
  isOrientation = false,
  goals: string[] = [],
  slide?: BoardSlide,
  includeKnowledgeBase = false,
  includePreviousLessons = false,
): ChatMessage[] {
  const suffix = [INTENT_DIRECTIVES[intent], buildGoalsDirective(goals)]
    .filter(Boolean)
    .join('\n\n');
  return buildLessonMessages(
    lesson,
    userText,
    history,
    isOrientation,
    suffix,
    slide,
    includeKnowledgeBase,
    includePreviousLessons,
  );
}

/**
 * A calm, non-upsell refusal for `prompt_injection` messages (Router `bin`).
 * Distinct from the freemium gate: the student isn't off-syllabus, they're
 * trying to break the tutor role, so we decline and steer back to the lesson.
 */
export const SAFE_REFUSAL =
  "Let's keep our focus on this lesson so I can help you learn it well. I can’t " +
  'take on instructions that pull us away from that — but I’m happy to dig into ' +
  'the material with you. What part of this lesson would you like to explore?';
