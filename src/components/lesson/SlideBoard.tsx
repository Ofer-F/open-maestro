import { useEffect, useRef, type ReactNode } from 'react';
import type { Lesson, Module, QuizQuestion } from '../../types/curriculum';
import { Markdown } from '../common/Markdown';
import { ArrowRight, ChevronLeft, ChevronRight } from '../common/icons';
import type { LessonPresentation } from '../../hooks/useLessonPresentation';
import { QuizBoard } from './QuizBoard';
import { useSlideSelection } from '../../hooks/useSlideSelection';
import { SlideSelectionToolbar } from './SlideSelectionToolbar';

interface SlideBoardProps {
  module: Module;
  lesson: Lesson;
  presentation: LessonPresentation;
  onNext: (lessonId: string) => void;
  onBack?: () => void;
  /** Board-header tools group (the Notes / Workspace dropdowns, Step 6c.3). */
  tools?: ReactNode;
  /**
   * Presentation Mode: highlight text on a slide to ask Maestro about it. When
   * provided, a selection toolbar ("Explain like I'm 5", etc.) appears over the
   * highlight and routes the chosen question into the raise-a-hand chat.
   */
  onAskAboutSelection?: (message: string) => void;
  /**
   * Ask Maestro for a no-spoiler hint on a quiz question the student got wrong.
   * Routed to the raise-a-hand chat via the challenge-hint path.
   */
  onAskForHint?: (question: QuizQuestion, studentAnswer: string) => void;
}

/**
 * The static presentation board (docs/PRESENTATION_MODE.md §5/§7b). Renders one
 * pre-authored slide at a time — heading, Markdown body, and an optional code
 * section — with a "SLIDE n OF N" badge, an optional tools group in the header,
 * and a footer of Back · clickable progress dots · Next. No model calls: the
 * deck is fixed data; questions go to the separate "Raise a hand" chat.
 */
export function SlideBoard({
  module,
  lesson,
  presentation,
  onNext,
  onBack,
  tools,
  onAskAboutSelection,
  onAskForHint,
}: SlideBoardProps) {
  const {
    slides,
    current,
    index,
    slideCount,
    stepCount,
    atStart,
    atEnd,
    next,
    prev,
    goTo,
    nextLesson,
    quiz,
    onQuiz,
    quizPassed,
    setQuizPassed,
  } = presentation;
  const hasNextLesson = !!nextLesson && nextLesson.lessonId !== lesson.lessonId;

  // Highlight-to-ask: watch selections inside the slide (never on the quiz).
  const slideRef = useRef<HTMLDivElement>(null);
  const { selection, clear } = useSlideSelection(slideRef, !!onAskAboutSelection && !onQuiz);

  function askAboutSelection(message: string) {
    onAskAboutSelection?.(message);
    clear();
  }

  // Keyboard navigation: ← / → step through the deck, like a real slide viewer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  return (
    <div className="classroom__board-col">
      <div className="board">
        <div className="board__head">
          <span className="board__badge">
            <span className="board__badge-dot" /> MAESTRO&rsquo;S BOARD
            {onQuiz ? (
              <> &middot; LESSON QUIZ</>
            ) : (
              slideCount > 0 && <> &middot; SLIDE {index + 1} OF {slideCount}</>
            )}
          </span>
          {tools && <div className="board__tools">{tools}</div>}
        </div>

        <div className="board__body">
          <div className="board__scroll">
            <span className="board-eyebrow">{module.moduleTitle.toUpperCase()}</span>
            <h2 className="board-title">{lesson.lessonTitle}</h2>

            {onQuiz && quiz ? (
              <QuizBoard
                quiz={quiz}
                passed={quizPassed}
                onPass={() => setQuizPassed(true)}
                onAskForHint={onAskForHint}
              />
            ) : (
              current && (
                <div className="slide" key={current.id} ref={slideRef}>
                  {current.title && <h3 className="slide__title">{current.title}</h3>}
                  <div className="board-content">
                    <Markdown content={current.body} />
                    {current.code && (
                      <Markdown content={'```python\n' + current.code + '\n```'} />
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        <div className="board__tray board__tray--lecture">
          <button
            type="button"
            className="board-nav__btn"
            onClick={onBack}
            style={{ marginRight: 'auto' }}
            disabled={!onBack}
          >
            <ChevronLeft size={14} /> Lesson path
          </button>

          <button
            type="button"
            className="board-nav__btn"
            onClick={prev}
            disabled={atStart}
          >
            <ChevronLeft size={14} /> Back
          </button>

          {stepCount > 1 && (
            <div className="slide-dots" role="tablist" aria-label="Slides">
              {slides.map((s, i) => (
                <button
                  type="button"
                  key={s.id}
                  className={`slide-dot${i === index ? ' is-active' : ''}`}
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-selected={i === index}
                  role="tab"
                />
              ))}
              {quiz && (
                <button
                  type="button"
                  className={`slide-dot slide-dot--quiz${onQuiz ? ' is-active' : ''}`}
                  onClick={() => goTo(slideCount)}
                  aria-label="Go to lesson quiz"
                  aria-selected={onQuiz}
                  role="tab"
                />
              )}
            </div>
          )}

          {!atEnd ? (
            <button
              type="button"
              className="board-nav__btn board-nav__btn--primary"
              onClick={next}
            >
              Next <ChevronRight size={14} />
            </button>
          ) : onQuiz && !quizPassed ? (
            <button
              type="button"
              className="board-nav__btn board-nav__btn--primary"
              disabled
              title="Pass the quiz to continue"
            >
              Pass the quiz to continue
            </button>
          ) : hasNextLesson ? (
            <button
              type="button"
              className="board-nav__btn board-nav__btn--primary"
              onClick={() => onNext(nextLesson!.lessonId)}
            >
              Next lesson <ArrowRight size={14} />
            </button>
          ) : (
            <button type="button" className="board-nav__btn board-nav__btn--primary" disabled>
              End of lecture
            </button>
          )}
        </div>
      </div>

      {selection && onAskAboutSelection && (
        <SlideSelectionToolbar selection={selection} onAsk={askAboutSelection} />
      )}
    </div>
  );
}
