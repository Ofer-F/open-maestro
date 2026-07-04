import type { ChatMessage } from '@sipphq/sipp';
import type { BoardSlide, Lesson } from '../types/curriculum';
import { buildLessonSystemPrompt } from './tutor';

/**
 * Phase 4.5 — conversation-history budget + message assembly.
 *
 * Shared plumbing (not tutor-specific): fit the grounded system prompt + trimmed
 * history + current turn into the runtime's context window. The runtime is
 * capped at N_CTX=4096 tokens (see sippClient.ts). We reserve room for the
 * model's answer and a safety margin, then let the prompt + history + current
 * turn share what's left. Token counts are estimated from characters
 * (~4 chars/token for English + code) — a deliberate over-estimate so we trim
 * conservatively rather than overflow the KV cache.
 */
const N_CTX = 4096;
const RESERVED_OUTPUT_TOKENS = 320;
const SAFETY_MARGIN_TOKENS = 128;
const PROMPT_TOKEN_BUDGET = N_CTX - RESERVED_OUTPUT_TOKENS - SAFETY_MARGIN_TOKENS;
const CHARS_PER_TOKEN = 4;

/** Rough token estimate. Intentionally errs high so we trim before overflowing. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/** A prior chat turn, in the shape the UI keeps it. */
export interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Build the full message list for one student turn: the defensive grounded
 * system prompt (4.2 + 4.3), the most recent conversation turns that fit the
 * budget (4.5), and the current user message. Oldest turns are dropped first;
 * the system prompt and current turn are always kept.
 *
 * `systemSuffix` (optional) is appended to the grounded system prompt — used by
 * the Tutor agent (Phase 7.4) to add a per-intent directive without duplicating
 * the persona or the history-budgeting logic here.
 *
 * `slide` (optional, Presentation Mode / Phase 6) narrows the grounding to the
 * slide the student is currently looking at — additive to the full lesson.
 * `includeKnowledgeBase` (Phase 6b) folds the lesson's extra reference material
 * into the closed knowledge set — set only by the raise-a-hand chat.
 * `includePreviousLessons` folds earlier lessons in the same course into the
 * closed knowledge set so answers can span past lessons — set only by the chat.
 */
export function buildLessonMessages(
  lesson: Lesson,
  userText: string,
  history: HistoryTurn[] = [],
  isOrientation = false,
  systemSuffix = '',
  slide?: BoardSlide,
  includeKnowledgeBase = false,
  includePreviousLessons = false,
): ChatMessage[] {
  // Budget the system prompt so grounding (persona + rules + lesson) plus the
  // current turn can never overflow the context window and force the runtime to
  // silently truncate the front of the prompt. The suffix (intent/goals) and the
  // current user turn are reserved first; the grounded prompt gets what's left.
  const maxSystemTokens = PROMPT_TOKEN_BUDGET - estimateTokens(userText) - estimateTokens(systemSuffix);
  const maxBaseChars = Math.max(0, maxSystemTokens) * CHARS_PER_TOKEN;
  const base = buildLessonSystemPrompt(
    lesson,
    isOrientation,
    slide,
    includeKnowledgeBase,
    includePreviousLessons,
    maxBaseChars,
  );
  const system = systemSuffix ? `${base}\n\n${systemSuffix}` : base;

  let used = estimateTokens(system) + estimateTokens(userText);
  const kept: HistoryTurn[] = [];
  // Walk newest → oldest, keeping turns until we'd exceed the budget.
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    if (!turn.content.trim()) continue; // skip empty placeholder bubbles
    const cost = estimateTokens(turn.content);
    if (used + cost > PROMPT_TOKEN_BUDGET) break;
    used += cost;
    kept.unshift(turn);
  }

  return [
    { role: 'system', content: system },
    ...kept.map((t) => ({ role: t.role, content: t.content })),
    { role: 'user', content: userText },
  ];
}
