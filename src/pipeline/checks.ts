/**
 * Deterministic output checks (BUILD_PLAN 7.6). Per `docs/AGENTIC_WORKFLOW.md`:
 * "structure is verified by code; grounding by the model." A 3B grading a 3B
 * shares blind spots, so the orchestrator pairs the Critic LLM with these cheap,
 * reproducible checks and never renders raw output that fails them.
 *
 * - Pop-quiz JSON is schema-validated by `parseQuiz` (in `prompts/quiz.ts`),
 *   re-exported here so the quiz path and this module share one entry point.
 * - `code_breakdown` answers are structurally parsed here before the Critic
 *   streams them, so malformed Python is caught rather than shown raw.
 */

export { parseQuiz } from '../prompts/quiz';

export interface CodeCheck {
  ok: boolean;
  /** Number of fenced code blocks found. */
  blocks: number;
  /** Why the check failed (present only when `ok` is false). */
  reason?: string;
}

/** Extract the inner source of every fenced ``` code block. */
export function extractCodeBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const fence = /```[^\n]*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fence.exec(markdown)) !== null) {
    blocks.push(m[1]);
  }
  return blocks;
}

/**
 * Structural (not full-AST) validity check for a code snippet: brackets and
 * quotes must be balanced, ignoring content inside strings and `#` comments.
 * Cheap and language-agnostic enough for the beginner Python this app teaches;
 * catches the common LLM failure of a truncated/half-open snippet.
 */
export function balancedDelimiters(code: string): boolean {
  const closeToOpen: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const openers = new Set(['(', '[', '{']);
  const stack: string[] = [];
  let str: string | null = null; // active string quote char, or null

  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (str) {
      if (c === '\\') i++; // skip escaped char
      else if (c === str) str = null;
      continue;
    }
    if (c === '"' || c === "'") {
      str = c;
    } else if (c === '#') {
      while (i < code.length && code[i] !== '\n') i++; // skip to end of line
    } else if (openers.has(c)) {
      stack.push(c);
    } else if (closeToOpen[c]) {
      if (stack.pop() !== closeToOpen[c]) return false;
    }
  }
  return stack.length === 0 && str === null;
}

/**
 * Validate a Markdown answer's code before it reaches the student: fences must
 * be balanced (no half-open ``` block) and each block's delimiters must close.
 * An answer with no code blocks trivially passes.
 */
export function checkAnswerCode(markdown: string): CodeCheck {
  const fenceMarks = (markdown.match(/```/g) ?? []).length;
  if (fenceMarks % 2 !== 0) {
    return { ok: false, blocks: Math.floor(fenceMarks / 2), reason: 'unbalanced code fences' };
  }
  const blocks = extractCodeBlocks(markdown);
  for (const code of blocks) {
    if (!balancedDelimiters(code)) {
      return { ok: false, blocks: blocks.length, reason: 'unbalanced brackets/quotes in code' };
    }
  }
  return { ok: true, blocks: blocks.length };
}

/** Structured result of running one snippet — mirrors `pyodideClient.RunResult`. */
export interface CodeRunResult {
  output: string;
  error: string | null;
}

/**
 * A sandboxed code runner the pipeline can call to actually EXECUTE a draft's
 * code (rather than trust the model's mental evaluation). Kept as a tiny
 * injectable interface — like `ChatBackend` — so the orchestrator stays
 * framework-free: the app injects a Pyodide-backed executor, and the Node eval
 * harness simply omits it (verification degrades to the structural checks).
 */
export interface CodeExecutor {
  run(code: string): Promise<CodeRunResult>;
}

/**
 * Execute every fenced Python block in a draft answer and format the real
 * results as a report the Critic can treat as ground truth. Returns `null` when
 * there is nothing runnable, or if the executor itself fails to run (e.g. the
 * Pyodide runtime couldn't load) — so verification never blocks the answer.
 */
export async function runDraftCode(
  draft: string,
  executor: CodeExecutor,
): Promise<string | null> {
  const blocks = extractCodeBlocks(draft)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocks.length === 0) return null;

  const reports: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const label = blocks.length > 1 ? `Block ${i + 1}` : 'Code';
    try {
      const { output, error } = await executor.run(blocks[i]);
      if (error) {
        reports.push(
          `${label} raised an error when run:\n${error}` +
            (output ? `\n(output before the error:\n${output}\n)` : ''),
        );
      } else {
        reports.push(`${label} output when run:\n${output || '(no output)'}`);
      }
    } catch {
      // Executor unavailable (e.g. runtime failed to load) — skip verification
      // entirely rather than block the student on it.
      return null;
    }
  }
  return reports.join('\n\n');
}
