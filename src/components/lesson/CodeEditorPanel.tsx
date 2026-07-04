import { useRef, useState } from 'react';
import { usePyodide } from '../../hooks/usePyodide';
import { CodeInput } from './CodeInput';

const DEFAULT_CODE = 'print("Hello, Maestro!")\n';

interface CodeEditorPanelProps {
  /** Submit the current code + its latest output to Maestro as the answer. */
  onSubmit?: (code: string, output: string | null) => void;
  /** Disables submitting while the board is busy responding. */
  submitDisabled?: boolean;
}

/**
 * The workspace's Code Editor tool — real Python, not a fake syntax box.
 * Runs via Pyodide (lazy-loaded WASM CPython), so `print()`, loops, and
 * errors all behave exactly like a real interpreter.
 *
 * When `onSubmit` is provided, the student can send their code (and its run
 * output) back to Maestro as their answer, closing the loop between the editor
 * and the graded board thread.
 */
export function CodeEditorPanel({ onSubmit, submitDisabled }: CodeEditorPanelProps) {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [output, setOutput] = useState<string | null>(null);
  const [errorOut, setErrorOut] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const { status, run } = usePyodide();
  const outputRef = useRef<HTMLDivElement>(null);

  async function handleRun() {
    setRunning(true);
    setErrorOut(null);
    try {
      const result = await run(code);
      setOutput(result.output);
      setErrorOut(result.error);
    } catch {
      setOutput(null);
      setErrorOut(
        'Could not start the Python runtime — check your connection and try again.',
      );
    } finally {
      setRunning(false);
      // The board's own scroll container can hide the output below the fold
      // (the textarea + output together are often taller than the visible
      // board), so bring it into view once it renders.
      requestAnimationFrame(() => {
        outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }

  const runLabel = running
    ? status === 'loading'
      ? 'Starting Python…'
      : 'Running…'
    : 'Run ▶';

  return (
    <div className="code-editor">
      <div className="code-editor__toolbar">
        <span className="code-editor__lang">PYTHON</span>
        <button
          type="button"
          className="code-editor__run"
          onClick={() => void handleRun()}
          disabled={running}
        >
          {runLabel}
        </button>
        {onSubmit && (
          <button
            type="button"
            className="code-editor__submit"
            onClick={() => onSubmit(code, errorOut ?? output)}
            disabled={running || submitDisabled || !code.trim()}
            title="Send this code to Maestro as your answer"
          >
            Submit to Maestro
          </button>
        )}
      </div>
      <CodeInput value={code} onChange={setCode} minHeight="260px" />
      {(output || errorOut) && (
        <div className="code-editor__output" ref={outputRef}>
          <div className="code-editor__output-label">OUTPUT</div>
          {output && <pre>{output}</pre>}
          {errorOut && <pre className="code-editor__error">{errorOut}</pre>}
        </div>
      )}
    </div>
  );
}
