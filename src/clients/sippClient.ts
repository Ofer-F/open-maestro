import { SippClient } from '@sipphq/sipp';
import type {
  ChatMessage,
  ChatOptions,
  EndpointRef,
  GenerationResult,
} from '@sipphq/sipp';
import { createLogger } from '../utils/logger';

const log = createLogger('sipp');

/**
 * Singleton wrapper around Sipp's `SippClient`. Owns the one local-model
 * lifecycle for the app and exposes a small typed surface to React so
 * components never touch Sipp internals directly.
 *
 * Sipp manages its own Web Worker internally, so there's no hand-rolled worker
 * protocol here — heavy GPU work never blocks the main thread.
 */

/** `ModelLoadProgress` is not re-exported from the package root in 0.1.0. */
export interface ModelLoadProgress {
  phase: 'metadata' | 'download' | 'split' | 'store' | 'load';
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
  assetName?: string;
}

export type ModelStatus = 'unsupported' | 'idle' | 'loading' | 'ready' | 'error';

/** Free-tier model: Llama-3.2-3B-Instruct, GGUF Q4_K_M (~2GB), validated in the spike. */
export const MODEL_URL =
  'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf';

/** Context window cap — keeps the KV cache light (see docs/CONTEXT.md §3). */
const N_CTX = 4096;

/**
 * All mutable runtime state lives on a single `globalThis`-pinned object.
 *
 * Why: Vite HMR re-executes this module on every edit. If the client/worker
 * lived in plain module-level `let`s, each reload would construct a *second*
 * `SippClient` → a second Web Worker → a second WebGPU device on the same
 * adapter, while the first is still alive. The orphaned GPU context is what
 * makes llama.cpp trap with `RuntimeError: unreachable` on the next decode.
 * Pinning to `globalThis` means there is ever only one worker/device, surviving
 * HMR untouched. The listener Sets live here too so the engine-event callback
 * (bound once, on first load) always notifies the live React subscribers.
 */
interface SippState {
  client: SippClient | null;
  endpoint: EndpointRef | null;
  loadPromise: Promise<void> | null;
  status: ModelStatus;
  lastError: string | null;
  eventsBound: boolean;
  progressListeners: Set<(p: ModelLoadProgress) => void>;
  statusListeners: Set<(s: ModelStatus) => void>;
}

const globalRef = globalThis as typeof globalThis & { __maestroSipp__?: SippState };
const s: SippState = (globalRef.__maestroSipp__ ??= {
  client: null,
  endpoint: null,
  loadPromise: null,
  status: 'idle',
  lastError: null,
  eventsBound: false,
  progressListeners: new Set(),
  statusListeners: new Set(),
});

function setStatus(next: ModelStatus) {
  if (s.status !== next) log.info(`status: ${s.status} → ${next}`);
  s.status = next;
  for (const listener of s.statusListeners) listener(next);
}

/**
 * Sipp's source of truth: is a local model actually resident in the (worker)
 * runtime right now? Our own `status` flag can drift out of sync if the worker
 * is torn down or recreated (e.g. an HMR reload or a worker crash), so we check
 * the runtime directly rather than trusting the cached flag.
 */
function modelResident(): boolean {
  try {
    return s.client != null && s.endpoint != null && s.client.currentLocal() != null;
  } catch {
    return false;
  }
}

/** Drop cached load state so the next initModel() performs a fresh add(). */
function markUnloaded() {
  log.warn('markUnloaded: clearing endpoint + load promise');
  s.endpoint = null;
  s.loadPromise = null;
  if (s.status === 'ready' || s.status === 'loading') setStatus('idle');
}

/**
 * React to engine-level events so the UI reflects reality: if the worker
 * closes or the runtime drops the model, flip back to a state where the user
 * is prompted to (re)load instead of hitting "No model is loaded" on send.
 */
