import type { ChatMessage } from '@sipphq/sipp';
import type { BoardSlide, Lesson } from '../types/curriculum';
import { buildLessonSystemPrompt } from '../prompts/tutor';

/**
 * Pass 3 of the pipeline (BUILD_PLAN 7.5) — the Critic / Evaluation Harness.
 * See `docs/AGENTIC_WORKFLOW.md` §"C. Critic Agent".
 *
 * A conditional reflection pass: it reviews the Tutor's hidden draft against the
 * lesson, trims unsupported claims, fixes factual/math/code errors, and streams
 * the corrected answer. Runs ONLY when the Router set `needsCritic` (the
 * orchestrator gates it), because the full 3-pass costs ~7 s to first token —
 * fine as occasional verification, too slow as the default.
 *
 * The Critic reuses the grounded persona (`buildLessonSystemPrompt`) so its
 * output is student-ready in the tutor's voice, plus a verification directive.
 */

const CRITIC_DIRECTIVE =
  'VERIFICATION PASS:\n' +
  'Below is a DRAFT answer to the student, written by another tutor. Review it\n' +
  'strictly against the lesson above. Remove or correct anything not supported by\n' +
  'the lesson — invented facts, wrong numbers, or Python code that would not run.\n' +
  'Independently EVALUATE any arithmetic, operator behavior, or expected output\n' +
  'the draft states (compute it yourself, step by step) and fix it if the draft\n' +
  'is wrong or its terminology is misleading.\n' +
  'If the student stated a result or output, or claimed their work is correct,\n' +
  'CHECK that claim against the lesson. If the claim is WRONG, the answer must NOT\n' +
  'confirm or praise it (no "correct", no "nice job") — gently point out the gap,\n' +
  'give the result the lesson supports, and ask a question that guides them there.\n' +
  'Then output ONLY the final, corrected answer for the student, in your normal\n' +
  'warm and concise tutor style (short, ends with a question). Do NOT mention the\n' +
  'draft, the review, or that any correction happened — just give the clean answer.';

const CODE_REPAIR_NOTE =
  '\nNOTE: the draft’s code did not pass a syntax check — make sure any code you ' +
  'output is complete and valid Python.';

const EXECUTION_NOTE =
  '\nThe draft’s Python was EXECUTED in a real interpreter and the actual results ' +
  'are given below the draft. Treat that execution output as ground truth: if the ' +
  'draft’s claimed output, value, or explanation disagrees with what actually ran ' +
  '(including any error it raised), correct the draft to match the real result — ' +
  'never restate a value the interpreter did not produce.';

/**
 * Build the Critic messages: the grounded system prompt + a verification
 * directive, and a user turn carrying the student's question and the draft to
 * verify. History is intentionally omitted — the Critic only needs the lesson
 * and the draft, which keeps the shared context window small.
 *
 * The grounding flags (`slide`, `includeKnowledgeBase`, `includePreviousLessons`)
 * MUST mirror the Tutor pass that produced the draft: the Critic verifies against
 * "the lesson above", so if the Tutor was grounded in extra reference material or
 * prior lessons, the Critic needs the same widened knowledge set — otherwise it
 * would strip legitimately supported facts as "unsupported".
 */
export function buildCriticMessages(
  lesson: Lesson,
  question: string,
  draft: string,
  draftCodeBroken = false,
  slide?: BoardSlide,
  includeKnowledgeBase = false,
  includePreviousLessons = false,
  executionReport: string | null = null,
): ChatMessage[] {
  const system =
    buildLessonSystemPrompt(lesson, false, slide, includeKnowledgeBase, includePreviousLessons) +
    '\n\n' +
    CRITIC_DIRECTIVE +
    (draftCodeBroken ? CODE_REPAIR_NOTE : '') +
    (executionReport ? EXECUTION_NOTE : '');
  const execBlock = executionReport
    ? `\n\nACTUAL EXECUTION RESULTS (ground truth — the draft’s code was run in a real Python interpreter):\n${executionReport}`
    : '';
  const user = `STUDENT QUESTION:\n${question}\n\nDRAFT ANSWER TO VERIFY:\n${draft}${execBlock}`;
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}
