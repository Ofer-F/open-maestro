/**
 * Saved lesson notes for the classroom's REVIEW rail — a student can snapshot
 * the board's current content, then browse it back later grouped by lesson.
 * Persisted in IndexedDB per module, alongside chat history (8.1).
 */
import { idbGet, idbSet } from './idb';

export interface Note {
  lessonId: string;
  lessonTitle: string;
  text: string;
  savedAt: number;
  /** How the note was created: a board snapshot, a hand-typed note, or one Maestro wrote. */
  source?: 'snapshot' | 'manual' | 'ai';
}

const key = (moduleId: string) => `notes:${moduleId}`;

export async function getModuleNotes(moduleId: string): Promise<Note[]> {
  return (await idbGet<Note[]>(key(moduleId))) ?? [];
}

/** Prepends a new note and persists the module's full note list. */
export async function saveNote(moduleId: string, note: Note): Promise<Note[]> {
  const notes = await getModuleNotes(moduleId);
  const next = [note, ...notes];
  await idbSet(key(moduleId), next);
  return next;
}

/** Removes the note saved at `savedAt` and persists the trimmed list. */
export async function deleteNote(moduleId: string, savedAt: number): Promise<Note[]> {
  const notes = await getModuleNotes(moduleId);
  const next = notes.filter((n) => n.savedAt !== savedAt);
  await idbSet(key(moduleId), next);
  return next;
}
