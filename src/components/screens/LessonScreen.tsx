import type { Lesson, Module } from '../../types/curriculum';
import { PresentationLessonScreen } from '../lesson/PresentationLessonScreen';

interface LessonScreenProps {
  module: Module;
  lesson: Lesson;
  onNext: (lessonId: string) => void;
  /** Returns to the lesson path (course screen). Omitted → no back button on the board. */
  onBack?: () => void;
}

/**
 * Lesson router: every lesson is delivered as a pre-authored slide deck in
 * Presentation Mode (docs/PRESENTATION_MODE.md). The only live inference is the
 * "raise a hand" chat, grounded in the lesson + current slide.
 */
export function LessonScreen(props: LessonScreenProps) {
  return <PresentationLessonScreen {...props} />;
}
