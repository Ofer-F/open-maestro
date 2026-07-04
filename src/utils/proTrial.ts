/**
 * Maestro Pro trial state: a real (if unbilled) 7-day session trial, tracked
 * the same way completed lessons are (localStorage + useSyncExternalStore) so
 * it survives reloads and stays in sync across the app without a context
 * provider. There's no payment backend, so "Pro" here means "trial active" —
 * once it lapses, `isPro` goes back to false on its own.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'maestro.proTrial';
export const TRIAL_DAYS = 7;
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;

const listeners = new Set<() => void>();

function readStartedAt(): number | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === 'object' && parsed !== null && 'startedAt' in parsed) {
      const startedAt = (parsed as { startedAt: unknown }).startedAt;
      if (typeof startedAt === 'number') return startedAt;
    }
  } catch {
    // Ignore corrupt data.
  }
  return null;
}

let snapshot = readStartedAt();

function emit(): void {
  snapshot = readStartedAt();
  for (const l of listeners) l();
}

/** Starts the trial now (idempotent — replaying an active trial doesn't reset its clock). */
export function startProTrial(): void {
  if (snapshot !== null) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ startedAt: Date.now() }));
  } catch {
    // Non-fatal.
  }
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

interface ProTrialState {
  isPro: boolean;
  trialEndsAt: number | null;
}

function getSnapshot(): number | null {
  return snapshot;
}

/** `isPro` is true only while a started trial hasn't yet lapsed. */
export function useProTrial(): ProTrialState {
  const startedAt = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const trialEndsAt = startedAt === null ? null : startedAt + TRIAL_MS;
  const isPro = trialEndsAt !== null && Date.now() < trialEndsAt;
  return { isPro, trialEndsAt };
}
