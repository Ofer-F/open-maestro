import type { CodeExecutor } from '../pipeline/checks';
import { runPython } from './pyodideClient';

/**
 * The production `CodeExecutor`: runs draft code in the in-browser Pyodide
 * runtime so the Critic verifies against real execution results. Kept separate
 * from the `CodeExecutor` interface (in `pipeline/checks.ts`) so importing the
 * interface into the Node eval harness never pulls the browser Pyodide loader.
 */
export const pyodideExecutor: CodeExecutor = { run: runPython };
