import { SippClient } from '@sipphq/sipp';

// ---------------------------------------------------------------------------
// Phase 0 multi-model sweep
//
// Loads each candidate GGUF (Q4_K_M) in turn on the same Sipp WebGPU runtime,
// measures the Phase 0 metrics (cold load, warm reload, TTFT, decode tok/s,
// end-to-end, output tokens), frees the model, and moves to the next one.
//
// Driven headlessly: call window.__startBench() and poll window.__benchState.
// ---------------------------------------------------------------------------

interface ModelSpec {
  name: string;
  params: string;
  url: string;
}

interface Row {
  name: string;
  params: string;
  fileMB: number | null;
  coldLoadS: number | null;
  warmLoadS: number | null;
  ttftMs: number | null;
  decodeTps: number | null;
  e2eS: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  finishReason: string | null;
  sample: string | null;
  error: string | null;
}

interface ModelLoadProgress {
  phase: 'metadata' | 'download' | 'split' | 'store' | 'load';
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
  assetName?: string;
}

const MODELS: ModelSpec[] = [
  {
    name: 'Llama-3.2-3B-Instruct',
    params: '3B',
    url: 'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
  },
  {
    name: 'Qwen2.5-Coder-3B-Instruct',
    params: '3B',
    url: 'https://huggingface.co/bartowski/Qwen2.5-Coder-3B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-3B-Instruct-Q4_K_M.gguf',
  },
  {
    name: 'gemma-2-2b-it',
    params: '2B',
    url: 'https://huggingface.co/bartowski/gemma-2-2b-it-GGUF/resolve/main/gemma-2-2b-it-Q4_K_M.gguf',
  },
  {
    name: 'Qwen2.5-Coder-1.5B-Instruct',
    params: '1.5B',
    url: 'https://huggingface.co/bartowski/Qwen2.5-Coder-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-1.5B-Instruct-Q4_K_M.gguf',
  },
  {
    name: 'Llama-3.2-1B-Instruct',
    params: '1B',
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
  },
];

// The llama.cpp WebGPU backend traps ('unreachable') during decode on this
// machine's Apple Metal path in the automation browser, so inference metrics
// are measured on the reliable CPU (WASM SIMD) backend. Cold/warm load times
// are backend-independent (download + OPFS store + init).
const BACKEND: 'auto' | 'cpu' | 'webgpu' = 'cpu';

const SYSTEM =
  'You are a precise, supportive academic tutor. Answer concisely and only with correct information.';
const PROMPT =
  'In Python, what does 17 // 5 evaluate to, and what does 17 % 5 give? Explain in 2-3 sentences with a tiny code example.';
const MAX_TOKENS = 128;

interface BenchState {
  status: 'idle' | 'running' | 'done' | 'error';
  phase: string;
  currentIndex: number;
  currentModel: string | null;
  progress: string;
  results: Row[];
  startedAt: number | null;
  finishedAt: number | null;
}

const state: BenchState = {
  status: 'idle',
  phase: 'idle',
  currentIndex: -1,
  currentModel: null,
  progress: '',
  results: [],
  startedAt: null,
  finishedAt: null,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).__benchState = state;

const logEl = document.getElementById('log');
function log(msg: string) {
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  // eslint-disable-next-line no-console
  console.log(line);
  if (logEl) {
    logEl.textContent += line + '\n';
    logEl.scrollTop = logEl.scrollHeight;
  }
}

function render() {
  const out = document.getElementById('results');
  if (out) out.textContent = JSON.stringify(state, null, 2);
}

async function loadTimed(
  client: SippClient,
  spec: ModelSpec,
  phaseLabel: string,
): Promise<number> {
  const t0 = performance.now();
  await client.add('bench', {
    kind: 'local',
    source: spec.url,
    options: {
      observability: 'runtime',
      backend: BACKEND,
      runtime: { context: { n_ctx: 4096 } },
      onProgress: (p: ModelLoadProgress) => {
        const pct = p.percent ?? (p.totalBytes ? (p.loadedBytes / p.totalBytes) * 100 : null);
        const mb = (p.loadedBytes / 1e6).toFixed(0);
        const totalMb = p.totalBytes ? (p.totalBytes / 1e6).toFixed(0) : '?';
        state.progress = `${phaseLabel}: ${p.phase} ${mb}/${totalMb} MB${
          pct != null ? ` (${pct.toFixed(0)}%)` : ''
        }`;
        render();
      },
    },
  });
  return (performance.now() - t0) / 1000;
}

