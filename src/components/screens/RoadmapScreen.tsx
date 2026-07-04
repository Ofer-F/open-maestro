import type { Course, Module } from '../../types/curriculum';
import { program } from '../../curriculum/program';
import { useCompletedLessons } from '../../utils/progress';
import {
  ArrowRight,
  BookIcon,
  CheckIcon,
  LockIcon,
  MaestroGlyph,
  PlayIcon,
} from '../common/icons';

function lessonIdsOf(course: Course): string[] {
  return course.modules.flatMap((m) => m.lessons.map((l) => l.lessonId));
}

/** A course only counts as complete once it has authored content and every lesson is done. */
function isCourseComplete(course: Course, completed: Set<string>): boolean {
  const ids = lessonIdsOf(course);
  return ids.length > 0 && ids.every((id) => completed.has(id));
}

/** True if the course has any authored lessons (vs. a catalog placeholder). */
function hasContent(course: Course): boolean {
  return course.modules.some((m) => m.lessons.length > 0);
}

/** First not-yet-completed lesson in course order — where "Continue" should land. */
function currentLessonOf(course: Course, completed: Set<string>): string | null {
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      if (!completed.has(lesson.lessonId)) return lesson.lessonId;
    }
  }
  return null;
}

interface RoadmapScreenProps {
  onOpenCourse: (courseId: string) => void;
  /** Jumps straight into a lesson (used by the active course's "Continue" CTA). */
  onContinue: (courseId: string, lessonId: string) => void;
}

