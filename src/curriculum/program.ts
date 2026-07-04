import programJson from '../../data/program.json';
import type { Course, Lesson, Module, Program } from '../types/curriculum';

/** The static curriculum, loaded from `data/program.json` at build time. */
export const program = programJson as Program;

/** Courses that actually have authored lesson content (non-empty modules). */
export function coursesWithContent(p: Program = program): Course[] {
  return p.courses.filter((course) =>
    course.modules.some((module) => module.lessons.length > 0),
  );
}

/** Total number of authored lessons across the whole program. */
export function lessonCount(p: Program = program): number {
  return p.courses.reduce(
    (sum, course) =>
      sum +
      course.modules.reduce((mSum, module) => mSum + module.lessons.length, 0),
    0,
  );
}

/** Find a lesson (with its course/module context) by lesson id. */
export function findLesson(
  lessonId: string,
  p: Program = program,
): { course: Course; module: Module; lesson: Lesson } | null {
  for (const course of p.courses) {
    for (const module of course.modules) {
      const lesson = module.lessons.find((l) => l.lessonId === lessonId);
      if (lesson) return { course, module, lesson };
    }
  }
  return null;
}

/**
 * The lessons that come BEFORE `lessonId` within the same course, in curriculum
 * order (module order, then lesson order). This is the "already covered" set the
 * grounded chat may draw on so Maestro can answer questions that span the
 * current lesson *and* earlier ones. Returns [] if the lesson is the first in
 * its course or can't be located.
 */
export function previousLessons(lessonId: string, p: Program = program): Lesson[] {
  const found = findLesson(lessonId, p);
  if (!found) return [];
  const ordered: Lesson[] = [];
  for (const module of found.course.modules) {
    for (const lesson of module.lessons) {
      if (lesson.lessonId === lessonId) return ordered;
      ordered.push(lesson);
    }
  }
  return ordered;
}
