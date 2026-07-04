import { CodeEditorPanel } from './CodeEditorPanel';
import { SpreadsheetPanel } from './SpreadsheetPanel';
import { XIcon } from '../common/icons';

export type WorkspaceTool = 'code' | 'sheet';

interface WorkspacePanelProps {
  tool: WorkspaceTool;
  onClose: () => void;
  /** Send the editor's code + output back to Maestro as the student's answer. */
  onSubmitCode?: (code: string, output: string | null) => void;
  /** Disables the "Submit to Maestro" action while the board is busy. */
  submitDisabled?: boolean;
}

/**
 * A workspace tool (Code editor / Spreadsheet), launched from the rail's
 * WORKSPACE section and docked beside the board — its own column between the
 * board and the rail, not a slide-out overlay, so the board stays visible
 * while a tool is open.
 */
export function WorkspacePanel({
  tool,
  onClose,
  onSubmitCode,
  submitDisabled,
}: WorkspacePanelProps) {
  return (
    <div className="workspace-panel">
      <div className="workspace-panel__head">
        <span className="workspace-panel__title">
          {tool === 'code' ? 'Code editor' : 'Spreadsheet'}
        </span>
        <button
          type="button"
          className="workspace-panel__close"
          onClick={onClose}
          aria-label="Close workspace tool"
        >
          <XIcon size={13} />
        </button>
      </div>
      <div className="workspace-panel__body">
        {tool === 'code' ? (
          <CodeEditorPanel onSubmit={onSubmitCode} submitDisabled={submitDisabled} />
        ) : (
          <SpreadsheetPanel />
        )}
      </div>
    </div>
  );
}
