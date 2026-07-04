import { useState } from 'react';
import type { BoardSlide, Lesson } from '../types/curriculum';
import { useModel } from './useModel';
import { runTurnPipeline, type Stage } from '../agents/orchestrator';
import { sippBackend } from '../clients/sippBackend';
import { pyodideExecutor } from '../clients/pyodideExecutor';
import { createLogger } from '../utils/logger';
import type { ChatTurn } from '../utils/chatHistory';

const log = createLogger('chat');

/**
 * The optional "Chat with Maestro" thread (docs/LESSON_BOARD.md §0). A separate,
 * empty, lesson-grounded free-form Q&A the student opens only if they want to —
 * independent of the board teaching thread. No kickoff, its own history, and it
 * runs through the same deterministic pipeline (grounded in the current lesson).
 * Deliberately ephemeral (not persisted) — it's an optional scratchpad.
 *
 * `currentSlide` (Presentation Mode / Phase 6) is the slide the student raised
 * their hand on; it's forwarded into the pipeline so answers are grounded in the
 * lesson *and* focused on what's on the board. Undefined for the legacy board.
 */
export function useOptionalChat(lesson: Lesson, currentSlide?: BoardSlide) {
  const { status } = useModel();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);

  const appendToAssistant = (chunk: string) =>
    setTurns((s) => {
      const copy = s.slice();
      const last = copy[copy.length - 1];
      if (last && last.role === 'assistant') {
        copy[copy.length - 1] = { role: 'assistant', text: last.text + chunk };
      }
      return copy;
    });

  const replaceAssistant = (turn: ChatTurn) =>
    setTurns((s) => {
      const copy = s.slice();
      const last = copy[copy.length - 1];
      if (last && last.role === 'assistant') copy[copy.length - 1] = turn;
      return copy;
    });

  async function send(textArg?: string, opts?: { challengeActive?: boolean }) {
    const fromComposer = textArg === undefined;
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    log.info(`chat: lesson=${lesson.lessonId} · "${text.slice(0, 60)}${text.length > 60 ? '…' : ''}"`);
    if (fromComposer) setInput('');

    if (status !== 'ready') {
      log.warn(`chat: gated — model status is "${status}", not ready`);
      setTurns((s) => [
        ...s,
        { role: 'user', text },
        {
          role: 'assistant',
          text: 'Load the on-device tutor model (banner above) and I’ll answer grounded in this lesson.',
        },
      ]);
      return;
    }

    const history = turns.map((t) => ({ role: t.role, content: t.text }));
    setTurns((s) => [...s, { role: 'user', text }, { role: 'assistant', text: '' }]);
    setBusy(true);
    setStage('thinking');

    try {
      await runTurnPipeline(
        lesson,
        text,
        history,
        {
          onStage: setStage,
          onToken: appendToAssistant,
          onUpsell: () => replaceAssistant({ role: 'assistant', text: '', upsell: true }),
        },
        sippBackend,
        [],
        // The optional Q&A / raise-a-hand chat may draw on the lesson's extra
        // reference material (Phase 6b) and on earlier lessons in the course so
        // it can review and connect ideas back; the teaching board never opts in.
        // `challengeActive` is set when the send originates from a wrong quiz
        // answer, so the pipeline returns a no-spoiler hint instead of the answer.
        {
          currentSlide,
          includeKnowledgeBase: true,
          includePreviousLessons: true,
          challengeActive: opts?.challengeActive,
        },
        // Verify any code the tutor drafts by actually running it in Pyodide.
        pyodideExecutor,
      );
    } catch (err) {
      log.error('chat: pipeline failed', err);
      replaceAssistant({
        role: 'assistant',
        text: `Sorry — something went wrong: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setBusy(false);
      setStage(null);
    }
  }

  const placeholder =
    status === 'ready' ? 'Ask Maestro anything…' : 'Ask Maestro… (load the model above first)';

  return { status, turns, input, setInput, busy, stage, send, placeholder };
}

export type OptionalChat = ReturnType<typeof useOptionalChat>;
