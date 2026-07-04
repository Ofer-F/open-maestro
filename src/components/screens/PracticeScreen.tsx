import { useMemo, useState } from 'react';
import type { DrillItem, PracticeDrill } from '../../utils/practiceDrill';
import { CheckIcon, PhoneIcon } from '../common/icons';

interface PracticeScreenProps {
  drill: PracticeDrill;
  /** Clears the practice hash and returns to the app (used on the same device). */
  onExit: () => void;
}

// Every game kind is played the same way — pick one option, learn if it's right
// — so each item is normalized to this shape and the runner stays uniform.
interface ItemView {
  eyebrow: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  /** Render options in monospace (code outputs). */
  mono: boolean;
}

function toView(item: DrillItem): ItemView {
  switch (item.kind) {
    case 'mcq':
      return {
        eyebrow: 'Multiple choice',
        prompt: item.question,
        options: item.options,
        correctIndex: item.answerIndex,
        mono: false,
      };
    case 'output':
      return {
        eyebrow: 'Guess the output',
        prompt: item.question,
        options: item.options,
        correctIndex: item.answerIndex,
        mono: true,
      };
    case 'truefalse':
      return {
        eyebrow: 'True or false',
        prompt: item.statement,
        options: ['True', 'False'],
        correctIndex: item.answer ? 0 : 1,
        mono: false,
      };
  }
}

/**
 * The mobile-first drill a phone lands on after scanning the "Practice on
 * mobile" QR. Everything it needs is in the URL payload, so it renders with no
 * model, no network, and no account — one game at a time, tap to answer, with a
 * score at the end.
 */
export function PracticeScreen({ drill, onExit }: PracticeScreenProps) {
  const items = drill.items;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const view = useMemo(() => toView(items[index]), [items, index]);
  const answered = selected !== null;
  const isLast = index === items.length - 1;

  const scoreLabel = useMemo(() => {
    const pct = items.length ? correctCount / items.length : 0;
    if (pct === 1) return 'Perfect — you owned this lesson.';
    if (pct >= 0.5) return 'Nice work — a couple to revisit.';
    return 'Good start — give the lesson another pass.';
  }, [correctCount, items.length]);

  function pick(i: number) {
    if (answered) return;
    setSelected(i);
    if (i === view.correctIndex) setCorrectCount((c) => c + 1);
  }

  function next() {
    if (isLast) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  }

  return (
    <div className="practice">
      <div className="practice__card">
        <header className="practice__head">
          <span className="practice__brand">
            <PhoneIcon size={15} /> Maestro Practice
          </span>
          <span className="practice__lesson">{drill.title}</span>
        </header>

        {finished ? (
          <div className="practice__result">
            <span className="practice__score-check">
              <CheckIcon size={26} />
            </span>
            <p className="practice__score">
              {correctCount} / {items.length}
            </p>
            <p className="practice__score-label">{scoreLabel}</p>
            <button type="button" className="practice__cta" onClick={restart}>
              Practice again
            </button>
            <button type="button" className="practice__ghost" onClick={onExit}>
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="practice__progress">
              <div className="practice__progress-bar">
                <span
                  style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }}
                />
              </div>
              <span className="practice__progress-text">
                Question {index + 1} of {items.length}
              </span>
            </div>

            <span className="practice__eyebrow">{view.eyebrow}</span>
            <p className="practice__q">{view.prompt}</p>
            <div
              className={`practice__options${view.options.length === 2 && !view.mono ? ' is-binary' : ''}`}
            >
              {view.options.map((option, i) => {
                let state = '';
                if (answered) {
                  if (i === view.correctIndex) state = ' is-correct';
                  else if (i === selected) state = ' is-wrong';
                }
                return (
                  <button
                    key={i}
                    type="button"
                    className={`practice__option${view.mono ? ' is-mono' : ''}${state}`}
                    onClick={() => pick(i)}
                    disabled={answered}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {answered && (
              <button type="button" className="practice__cta" onClick={next}>
                {isLast ? 'See my score' : 'Next question'}
              </button>
            )}
          </>
        )}
      </div>
      <p className="practice__footer">Generated on-device by Maestro · works offline</p>
    </div>
  );
}
