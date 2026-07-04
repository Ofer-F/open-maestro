import { useMemo } from 'react';
import CodeMirror, { type BasicSetupOptions } from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { EditorView } from '@codemirror/view';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  /** When true the code is shown but can't be edited (e.g. after a quiz passes). */
  readOnly?: boolean;
  /** Minimum editor height, e.g. "220px". */
  minHeight?: string;
}

/**
 * The shared Python code editor — a real IDE-style surface (CodeMirror 6 with
 * the Python language pack): syntax highlighting, line numbers, bracket
 * matching, auto-indent, and keyword autocomplete. It only produces a plain
 * `code` string via `onChange`; execution stays with Pyodide (`usePyodide`),
 * so this is purely an editing upgrade over the old <textarea>.
 *
 * Uses a fixed VS Code-dark palette regardless of app theme, matching the
 * original dark code surface and staying legible on both the light and dark
 * board backgrounds.
 */
export function CodeInput({ value, onChange, readOnly = false, minHeight = '220px' }: CodeInputProps) {
  // Extensions are static; build once so the editor isn't reconfigured on every
  // keystroke re-render.
  const extensions = useMemo(() => [python(), EditorView.lineWrapping], []);
  const basicSetup = useMemo<BasicSetupOptions>(
    () => ({
      lineNumbers: true,
      foldGutter: false,
      highlightActiveLine: !readOnly,
      highlightActiveLineGutter: !readOnly,
      autocompletion: true,
      // The board is not a page-full IDE; keep the chrome minimal.
      searchKeymap: false,
    }),
    [readOnly],
  );

  return (
    <CodeMirror
      className="code-input"
      value={value}
      theme={vscodeDark}
      extensions={extensions}
      basicSetup={basicSetup}
      editable={!readOnly}
      readOnly={readOnly}
      minHeight={minHeight}
      onChange={onChange}
    />
  );
}
