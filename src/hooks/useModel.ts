import { useCallback, useEffect, useState } from 'react';
import {
  checkWebGpuSupport,
  getLastError,
  getStatus,
  initModel,
  onProgress,
  onStatus,
  type ModelLoadProgress,
  type ModelStatus,
} from '../clients/sippClient';
import { createLogger } from '../utils/logger';

const log = createLogger('model');

export interface UseModel {
  status: ModelStatus;
  progress: ModelLoadProgress | null;
  error: string | null;
  load: () => Promise<void>;
}

/** React access to the singleton model service: status, load progress, errors. */
export function useModel(): UseModel {
  const [status, setStatus] = useState<ModelStatus>(getStatus());
  const [progress, setProgress] = useState<ModelLoadProgress | null>(null);
  const [error, setError] = useState<string | null>(getLastError());

  useEffect(() => {
    const offStatus = onStatus(setStatus);
    const offProgress = onProgress(setProgress);
    // Detect WebGPU up front so the UI can show the fallback state before any load.
    if (getStatus() === 'idle') {
      void checkWebGpuSupport().then((ok) => {
        log.debug(`initial WebGPU probe: ${ok ? 'supported' : 'unsupported'}`);
        if (!ok && getStatus() === 'idle') setStatus('unsupported');
      });
    }
    return () => {
      offStatus();
      offProgress();
    };
  }, []);

  const load = useCallback(async () => {
    log.info('load() invoked from UI');
    setError(null);
    try {
      await initModel();
    } catch {
      log.error('load() failed', getLastError());
      setError(getLastError());
    }
  }, []);

  return { status, progress, error, load };
}
