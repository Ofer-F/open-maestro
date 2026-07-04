import { useState } from 'react';
import type { Quiz, QuizQuestion } from '../../types/curriculum';
import { usePyodide } from '../../hooks/usePyodide';
import { Markdown } from '../common/Markdown';
import { CheckIcon, HandIcon, XIcon } from '../common/icons';
import { CodeInput } from './CodeInput';

interface QuizBoardProps {
  quiz: Quiz;
  passed: boolean;
  /** Called once every question is answered correctly (completes the lesson). */
  onPass: () => void;
  /**
   * Ask Maestro for a no-spoiler hint on a question the student got wrong. The
   * parent raises a hand and routes it through the challenge-hint path. Optional
   * so the board still renders without a chat (e.g. the model isn't loaded).
   */
  onAskForHint?: (question: QuizQuestion, studentAnswer: string) => void;
}

type Verdict = 'correct' | 'wrong';

/**
 * Normalize program output for comparison: unify newlines, drop trailing
 * whitespace per line, and trim the ends — so a correct answer isn't rejected
 * over a stray blank line or trailing space.
 */
function normalize(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

/**
 * The end-of-lesson quiz rendered on the board (docs/PRESENTATION_MODE.md).
 * Pre-authored, graded deterministically in the browser: multiple-choice by id
 * match, and code questions by running the student's Python (Pyodide) and
 * comparing its stdout to the authored `expectedOutput`. The student must get
 * every question right to pass — which is what unlocks the next lesson.
 */
export function QuizBoard({ quiz, passed, onPass, onAskForHint }: QuizBoardProps) {
  const { run, status } = usePyodide();

  const [choice, setChoice] = useState<Record<string, string>>({});
  const [code, setCode] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      quiz.questions.filter((q) => q.kind === 'code').map((q) => [q.id, q.starter ?? '']),
    ),
  );
  const [output, setOutput] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, Verdict> | null>(null);
  const [checking, setChecking] = useState(false);
  const [running, setRunning] = useState<string | null>(null);

  const total = quiz.questions.length;
  const correctCount = results
    ? Object.values(results).filter((v) => v === 'correct').length
    : 0;

  async function runCode(q: QuizQuestion): Promise<string> {
    const src = code[q.id] ?? '';
    const { output: out, error } = await run(src);
    const text = error ? `${out ? out + '\n' : ''}${error}`.trim() : out;
    setOutput((o) => ({ ...o, [q.id]: text }));
    return error ? '' : out;
  }

  async function gradeCode(q: QuizQuestion): Promise<Verdict> {
    if (!(code[q.id] ?? '').trim()) return 'wrong';
    try {
      const out = await runCode(q);
      return normalize(out) === normalize(q.expectedOutput ?? '') ? 'correct' : 'wrong';
    } catch {
      setOutput((o) => ({
        ...o,
        [q.id]: 'Could not start the Python runtime — check your connection and try again.',
      }));
      return 'wrong';
    }
  }

  async function handleRunOne(q: QuizQuestion) {
    if (running) return;
    setRunning(q.id);
    try {
      await runCode(q);
    } catch {
      setOutput((o) => ({
        ...o,
        [q.id]: 'Could not start the Python runtime — check your connection and try again.',
      }));
    } finally {
      setRunning(null);
    }
  }

  async function handleCheck() {
    if (checking) return;
    setChecking(true);
    try {
      const next: Record<string, Verdict> = {};
      for (const q of quiz.questions) {
        if (q.kind === 'choice') {
          next[q.id] = choice[q.id] && choice[q.id] === q.correctChoiceId ? 'correct' : 'wrong';
        } else {
          next[q.id] = await gradeCode(q);
        }
      }
      setResults(next);
      if (quiz.questions.every((q) => next[q.id] === 'correct')) onPass();
    } finally {
      setChecking(false);
    }
  }

  // Editing any answer after a graded attempt clears the verdicts, so the next
  // "Check answers" is a fresh pass rather than showing stale correctness.
  function pickChoice(qid: string, cid: string) {
    setChoice((c) => ({ ...c, [qid]: cid }));
    if (results) setResults(null);
  }
  function editCode(qid: string, value: string) {
    setCode((c) => ({ ...c, [qid]: value }));
    if (results) setResults(null);
  }

  const runLabel = status === 'loading' ? 'Starting Python…' : 'Run';

  // A short, human-readable description of what the student answered, so the
  // hint request Maestro receives is specific to their mistake (never the key).
  function describeAnswer(q: QuizQuestion): string {
    if (q.kind === 'choice') {
      const picked = (q.choices ?? []).find((opt) => opt.id === choice[q.id]);
      return picked ? `I chose "${picked.text}"` : 'I have not picked an answer yet';
    }
    const src = (code[q.id] ?? '').trim();
    const out = (output[q.id] ?? '').trim();
    if (!src) return 'I have not written any code yet';
    const outBlock = out ? `\n\nIt printed:\n\`\`\`\n${out}\n\`\`\`` : '';
    return `Here's my code:\n\`\`\`python\n${src}\n\`\`\`${outBlock}`;
  }

  return (
    <div className="qb">
      <div className="qb__intro">
        <span className="board-eyebrow">CHECK YOURSELF</span>
        <h3 className="qb__title">Lesson quiz</h3>
        <p className="qb__lead">
          Answer every question correctly to complete the lesson and unlock the next one.
        </p>
      </div>

      <ol className="qb__list">
        {quiz.questions.map((q, i) => {
          const verdict = results?.[q.id];
          return (
            <li className={`qb__q${verdict ? ` is-${verdict}` : ''}`} key={q.id}>
              <div className="qb__q-head">
                <span className="qb__q-num">Question {i + 1}</span>
                {verdict && (
                  <span className={`qb__badge qb__badge--${verdict}`}>
                    {verdict === 'correct' ? (
                      <>
                        <CheckIcon size={13} /> Correct
                      </>
                    ) : (
                      <>
                        <XIcon size={12} /> Try again
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="qb__prompt">
                <Markdown content={q.prompt} />
              </div>

              {q.kind === 'choice' ? (
                <div className="qb__options">
                  {(q.choices ?? []).map((opt) => {
                    const selected = choice[q.id] === opt.id;
                    const showCorrect = verdict && opt.id === q.correctChoiceId;
                    const showWrong = verdict === 'wrong' && selected && opt.id !== q.correctChoiceId;
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        className={`qb__option${selected ? ' is-selected' : ''}${
                          showCorrect ? ' is-correct' : ''
                        }${showWrong ? ' is-wrong' : ''}`}
                        onClick={() => pickChoice(q.id, opt.id)}
                        disabled={passed}
                      >
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="qb__code">
                  <div className="code-editor">
                    <div className="code-editor__toolbar">
                      <span className="code-editor__lang">PYTHON</span>
                      <button
                        type="button"
                        className="code-editor__run"
                        onClick={() => void handleRunOne(q)}
                        disabled={running === q.id || passed}
                      >
                        {running === q.id ? runLabel : 'Run ▶'}
                      </button>
                    </div>
                    <CodeInput
                      value={code[q.id] ?? ''}
                      onChange={(value) => editCode(q.id, value)}
                      readOnly={passed}
                      minHeight="150px"
                    />
                    {output[q.id] != null && output[q.id] !== '' && (
                      <div className="code-editor__output">
                        <div className="code-editor__output-label">OUTPUT</div>
                        <pre>{output[q.id]}</pre>
                      </div>
                    )}
                  </div>
                  {q.expectedOutput != null && (
                    <p className="qb__expected">
                      Goal — your program should print:
                      <code>{q.expectedOutput}</code>
                    </p>
                  )}
                </div>
              )}

              {verdict && q.explanation && <p className="qb__explain">{q.explanation}</p>}

              {verdict === 'wrong' && onAskForHint && !passed && (
                <button
                  type="button"
                  className="qb__hint"
                  onClick={() => onAskForHint(q, describeAnswer(q))}
                >
                  <HandIcon size={14} /> Ask Maestro for a hint
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <div className="qb__foot">
        {passed ? (
          <p className="qb__passed">
            <span className="qb__passed-badge">
              <CheckIcon size={14} /> Passed
            </span>
            Nice work — you got everything. Head to the next lesson below.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="board-nav__btn board-nav__btn--primary qb__check"
              onClick={() => void handleCheck()}
              disabled={checking}
            >
              {checking ? 'Checking…' : 'Check answers'}
            </button>
            {results && (
              <span className="qb__score">
                {correctCount} of {total} correct — fix the rest and check again.
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
