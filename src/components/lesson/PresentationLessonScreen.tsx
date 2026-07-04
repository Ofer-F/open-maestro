import { useEffect, useState } from 'react';
import type { Lesson, Module, QuizQuestion } from '../../types/curriculum';
import { SlideBoard } from './SlideBoard';
import { BoardTools } from './BoardTools';
import { LectureRail, type NarrationEntry, type ProFeature } from './LectureRail';
import type { HandSession } from './RaiseHandChat';
import { pickHandGreeting } from '../../utils/handGreetings';
import { NotesPanel } from './NotesPanel';
import { PersonalSummaryPanel } from './PersonalSummaryPanel';
import { PracticeMobileModal } from './PracticeMobileModal';
import { ProOfferModal, ProSuccessModal } from './ProTrialModal';
import { WorkspacePanel, type WorkspaceTool } from './WorkspacePanel';
import { useLessonPresentation } from '../../hooks/useLessonPresentation';
import { useOptionalChat } from '../../hooks/useOptionalChat';
import { getModuleNotes, saveNote, deleteNote, type Note } from '../../utils/notes';
import { complete } from '../../clients/sippClient';
import { buildLessonMessages } from '../../prompts/messages';
import { NOTE_PROMPT } from '../../prompts/note';
import { createLogger } from '../../utils/logger';
import { startProTrial, useProTrial, TRIAL_DAYS } from '../../utils/proTrial';
import { LECTURE_LAYOUT } from '../../config';

const log = createLogger('lecture');

interface PresentationLessonScreenProps {
  module: Module;
  lesson: Lesson;
  onNext: (lessonId: string) => void;
  onBack?: () => void;
}

/**
 * Presentation Mode lecture screen (docs/PRESENTATION_MODE.md §7b / Phase 6c).
 * A static, pre-authored slide deck (`SlideBoard`) beside a right rail that
 * holds Maestro's prepared narration and the "Raise a hand" affordance. The only
 * live inference is the raise-a-hand chat (`useOptionalChat`), grounded in the
 * lesson + current slide; everything else is fixed data. Notes/workspace tools
 * live in the board header (`BoardTools`); Pro flows reuse the shared modals.
 */
