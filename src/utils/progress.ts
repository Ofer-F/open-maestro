/**
 * Completed-lesson tracking (BUILD_PLAN 8.2).
 *
 * A small, synchronous, localStorage-backed set of completed lesson ids. It's
 * tiny (a list of ids) so localStorage is the right tool — and being synchronous
 * means screens can read it during render with no flicker. A lightweight
 * subscription lets the UI update the moment a lesson is marked complete.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'maestro.completedLessons';

const listeners = new Set<() => void>();

function read(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    // Ignore corrupt data.
  }
  return new Set();
}

function write(set: Set<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    // Non-fatal.
  }
}

/**
 * The current completed set as an immutable snapshot. Cached so
 * `useSyncExternalStore` gets a stable reference until something changes
 * (otherwise it would loop re-rendering).
 */
let snapshot: Set<string> = read();

function emit(): void {
  snapshot = read();
  for (const l of listeners) l();
}

export function getCompletedLessons(): Set<string> {
  return snapshot;
}

export function isLessonComplete(lessonId: string): boolean {
  return snapshot.has(lessonId);
}

/** Mark a lesson complete (idempotent) and notify subscribers. */
export function markLessonComplete(lessonId: string): void {
  const set = read();
  if (set.has(lessonId)) return;
  set.add(lessonId);
  write(set);
  emit();
}

/**
 * Bulk-mark several lessons complete in a single write (idempotent). Used for
 * demo seeding — prefer this over N `markLessonComplete` calls so the UI only
 * re-renders once. No-ops (no write, no emit) when every id is already present.
 */
export function seedCompletedLessons(ids: readonly string[]): void {
  const set = read();
  let changed = false;
  for (const id of ids) {
    if (!set.has(id)) {
      set.add(id);
      changed = true;
    }
  }
  if (!changed) return;
  write(set);
  emit();
}

/**
 * Sequential lesson gating (BUILD_PLAN F1.1).
 *
 * A lesson is unlocked when it's the first in the ordered list, or when the
 * lesson immediately before it is complete. Pure so it's trivially testable and
 * safe to call during render.
 */
export function isLessonUnlocked(
  orderedLessonIds: readonly string[],
  index: number,
  completed: Set<string> = snapshot,
): boolean {
  if (index <= 0) return true;
  const prevId = orderedLessonIds[index - 1];
  return prevId != null && completed.has(prevId);
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** React binding: re-renders when the completed-lesson set changes. */
export function useCompletedLessons(): Set<string> {
  return useSyncExternalStore(subscribe, getCompletedLessons, getCompletedLessons);
}
