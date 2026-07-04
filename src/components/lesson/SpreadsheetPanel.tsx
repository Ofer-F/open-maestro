import { useState } from 'react';
import { cellId, evaluateCell } from '../../utils/spreadsheet';

const COLS = 6;
const ROWS = 12;

/**
 * The workspace's Spreadsheet tool — a real editable grid with formulas
 * (numbers, `=A1+B2`, `=SUM(A1:A5)`), not a static mock-up.
 */
export function SpreadsheetPanel() {
  const [cells, setCells] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="sheet">
      <table className="sheet__table">
        <thead>
          <tr>
            <th className="sheet__corner" />
            {Array.from({ length: COLS }).map((_, c) => (
              <th key={c}>{String.fromCharCode(65 + c)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: ROWS }).map((_, r) => (
            <tr key={r}>
              <th className="sheet__row-label">{r + 1}</th>
              {Array.from({ length: COLS }).map((_, c) => {
                const id = cellId(c, r);
                const isEditing = editingId === id;
                const shown = isEditing
                  ? (cells[id] ?? '')
                  : String(evaluateCell(id, cells));
                return (
                  <td key={id}>
                    <input
                      className="sheet__cell"
                      value={shown}
                      onFocus={() => setEditingId(id)}
                      onBlur={() => setEditingId(null)}
                      onChange={(e) =>
                        setCells((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sheet__hint">
        Type a number, or a formula like <code>=A1+B1</code> or <code>=SUM(A1:A5)</code>.
      </p>
    </div>
  );
}
