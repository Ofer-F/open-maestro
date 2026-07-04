import ReactMarkdown from 'react-markdown';

/**
 * Renders Tutor output as Markdown so code sections become real code boxes.
 *
 * The model emits Markdown-shaped text (fenced ```python blocks, inline
 * `identifiers`, "- " bullet lists). react-markdown turns fenced blocks into
 * `<pre><code>` and inline spans into `<code>`, which the `.chat-bubble` styles
 * (index.css) render as code boxes / pills. During streaming, an as-yet-unclosed
 * fence is valid CommonMark (a code block runs to the end of input), so a
 * half-written snippet already appears in its box — the "written on the board"
 * effect, for free.
 *
 * Used for assistant turns only; the static lesson fallback keeps `LessonBody`,
 * whose heuristics match the non-Markdown lesson prose.
 */
export function Markdown({ content }: { content: string }) {
  return <ReactMarkdown>{content}</ReactMarkdown>;
}
