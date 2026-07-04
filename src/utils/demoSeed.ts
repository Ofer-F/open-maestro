import { program } from '../curriculum/program';
import { seedCompletedLessons } from './progress';

/**
 * The module treated as "already finished" for the demo — PY101's first unit,
 * "Writing your first program". Completing it advances the roadmap past the
 * intro Python material and onto the next content course (Data structures &
 * algorithms, Term 2), so the demo can open on a harder lesson.
 */
const DEMO_COMPLETED_MODULE_ID = 'mod-PY101-1';

/**
 * Seed the demo progress state (gated by `DEMO_SEED_COMPLETED` in config, called
 * once at startup). Marks every lesson in the demo module complete. Idempotent
 * and additive — it never clears real progress — so it's safe to run on every
 * load. Derives lesson ids from the curriculum rather than hard-coding them, so
 * it stays correct if the module's lessons change.
 */
export function seedDemoProgress(): void {
  for (const course of program.courses) {
    const module = course.modules.find((m) => m.moduleId === DEMO_COMPLETED_MODULE_ID);
    if (!module) continue;
    seedCompletedLessons(module.lessons.map((l) => l.lessonId));
    return;
  }
}
