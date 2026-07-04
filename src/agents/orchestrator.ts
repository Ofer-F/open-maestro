import type { BoardSlide, Lesson } from '../types/curriculum';
import type { HistoryTurn } from '../prompts/messages';
import type { ChatBackend } from '../clients/chatBackend';
import { FREEMIUM_ENABLED } from '../config';
import { createLogger } from '../utils/logger';
import { isEmergingRefusal, isRefusal } from '../prompts/tutor';
import { checkAnswerCode, runDraftCode, type CodeExecutor } from '../pipeline/checks';
import { runRouter, looksComputational } from './router';
import { buildHintMessages, buildTutorMessages, SAFE_REFUSAL } from './tutor';
import { buildCriticMessages } from './critic';

/**
 * The deterministic main-thread orchestrator (BUILD_PLAN 7.7) — the plain-TS
 * controller from `docs/AGENTIC_WORKFLOW.md` that sequences one student turn:
 *
 *   Pass 1  Router (title-only)         → out_of_scope ? upsell · injection ? safe refusal
 *   Pass 2  Tutor (full lesson, intent) → stream directly (2-pass) …
 *   Pass 3  Critic (conditional)        → … or hidden draft + verified stream (3-pass)
 *
 * The model is never trusted to police itself: routing, gating, the conditional
 * Critic, and the deterministic code check all live here. Streaming + UI state
 * stay in the component via the injected handlers, so this stays framework-free.
 */

const log = createLogger('orchestrator');

/** Which hidden phase is running, for the "Thinking…/Verifying…" indicator. */
export type Stage = 'thinking' | 'verifying';

export interface OrchestratorHandlers {
  /** Set the stage indicator, or `null` to hide it (done / first token streamed). */
  onStage: (stage: Stage | null) => void;
  /** Append a chunk of the visible answer as it streams. */
  onToken: (chunk: string) => void;
  /** Replace the in-progress answer with the freemium upsell card. */
  onUpsell: () => void;
  /**
   * Fired with the hidden Tutor draft on the 3-pass path, before the Critic
   * runs. Unused by the app (the draft is never shown); the eval harness uses it
   * to measure the Critic's lift (draft quality vs. verified answer).
   */
  onDraft?: (draft: string) => void;
}

/** Hidden Tutor draft is capped short so the 3-pass stays cheap (per the spike). */
const HIDDEN_DRAFT_MAX_TOKENS = 200;
const ANSWER_MAX_TOKENS = 512;
/** A hint is one nudge — capped tight so it can't drift into a full answer. */
const HINT_MAX_TOKENS = 160;

/** Per-turn context the caller (app UI or eval harness) knows but the model can't infer. */
export interface RunTurnOptions {
  /**
   * True when this turn happens *inside* an active challenge/quiz where the
   * student is expected to answer. The app sets this from its quiz UI state; the
   * eval harness sets it from scenario metadata. When set, a help/hint request is
   * answered with a no-spoiler hint (buildHintMessages) instead of the answer.
   */
  challengeActive?: boolean;
  /**
   * Presentation Mode (Phase 6): the slide the student is looking at when they
   * raise their hand. Threaded into the grounded prompt so answers are anchored
   * to the current slide — additive to the lesson grounding, never widening it.
   */
  currentSlide?: BoardSlide;
  /**
   * Presentation Mode (Phase 6b): fold the lesson's `knowledgeBase` reference
   * material into the grounded prompt. Set only by the raise-a-hand chat so the
   * closed knowledge set is wider there than on the teaching board — never
   * relaxing the refusal, just enlarging what counts as "in the lesson."
   */
  includeKnowledgeBase?: boolean;
  /**
   * Fold earlier lessons in the same course into the grounded prompt so answers
   * can span the current lesson *and* what the student already covered. Set only
   * by the chat / raise-a-hand path (never the teaching board); like
   * `includeKnowledgeBase` it widens the closed knowledge set without relaxing
   * the refusal — anything outside the current lesson, the reference, OR those
   * prior lessons is still declined.
   */
  includePreviousLessons?: boolean;
}

/**
 * Run the full pipeline for one free-text student turn. Drives the UI purely
 * through `handlers`; resolves when the turn is fully handled. Chips and the
 * kickoff bypass this (they're known-intent, in-scope) and stream directly.
 */
