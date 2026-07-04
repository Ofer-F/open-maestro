/**
 * App-level feature flags.
 *
 * `FREEMIUM_ENABLED` gates the entire Pro / freemium-upsell path: the Router's
 * `out_of_scope` → upsell routing and the
 * refusal → upsell card swaps (Phase 6 / 7). It's off while we iterate on core
 * chat quality — off-syllabus questions fall through to a normal grounded turn
 * (the Tutor declines gently and steers back to the lesson) instead of the
 * upsell card. Flip to `true` to restore the freemium gate with no other
 * changes; all the Phase 6/7 code stays intact behind this flag.
 */
export const FREEMIUM_ENABLED = false;

/**
 * Demo seeding. When on, the app marks the first Python module (PY101 · "Writing
 * your first program") complete on startup, so the roadmap opens with the
 * student mid-degree — past the intro material and onto the first content course
 * of Term 2 (Data structures & algorithms). Purely a presentation aid: it only
 * *adds* completed lessons (never removes progress) and is idempotent. Flip to
 * `false` to start from a clean slate.
 */
export const DEMO_SEED_COMPLETED = true;

/**
 * Presentation Mode lecture-screen layout (docs/PRESENTATION_MODE.md §7b).
 * - `rail` (default): board left `1fr`, right rail `340px`.
 * - `presenter`: rail on the left `320px`, board on the right.
 * - `theater`: full-width board on top, narration + actions below it.
 * Purely a layout switch — the same board, narration, and raise-a-hand chat are
 * rendered in every variant.
 */
export type LectureLayout = 'rail' | 'presenter' | 'theater';
export const LECTURE_LAYOUT: LectureLayout = 'rail';
