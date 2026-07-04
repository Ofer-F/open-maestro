import { useEffect, useRef, useState } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import { ChatTurns } from './ChatTurns';
import { ArrowUp, ChevronDown, HandIcon, MicIcon } from '../common/icons';
import type { OptionalChat } from '../../hooks/useOptionalChat';
import { pickHandGreeting } from '../../utils/handGreetings';

interface RaiseHandPanelProps {
  chat: OptionalChat;
  /** Is the hand currently raised? (Owned by the lecture screen.) */
  handRaised: boolean;
  /** Raise the hand → open the scoped Q&A with a fresh greeting. */
  onRaiseHand: () => void;
  /** Lower the hand → collapse the exchange back to a single title row. */
  onLowerHand: () => void;
}

/**
 * The "Raise a hand" affordance, built as an expander *inside* the "Maestro
 * explains" card (docs/PRESENTATION_MODE.md §7b). It has three states:
 *
 *  1. Idle — a single "Raise a hand" button.
 *  2. Raised — Maestro opens with a warm, personal greeting (a random static
 *     line), then a scoped, lesson-grounded Q&A composer. Out-of-scope questions
 *     are refused by the pipeline (never answered from general knowledge).
 *  3. Collapsed — once the hand is lowered, the whole exchange folds into one
 *     title row; the student can reopen it to reread the full conversation or
 *     raise their hand again.
 *
 * Hand state lives in the parent so slide navigation keeps working while this is
 * open. The greeting is display-only (not sent to the model).
 */
export function RaiseHandPanel({
  chat,
  handRaised,
  onRaiseHand,
  onLowerHand,
}: RaiseHandPanelProps) {
  const { turns, input, setInput, busy, stage, send, placeholder, status } = chat;
  const [greeting, setGreeting] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const wasRaised = useRef(false);

  // On each fresh raise, close any history view and pick a new greeting when
  // starting a new exchange. Re-raising an existing conversation keeps its
  // original greeting so the thread reads continuously.
  useEffect(() => {
    if (handRaised && !wasRaised.current) {
      setShowHistory(false);
      setGreeting((g) => (turns.length === 0 || g === null ? pickHandGreeting() : g));
    }
    wasRaised.current = handRaised;
  }, [handRaised, turns.length]);

  const hasConversation = turns.length > 0;

  function renderThread(readOnly: boolean) {
    return (
      <div className={`rhand__body${readOnly ? ' rhand__body--history' : ''}`}>
        {greeting && (
          <div className="chat-msg">
            <div className="chat-avatar">
              <img src={maestroIcon} alt="" width={18} height={18} />
            </div>
            <div className="chat-bubble-group">
              <div className="chat-bubble">{greeting}</div>
            </div>
          </div>
        )}
        <ChatTurns turns={turns} busy={busy} stage={stage} />
      </div>
    );
  }

  // State 2 — hand raised: greeting + scoped Q&A composer.
  if (handRaised) {
    return (
      <div className="rhand rhand--open">
        <div className="rhand__head">
          <span className="rhand__status">
            <span className="rhand__dot" /> HAND RAISED
          </span>
          <button type="button" className="rhand__lower" onClick={onLowerHand}>
            Lower hand
          </button>
        </div>

        {renderThread(false)}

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

  // State 3 — hand lowered but a conversation happened: collapse to a title row
  // the student can reopen to reread the full exchange or raise a hand again.
  if (hasConversation) {
    const firstQuestion = turns.find((t) => t.role === 'user')?.text ?? null;
    const title = firstQuestion ?? greeting ?? 'Your questions for Maestro';
    return (
      <div className="rhand rhand--collapsed">
        <button
          type="button"
          className="rhand__summary"
          onClick={() => setShowHistory((v) => !v)}
          aria-expanded={showHistory}
        >
          <span className="rhand__summary-icon">
            <HandIcon size={15} />
          </span>
          <span className="rhand__summary-title">{title}</span>
          <span
            className={`rhand__summary-chevron${showHistory ? ' rhand__summary-chevron--open' : ''}`}
          >
            <ChevronDown size={16} />
          </span>
        </button>

        {showHistory && (
          <>
            {renderThread(true)}
            <button type="button" className="rhand__raise rhand__raise--again" onClick={onRaiseHand}>
              <HandIcon size={16} /> Raise a hand again
            </button>
          </>
        )}
      </div>
    );
  }

  // State 1 — idle: a single call to action.
  return (
    <div className="rhand">
      <button type="button" className="rhand__raise" onClick={onRaiseHand}>
        <HandIcon size={16} /> Raise a hand
      </button>
      <p className="rhand__hint">Pause and ask Maestro about this lesson.</p>
    </div>
  );
}
