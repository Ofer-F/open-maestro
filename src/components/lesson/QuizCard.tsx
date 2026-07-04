import { useState } from 'react';
import type { QuizItem } from '../../prompts/quiz';

/**
 * Phase 5.4 — renders a grammar-constrained quiz as clickable options (not
 * prose). The student picks an answer; the card then reveals the correct one
 * and whether they got it right.
 */
export function QuizCard({ quiz }: { quiz: QuizItem }) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const correct = answered && selected === quiz.answerIndex;

  return (
    <div className="quiz">
      <p className="quiz__q">{quiz.question}</p>
      <div className="quiz__options">
        {quiz.options.map((option, i) => {
          let state = '';
          if (answered) {
            if (i === quiz.answerIndex) state = ' is-correct';
            else if (i === selected) state = ' is-wrong';
          }
          return (
            <button
              key={i}
              type="button"
              className={`quiz__option${state}`}
              onClick={() => setSelected(i)}
              disabled={answered}
            >
              {option}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className="quiz__feedback">
          {correct ? 'Correct! 🎉' : 'Not quite — the highlighted option is the right answer.'}
        </p>
      )}
    </div>
  );
}