async function runInference(client: SippClient): Promise<{
  ttftMs: number | null;
  decodeTps: number | null;
  e2eS: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  finishReason: string;
  text: string;
}> {
  const tStart = performance.now();
  let firstAt: number | null = null;
  const run = client.chat(
    [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: PROMPT },
    ],
    { maxTokens: MAX_TOKENS, emitTokens: true, temperature: 0.3 },
  );
  for await (const _batch of run.tokens) {
    if (firstAt === null) firstAt = performance.now();
  }
  const result = await run.response;
  const s = result.stats;
  return {
    ttftMs: s.ttftMs ?? (firstAt ? firstAt - tStart : null),
    decodeTps: s.decodeTokensPerSecond ?? null,
    e2eS: (s.e2eMs ?? performance.now() - tStart) / 1000,
    inputTokens: s.inputTokens ?? null,
    outputTokens: s.outputTokens ?? null,
    finishReason: result.finishReason,
    text: result.text,
  };
}

async function benchOne(spec: ModelSpec, index: number): Promise<Row> {
  const row: Row = {
    name: spec.name,
    params: spec.params,
    fileMB: null,
    coldLoadS: null,
    warmLoadS: null,
    ttftMs: null,
    decodeTps: null,
    e2eS: null,
    inputTokens: null,
    outputTokens: null,
    finishReason: null,
    sample: null,
    error: null,
  };

  state.currentIndex = index;
  state.currentModel = spec.name;

  // --- Cold load (fresh client, first-ever download for this URL) ----------
  let client = new SippClient();
  try {
    state.phase = `cold-loading ${spec.name}`;
    log(`▶ ${spec.name}: cold load…`);
    row.coldLoadS = await loadTimed(client, spec, 'cold');
    const info = client.currentLocal();
    row.fileMB = info?.bytes != null ? Math.round(info.bytes / 1e6) : null;
    log(`  cold load ${row.coldLoadS.toFixed(1)}s (${row.fileMB ?? '?'} MB)`);

    // --- Inference -----------------------------------------------------------
    state.phase = `inferring ${spec.name}`;
    log(`  running inference…`);
    const inf = await runInference(client);
    row.ttftMs = inf.ttftMs;
    row.decodeTps = inf.decodeTps;
    row.e2eS = inf.e2eS;
    row.inputTokens = inf.inputTokens;
    row.outputTokens = inf.outputTokens;
    row.finishReason = inf.finishReason;
    row.sample = inf.text.replace(/\s+/g, ' ').trim().slice(0, 200);
    log(
      `  ttft=${row.ttftMs?.toFixed(0)}ms decode=${row.decodeTps?.toFixed(1)}tok/s ` +
        `e2e=${row.e2eS?.toFixed(1)}s out=${row.outputTokens}tok`,
    );
  } catch (err) {
    row.error = String(err);
    log(`  ✖ error: ${row.error}`);
  } finally {
    try {
      await client.close();
    } catch {
      /* ignore */
    }
  }

  // --- Warm reload (new client, model now cached in OPFS) ------------------
  if (!row.error) {
    const warmClient = new SippClient();
    try {
      state.phase = `warm-reloading ${spec.name}`;
      log(`  warm reload…`);
      row.warmLoadS = await loadTimed(warmClient, spec, 'warm');
      log(`  warm load ${row.warmLoadS.toFixed(1)}s`);
    } catch (err) {
      log(`  warm reload failed (non-fatal): ${String(err)}`);
    } finally {
      try {
        await warmClient.close();
      } catch {
        /* ignore */
      }
    }
    client = warmClient;
  }

  return row;
}

async function startBench(): Promise<void> {
  if (state.status === 'running') {
    log('bench already running');
    return;
  }
  state.status = 'running';
  state.startedAt = Date.now();
  state.results = [];
  render();
  log(`Starting Phase 0 sweep over ${MODELS.length} models.`);

  for (let i = 0; i < MODELS.length; i++) {
    const row = await benchOne(MODELS[i], i);
    state.results.push(row);
    render();
  }

  state.status = 'done';
  state.phase = 'done';
  state.currentModel = null;
  state.finishedAt = Date.now();
  render();
  log(`✅ Sweep complete. ${state.results.length} models measured.`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).__startBench = () => void startBench();

render();
log('Bench harness ready. Call __startBench() to begin (first pass downloads ~7.4GB total).');
