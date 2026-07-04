/**
 * Minimal real formula engine for the workspace's Spreadsheet tool — numbers,
 * cell references (A1), ranges, and SUM(). No third-party dependency.
 */

export function cellId(col: number, row: number): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}

function parseCellRef(ref: string): { col: number; row: number } | null {
  const m = /^([A-Za-z])(\d+)$/.exec(ref.trim());
  if (!m) return null;
  return { col: m[1].toUpperCase().charCodeAt(0) - 65, row: parseInt(m[2], 10) - 1 };
}

/** Only digits/operators/parens survive substitution — never handed raw user text. */
const SAFE_EXPRESSION = /^[\d\s+\-*/().]*$/;

function expandSum(
  expr: string,
  cells: Record<string, string>,
  visiting: Set<string>,
): string {
  return expr.replace(
    /SUM\(\s*([A-Za-z]\d+)\s*:\s*([A-Za-z]\d+)\s*\)/gi,
    (_match, startRef: string, endRef: string) => {
      const start = parseCellRef(startRef);
      const end = parseCellRef(endRef);
      if (!start || !end) return '0';
      let sum = 0;
      for (let r = Math.min(start.row, end.row); r <= Math.max(start.row, end.row); r++) {
        for (
          let c = Math.min(start.col, end.col);
          c <= Math.max(start.col, end.col);
          c++
        ) {
          const v = evaluateCell(cellId(c, r), cells, visiting);
          if (typeof v === 'number') sum += v;
        }
      }
      return String(sum);
    },
  );
}

function expandRefs(
  expr: string,
  cells: Record<string, string>,
  visiting: Set<string>,
): string {
  return expr.replace(/[A-Za-z]\d+/g, (ref) => {
    const v = evaluateCell(ref.toUpperCase(), cells, visiting);
    return typeof v === 'number' ? String(v) : '0';
  });
}

/** Evaluates one cell's raw text into its displayed value (number, text, or an error tag). */
export function evaluateCell(
  id: string,
  cells: Record<string, string>,
  visiting: Set<string> = new Set(),
): number | string {
  const raw = (cells[id] ?? '').trim();
  if (!raw) return '';
  if (!raw.startsWith('=')) {
    const n = Number(raw);
    return Number.isNaN(n) ? raw : n;
  }
  if (visiting.has(id)) return '#CIRCULAR';
  visiting.add(id);
  try {
    let expr = expandSum(raw.slice(1), cells, visiting);
    expr = expandRefs(expr, cells, visiting);
    if (!SAFE_EXPRESSION.test(expr)) return '#ERROR';
    if (!expr.trim()) return 0;
    // Safe by construction: `expr` has already been reduced to only digits,
    // whitespace, parens, and + - * / by the checks above.
    const value = Function(`"use strict"; return (${expr});`)() as unknown;
    return typeof value === 'number' && Number.isFinite(value) ? value : '#ERROR';
  } catch {
    return '#ERROR';
  } finally {
    visiting.delete(id);
  }
}
