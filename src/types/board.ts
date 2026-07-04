import type { ChatTurn } from '../utils/chatHistory';

/**
 * Board artifact model (docs/LESSON_BOARD.md §0/§6). The board is the primary
 * teaching surface: each tutor teaching turn is rendered as a durable artifact
 * rather than an ephemeral chat bubble. We reuse the existing `ChatTurn` shape as
 * the teaching thread and classify each turn into a board artifact kind for
 * styling — no separate per-message model call (§14.4).
 */
export type BoardArtifactKind = 'note' | 'code' | 'quiz' | 'upsell';

/** Detects fenced/`Output:`/REPL code so code-heavy turns get the `code` treatment. */
const CODE_RE = /```|(^|\n)\s*(print\(|>>>|Output:)/;

/** Classify a completed assistant turn into the artifact kind the board renders. */
export function artifactKind(turn: ChatTurn): BoardArtifactKind {
  if (turn.upsell) return 'upsell';
  if (turn.quiz) return 'quiz';
  if (CODE_RE.test(turn.text)) return 'code';
  return 'note';
}
