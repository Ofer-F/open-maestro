import { useEffect, useRef, useState } from 'react';
import {
  BookIcon,
  CheckIcon,
  ChevronDown,
  ClockIcon,
  CodeIcon,
  FileTextIcon,
  MarkerIcon,
  TableIcon,
} from '../common/icons';
import type { WorkspaceTool } from './WorkspacePanel';

interface BoardToolsProps {
  /** Snapshot the current slide into the student's notes. */
  onSaveNote: () => void;
  /** Open the shared notes panel on a given tab. */
  onOpenNotes: (tab: 'current' | 'previous') => void;
  activeTool: WorkspaceTool | null;
  onOpenTool: (tool: WorkspaceTool) => void;
}

/**
 * The board-header tools group (docs/PRESENTATION_MODE.md §7b / Step 6c.3): two
 * ghost-pill dropdowns — Notes and Workspace. Opening one closes the other; a
 * click anywhere outside (or on an item) closes the open menu.
 */
export function BoardTools({ onSaveNote, onOpenNotes, activeTool, onOpenTool }: BoardToolsProps) {
  const [open, setOpen] = useState<'notes' | 'workspace' | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  function saveNote() {
    onSaveNote();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  }

  return (
    <div className="board-tools" ref={rootRef}>
      <span
        className="board-hint"
        tabIndex={0}
        role="note"
        aria-label="How to highlight: select any text on the slide, then pick an action such as Explain like I'm 5 or Give an example."
      >
        <MarkerIcon size={14} /> Highlight to ask Maestro
        <span className="board-hint__tip" role="tooltip">
          <strong className="board-hint__tip-title">Ask about anything on the slide</strong>
          Select any text with your cursor, then choose an action — &ldquo;Explain like I&rsquo;m
          5&rdquo;, &ldquo;Give an example&rdquo;, and more.
        </span>
      </span>

      <div className="board-tool">
        <button
          type="button"
          className={`board-tool__pill${open === 'notes' ? ' is-open' : ''}`}
          onClick={() => setOpen((o) => (o === 'notes' ? null : 'notes'))}
        >
          <BookIcon size={14} /> Notes <ChevronDown size={12} />
        </button>
        {open === 'notes' && (
          <div className="tool-menu">
            <button
              type="button"
              className="tool-menu__item"
              onClick={() => {
                saveNote();
                setOpen(null);
              }}
            >
              <span className="tool-menu__icon">
                {justSaved ? <CheckIcon size={14} /> : <FileTextIcon size={15} />}
              </span>
              {justSaved ? 'Saved to your notes' : 'Save new note'}
            </button>
            <button
              type="button"
              className="tool-menu__item"
              onClick={() => {
                onOpenNotes('current');
                setOpen(null);
              }}
            >
              <span className="tool-menu__icon">
                <BookIcon size={15} />
              </span>
              Notes from this lesson
            </button>
            <button
              type="button"
              className="tool-menu__item"
              onClick={() => {
                onOpenNotes('previous');
                setOpen(null);
              }}
            >
              <span className="tool-menu__icon">
                <ClockIcon size={15} />
              </span>
              Previous lessons
            </button>
          </div>
        )}
      </div>

      <div className="board-tool">
        <button
          type="button"
          className={`board-tool__pill${open === 'workspace' ? ' is-open' : ''}`}
          onClick={() => setOpen((o) => (o === 'workspace' ? null : 'workspace'))}
        >
          <CodeIcon size={14} /> Workspace <ChevronDown size={12} />
        </button>
        {open === 'workspace' && (
          <div className="tool-menu">
            <button
              type="button"
              className={`tool-menu__item${activeTool === 'code' ? ' is-active' : ''}`}
              onClick={() => {
                onOpenTool('code');
                setOpen(null);
              }}
            >
              <span className="tool-menu__icon">
                <CodeIcon size={15} />
              </span>
              Code editor
            </button>
            <button
              type="button"
              className={`tool-menu__item${activeTool === 'sheet' ? ' is-active' : ''}`}
              onClick={() => {
                onOpenTool('sheet');
                setOpen(null);
              }}
            >
              <span className="tool-menu__icon">
                <TableIcon size={15} />
              </span>
              Spreadsheet
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
