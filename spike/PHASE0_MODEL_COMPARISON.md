# Phase 0 — Multi-Model Comparison

Real measurements of the [Phase 0 spike](./README.md) metrics across candidate
**open** models, all as **GGUF `Q4_K_M`**, loaded fully in-browser on the
**CogentLM / Sipp** runtime (same stack the app ships).

**Measured:** 2026-07-03 · Apple GPU (`metal-3` adapter), desktop Chrome (automation) ·
harness: [`src/bench.ts`](./src/bench.ts) + [`bench.html`](./bench.html) · `n_ctx = 4096`.

> ### ⚠️ Read this before comparing the latency numbers
> The Sipp **WebGPU** compute path **traps** (`RuntimeError: unreachable`) during
> decode on this machine's Apple‑Metal setup in the automation browser — it loads
> every model fine but crashes on the first token. So **inference metrics
> (TTFT / decode / e2e) were captured on the reliable CPU (WASM SIMD) backend**,
> not the GPU. Treat them as a **relative, same-backend ranking**, not the GPU
> numbers a real demo laptop produces. For reference, the original spike measured
> Llama‑3.2‑3B on **WebGPU** at **55.4 tok/s / TTFT 1292 ms** (see [`README.md`](./README.md));
> the CPU decode below (~17 tok/s for the same model) is ~3× slower, as expected.
>
> **Load times (cold + warm) are backend-independent** — they are download +
> OPFS store + init, so those numbers are directly representative.

---

## Headline comparison

| Model | Params | File (Q4_K_M) | Cold load | Warm reload | TTFT (CPU) | Decode (CPU) | e2e (CPU) | Answer correct? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Llama-3.2-3B-Instruct (baseline) | 3B | 2019 MB | 67.2 s | 2.4 s | 4293 ms | 17.6 tok/s | 8.9 s | ✅ |
| Qwen2.5-Coder-3B-Instruct | 3B | 1930 MB | 123.1 s\* | 2.3 s | 3382 ms | 17.9 tok/s | 10.6 s | ✅ |
| gemma-2-2b-it | 2B | 1709 MB | 55.1 s | 2.7 s | 2357 ms | 21.8 tok/s | 6.3 s | ✅ |
| Qwen2.5-Coder-1.5B-Instruct | 1.5B | 986 MB | 35.4 s | 1.3 s | 1769 ms | 34.1 tok/s | 5.6 s | ✅ |
| Llama-3.2-1B-Instruct | 1B | 808 MB | 27.8 s | 1.3 s | 1465 ms | 46.7 tok/s | 4.0 s | ✅ |

\* Qwen2.5-Coder-3B's cold load was network-throttled by the HF CDN at measurement
time (~16 MB/s vs ~28–31 MB/s for the others) — its file is actually the *smallest*
of the 3B-class, so on equal bandwidth expect it to load slightly faster than the
Llama-3B baseline, not slower. See the effective-throughput column below.

---

## Detail

### Load (cold download + warm reload from OPFS)

Cold load is bandwidth-bound; the effective throughput column normalizes for it.

| Model | File MB | Cold load | Eff. MB/s | Warm reload |
| --- | --- | --- | --- | --- |
| Llama-3.2-3B-Instruct | 2019 | 67.2 s | 30.0 | 2.41 s |
| Qwen2.5-Coder-3B-Instruct | 1930 | 123.1 s | 15.7\* | 2.34 s |
| gemma-2-2b-it | 1709 | 55.1 s | 31.0 | 2.75 s |
| Qwen2.5-Coder-1.5B-Instruct | 986 | 35.4 s | 27.9 | 1.30 s |
| Llama-3.2-1B-Instruct | 808 | 27.8 s | 29.1 | 1.31 s |

**Takeaway:** warm reload from OPFS is ~1–3 s for everything (irrelevant to UX
once cached). The one number that matters for a live demo is the **cold, first-ever
download** — dominated by file size — which is why the app pre-warms the OPFS cache
before presenting and never cold-loads in front of judges.

### Inference (CPU / WASM SIMD backend, tutor prompt, 128 max tokens, temp 0.3)

Prompt: *"In Python, what does 17 // 5 evaluate to, and what does 17 % 5 give?
Explain in 2-3 sentences with a tiny code example."*

| Model | TTFT | Decode | e2e | in/out tok | finish | Output sanity |
| --- | --- | --- | --- | --- | --- | --- |
| Llama-3.2-3B-Instruct | 4293 ms | 17.6 tok/s | 8.9 s | 90 / 80 | stop | ✅ `17//5=3`, floor division |
| Qwen2.5-Coder-3B-Instruct | 3382 ms | 17.9 tok/s | 10.6 s | 70 / 128 | length | ✅ correct, hit token cap |
| gemma-2-2b-it | 2357 ms | 21.8 tok/s | 6.3 s | 66 / 85 | stop | ✅ `3` and `2`, clean markdown |
| Qwen2.5-Coder-1.5B-Instruct | 1769 ms | 34.1 tok/s | 5.6 s | 70 / 128 | length | ✅ correct, hit token cap |
| Llama-3.2-1B-Instruct | 1465 ms | 46.7 tok/s | 4.0 s | 90 / 117 | stop | ✅ correct |

All five produced the correct answer (`17 // 5 == 3`, `17 % 5 == 2`). Decode
scales inversely with parameter count as expected (1B ≈ 2.6× the 3B's tok/s).

---

## Interpretation for model choice

- **Cold-load / footprint:** smaller wins linearly — the 1B (808 MB) and 1.5B
  (986 MB) roughly halve the ~2 GB first-download of the 3B baseline.
- **Same-class swap:** **Qwen2.5-Coder-3B** matches the Llama-3.2-3B baseline on
  every runtime metric (near-identical size, decode, TTFT) — so it is a
  **zero-cost swap on performance**, and it is code-specialized, which targets the
  tutor rubric's accuracy/code-formatting gaps in [`../evals/REPORT.md`](../evals/REPORT.md).
- **Faster + lighter:** **gemma-2-2b-it** is ~20 % faster decode and ~300 MB
  smaller than the 3B, a reasonable quality/speed trade for smoother demos.
- **Speed floor / fallback:** **Llama-3.2-1B** / **Qwen2.5-Coder-1.5B** are the
  fastest and smallest — the pivot targets if the 3B is too heavy on weak demo
  hardware (exactly the Phase 0 stop-the-line fallback).

**Not measured here (needs a working WebGPU box):** real GPU decode/TTFT, and
teaching **quality** (the 13-criterion rubric). Quality is the deciding axis
between these — run the model through `npm run eval -- --full --suite=maestro`
to compare that.

---

## How to reproduce

```bash
cd spike
npm run dev                      # or: ./node_modules/.bin/vite --port 5211 --strictPort
# open /bench.html in a WebGPU desktop browser, click "Start sweep"
# (or, headless: call window.__startBench() and poll window.__benchState)
```

The model list lives in [`src/bench.ts`](./src/bench.ts) (`MODELS`). Flip
`const BACKEND` to `'webgpu'` on a machine whose WebGPU path is stable to get
GPU numbers. Results are exposed live on `window.__benchState`.
