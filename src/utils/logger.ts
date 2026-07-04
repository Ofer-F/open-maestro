/**
 * Tiny namespaced console logger for the inference pipeline.
 *
 * Goals: one consistent prefix per subsystem (`[maestro:sipp]`, `[maestro:ui]`,
 * …), a session-relative timestamp so you can eyeball latencies, and a `time()`
 * helper for measuring phase durations. Verbose `debug` output is gated behind a
 * flag so the console isn't noisy by default.
 *
 * Toggle debug at runtime from the browser console:
 *   localStorage.setItem('maestro:debug', '1')  // then reload
 *   localStorage.removeItem('maestro:debug')
 */

const SESSION_START = typeof performance !== 'undefined' ? performance.now() : 0;

function elapsed(): string {
  const ms = (typeof performance !== 'undefined' ? performance.now() : 0) - SESSION_START;
  return `+${(ms / 1000).toFixed(2)}s`;
}

function debugEnabled(): boolean {
  try {
    return (
      typeof localStorage !== 'undefined' && localStorage.getItem('maestro:debug') === '1'
    );
  } catch {
    return false;
  }
}

/** A stable color per scope keeps multi-subsystem logs scannable. */
const SCOPE_COLORS: Record<string, string> = {
  sipp: '#c084fc',
  model: '#38bdf8',
  ui: '#34d399',
  chat: '#fbbf24',
};

function colorFor(scope: string): string {
  return SCOPE_COLORS[scope] ?? '#94a3b8';
}

export interface Logger {
  debug: (msg: string, ...args: unknown[]) => void;
  info: (msg: string, ...args: unknown[]) => void;
  warn: (msg: string, ...args: unknown[]) => void;
  error: (msg: string, ...args: unknown[]) => void;
  /** Start a timer; the returned fn logs the elapsed ms with `label · done`. */
  time: (label: string) => (extra?: Record<string, unknown>) => number;
}

export function createLogger(scope: string): Logger {
  const prefix = `%c[maestro:${scope}]%c %s`;
  const scopeStyle = `color:${colorFor(scope)};font-weight:600`;
  const dim = 'color:#94a3b8';

  const emit =
    (method: 'log' | 'info' | 'warn' | 'error') =>
    (msg: string, ...args: unknown[]) => {
      // eslint-disable-next-line no-console
      console[method](prefix, scopeStyle, dim, `${elapsed()}  ${msg}`, ...args);
    };

  return {
    debug: (msg, ...args) => {
      if (debugEnabled()) emit('log')(msg, ...args);
    },
    info: emit('info'),
    warn: emit('warn'),
    error: emit('error'),
    time: (label: string) => {
      const start = typeof performance !== 'undefined' ? performance.now() : 0;
      emit('log')(`${label} · start`);
      return (extra?: Record<string, unknown>) => {
        const dur = (typeof performance !== 'undefined' ? performance.now() : 0) - start;
        emit('info')(`${label} · done in ${dur.toFixed(0)}ms`, extra ?? '');
        return dur;
      };
    },
  };
}
