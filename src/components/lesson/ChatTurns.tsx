import maestroIcon from '../../assets/maestro-icon.png';
import { Markdown } from '../common/Markdown';
import { QuizCard } from './QuizCard';
import { UpsellCard } from './UpsellCard';
import type { Stage } from '../../agents/orchestrator';
import { artifactKind } from '../../types/board';
import type { ChatTurn } from '../../utils/chatHistory';

interface ChatTurnsProps {
  turns: ChatTurn[];
  busy: boolean;
  stage: Stage | null;
  /** `board` tags assistant turns with their artifact kind (LESSON_BOARD §0). */
  variant?: 'chat' | 'board';
}

/**
 * Split one assistant turn into several chat bubbles so a reply reads like a
 * person texting (a few short bubbles) rather than one wall of text
 * (LESSON_BOARD §14.3). Fenced code blocks are kept whole as their own bubble;
 * prose is split on blank lines. An *unclosed* fence (mid-stream) is also kept
 * whole so we never split a code block that is still being written.
 */
function splitIntoBubbles(text: string): string[] {
  if (!text.trim()) return [];
  const segments: string[] = [];
  let prose = '';
  const flushProse = () => {
    for (const para of prose.split(/\n{2,}/)) {
      const t = para.trim();
      if (t) segments.push(t);
    }
    prose = '';
  };

  let inFence = false;
  let fence: string[] = [];
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      if (!inFence) {
        flushProse();
        inFence = true;
        fence = [line];
      } else {
        fence.push(line);
        segments.push(fence.join('\n').trim());
        inFence = false;
        fence = [];
      }
    } else if (inFence) {
      fence.push(line);
    } else {
      prose += line + '\n';
    }
  }
  if (inFence && fence.length) segments.push(fence.join('\n'));
  flushProse();
  return segments.length ? segments : [text.trim()];
}

/**
 * A user turn reads "You · just now" only while it's still waiting on a reply
 * — i.e. the very next turn is an assistant placeholder that hasn't started
 * streaming yet. Once real content (or a quiz/upsell) lands, it's no longer
 * the freshest thing in the thread and the meta line drops away.
 */
function isAwaitingReply(turns: ChatTurn[], i: number): boolean {
  const next = turns[i + 1];
  return !next || (next.role === 'assistant' && !next.text && !next.quiz && !next.upsell);
}

/**
 * Renders a tutor thread: user bubbles, assistant bubbles (Markdown / quiz /
 * upsell), and the live streaming cursor / "Thinking…" stage on the trailing
 * turn. Shared by the board teaching thread and the optional chat panel.
 */
export function ChatTurns({ turns, busy, stage, variant = 'chat' }: ChatTurnsProps) {
  return (
    <>
      {turns.map((m, i) =>
        m.role === 'user' ? (
          <div className="chat-msg is-user" key={i}>
            <div className="chat-bubble-group chat-bubble-group--user">
              {(m.text ? splitIntoBubbles(m.text) : ['']).map((seg, j) =>
                seg.trimStart().startsWith('```') ? (
                  // Code the learner submits renders in a code box, matching the
                  // way Maestro's fenced code is shown.
                  <div className="chat-bubble chat-bubble--user-code" key={j}>
                    <Markdown content={seg} />
                  </div>
                ) : (
                  <div className="chat-bubble--user" key={j}>
                    {seg}
                  </div>
                ),
              )}
              {isAwaitingReply(turns, i) && <span className="chat-meta">You · just now</span>}
            </div>
          </div>
        ) : (
          <div className="chat-msg" key={i}>
            <div className="chat-avatar">
              <img src={maestroIcon} alt="" width={18} height={18} />
            </div>
            <div className="chat-bubble-group">
              {(() => {
                const bubbleClass = `chat-bubble${variant === 'board' ? ` board-artifact board-artifact--${artifactKind(m)}` : ''}`;
                const streaming = busy && i === turns.length - 1;
                if (m.upsell) return <UpsellCard />;
                if (m.quiz)
                  return (
                    <div className={bubbleClass}>
                      <QuizCard quiz={m.quiz} />
                    </div>
                  );
                // Split a finished/streaming reply into several bubbles; keep the
                // streaming cursor / stage indicator on the last bubble only.
                const bubbles = m.text ? splitIntoBubbles(m.text) : [''];
                return bubbles.map((seg, j) => {
                  const isLast = j === bubbles.length - 1;
                  return (
                    <div className={bubbleClass} key={j}>
                      <Markdown content={seg} />
                      {streaming &&
                        isLast &&
                        (m.text === '' && stage ? (
                          <span className="chat-stage">
                            {stage === 'verifying' ? 'Verifying' : 'Thinking'}
                            <span className="chat-stage__dots" aria-hidden="true" />
                          </span>
                        ) : m.text === '' ? (
                          <span className="chat-typing-dots" aria-label="Maestro is typing">
                            <span className="chat-typing-dots__dot" />
                            <span className="chat-typing-dots__dot" />
                            <span className="chat-typing-dots__dot" />
                          </span>
                        ) : (
                          <span className="chat-cursor" />
                        ))}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        ),
      )}
    </>
  );
}
