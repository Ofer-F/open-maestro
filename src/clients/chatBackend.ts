import type { ChatMessage, ChatOptions } from '@sipphq/sipp';

/**
 * The chat capability the agentic pipeline needs, expressed as a tiny injectable
 * interface rather than a hard import of `sippClient`.
 *
 * Why: the orchestrator/router only ever need "complete this" and "stream this".
 * Depending on that surface (instead of the concrete Sipp singleton) lets the
 * eval harness drive the *real* Router → Tutor → Critic pipeline headlessly in
 * Node against any OpenAI-compatible endpoint (Ollama, GPT-4o), while the app
 * keeps using `sippBackend` (the in-browser 3B) with zero behavioural change.
 *
 * This module intentionally imports **only types**, so pulling it (and the
 * agent modules that depend on it) into the Node eval harness never drags in the
 * browser `sippClient`/WebGPU runtime. The concrete `sippBackend` lives in its
 * own module (`sippBackend.ts`) that only the app imports.
 *
 * The return type is narrowed to `{ text }` — the only field the pipeline reads
 * — so a backend can be implemented without fabricating Sipp's full
 * `GenerationResult`; `sippBackend` still returns the richer object.
 */
export interface ChatBackend {
  complete(messages: ChatMessage[], options?: ChatOptions): Promise<{ text: string }>;
  streamChat(
    messages: ChatMessage[],
    onToken: (chunk: string) => void,
    options?: ChatOptions,
  ): Promise<{ text: string }>;
}