export async function runTurnPipeline(
  lesson: Lesson,
  question: string,
  history: HistoryTurn[],
  handlers: OrchestratorHandlers,
  backend: ChatBackend,
  remainingOutcomes: string[] = [],
  options: RunTurnOptions = {},
  /**
   * Optional sandboxed code runner. When provided (the app injects a Pyodide
   * executor), the `needsCritic` path EXECUTES the draft's Python and hands the
   * real output to the Critic as ground truth — so a 3B never grades another
   * 3B's arithmetic. Omitted in Node evals, where verification falls back to the
   * structural checks only.
   */
  codeExecutor?: CodeExecutor,
): Promise<void> {
  // The stage indicator hides the moment the first visible token streams in.
  let firstToken = true;
  const emit = (chunk: string) => {
    if (firstToken) {
      firstToken = false;
      handlers.onStage(null);
    }
    handlers.onToken(chunk);
  };

  // Pass 1 — Router (title-only context).
  handlers.onStage('thinking');
  const verdict = await runRouter(lesson, question, backend);
  const bin = verdict?.bin ?? 'in_scope';
  const intent = verdict?.intent ?? 'general_qa';
  const routerNeedsCritic = verdict?.needsCritic ?? false;
  // Escalate to the Critic when the *question* looks computational, even if the
  // (weak, title-only) Router said it didn't — so a checkable answer is never
  // streamed unverified. See `looksComputational`.
  const forcedCritic = !routerNeedsCritic && looksComputational(question);
  const needsCritic = routerNeedsCritic || forcedCritic;
  log.info(
    `router: bin=${bin} intent=${intent} needsCritic=${needsCritic}` +
      (forcedCritic ? ' (escalated: computational question)' : ''),
  );

  // Off-syllabus routing is part of the freemium gate; when it's off we let the
  // Tutor handle the question (its grounding rules steer it back to the lesson).
  if (bin === 'out_of_scope' && FREEMIUM_ENABLED) {
    handlers.onUpsell();
    return;
  }
  // Prompt-injection is a safety refusal (not a Pro gate) — always active.
  if (bin === 'prompt_injection') {
    emit(SAFE_REFUSAL);
    handlers.onStage(null);
    return;
  }

  // Challenge integrity: inside an active challenge/quiz, a help request gets a
  // no-spoiler hint, never the answer. This overrides the normal Tutor/Critic
  // passes (which would happily explain the answer) and bypasses verification —
  // a hint has no answer to verify.
  if (options.challengeActive) {
    handlers.onStage('thinking');
    await backend.streamChat(
      buildHintMessages(lesson, question, history, false, options.currentSlide, options.includeKnowledgeBase, options.includePreviousLessons),
      (chunk) => emit(chunk),
      // temperature 0: a hint must reliably withhold the answer — no creative drift.
      { maxTokens: HINT_MAX_TOKENS, temperature: 0 },
    );
    handlers.onStage(null);
    log.info('orchestrator: challenge hint (no-spoiler) complete');
    return;
  }

  if (needsCritic) {
    // Pass 2 (hidden) — Tutor draft, non-streamed and capped so unverified text
    // never reaches the student and the extra pass stays cheap.
    handlers.onStage('thinking');
    const draftRes = await backend.complete(
      buildTutorMessages(lesson, question, history, intent, false, remainingOutcomes, options.currentSlide, options.includeKnowledgeBase, options.includePreviousLessons),
      {
        maxTokens: HIDDEN_DRAFT_MAX_TOKENS,
        temperature: 0.3,
      },
    );
    const draft = draftRes.text;
    handlers.onDraft?.(draft);

    // Pass 6 — deterministic code check on the hidden draft. A failure is fed to
    // the Critic to repair, so malformed code is caught before it's ever shown.
    const draftCode = checkAnswerCode(draft);
    if (!draftCode.ok) log.warn(`checks: draft code invalid (${draftCode.reason}) — Critic will repair`);

    // Pass 6b — EXECUTE the draft's Python (when an executor is injected) so the
    // Critic verifies against real interpreter output instead of the model's
    // mental math. Best-effort: a runtime failure yields null and we fall back
    // to the structural check + model verification.
    let executionReport: string | null = null;
    if (codeExecutor && draftCode.blocks > 0) {
      executionReport = await runDraftCode(draft, codeExecutor);
      if (executionReport) log.info(`checks: executed ${draftCode.blocks} draft code block(s) for verification`);
    }

    // Pass 3 — Critic verifies the draft against the lesson and streams the
    // corrected answer to the UI.
    handlers.onStage('verifying');
    let acc = '';
    await backend.streamChat(
      buildCriticMessages(lesson, question, draft, !draftCode.ok, options.currentSlide, options.includeKnowledgeBase, options.includePreviousLessons, executionReport),
      (chunk) => {
        acc += chunk;
        emit(chunk);
      },
      { maxTokens: ANSWER_MAX_TOKENS, temperature: 0.2 },
    );

    const finalCode = checkAnswerCode(acc);
    if (!finalCode.ok) log.warn(`checks: critic output code still invalid (${finalCode.reason})`);
    if (FREEMIUM_ENABLED && isRefusal(acc)) {
      handlers.onUpsell();
      return;
    }
    handlers.onStage(null);
    log.info('orchestrator: 3-pass complete');
    return;
  }

  // Pass 2 — Tutor streams directly (the fast 2-pass). When the freemium path is
  // on, watch for an emerging out-of-scope refusal and swap to the upsell before
  // the raw phrase renders; when it's off, just stream the answer through.
  handlers.onStage('thinking');
  let acc = '';
  let flagged = false;
  await backend.streamChat(
    buildTutorMessages(lesson, question, history, intent, false, remainingOutcomes, options.currentSlide, options.includeKnowledgeBase, options.includePreviousLessons),
    (chunk) => {
      acc += chunk;
      if (flagged) return;
      if (FREEMIUM_ENABLED && isEmergingRefusal(acc)) {
        flagged = true;
        handlers.onUpsell();
        return;
      }
      emit(chunk);
    },
    { maxTokens: ANSWER_MAX_TOKENS, temperature: 0.3 },
  );
  if (FREEMIUM_ENABLED && !flagged && isRefusal(acc)) {
    handlers.onUpsell();
    return;
  }
  handlers.onStage(null);
  log.info('orchestrator: 2-pass complete');
}
