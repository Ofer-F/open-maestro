/**
 * Phase 5.4 — grammar-constrained pop-quiz.
 *
 * The pop-quiz chip asks the model for one MCQ as strict JSON. Rather than trust
 * the 3B to format cleanly, we hand Sipp a GBNF grammar so token sampling is
 * *constrained* to exactly the shape below, then still validate deterministically
 * before rendering (per AGENTIC_WORKFLOW.md: structure verified by code).
 *
 *   { "question": string, "options": [string, string, string, string], "answerIndex": 0-3 }
 */

export interface QuizItem {
  question: string;
  options: string[];
  answerIndex: number;
}

/** Number of answer options the grammar enforces. */
export const QUIZ_OPTION_COUNT = 4;

/**
 * GBNF grammar constraining output to the QuizItem JSON shape with exactly four
 * options and a single-digit answerIndex (0–3). `String.raw` keeps backslashes
 * literal so the grammar reads like plain GBNF. Strings exclude quotes,
 * backslashes, and newlines to keep the emitted JSON trivially parseable.
 */
export const QUIZ_GRAMMAR = String.raw`
root ::= "{" ws "\"question\"" ws ":" ws str ws "," ws "\"options\"" ws ":" ws "[" ws str ws "," ws str ws "," ws str ws "," ws str ws "]" ws "," ws "\"answerIndex\"" ws ":" ws [0-3] ws "}"
str ::= "\"" char* "\""
char ::= [^"\\\n]
ws ::= [ \t\n]*
`;

/**
 * The user turn sent for a quiz. The active lesson is already injected by the
 * system prompt, so this just asks for a grounded MCQ; the grammar enforces the
 * shape.
 */
export const QUIZ_PROMPT =
  'Write ONE multiple-choice quiz question based strictly on this lesson. ' +
  'Provide exactly four answer options, and set "answerIndex" to the 0-based ' +
  'index of the single correct option.';

/**
 * Deterministic validation of the model's JSON. Returns a clean QuizItem or
 * null if anything is off (bad JSON, wrong option count, out-of-range index) so
 * the caller can fall back gracefully instead of rendering garbage.
 */
export function parseQuiz(text: string): QuizItem | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;

  const { question, options, answerIndex } = obj;
  if (typeof question !== 'string' || question.trim().length === 0) return null;
  if (!Array.isArray(options) || options.length !== QUIZ_OPTION_COUNT) return null;
  if (!options.every((o) => typeof o === 'string' && o.trim().length > 0)) return null;
  if (
    typeof answerIndex !== 'number' ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex >= QUIZ_OPTION_COUNT
  ) {
    return null;
  }

  return { question, options: options as string[], answerIndex };
}