function bindEngineEvents(c: SippClient) {
  if (s.eventsBound) return;
  s.eventsBound = true;
  log.debug('binding engine events');
  c.subscribeEvents((event) => {
    switch (event.type) {
      case 'closed':
        // Worker is gone — force a brand-new client on next load.
        log.warn('engine event: closed (worker gone) — resetting client');
        s.client = null;
        s.eventsBound = false;
        markUnloaded();
        break;
      case 'state': {
        const st = event.state;
        log.debug(`engine event: state · status=${st.status} model=${st.model?.id ?? 'null'}`);
        if (s.status === 'ready' && (st.status === 'error' || st.model == null)) {
          log.warn(`engine event: runtime lost model (status=${st.status}) — self-heal armed`);
          markUnloaded();
        }
        break;
      }
      case 'request-started':
        log.debug(`engine event: request-started · ${event.requestId}`);
        break;
      case 'request-completed':
        log.debug(`engine event: request-completed · ${event.requestId}`);
        break;
      case 'request-failed':
        log.error(`engine event: request-failed · ${event.requestId}: ${event.error}`);
        break;
      case 'load-progress':
        log.debug(
          `engine event: load-progress · ${event.loadedBytes}/${event.totalBytes ?? '?'} bytes`,
        );
        break;
    }
  });
}

export function getStatus(): ModelStatus {
  return s.status;
}

export function getLastError(): string | null {
  return s.lastError;
}

export function onProgress(cb: (p: ModelLoadProgress) => void): () => void {
  s.progressListeners.add(cb);
  return () => s.progressListeners.delete(cb);
}

export function onStatus(cb: (s: ModelStatus) => void): () => void {
  s.statusListeners.add(cb);
  return () => s.statusListeners.delete(cb);
}

/** Probe for WebGPU. Unsupported devices fall back to the Pro cloud tier. */
export async function checkWebGpuSupport(): Promise<boolean> {
  const gpu = (navigator as unknown as { gpu?: GPU }).gpu;
  if (!gpu) {
    log.warn('WebGPU: navigator.gpu is undefined');
    return false;
  }
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      log.warn('WebGPU: requestAdapter() returned null');
      return false;
    }
    log.debug('WebGPU: adapter acquired', `crossOriginIsolated=${globalThis.crossOriginIsolated}`);
    return true;
  } catch (err) {
    log.error('WebGPU: requestAdapter() threw', err);
    return false;
  }
}

/**
 * Construct the client (once) and register the `local` GGUF endpoint. Safe to
 * call repeatedly: concurrent callers share one in-flight load, and a ready
 * model resolves immediately.
 */
export async function initModel(): Promise<void> {
  if (s.status === 'ready') {
    log.debug('initModel: already ready, no-op');
    return;
  }
  if (s.loadPromise) {
    log.debug('initModel: load already in flight, joining');
    return s.loadPromise;
  }

  log.info('initModel: starting');
  const done = log.time('model load');

  s.loadPromise = (async () => {
    s.lastError = null;
    setStatus('loading');

    const supported = await checkWebGpuSupport();
    if (!supported) {
      s.lastError =
        'WebGPU is unavailable in this browser. Use a recent desktop Chrome or Edge (the Pro tier will offer a cloud fallback).';
      setStatus('unsupported');
      log.error('initModel: WebGPU unsupported — aborting load');
      throw new Error(s.lastError);
    }

    try {
      if (!s.client) {
        log.info('initModel: constructing new SippClient (one worker/GPU device)');
        s.client = new SippClient();
      } else {
        log.debug('initModel: reusing existing SippClient');
      }
      bindEngineEvents(s.client);
      log.info('initModel: client.add(local) ← downloading/loading GGUF', MODEL_URL);
      let lastPhase = '';
      s.endpoint = await s.client.add('local', {
        kind: 'local',
        source: MODEL_URL,
        options: {
          observability: 'runtime',
          runtime: { context: { n_ctx: N_CTX } },
          onProgress: (p: ModelLoadProgress) => {
            if (p.phase !== lastPhase) {
              lastPhase = p.phase;
              log.info(`load phase → ${p.phase}`);
            }
            const pct =
              p.percent ?? (p.totalBytes ? (p.loadedBytes / p.totalBytes) * 100 : null);
            log.debug(
              `progress · ${p.phase} · ${(p.loadedBytes / 1e6).toFixed(0)}MB` +
                (pct != null ? ` · ${pct.toFixed(1)}%` : ''),
            );
            for (const listener of s.progressListeners) listener(p);
          },
        },
      });
      setStatus('ready');
      done({ endpoint: s.endpoint.id, model: s.client.currentLocal()?.id ?? null });
    } catch (err) {
      s.lastError = err instanceof Error ? err.message : String(err);
      setStatus('error');
      s.loadPromise = null; // allow a retry
      log.error('initModel: load failed', err);
      throw err;
    }
  })();

  return s.loadPromise;
}

