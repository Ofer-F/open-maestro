/**
 * The "Ask Maestro to write a note" prompt. The active lesson (and, when
 * available, the board conversation) is already injected by the grounded system
 * prompt via `buildLessonMessages`, so this just asks the model to distill it
 * into a concise, self-contained study note the student can review later.
 */
export const NOTE_PROMPT =
  'Write a concise study note that summarizes the key points of this lesson so ' +
  'the student can review it later. Use short paragraphs and a few "- " bullet ' +
  'points for the main takeaways. Keep it grounded strictly in the lesson — do ' +
  'not add facts that were not taught. Do not address the student or add a ' +
  'preamble like "Here is your note"; output only the note itself.';