export function PresentationLessonScreen({
  module,
  lesson,
  onNext,
  onBack,
}: PresentationLessonScreenProps) {
  const presentation = useLessonPresentation(module, lesson);
  // Ground the raise-a-hand chat in whatever slide is on the board right now.
  const chat = useOptionalChat(lesson, presentation.current ?? undefined);

  // Running "Maestro explains" transcript: the ordered set of slide indices the
  // student has reached, so each slide's narration accumulates below the last
  // rather than replacing it. First-reached order == chronological chat order.
  const [explained, setExplained] = useState<number[]>([]);
  useEffect(() => {
    if (presentation.current == null) return; // on the quiz step — nothing to narrate
    const idx = presentation.index;
    setExplained((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  }, [presentation.index, presentation.current]);

  const narrationEntries: NarrationEntry[] = explained
    .map((i) => ({ index: i, slide: presentation.slides[i] }))
    .filter((e): e is NarrationEntry => Boolean(e.slide));

  // Every hand-raise exchange this lecture, each anchored to the slide it was
  // raised on so it can render inline in the transcript. `handRaised` marks the
  // newest one as open (its composer live); lowering just closes it.
  const [handRaised, setHandRaised] = useState(false);
  const [sessions, setSessions] = useState<HandSession[]>([]);
  const [panel, setPanel] = useState<'notes' | 'summary' | null>(null);
  const [notesTab, setNotesTab] = useState<'current' | 'previous'>('current');
  const [moduleNotes, setModuleNotes] = useState<Note[]>([]);
  const [justSavedNote, setJustSavedNote] = useState(false);
  const [generatingNote, setGeneratingNote] = useState(false);
  const [activeTool, setActiveTool] = useState<WorkspaceTool | null>(null);

  const proTrial = useProTrial();
  const [proModal, setProModal] = useState<'offer' | 'success' | null>(null);
  const [proFeature, setProFeature] = useState<ProFeature | null>(null);
  const [practiceModalOpen, setPracticeModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getModuleNotes(module.moduleId).then((notes) => {
      if (!cancelled) setModuleNotes(notes);
    });
    return () => {
      cancelled = true;
    };
  }, [module.moduleId]);

  function openNotes(tab: 'current' | 'previous') {
    setNotesTab(tab);
    setPanel('notes');
  }

  function handleTryPro(feature: ProFeature) {
    setProFeature(feature);
    setProModal('offer');
  }

  function handleStartTrial() {
    startProTrial();
    setProModal('success');
  }

  function openProFeature(feature: ProFeature) {
    setProModal(null);
    if (feature === 'practice') setPracticeModalOpen(true);
    else setPanel('summary');
  }

  function openTool(tool: WorkspaceTool) {
    setActiveTool((current) => (current === tool ? null : tool));
  }

  // Raise a hand → open a fresh exchange anchored to the current slide (so it
  // nests where it was asked). Idempotent while a hand is already up: like a
  // video call you can't raise twice, so extra sends join the open exchange.
  function raiseHand() {
    if (handRaised) return;
    setSessions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        anchorIndex: presentation.index,
        greeting: pickHandGreeting(),
        startTurn: chat.turns.length,
      },
    ]);
    setHandRaised(true);
  }

  // Lower the hand → collapse the open exchange. If it was opened but never
  // used, drop it so the transcript isn't littered with empty title rows.
  function lowerHand() {
    setHandRaised(false);
    setSessions((prev) => {
      const last = prev[prev.length - 1];
      if (last && chat.turns.length <= last.startTurn) return prev.slice(0, -1);
      return prev;
    });
  }

  // Highlight-to-ask: a selection action on the board raises a hand and sends
  // the phrased question into the grounded chat (same path as the composer).
  function handleAskAboutSelection(message: string) {
    raiseHand();
    void chat.send(message);
  }

  // Wrong quiz answer → raise a hand and ask Maestro for a *hint* (not the
  // answer). `challengeActive` routes it through the orchestrator's no-spoiler
  // hint path so the completion gate stays honest.
  function handleAskForHint(question: QuizQuestion, studentAnswer: string) {
    const message =
      `I got this quiz question wrong and want a hint (please don't give me the answer):\n\n` +
      `Question: ${question.prompt}\n\n${studentAnswer}\n\n` +
      `What should I reconsider to fix it?`;
    raiseHand();
    void chat.send(message, { challengeActive: true });
  }

  // No board answer flow in a lecture — code from the editor raises a hand and
  // goes to the grounded chat as a question instead.
  function handleSubmitCode(code: string, output: string | null) {
    const trimmed = code.trim();
    if (!trimmed) return;
    const outBlock =
      output && output.trim() ? `\n\nOutput:\n\`\`\`\n${output.trim()}\n\`\`\`` : '';
    raiseHand();
    void chat.send(`Here's my code:\n\`\`\`python\n${trimmed}\n\`\`\`${outBlock}`);
  }

  // Snapshot the current slide into the student's notes (board-tools "Save new note").
  async function handleSaveSlideNote() {
    const slide = presentation.current;
    if (!slide) return;
    const heading = slide.title ? `${slide.title}\n\n` : '';
    const next = await saveNote(module.moduleId, {
      lessonId: lesson.lessonId,
      lessonTitle: lesson.lessonTitle,
      text: `${heading}${slide.body}`,
      savedAt: Date.now(),
      source: 'manual',
    });
    setModuleNotes(next);
    setJustSavedNote(true);
  }

  async function handleAddManualNote(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const next = await saveNote(module.moduleId, {
      lessonId: lesson.lessonId,
      lessonTitle: lesson.lessonTitle,
      text: trimmed,
      savedAt: Date.now(),
      source: 'manual',
    });
    setModuleNotes(next);
    setJustSavedNote(true);
  }

  // AI note: distill the lesson into a study note. Grounded in the lesson text
  // (there's no teaching transcript in a lecture).
  async function handleGenerateNote() {
    if (generatingNote || chat.status !== 'ready') return;
    setGeneratingNote(true);
    try {
      const result = await complete(buildLessonMessages(lesson, NOTE_PROMPT, [], false), {
        maxTokens: 320,
        temperature: 0.4,
      });
      const text = result.text.trim();
      if (!text) {
        log.warn('generate: model returned empty note');
        return;
      }
      const next = await saveNote(module.moduleId, {
        lessonId: lesson.lessonId,
        lessonTitle: lesson.lessonTitle,
        text,
        savedAt: Date.now(),
        source: 'ai',
      });
      setModuleNotes(next);
      setJustSavedNote(true);
    } catch (err) {
      log.error('generate: note generation failed', err);
    } finally {
      setGeneratingNote(false);
    }
  }

  async function handleDeleteNote(savedAt: number) {
    const next = await deleteNote(module.moduleId, savedAt);
    setModuleNotes(next);
  }

  const summaryOutcomes = lesson.masteryOutcomes ?? [];
  const lessonNumber = module.lessons.findIndex((l) => l.lessonId === lesson.lessonId) + 1;

  return (
    <div className={`lecture lecture--${LECTURE_LAYOUT}`}>
      <div className="lecture__crumb">
        Lesson {lessonNumber} &middot; {lesson.lessonTitle} &middot; <span>Lecture</span>
      </div>

      <div className={`lecture__layout${activeTool ? ' has-workspace' : ''}`}>
        <SlideBoard
          module={module}
          lesson={lesson}
          presentation={presentation}
          onNext={onNext}
          onBack={onBack}
          onAskAboutSelection={handleAskAboutSelection}
          onAskForHint={handleAskForHint}
          tools={
            <BoardTools
              onSaveNote={() => void handleSaveSlideNote()}
              onOpenNotes={openNotes}
              activeTool={activeTool}
              onOpenTool={openTool}
            />
          }
        />

        {activeTool && (
          <WorkspacePanel
            tool={activeTool}
            onClose={() => setActiveTool(null)}
            onSubmitCode={handleSubmitCode}
            submitDisabled={chat.busy}
          />
        )}

        <LectureRail
          entries={narrationEntries}
          currentIndex={presentation.index}
          onJumpToSlide={(i) => presentation.goTo(i)}
          sessions={sessions}
          handRaised={handRaised}
          onRaiseHand={raiseHand}
          onLowerHand={lowerHand}
          chat={chat}
          isPro={proTrial.isPro}
          onTryPro={handleTryPro}
          onOpenProFeature={openProFeature}
        />
      </div>

      {panel === 'notes' && (
        <NotesPanel
          lesson={lesson}
          moduleNotes={moduleNotes}
          notesTab={notesTab}
          setNotesTab={setNotesTab}
          justSavedNote={justSavedNote}
          modelReady={chat.status === 'ready'}
          generatingNote={generatingNote}
          onAddManualNote={handleAddManualNote}
          onGenerateNote={() => void handleGenerateNote()}
          onDeleteNote={(savedAt) => void handleDeleteNote(savedAt)}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'summary' && (
        <PersonalSummaryPanel
          lesson={lesson}
          outcomes={summaryOutcomes}
          mastered={summaryOutcomes.map(() => false)}
          onClose={() => setPanel(null)}
        />
      )}

      {practiceModalOpen && (
        <PracticeMobileModal lesson={lesson} onClose={() => setPracticeModalOpen(false)} />
      )}

      {proModal === 'offer' && (
        <ProOfferModal
          trialEndsAt={Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000}
          onStart={handleStartTrial}
          onDismiss={() => setProModal(null)}
        />
      )}

      {proModal === 'success' && proTrial.trialEndsAt !== null && proFeature && (
        <ProSuccessModal
          trialEndsAt={proTrial.trialEndsAt}
          ctaLabel={
            proFeature === 'practice' ? 'Open practice on mobile' : 'Open my personal summary'
          }
          onOpenFeature={() => openProFeature(proFeature)}
          onDismiss={() => setProModal(null)}
        />
      )}
    </div>
  );
}
