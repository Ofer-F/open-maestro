import { useCallback, useRef, useState } from 'react';
import { loadPyodideRuntime, runPython, type RunResult } from '../clients/pyodideClient';

/**
 * React binding for the shared Pyodide runtime (`clients/pyodideClient.ts`).
 * Adds the load `status`/`error` the workspace UI needs (spinner, error banner)
 * around the framework-free runtime, which is also used headlessly by the tutor
 * pipeline's code verification — so both share a single Python instance.
 */

export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'error';
export type { RunResult };

export interface UsePyodide {
  status: PyodideStatus;
  error: string | null;
  run: (code: string) => Promise<RunResult>;
}

export function usePyodide(): UsePyodide {
  const [status, setStatus] = useState<PyodideStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  const run = useCallback(async (code: string): Promise<RunResult> => {
    if (!loadedRef.current) {
      setStatus('loading');
      setError(null);
      try {
        await loadPyodideRuntime();
        loadedRef.current = true;
        setStatus('ready');
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        setStatus('error');
        throw err;
      }
    }
    return runPython(code);
  }, []);

  return { status, error, run };
}
