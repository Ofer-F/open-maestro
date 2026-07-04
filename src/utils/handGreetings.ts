/**
 * Static "raise a hand" greetings.
 *
 * When the student raises a hand in Presentation Mode, Maestro opens the scoped
 * Q&A with a warm, personal line (docs/PRESENTATION_MODE.md §7b). These are
 * fixed, on-device strings (never model-generated) so the panel greets instantly
 * and predictably. `{name}` is filled with the student's first name.
 */

import { getUserFirstName } from './onboarding';

const GREETINGS = [
  'Hi {name}, how can I help you?',
  'Yes {name}? What would you like to go over?',
  'Go ahead, {name} — what can I clear up?',
  "I'm all ears, {name}. What's on your mind?",
  'Sure thing, {name}. Where should we dig in?',
  "You've got my full attention, {name}. Ask away.",
  'Happy to help, {name}. What part should we unpack?',
  "What's puzzling you, {name}? Let's sort it out together.",
  'Of course, {name}. What would you like to understand better?',
  'Great — what would you like to ask, {name}?',
];

/** Pick a random greeting, personalized with the student's first name. */
export function pickHandGreeting(): string {
  const name = getUserFirstName();
  const template = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  return template.replace('{name}', name);
}
