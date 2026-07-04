/**
 * Framework-free Pyodide runtime (CPython compiled to WASM), loaded lazily from
 * the official CDN on first use — not bundled. Shared by the workspace code
 * editor (via `usePyodide`) and the tutor pipeline's deterministic code
 * verification (via `pyodideExecutor`), so the app loads and keeps exactly ONE
 * Python runtime rather than one per consumer.
 */

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (text: string) => void }) => void;
  setStderr: (options: { batched: (text: string) => void }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (options?: { indexURL?: string }) => Promise<PyodideInterface>;
  }
}

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodidePromise: Promise<PyodideInterface> | null = null;

/** Load (once) and cache the Pyodide runtime; concurrent callers share it. */
export function loadPyodideRuntime(): Promise<PyodideInterface> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise((resolve, reject) => {
    if (window.loadPyodide) {
      resolve(window.loadPyodide({ indexURL: PYODIDE_CDN }));
      return;
    }
    const script = document.createElement('script');
    script.src = `${PYODIDE_CDN}pyodide.js`;
    script.onload = () => {
      if (!window.loadPyodide) {
        reject(new Error('Pyodide script loaded but window.loadPyodide is missing'));
        return;
      }
      window.loadPyodide({ indexURL: PYODIDE_CDN }).then(resolve, reject);
    };
    script.onerror = () => reject(new Error('Failed to load Pyodide from the CDN'));
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

export interface RunResult {
  output: string;
  error: string | null;
}

/**
 * Run a snippet of Python and capture its combined stdout/stderr (plus the repr
 * of a trailing expression value). A raised exception is returned as `error`
 * rather than thrown, so callers get a structured result either way.
 */
export async function runPython(code: string): Promise<RunResult> {
  const pyodide = await loadPyodideRuntime();
  let output = '';
  const append = (text: string) => {
    output += output ? `\n${text}` : text;
  };
  pyodide.setStdout({ batched: append });
  pyodide.setStderr({ batched: append });
  try {
    const result = await pyodide.runPythonAsync(code);
    if (result !== undefined && result !== null) {
      const repr = String(result);
      output = output ? `${output}\n${repr}` : repr;
    }
    return { output, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { output, error: message };
  }
}
