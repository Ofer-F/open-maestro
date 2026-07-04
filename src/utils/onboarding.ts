/**
 * Onboarding answers persistence.
 *
 * The onboarding flow only holds the student's choices in component state, so
 * they vanish once onboarding finishes. We persist the resolved answers (as
 * human-readable labels, keyed by question id) to `localStorage` so the rest of
 * the app can personalize — most importantly, the first lesson's tutor prompt
 * greets the student in light of *why* they're here (their motivation).
 */

const ONBOARDING_KEY = 'maestro.onboarding';

/**
 * The signed-in (mock) account used throughout the demo. Centralized here so the
 * sign-in chooser and any light personalization (e.g. Maestro greeting the
 * student by name when they raise a hand) stay in sync from one source.
 */
export const MOCK_ACCOUNT_NAME = 'Ofer Feinstein';

/** The student's first name, for light personalization (greetings, etc.). */
export function getUserFirstName(): string {
  return MOCK_ACCOUNT_NAME.split(' ')[0] ?? MOCK_ACCOUNT_NAME;
}

/** Resolved onboarding answers: question id → chosen option label. */
export type OnboardingProfile = Record<string, string>;

/** Persist the resolved onboarding answers (label per question id). */
export function saveOnboardingProfile(profile: OnboardingProfile): void {
  try {
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(profile));
  } catch {
    // Non-fatal: personalization is a nicety, not a requirement.
  }
}

/** Read the persisted onboarding answers, or `{}` if none/unparseable. */
export function getOnboardingProfile(): OnboardingProfile {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') return parsed as OnboardingProfile;
  } catch {
    // Ignore corrupt data.
  }
  return {};
}

/**
 * The student's motivation answer (why they came to Maestro), e.g.
 * "Advance my career" — or `null` if they skipped/never answered it.
 */
export function getMotivation(): string | null {
  return getOnboardingProfile().motivation ?? null;
}
