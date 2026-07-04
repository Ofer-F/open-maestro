import { useState } from 'react';
import type { Lesson } from '../../types/curriculum';
import { LessonBody } from './LessonBody';
import { MaestroGlyph, SparkIcon, TrashIcon, XIcon } from '../common/icons';
import type { Note } from '../../utils/notes';

interface NotesPanelProps {
  lesson: Lesson;
  moduleNotes: Note[];
  notesTab: 'current' | 'previous';
  setNotesTab: (tab: 'current' | 'previous') => void;
  justSavedNote: boolean;
  modelReady: boolean;
  generatingNote: boolean;
  onAddManualNote: (text: string) => void;
  onGenerateNote: () => void;
  onDeleteNote: (savedAt: number) => void;
  onClose: () => void;
}

/** The "Your notes" slide-out: this lesson's saved notes + earlier lessons'. */
export function NotesPanel({
  lesson,
  moduleNotes,
  notesTab,
  setNotesTab,
  justSavedNote,
  modelReady,
  generatingNote,
  onAddManualNote,
  onGenerateNote,
  onDeleteNote,
  onClose,
}: NotesPanelProps) {
  const [draft, setDraft] = useState('');

  function submitManual() {
    if (!draft.trim()) return;
    onAddManualNote(draft);
    setDraft('');
  }
  const thisLessonNotes = moduleNotes.filter((n) => n.lessonId === lesson.lessonId);
  const otherNotes = moduleNotes.filter((n) => n.lessonId !== lesson.lessonId);
  const otherLessonIds = [...new Set(otherNotes.map((n) => n.lessonId))].sort((a, b) => {
    const maxSaved = (id: string) =>
      Math.max(...otherNotes.filter((n) => n.lessonId === id).map((n) => n.savedAt));
    return maxSaved(b) - maxSaved(a);
  });

  return (
    <>
      <div className="panel-backdrop" onClick={onClose} />
      <div className="panel">
        <div className="panel__head">
          <span className="panel__title">Your notes</span>
          <button type="button" className="panel__close" onClick={onClose} aria-label="Close">
            <XIcon />
          </button>
        </div>
        <div className="panel__body">
          <div className="seg">
            <button
              type="button"
              className={`seg__btn${notesTab === 'current' ? ' is-active' : ''}`}
              onClick={() => setNotesTab('current')}
            >
              This lesson
            </button>
            <button
              type="button"
              className={`seg__btn${notesTab === 'previous' ? ' is-active' : ''}`}
              onClick={() => setNotesTab('previous')}
            >
              Previous lessons
            </button>
          </div>

          {notesTab === 'current' && (
            <>
              <div className="note-compose">
                <textarea
                  className="note-compose__input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      submitManual();
                    }
                  }}
                  placeholder="Write your own note…"
                  rows={3}
                />
                <div className="note-compose__actions">
                  <button
                    type="button"
                    className="note-compose__btn"
                    onClick={submitManual}
                    disabled={!draft.trim()}
                  >
                    <SparkIcon size={13} /> Add note
                  </button>
                  <button
                    type="button"
                    className="note-compose__btn note-compose__btn--ai"
                    onClick={onGenerateNote}
                    disabled={!modelReady || generatingNote}
                    title={
                      modelReady
                        ? undefined
                        : 'Load the tutor model on the board first'
                    }
                  >
                    <MaestroGlyph size={13} />
                    {generatingNote ? 'Maestro is writing…' : 'Ask Maestro to write a note'}
                  </button>
                </div>
              </div>

              {thisLessonNotes.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--color-fg-tertiary)' }}>
                  No notes saved yet — write your own or ask Maestro to summarize this lesson.
                </p>
              ) : (
                thisLessonNotes.map((note, i) => (
                  <div
                    className={`note-card${justSavedNote && i === 0 ? ' is-new' : ''}`}
                    key={note.savedAt}
                  >
                    <div className="note-card__meta">
                      {justSavedNote && i === 0 && (
                        <span className="note-card__tag is-new-tag">JUST SAVED</span>
                      )}
                      {note.source === 'ai' && (
                        <span className="note-card__tag is-ai-tag">MAESTRO</span>
                      )}
                      {note.source === 'manual' && (
                        <span className="note-card__tag">YOUR NOTE</span>
                      )}
                      <span className="note-card__tag">{lesson.lessonTitle.toUpperCase()}</span>
                      <button
                        type="button"
                        className="note-card__delete"
                        onClick={() => onDeleteNote(note.savedAt)}
                        aria-label="Delete note"
                        title="Delete note"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                    <div className="note-card__text">
                      <LessonBody content={note.text} />
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {notesTab === 'previous' &&
            (otherLessonIds.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--color-fg-tertiary)' }}>
                No notes from earlier lessons yet.
              </p>
            ) : (
              otherLessonIds.map((id) => {
                const notesForLesson = otherNotes.filter((n) => n.lessonId === id);
                return (
                  <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="rail-label" style={{ paddingLeft: 2 }}>
                      {notesForLesson[0].lessonTitle.toUpperCase()}
                    </div>
                    {notesForLesson.map((note) => (
                      <div className="note-card" key={note.savedAt}>
                        <div className="note-card__meta">
                          {note.source === 'ai' && (
                            <span className="note-card__tag is-ai-tag">MAESTRO</span>
                          )}
                          {note.source === 'manual' && (
                            <span className="note-card__tag">YOUR NOTE</span>
                          )}
                          <button
                            type="button"
                            className="note-card__delete"
                            onClick={() => onDeleteNote(note.savedAt)}
                            aria-label="Delete note"
                            title="Delete note"
                          >
                            <TrashIcon size={14} />
                          </button>
                        </div>
                        <div className="note-card__text">
                          <LessonBody content={note.text} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            ))}
        </div>
      </div>
    </>
  );
}
