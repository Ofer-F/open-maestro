/**
 * Extra practice game types for the mobile drill (docs: "Practice on mobile").
 *
 * Each type follows the same discipline as the Phase 5.4 pop-quiz: a GBNF
 * grammar constrains the 3B's output to a fixed JSON shape, then a deterministic
 * parser validates it before we ever render or encode it. "Guess the output"
 * reuses the quiz shape (it's an MCQ over candidate outputs), so only its prompt
 * lives here; "true / false" needs its own tiny grammar + parser.
 */

/**
 * Prompt for a "predict the output" MCQ. Reuses `QUIZ_GRAMMAR` (question +
 * four options + answerIndex). The snippet is kept to a single line so it fits
 * the newline-free string grammar and stays trivially parseable.
 */
export const OUTPUT_PROMPT =
  'Write ONE "predict the output" question based strictly on this lesson. ' +
  'Phrase the question as a short prompt that includes a SINGLE-LINE Python ' +
  'snippet, e.g. `What is printed by: print(2 ** 3)?`. Provide exactly four ' +
  'candidate outputs as the options, and set "answerIndex" to the 0-based index ' +
  'of the correct output. Keep everything on one line — no line breaks.';

export interface TrueFalseItem {
  statement: string;
  answer: boolean;
}

/**
 * GBNF constraining output to `{ "statement": string, "answer": true|false }`.
 * Strings exclude quotes/backslashes/newlines so the emitted JSON parses
 * without escaping (same trick as `QUIZ_GRAMMAR`).
 */
export const TRUE_FALSE_GRAMMAR = String.raw`
root ::= "{" ws "\"statement\"" ws ":" ws str ws "," ws "\"answer\"" ws ":" ws ("true" | "false") ws "}"
str ::= "\"" char* "\""
char ::= [^"\\\n]
ws ::= [ \t\n]*
`;

export const TRUE_FALSE_PROMPT =
  'Write ONE true/false statement based strictly on this lesson. Set "answer" ' +
  'to true if the statement is factually correct per the lesson, or false if it ' +
  'is not. Vary between true and false across questions. Keep it to one line ' +
  'with no line breaks.';

/** Deterministic validation of the true/false JSON. Null on anything malformed. */
export function parseTrueFalse(text: string): TrueFalseItem | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.statement !== 'string' || obj.statement.trim().length === 0) return null;
  if (typeof obj.answer !== 'boolean') return null;
  return { statement: obj.statement, answer: obj.answer };
}
