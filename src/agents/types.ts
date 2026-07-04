/**
 * Shared types for the agentic pipeline (BUILD_PLAN Phase 7 /
 * `docs/AGENTIC_WORKFLOW.md`). One local 3B model plays three roles through
 * different prompts, sequenced by a deterministic orchestrator.
 */

/** Router scope classification for a student message. */
export type ScopeBin = 'in_scope' | 'out_of_scope' | 'prompt_injection';

/**
 * What the student is trying to do — maps chips (Phase 5) and free-text alike to
 * a Tutor specialization. `general_qa` is the catch-all in-scope intent.
 */
export type Intent = 'explain' | 'quiz' | 'code_breakdown' | 'general_qa';

/** The Router's structured verdict (grammar-constrained JSON). */
export interface RouterVerdict {
  bin: ScopeBin;
  intent: Intent;
  /** True when a correct answer needs facts/math/code worth a Critic pass (7.5). */
  needsCritic: boolean;
}
