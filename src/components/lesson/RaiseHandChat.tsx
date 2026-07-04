import { useEffect, useRef, useState } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import { ChatTurns } from './ChatTurns';
import { ArrowUp, ChevronDown, HandIcon, MicIcon } from '../common/icons';
import type { OptionalChat } from '../../hooks/useOptionalChat';
import type { ChatTurn } from '../../utils/chatHistory';

/**
 * One "raise a hand" exchange, anchored to the slide it was asked on. Sessions
 * accumulate over a lecture (like raising your hand repeatedly in a class), and
 * each renders *inline* in the "Maestro explains" transcript right where it
 * happened (docs/PRESENTATION_MODE.md §7b). `startTurn` is the offset into the
 * shared chat thread where this session's turns begin, so the flat conversation
 * can be sliced back into the discrete moments it was raised.
 */
export interface HandSession {
  id: string;
  /** Slide index the student was on when they raised their hand. */
  anchorIndex: number;
  /** A warm, static opening line (display-only; not sent to the model). */
  greeting: string;
  /** Offset into `chat.turns` where this session's turns start. */
  startTurn: number;
}

interface HandSessionCardProps {
  session: HandSession;
  /** This session's slice of the shared chat thread. */
  turns: ChatTurn[];
  /** True for the one session whose hand is currently raised (open composer). */
  active: boolean;
  chat: OptionalChat;
  onLowerHand: () => void;
}

/**
 * A single hand-raise exchange nested in the transcript. Two shapes:
 *
 *  - Active — the hand is currently raised: a warm greeting, the scoped Q&A
 *    thread, and the composer. Scrolls itself into view when opened.
 *  - Collapsed — a lowered exchange folds into one title row (its first
 *    question), reopenable to reread the full conversation.
 *
 * Out-of-scope questions are refused by the pipeline (never answered from
 * general knowledge); the greeting is display-only.
 */
export function HandSessionCard({
  session,
  turns,
  active,
  chat,
  onLowerHand,
}: HandSessionCardProps) {
  const { input, setInput, busy, stage, send, placeholder, status } = chat;
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Bring a freshly raised hand into view so its composer is reachable, even
  // when it's anchored to a slide partway up the transcript.
  useEffect(() => {
    if (active && cardRef.current) {
      cardRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  const thread = (
    <div className="rhand__body">
      {session.greeting && (
        <div className="chat-msg">
          <div className="chat-avatar">
            <img src={maestroIcon} alt="" width={18} height={18} />
          </div>
          <div className="chat-bubble-group">
            <div className="chat-bubble">{session.greeting}</div>
          </div>
        </div>
      )}
      <ChatTurns turns={turns} busy={active && busy} stage={active ? stage : null} />
    </div>
  );

  // Active — hand raised: greeting + scoped Q&A composer.
  if (active) {
    return (
      <div className="rhand rhand--inline rhand--open" ref={cardRef}>
        <div className="rhand__head">
          <span className="rhand__status">
            <span className="rhand__dot" /> HAND RAISED
          </span>
          <button type="button" className="rhand__lower" onClick={onLowerHand}>
            Lower hand
          </button>
        </div>

        {thread}

        <div className="rhand__foot">
          <div className="composer">
            <input
              className="composer__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder={status === 'ready' ? 'Ask about this lesson…' : placeholder}
              disabled={busy}
            />
            <div className="composer__row">
              {input.trim() ? (
                <button
                  type="button"
                  className="composer__submit"
                  onClick={() => void send()}
                  disabled={busy}
                  aria-label="Send message"
                >
                  <ArrowUp />
                </button>
              ) : (
                <span className="composer__mic" aria-hidden="true">
                  <MicIcon />
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Collapsed — lowered exchange folds into one reopenable title row.
  const firstQuestion = turns.find((t) => t.role === 'user')?.text ?? null;
  const title = firstQuestion ?? session.greeting ?? 'Your question for Maestro';
  return (
    <div className="rhand rhand--inline rhand--collapsed">
      <button
        type="button"
        className="rhand__summary"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="rhand__summary-icon">
          <HandIcon size={15} />
        </span>
        <span className="rhand__summary-title">{title}</span>
        <span
          className={`rhand__summary-chevron${open ? ' rhand__summary-chevron--open' : ''}`}
        >
          <ChevronDown size={16} />
        </span>
      </button>

      {open && thread}
    </div>
  );
}

interface RaiseHandButtonProps {
  /** Is a hand currently raised somewhere in the transcript? */
  handRaised: boolean;
  onRaiseHand: () => void;
  onLowerHand: () => void;
}

/**
 * The permanent "raise a hand" control docked at the bottom of the "Maestro
 * explains" card. Like the hand button in a video call it never disappears:
 * it opens a new exchange when idle, and reflects/toggles the raised state
 * while a hand is up. The exchanges themselves render inline in the transcript.
 */
export function RaiseHandButton({ handRaised, onRaiseHand, onLowerHand }: RaiseHandButtonProps) {
  return (
    <div className="rhand rhand--dock">
      <button
        type="button"
        className={`rhand__raise${handRaised ? ' rhand__raise--active' : ''}`}
        onClick={handRaised ? onLowerHand : onRaiseHand}
        aria-pressed={handRaised}
      >
        <HandIcon size={16} /> {handRaised ? 'Hand raised' : 'Raise a hand'}
      </button>
      <p className="rhand__hint">
        {handRaised
          ? 'Ask about this lesson, then lower your hand when you’re done.'
          : 'Pause and ask Maestro about this lesson.'}
      </p>
    </div>
  );
}