/** True only when Sipp actually has the model resident, not just our flag. */
export function isReady(): boolean {
  return s.status === 'ready' && modelResident();
}

/**
 * Guarantee a resident model before a request. If our flag says "ready" but the
 * runtime has lost the model (worker reset/crash), transparently re-load — cheap
 * once the weights are cached in OPFS — instead of throwing mid-conversation.
 */
export async function ensureReady(): Promise<void> {
  if (modelResident()) {
    log.debug('ensureReady: model resident, proceeding');
    return;
  }
  // Stale "ready" with no resident model → reset and re-add to the runtime.
  if (s.status === 'ready') {
    log.warn('ensureReady: desync detected (status=ready but no resident model) — re-loading');
    markUnloaded();
  } else {
    log.info('ensureReady: no resident model — loading');
  }
  await initModel();
  if (!modelResident()) {
    throw new Error(s.lastError ?? 'Model could not be loaded.');
  }
}

/** Low-level streaming chat. Assumes the model is resident (see ensureReady). */
export function chat(messages: ChatMessage[], options?: ChatOptions) {
  if (!s.client || !s.endpoint) {
    throw new Error('Model not loaded. Call initModel() first.');
  }
  return s.client.chat(messages, { endpoint: s.endpoint, ...options });
}

/**
 * One-shot, non-streaming completion. Self-heals a desynced runtime, then
 * resolves with the full result once decoding ends. Used for grammar-constrained
 * structured output (e.g. the Phase 5.4 pop-quiz JSON) where we want the whole
 * string to parse, not a live token stream.
 */
export async function complete(
  messages: ChatMessage[],
  options?: ChatOptions,
): Promise<GenerationResult> {
  log.info(
    `complete: ${messages.length} msgs · maxTokens=${options?.maxTokens ?? 'default'}` +
      (options?.grammar ? ' · grammar-constrained' : ''),
  );
  await ensureReady();
  const done = log.time('generation (complete)');
  try {
    const result = await chat(messages, options).response;
    done({ finishReason: result.finishReason, chars: result.text.length });
    return result;
  } catch (err) {
    log.error('complete: generation failed', err);
    throw err;
  }
}

/**
 * Stream a chat completion, invoking `onToken` for each text batch as it
 * arrives. Self-heals a desynced runtime first, then resolves with the final
 * result (text + stats) once decoding ends.
 */
export async function streamChat(
  messages: ChatMessage[],
  onToken: (text: string) => void,
  options?: ChatOptions,
): Promise<GenerationResult> {
  const promptChars = messages.reduce((n, m) => n + m.content.length, 0);
  log.info(
    `streamChat: ${messages.length} msgs · ~${promptChars} chars · maxTokens=${
      options?.maxTokens ?? 'default'
    } temp=${options?.temperature ?? 'default'}`,
  );
  await ensureReady();

  const done = log.time('generation');
  let firstTokenAt: number | null = null;
  let tokenBatches = 0;
  let charsOut = 0;
  const startedAt = performance.now();

  try {
    // `emitTokens: true` is required for `run.tokens` to receive batches —
    // without it the queue's sink is never wired and we stream nothing (the
    // response still completes, but the UI bubble would stay empty).
    const run = chat(messages, { ...options, emitTokens: true });
    for await (const batch of run.tokens) {
      if (firstTokenAt === null) {
        firstTokenAt = performance.now();
        log.info(`streamChat: first token after ${(firstTokenAt - startedAt).toFixed(0)}ms (TTFT)`);
      }
      tokenBatches += 1;
      charsOut += batch.text.length;
      onToken(batch.text);
    }
    const result = await run.response;

    // Safety net: if nothing streamed (e.g. emission disabled upstream) but the
    // model produced text, surface the final text so the answer isn't lost.
    if (charsOut === 0 && result.text.length > 0) {
      log.warn('streamChat: no token batches streamed — falling back to final text');
      onToken(result.text);
      charsOut = result.text.length;
    }

    done({
      finishReason: result.finishReason,
      batches: tokenBatches,
      charsOut,
      outputTokens: result.stats.outputTokens ?? null,
      decodeTps: result.stats.decodeTokensPerSecond ?? null,
    });
    return result;
  } catch (err) {
    log.error('streamChat: generation failed', err);
    throw err;
  }
}
