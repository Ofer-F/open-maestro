import { Fragment } from 'react';
import type { Course, Module } from '../../types/curriculum';
import { BookIcon, CheckIcon, LayersIcon, LockIcon } from '../common/icons';
import { useCompletedLessons, isLessonUnlocked } from '../../utils/progress';

interface CourseScreenProps {
  course: Course;
  module: Module;
  onOpenLesson: (lessonId: string) => void;
}

export function CourseScreen({ course, module, onOpenLesson }: CourseScreenProps) {
  const completed = useCompletedLessons();
  const lessonIds = module.lessons.map((l) => l.lessonId);
  const moduleIndex = course.modules.findIndex((m) => m.moduleId === module.moduleId);
  // The rest of the course's modules — not authored yet, so they show up as a
  // preview of what's coming rather than an openable lesson path.
  const upcomingModules = course.modules.filter((m) => m.moduleId !== module.moduleId);

  return (
    <div>
      <div className="course-header">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span className="course-header__num-label">Module</span>
          <span className="course-header__num">
            {String(moduleIndex + 1).padStart(2, '0')}
          </span>
        </div>
        <div className="course-header__divider" />
        <div>
          <div className="course-header__count">
            <LayersIcon />
            {module.lessons.length} Lessons
          </div>
          <div className="course-header__title">{course.courseTitle}</div>
        </div>
      </div>

      <div className="lesson-path">
        {module.lessons.map((lesson, index) => {
          const isDone = completed.has(lesson.lessonId);
          const isUnlocked = isLessonUnlocked(lessonIds, index, completed);
          const isLocked = !isUnlocked;
          const lockHint = index > 0 ? `Finish Lesson ${index} to unlock` : undefined;
          return (
            <Fragment key={lesson.lessonId}>
              <button
                type="button"
                className={`lesson-node${isDone ? ' is-done' : ''}${isLocked ? ' is-locked' : ''}`}
                onClick={() => !isLocked && onOpenLesson(lesson.lessonId)}
                disabled={isLocked}
                aria-disabled={isLocked}
                title={isLocked ? lockHint : undefined}
              >
                <span className="lesson-node__dot">
                  {isLocked ? (
                    <LockIcon size={18} />
                  ) : isDone ? (
                    <CheckIcon size={16} />
                  ) : (
                    index + 1
                  )}
                </span>
                <span>
                  <span className="lesson-node__eyebrow">
                    Lesson {index + 1}
                    {isDone && ' · Completed'}
                    {isLocked && ' · Locked'}
                  </span>
                  <span className="lesson-node__title">{lesson.lessonTitle}</span>
                </span>
              </button>
              {index < module.lessons.length - 1 && (
                <div className="lesson-connector">
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </Fragment>
          );
        })}
      </div>

      {upcomingModules.length > 0 && (
        <div className="course-more">
          <div className="course-more__label">Coming up in this course</div>
          {upcomingModules.map((m) => {
            const position = course.modules.findIndex((c) => c.moduleId === m.moduleId);
            return (
              <div
                className="course-card is-locked"
                key={m.moduleId}
                aria-disabled="true"
              >
                <span className="course-card__icon">
                  <BookIcon />
                </span>
                <span className="course-card__body">
                  <span className="course-card__title">
                    <span className="course-card__code">
                      Module {String(position + 1).padStart(2, '0')} ·{' '}
                    </span>
                    <span style={{ fontWeight: 600 }}>{m.moduleTitle}</span>
                  </span>
                  <span className="course-card__meta">
                    <LayersIcon size={13} />
                    Coming soon
                  </span>
                </span>
                <span className="course-card__status is-locked">
                  <LockIcon size={14} />
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
