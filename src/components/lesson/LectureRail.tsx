import { useEffect, useRef, useState } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import type { BoardSlide } from '../../types/curriculum';
import { ChevronRight, FileTextIcon, MaestroGlyph, PhoneIcon } from '../common/icons';
import { FREEMIUM_ENABLED } from '../../config';
import type { OptionalChat } from '../../hooks/useOptionalChat';
import type { ChatTurn } from '../../utils/chatHistory';
import { HandSessionCard, RaiseHandButton, type HandSession } from './RaiseHandChat';

/** A cloud-reliant Pro feature surfaced in the lecture rail upsell. */
export type ProFeature = 'practice' | 'summary';

/**
 * One slide's worth of Maestro narration in the running "Maestro explains" chat.
 * Entries accumulate in the order slides are first reached, so the transcript
 * reads top-to-bottom like an ongoing lecture the student can scroll back through.
 */
export interface NarrationEntry {
  /** Slide index in the deck — used for the "jump to this slide" affordance. */
  index: number;
  slide: BoardSlide;
}

interface LectureRailProps {
  /** The accumulated narration transcript (oldest → newest). */
  entries: NarrationEntry[];
  /** Deck index the student is currently on (highlights/hides its jump button). */
  currentIndex: number;
  /** Navigate the board to a given slide index. */
  onJumpToSlide: (index: number) => void;
  /** Every hand-raise exchange this lecture, oldest → newest. */
  sessions: HandSession[];
  handRaised: boolean;
  onRaiseHand: () => void;
  onLowerHand: () => void;
  chat: OptionalChat;
  isPro: boolean;
  onTryPro: (feature: ProFeature) => void;
  onOpenProFeature: (feature: ProFeature) => void;
}

/**
 * Split one authored narration string into up to two speech bubbles, so the
 * "Maestro explains" card reads like the teacher saying a couple of lines rather
 * than one block (docs/PRESENTATION_MODE.md §7b). First sentence leads; the rest
 * follow. `useStreamedBubbles` then types these out so they read as live speech.
 */
function toBubbles(narration: string): string[] {
  const sentences = narration.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (!sentences || sentences.length < 2) return [narration.trim()];
  const first = sentences[0].trim();
  const rest = sentences.slice(1).join('').trim();
  return rest ? [first, rest] : [first];
}

/**
 * Type the "Maestro explains" bubbles out word-by-word so the prepared notes
 * read as if Maestro is generating them live. Bubbles reveal sequentially; the
 * one currently being written shows a blinking caret. Resets whenever the slide
 * changes (`resetKey`) so navigation re-triggers the "being written" effect.
 */
function useStreamedBubbles(bubbles: string[], resetKey: string | undefined) {
  // `count` = bubbles fully written; `partial` = text of the bubble in flight.
  const [count, setCount] = useState(0);
  const [partial, setPartial] = useState('');
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    setCount(0);
    setPartial('');
    if (bubbles.length === 0) {
      setTyping(false);
      return;
    }
    setTyping(true);

    let bi = 0;
    let tokens = bubbles[0].match(/\s*\S+/g) ?? [bubbles[0]];
    let ti = 0;
    let acc = '';

    const step = () => {
      acc += tokens[ti++];
      setPartial(acc);
      if (ti < tokens.length) {
        timer.current = setTimeout(step, 24 + Math.random() * 32);
        return;
      }
      // Bubble finished: commit it, then move to the next after a beat.
      bi += 1;
      setCount(bi);
      setPartial('');
      if (bi < bubbles.length) {
        tokens = bubbles[bi].match(/\s*\S+/g) ?? [bubbles[bi]];
        ti = 0;
        acc = '';
        timer.current = setTimeout(step, 260);
      } else {
        setTyping(false);
      }
    };
    timer.current = setTimeout(step, 180);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  return { count, partial, typing };
}

/**
 * Presentation Mode right rail (docs/PRESENTATION_MODE.md §7b). Top → bottom:
 * the "Maestro explains" narration card and the Maestro Pro card. Raising a hand
 * is a permanent, always-available control docked at the bottom of the narration
 * card (`RaiseHandButton`, like the hand button in a video call). Each exchange
 * (`HandSessionCard`) renders *inline* in the scrollable transcript, nested right
 * after the slide it was asked on, so the lecture reads chronologically: prepared
 * notes interleaved with the questions the student paused to ask.
 */
