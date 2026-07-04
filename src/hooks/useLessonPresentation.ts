import { useEffect, useState } from 'react';
import type { Lesson, Module } from '../types/curriculum';
import { markLessonComplete } from '../utils/progress';
import { createLogger } from '../utils/logger';

const log = createLogger('presentation');

/**
 * Presentation Mode controller (docs/PRESENTATION_MODE.md §4). It drives a
 * pre-authored slide deck with navigation state only — no model calls. Teaching
 * content is fixed data; the model is invoked solely when the student raises
 * their hand (the separate chat).
 */
export function useLessonPresentation(module: Module, lesson: Lesson) {
  const slides = lesson.slides ?? [];
  const slideCount = slides.length;

  // The end-of-lesson quiz (if authored) is a virtual final step appended after
  // the last slide. Passing it — not merely reaching it — is what completes the
  // lesson, so it acts as a gate to the next lesson.
  const quiz = lesson.quiz && lesson.quiz.questions.length > 0 ? lesson.quiz : null;
  const stepCount = slideCount + (quiz ? 1 : 0);

  const [index, setIndex] = useState(0);
  const [quizPassed, setQuizPassed] = useState(false);

  // Once past the last slide we're on the quiz step; `current` is null there.
  const onQuiz = quiz != null && index >= slideCount;
  const current = onQuiz ? null : slides[index] ?? null;
  const atStart = index <= 0;
  const atEnd = stepCount > 0 && index >= stepCount - 1;

  const next = () => setIndex((i) => Math.min(i + 1, stepCount - 1));
  const prev = () => setIndex((i) => Math.max(i - 1, 0));
  const goTo = (i: number) => setIndex(Math.max(0, Math.min(i, stepCount - 1)));

  // Completion gate: a lesson with a quiz completes only once the quiz is
  // passed; a lesson without one completes on reaching the final slide (the
  // original static-deck behavior). Next-lesson lookup wraps within the module.
  const complete = quiz ? quizPassed : atEnd;
  const showNext = complete;
  const lessonIndex = module.lessons.findIndex((l) => l.lessonId === lesson.lessonId);
  const nextLesson = module.lessons[(lessonIndex + 1) % module.lessons.length];

  // Mark the lesson complete once its completion gate is satisfied.
  useEffect(() => {
    if (!complete) return;
    log.info(`complete: lesson=${lesson.lessonId} (${quiz ? 'quiz passed' : 'reached last slide'})`);
    markLessonComplete(lesson.lessonId);
  }, [complete, lesson.lessonId, quiz]);

  return {
    slides,
    current,
    index,
    total: slideCount,
    slideCount,
    stepCount,
    atStart,
    atEnd,
    next,
    prev,
    goTo,
    showNext,
    nextLesson,
    quiz,
    onQuiz,
    quizPassed,
    setQuizPassed,
  };
}

export type LessonPresentation = ReturnType<typeof useLessonPresentation>;
