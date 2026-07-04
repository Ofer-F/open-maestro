/**
 * Per-lesson chat persistence (BUILD_PLAN 8.1).
 *
 * The tutor conversation and derived mastery for each lesson are stored in
 * IndexedDB, keyed by lesson id, so reloading restores exactly where the student
 * left off (and the kickoff welcome doesn't replay).
 */
import type { QuizItem } from '../prompts/quiz';
import { idbDelete, idbGet, idbSet } from './idb';

/** One rendered chat turn — the shape `LessonScreen` keeps in state. */
export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  /** When present, the assistant turn renders as an interactive quiz (5.4). */
  quiz?: QuizItem;
  /** When true, the assistant turn renders as the freemium upsell card (6.2). */
  upsell?: boolean;
}

/** The persisted snapshot for one lesson. */
export interface LessonSession {
  turns: ChatTurn[];
  /** Per-outcome mastery flags, aligned with the lesson's mastery outcomes. */
  mastered: boolean[];
}

const key = (lessonId: string) => `chat:${lessonId}`;

export function loadLessonSession(lessonId: string): Promise<LessonSession | null> {
  return idbGet<LessonSession>(key(lessonId));
}

export function saveLessonSession(lessonId: string, session: LessonSession): Promise<void> {
  return idbSet(key(lessonId), session);
}

export function clearLessonSession(lessonId: string): Promise<void> {
  return idbDelete(key(lessonId));
}