export function LectureRail({
  entries,
  currentIndex,
  onJumpToSlide,
  sessions,
  handRaised,
  onRaiseHand,
  onLowerHand,
  chat,
  isPro,
  onTryPro,
  onOpenProFeature,
}: LectureRailProps) {
  // Only the most recently reached slide "types" itself out; earlier entries in
  // the transcript are already-said history and render in full immediately.
  const lastEntry = entries[entries.length - 1];
  const lastBubbles = lastEntry ? toBubbles(lastEntry.slide.narration) : [];
  const { count, partial, typing } = useStreamedBubbles(lastBubbles, lastEntry?.slide.id);

  // Keep the newest narration in view as it streams / as slides are added.
  const logRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length, count, partial, typing]);

  // Slice the single flat chat thread back into its discrete hand-raise
  // exchanges. The active exchange is the newest one while the hand is raised;
  // each carries its own turns so it can render inline at its anchor slide.
  const activeId = handRaised ? sessions[sessions.length - 1]?.id : undefined;
  const enrichedSessions = sessions.map((session, i) => {
    const end = sessions[i + 1]?.startTurn ?? chat.turns.length;
    const turns: ChatTurn[] = chat.turns.slice(session.startTurn, end);
    return { session, turns, active: session.id === activeId };
  });
  const entryIndices = new Set(entries.map((e) => e.index));
  // Exchanges raised somewhere not shown in the transcript (e.g. on the quiz
  // step) fall through to the bottom of the log so they're never lost.
  const orphanSessions = enrichedSessions.filter(
    (s) => !entryIndices.has(s.session.anchorIndex),
  );

  function clickProRow(feature: ProFeature) {
    if (isPro) onOpenProFeature(feature);
    else onTryPro(feature);
  }

  return (
    <aside className="lecture-rail">
      {/* The narration transcript and the raise-a-hand exchange share one card:
          the student can scroll back through what Maestro said while they ask. */}
      <div className="explain-card">
        <div className="explain-card__head">
          <span className="explain-card__crest">
            <MaestroGlyph size={20} />
          </span>
          <span className="explain-card__meta">
            <span className="explain-card__title">Maestro explains</span>
            <span className="explain-card__sub">Slide {currentIndex + 1} &middot; lesson transcript</span>
          </span>
        </div>

        <div ref={logRef} className="explain-log">
          {entries.map((entry, gi) => {
            const isLast = gi === entries.length - 1;
            const groupBubbles = isLast ? lastBubbles : toBubbles(entry.slide.narration);
            const isCurrent = entry.index === currentIndex;
            return (
              <div className="explain-group" key={entry.slide.id}>
                <div className="explain-group__label">
                  Slide {entry.index + 1}
                  {entry.slide.title ? ` · ${entry.slide.title}` : ''}
                </div>
                <div className="explain-card__bubbles">
                  {groupBubbles.map((b, i) => {
                    // Streaming reveal only for the newest slide's bubbles.
                    if (isLast) {
                      if (i < count) {
                        return (
                          <p className="explain-bubble" key={i}>
                            {b}
                          </p>
                        );
                      }
                      if (i === count && typing) {
                        return (
                          <p className="explain-bubble" key={i}>
                            {partial}
                            <span className="narration__cursor" aria-hidden="true" />
                          </p>
                        );
                      }
                      return null;
                    }
                    return (
                      <p className="explain-bubble" key={i}>
                        {b}
                      </p>
                    );
                  })}
                </div>
                {isCurrent ? (
                  <span className="explain-group__here">You&rsquo;re on this slide</span>
                ) : (
                  <button
                    type="button"
                    className="explain-group__jump"
                    onClick={() => onJumpToSlide(entry.index)}
                  >
                    Jump to this slide
                  </button>
                )}

                {/* Hands raised on this slide, nested right where they happened. */}
                {enrichedSessions
                  .filter((s) => s.session.anchorIndex === entry.index)
                  .map(({ session, turns, active }) => (
                    <HandSessionCard
                      key={session.id}
                      session={session}
                      turns={turns}
                      active={active}
                      chat={chat}
                      onLowerHand={onLowerHand}
                    />
                  ))}
              </div>
            );
          })}

          {orphanSessions.map(({ session, turns, active }) => (
            <HandSessionCard
              key={session.id}
              session={session}
              turns={turns}
              active={active}
              chat={chat}
              onLowerHand={onLowerHand}
            />
          ))}
        </div>

        <RaiseHandButton
          handRaised={handRaised}
          onRaiseHand={onRaiseHand}
          onLowerHand={onLowerHand}
        />
      </div>

      <div className="pro-card">
        <span className="pro-card__badge">
          <img src={maestroIcon} alt="" width={13} height={13} /> MAESTRO PRO
        </span>
        <h3 className="pro-card__title">Get more from every lesson</h3>

        <button type="button" className="pro-feature" onClick={() => clickProRow('practice')}>
          <span className="pro-feature__icon">
            <PhoneIcon size={16} />
          </span>
          <span className="pro-feature__body">
            <span className="pro-feature__name">Practice on mobile</span>
            <span className="pro-feature__sub">6 quick drills from this lesson</span>
          </span>
          <ChevronRight size={16} />
        </button>

        <button type="button" className="pro-feature" onClick={() => clickProRow('summary')}>
          <span className="pro-feature__icon">
            <FileTextIcon size={16} />
          </span>
          <span className="pro-feature__body">
            <span className="pro-feature__name">Personal summary</span>
            <span className="pro-feature__sub">What clicked, what to review next</span>
          </span>
          <ChevronRight size={16} />
        </button>

        {FREEMIUM_ENABLED && !isPro && (
          <div className="pro-card__cta">
            <button type="button" className="pro-card__try" onClick={() => onTryPro('practice')}>
              Try Pro free
            </button>
            <span className="pro-card__fine">7 days free &middot; cancel anytime</span>
          </div>
        )}
      </div>
    </aside>
  );
}
