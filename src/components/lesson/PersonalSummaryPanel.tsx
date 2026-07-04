import type { Lesson } from '../../types/curriculum';
import { ProgressCard } from '../common/ProgressCard';
import { XIcon } from '../common/icons';
import { useCompletedLessons } from '../../utils/progress';

interface PersonalSummaryPanelProps {
  lesson: Lesson;
  outcomes: string[];
  mastered: boolean[];
  onClose: () => void;
}

/**
 * Pro feature: a personal summary built from real mastery data for this
 * lesson (no scripted copy) — which goals are done, which aren't, plus how
 * many lessons the student has completed across the whole program so far.
 */
export function PersonalSummaryPanel({
  lesson,
  outcomes,
  mastered,
  onClose,
}: PersonalSummaryPanelProps) {
  const completedLessons = useCompletedLessons();
  const doneOutcomes = mastered.filter(Boolean).length;
  const working = outcomes.filter((_, i) => mastered[i]);
  const focusNext = outcomes.filter((_, i) => !mastered[i]);

  return (
    <>
      <div className="panel-backdrop" onClick={onClose} />
      <div className="panel">
        <div className="panel__head">
          <span className="panel__title">
            Personal summary <span className="pro-badge pro-badge--inline">PRO</span>
          </span>
          <button
            type="button"
            className="panel__close"
            onClick={onClose}
            aria-label="Close"
          >
            <XIcon />
          </button>
        </div>
        <div className="panel__body">
          {outcomes.length > 0 ? (
            <ProgressCard
              eyebrow="This lesson"
              title={lesson.lessonTitle}
              percent={(doneOutcomes / outcomes.length) * 100}
              meta={`${doneOutcomes} of ${outcomes.length} goals mastered · ${completedLessons.size} lessons completed overall`}
            />
          ) : (
            <p style={{ fontSize: 13, color: 'var(--color-fg-tertiary)' }}>
              {completedLessons.size} lessons completed overall.
            </p>
          )}

          <div className="note-card">
            <div className="note-card__meta">
              <span className="note-card__tag is-ai-tag">WHAT&rsquo;S WORKING</span>
            </div>
            <div className="note-card__text">
              {working.length === 0 ? (
                <p>Nothing mastered yet on this lesson&rsquo;s board — keep going.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {working.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="note-card">
            <div className="note-card__meta">
              <span className="note-card__tag">FOCUS NEXT</span>
            </div>
            <div className="note-card__text">
              {focusNext.length === 0 ? (
                <p>You&rsquo;ve mastered every goal in this lesson — nice work.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {focusNext.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className="pro-summary__footnote">
            Updated after every lesson, just for you.
          </p>
        </div>
      </div>
    </>
  );
}
