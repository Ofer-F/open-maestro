import { useModel } from '../../hooks/useModel';

function fmtMb(bytes: number): string {
  return (bytes / 1e6).toFixed(0);
}

interface ModelStatusBarProps {
  /** Suppresses the idle-state explanatory copy — for pages that already
   * explain the download themselves (e.g. the dedicated model-gate page). */
  hideIdleCopy?: boolean;
  /** Hides the bar entirely once the model is ready — for screens (e.g. the
   * classroom) where a persistent "ready" banner is just taking up space. */
  hideWhenReady?: boolean;
}

export function ModelStatusBar({
  hideIdleCopy = false,
  hideWhenReady = false,
}: ModelStatusBarProps = {}) {
  const { status, progress, error, load } = useModel();

  if (status === 'ready') {
    if (hideWhenReady) return null;
    return (
      <div className="model-bar is-ready">
        <span className="model-bar__dot" />
        <span>On-device tutor ready · running privately on your GPU</span>
      </div>
    );
  }

  if (status === 'unsupported') {
    return (
      <div className="model-bar is-warn">
        <span>
          WebGPU isn’t available here, so the on-device tutor can’t run. Use a recent desktop
          Chrome or Edge — a cloud fallback ships with Maestro Pro.
        </span>
      </div>
    );
  }

  if (status === 'loading') {
    const pct =
      progress?.percent ??
      (progress?.totalBytes ? (progress.loadedBytes / progress.totalBytes) * 100 : null);
    return (
      <div className="model-bar is-loading">
        <div className="model-bar__row">
          <span>
            Loading tutor model
            {progress ? ` · ${progress.phase}` : '…'}
            {progress && progress.loadedBytes > 0
              ? ` · ${fmtMb(progress.loadedBytes)}${
                  progress.totalBytes ? ` / ${fmtMb(progress.totalBytes)}` : ''
                } MB`
              : ''}
          </span>
          {pct != null && <span className="model-bar__pct">{Math.min(100, pct).toFixed(0)}%</span>}
        </div>
        <div className="model-bar__track">
          <div className="model-bar__fill" style={{ width: `${Math.min(100, pct ?? 4)}%` }} />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="model-bar is-error">
        <span>{error ?? 'Model failed to load.'}</span>
        <button type="button" className="model-bar__btn" onClick={() => void load()}>
          Retry
        </button>
      </div>
    );
  }

  // idle
  return (
    <div className="model-bar is-idle">
      {!hideIdleCopy && (
        <span>
          Activate your private, on-device AI tutor — a one-time ~2&nbsp;GB download, then it works
          offline at $0 cost.
        </span>
      )}
      <button type="button" className="model-bar__btn is-primary" onClick={() => void load()}>
        Load tutor model
      </button>
    </div>
  );
}
