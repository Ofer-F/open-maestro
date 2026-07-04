# Phase 0 Spike — Llama-3.2-3B on CogentLM / Sipp

A throwaway, single-page app that validates the riskiest assumption in [`../docs/BUILD_PLAN.md`](../docs/BUILD_PLAN.md): that **`Llama-3.2-3B-Instruct` (GGUF `Q4_K_M`) loads and streams acceptably in-browser via Sipp's WebGPU runtime.**

This is *not* the product — it exists only to produce a go/no-go decision and three latency numbers.

## Run it

```bash
cd spike
npm install
npm run dev
```

Then open the printed URL (e.g. `http://localhost:5173`) in a **recent desktop Chrome or Edge** (WebGPU required; mobile is not yet supported by Sipp).

> The first model load downloads ~2 GB. Subsequent loads are served from the OPFS cache and are far faster.

## What it does (maps to Phase 0 steps)

- **0.1 WebGPU check** — reports whether `navigator.gpu` + an adapter are available, with adapter details.
- **0.2 Load model** — constructs a `SippClient`, registers a `local` GGUF endpoint, and shows a live download/load progress bar. The model URL is editable.
- **0.3 Run inference** — issues a `client.chat()` call and streams tokens into the page.
- **0.4 Metrics** — displays cold-load time, time-to-first-token, decode tokens/sec, end-to-end time, and output token count (from Sipp's `result.stats`, with wall-clock fallback).

## Pass / fail criteria

✅ **Pass:** model loads without an out-of-memory crash, output is coherent, TTFT is ~≤2s and streaming feels smooth. → proceed to Phase 1.

❌ **Fail:** OOM, no coherent output, or unacceptable latency. → reconsider model size (e.g. a 1–1.5B GGUF) or lean on the cloud-provider fallback before building further.

## Notes / gotchas this spike encodes

- **Cross-origin isolation:** `vite.config.ts` sets `COOP: same-origin` + `COEP: credentialless`. This enables `SharedArrayBuffer` (Sipp's threaded WASM) while still allowing the cross-origin model download from Hugging Face.
- **Model gating:** the default URL points at a public (non-gated) community GGUF mirror. If a URL 401/403s, swap it for another mirror, or download the `.gguf` and serve it locally from `public/models/…` and point the field at `/models/<file>.gguf`.
- **Vite + Sipp:** `@sipphq/sipp` is excluded from esbuild pre-bundling so its worker/WASM asset URLs resolve correctly.

## Results

Measured on the demo machine (recent desktop Chrome, WebGPU), `Llama-3.2-3B-Instruct` GGUF `Q4_K_M`:

| Metric | Value (cold) | Value (warm) |
| --- | --- | --- |
| Load (s) | 111.3 (one-time ~2GB download) | _TBD — reload page + Load again_ |
| TTFT (ms) | 1292 | |
| Decode tok/s | 55.4 | |
| End-to-end (s) | 2.1 (44 output tokens) | |
| **Verdict** | ✅ **PASS — demo-acceptable** | |

**Takeaways:** Decode (55 tok/s) and TTFT (~1.3s) are well within demo bounds; streaming feels instant. The only thing to manage is the **111s first-load download** — pre-warm the OPFS cache before presenting (see `BUILD_PLAN.md` step 9.4) and never cold-load in front of judges.

## 3-Pass Agentic Workflow (Router → Tutor → Critic)

This spike also probes the latency of chaining three `chat()` calls on the one local 3B model — the agentic design in [`../docs/AGENTIC_WORKFLOW.md`](../docs/AGENTIC_WORKFLOW.md). Use the **"3-Pass Agentic Workflow"** card: set a lesson title + content + question, then **Run 3-pass** (or **Try out-of-scope question**). The **Force Critic** checkbox forces the conditional Critic pass on so you can measure the full 3-pass.

Measured (warm OPFS, recent desktop Chrome, WebGPU):

| Path | Router | Tutor | Critic | First visible token | Total | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Out-of-scope (heuristic gate) | skipped | — | — | ~0 ms | instant | ✅ |
| In-scope, no Critic (2-pass) | 1305 ms | 5035 ms (streamed) | skipped | ~3.0 s | 6.4 s | ✅ |
| In-scope, +Critic (3-pass) | 1395 ms | 3371 ms (hidden) | 3339 ms (streamed) | ~7.1 s | 8.1 s | ⚠️ marginal |

**Takeaways:** feeding the Router only the lesson **title** (not the body) halved its latency (~2.7s → ~1.3s); a free **keyword-overlap heuristic** gates obvious out-of-scope questions instantly (no inference); and the Critic **edits rather than rubber-stamps** (observed Δ ≈ -32 chars on a grounded question). The full 3-pass (~7s to first token) is the cost of two back-to-back generations, so the **Critic must stay strictly conditional** — never always-on.