export function RoadmapScreen({ onOpenCourse, onContinue }: RoadmapScreenProps) {
  const completed = useCompletedLessons();
  const terms = [...new Set(program.courses.map((c) => c.term))].sort((a, b) => a - b);

  // Degree progress: courses without authored content yet never count as
  // complete, so the bar honestly reflects how much of the real degree is done.
  const totalCourses = program.courses.length;
  // The student is "on" the first *content* course that isn't finished yet.
  // Contentless catalog placeholders (empty modules) are skipped — they can
  // never be complete, so without this they'd trap the cursor and block the
  // roadmap from advancing to the next real course.
  const currentIndex = program.courses.findIndex(
    (c) => hasContent(c) && !isCourseComplete(c, completed),
  );
  // The resolved position of the course the student is on (−1 → everything is
  // done, so the "current" course is the last one). Courses *before* this index
  // are in the past — completed content courses and skipped placeholders alike —
  // so they all read as done.
  const currentCourseIndex = currentIndex === -1 ? totalCourses - 1 : currentIndex;
  const currentCourse = program.courses[currentCourseIndex];
  const currentTerm = currentCourse?.term ?? 0;

  return (
    <div className="roadmap">
      <DegreeProgressHeader
        completed={completed}
        currentCourseIndex={currentCourseIndex}
        currentCourse={currentCourse}
        totalCourses={totalCourses}
      />

      {terms.map((term) => {
        const termCourses = program.courses.filter((c) => c.term === term);

        // Terms after the one the student is currently in collapse into a
        // single summary card instead of repeating an identical locked row
        // per course — there's nothing course-specific to show yet.
        if (term > currentTerm) {
          return <FutureTermCard key={term} term={term} courses={termCourses} />;
        }

        return (
          <div key={term}>
            <div className="term-header">
              <span className="term-header__label">Term {term + 1}</span>
              <span className="term-header__rule" />
              <span className="term-header__note">
                {termCourses.length} course{termCourses.length === 1 ? '' : 's'}
              </span>
            </div>

            {termCourses.map((course) => {
              if (course.courseId === currentCourse.courseId) {
                return (
                  <ActiveCourseHero
                    key={course.courseId}
                    course={course}
                    completed={completed}
                    onOpenCourse={onOpenCourse}
                    onContinue={onContinue}
                  />
                );
              }
              const globalIndex = program.courses.findIndex(
                (c) => c.courseId === course.courseId,
              );
              // Anything the student has already passed — a finished content
              // course or a placeholder before the current course — reads as
              // completed, not locked.
              if (isCourseComplete(course, completed) || globalIndex < currentCourseIndex) {
                return <CompletedCourseRow key={course.courseId} course={course} />;
              }
              const prereq = program.courses[globalIndex - 1];
              return (
                <LockedCourseRow
                  key={course.courseId}
                  course={course}
                  prereqLabel={prereq ? prereq.courseId : undefined}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

interface DegreeProgressHeaderProps {
  completed: Set<string>;
  currentCourseIndex: number;
  currentCourse: Course;
  totalCourses: number;
}

function DegreeProgressHeader({
  completed,
  currentCourseIndex,
  currentCourse,
  totalCourses,
}: DegreeProgressHeaderProps) {
  // Everything before the current course counts as done (completed content
  // courses + skipped placeholders), so the bar matches the course rows.
  const completedCourses = program.courses.filter(
    (c, i) => isCourseComplete(c, completed) || i < currentCourseIndex,
  ).length;
  const percent = totalCourses > 0 ? (completedCourses / totalCourses) * 100 : 0;
  const courseNumber = currentCourseIndex + 1;

  return (
    <div className="degree-header">
      <span className="degree-header__crest">
        <MaestroGlyph size={18} />
      </span>
      <div className="degree-header__body">
        <div className="degree-header__eyebrow">
          Degree progress · {program.programTitle}, B.S.
        </div>
        <div className="degree-header__track">
          {program.courses.map((c, i) => (
            <span
              key={c.courseId}
              className={`degree-header__segment${
                isCourseComplete(c, completed) || i <= currentCourseIndex ? ' is-active' : ''
              }`}
            />
          ))}
        </div>
        <div className="degree-header__meta">
          Course {courseNumber} of {totalCourses} · Term {currentCourse.term + 1} ·
          accredited
        </div>
      </div>
      <div className="degree-header__percent">{Math.round(percent)}%</div>
    </div>
  );
}

interface ActiveCourseHeroProps {
  course: Course;
  completed: Set<string>;
  onOpenCourse: (courseId: string) => void;
  onContinue: (courseId: string, lessonId: string) => void;
}

function ActiveCourseHero({
  course,
  completed,
  onOpenCourse,
  onContinue,
}: ActiveCourseHeroProps) {
  const totalLessons = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const doneLessons = lessonIdsOf(course).filter((id) => completed.has(id)).length;
  const status =
    totalLessons === 0
      ? 'Not started'
      : doneLessons === totalLessons
        ? 'Completed'
        : doneLessons > 0
          ? 'In progress'
          : 'Not started';
  const currentLessonId = currentLessonOf(course, completed);

  return (
    <div className="course-hero">
      <div className="course-hero__top">
        <button
          type="button"
          className="course-hero__info-btn"
          onClick={() => onOpenCourse(course.courseId)}
        >
          <span className="course-hero__icon">
            <BookIcon />
          </span>
          <span className="course-hero__info">
            <span className="course-hero__eyebrow">
              {course.courseId} · <span className="is-accent">{status}</span>
            </span>
            <span className="course-hero__title">{course.courseTitle}</span>
            <span className="course-hero__meta">
              {doneLessons} of {totalLessons} lessons
            </span>
          </span>
        </button>
        {currentLessonId && (
          <button
            type="button"
            className="course-hero__cta"
            onClick={() => onContinue(course.courseId, currentLessonId)}
          >
            Continue <ArrowRight size={14} />
          </button>
        )}
      </div>

      <div className="course-hero__divider" />

      <div className="course-hero__units">
        {course.modules.map((m, i) => (
          <UnitRow
            key={m.moduleId}
            module={m}
            index={i}
            modules={course.modules}
            completed={completed}
          />
        ))}
      </div>
    </div>
  );
}

function UnitRow({
  module,
  index,
  modules,
  completed,
}: {
  module: Module;
  index: number;
  modules: Module[];
  completed: Set<string>;
}) {
  const ids = module.lessons.map((l) => l.lessonId);
  const total = ids.length;
  const done = ids.filter((id) => completed.has(id)).length;

  let kind: 'done' | 'progress' | 'next' | 'empty';
  let meta: string;
  if (total === 0) {
    kind = 'empty';
    meta = 'Coming soon';
  } else if (done === total) {
    kind = 'done';
    meta = 'Done';
  } else if (done > 0) {
    kind = 'progress';
    meta = `${done} of ${total} lessons`;
  } else {
    const priorWithLessons = modules.slice(0, index).filter((m) => m.lessons.length > 0);
    const priorAllDone = priorWithLessons.every((m) =>
      m.lessons.every((l) => completed.has(l.lessonId)),
    );
    kind = priorAllDone ? 'next' : 'empty';
    meta = priorAllDone ? 'Up next' : 'Coming soon';
  }

  return (
    <div className={`unit-row unit-row--${kind}`}>
      <span className="unit-row__dot">
        {kind === 'done' ? (
          <CheckIcon size={12} />
        ) : kind === 'progress' ? (
          <PlayIcon size={10} />
        ) : (
          index + 1
        )}
      </span>
      <span className="unit-row__name">
        Unit {index + 1} · {module.moduleTitle}
      </span>
      <span
        className={`unit-row__meta${kind === 'done' || kind === 'progress' ? ' is-accent' : ''}`}
      >
        {meta}
      </span>
    </div>
  );
}

function CompletedCourseRow({ course }: { course: Course }) {
  return (
    <div className="locked-course locked-course--done">
      <span className="locked-course__icon">
        <CheckIcon size={16} />
      </span>
      <span className="locked-course__body">
        <span className="locked-course__title">
          {course.courseId} · {course.courseTitle}
        </span>
        <span className="locked-course__meta is-accent">
          <CheckIcon size={12} />
          Completed
        </span>
      </span>
    </div>
  );
}

function LockedCourseRow({
  course,
  prereqLabel,
}: {
  course: Course;
  prereqLabel?: string;
}) {
  return (
    <div className="locked-course" aria-disabled="true">
      <span className="locked-course__icon">
        <BookIcon size={18} />
      </span>
      <span className="locked-course__body">
        <span className="locked-course__title">
          {course.courseId} · {course.courseTitle}
        </span>
        <span className="locked-course__meta">
          <LockIcon size={12} />
          {prereqLabel ? `Unlocks after ${prereqLabel}` : 'Unlocks later in the program'}
        </span>
      </span>
    </div>
  );
}

function FutureTermCard({ term, courses }: { term: number; courses: Course[] }) {
  return (
    <div className="term-summary">
      <div className="term-summary__head">
        <span className="term-summary__label">Term {term + 1}</span>
        <span className="term-summary__lock">
          <LockIcon size={12} />
          Unlocks after Term {term}
        </span>
      </div>
      <div className="term-summary__courses">
        {courses.map((c) => c.courseTitle).join(' · ')}
      </div>
    </div>
  );
}
