import { useEffect, useRef, useState } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import { PointerIcon } from '../common/icons';

interface QA {
  question: string;
  answer: string;
}

interface Topic {
  label: string;
  intro: string;
  qas: QA[];
}

const TOPIC_INTRO =
  "Great pick. These trip up every first-year student — choose one and I'll teach it right now.";

const TOPICS: Topic[] = [
  {
    label: 'Computer Science',
    intro: TOPIC_INTRO,
    qas: [
      {
        question: 'How do I print something in Python?',
        answer:
          'You use the built-in print() function — just put whatever you want to show inside the parentheses. To print text, wrap it in quotes: print("Hello, world!"). To print a number, no quotes needed: print(42). Python runs that line and displays the result in your terminal. That single line is usually the very first program everyone writes.',
      },
      {
        question: 'What is a variable?',
        answer:
          "Think of a variable as a labeled box where you store a value so you can use it later. In Python you make one with a name, an equals sign, and a value: age = 21. After that, anywhere you write age, Python swaps in 21. You can change what's in the box anytime — age = 22 just puts a new value in the same box.",
      },
      {
        question: 'What does a for loop do?',
        answer:
          "A for loop repeats the same steps for each item in a group, so you don't have to copy-paste code. For example, for i in range(3): print(i) runs the print three times and shows 0, 1, 2. Instead of writing print three separate times, the loop does the repeating for you — that's the whole point.",
      },
    ],
  },
  {
    label: 'Business',
    intro: TOPIC_INTRO,
    qas: [
      {
        question: 'Why can a profitable company still go broke?',
        answer:
          "Profit is an opinion on paper — cash is the reality in the bank account. A company can book a sale as profit today and not collect the cash for 90 days, and if payroll is due next week, it doesn't matter how profitable the year looks on paper. Cash flow, not profit, is what actually keeps the lights on.",
      },
      {
        question: 'What is supply and demand, really?',
        answer:
          "It's less a law and more a truce — buyers want the lowest price, sellers want the highest, and the market price is just the point where enough of each side agrees to trade. Push the price up and sellers show up eager while buyers walk away; push it down and it flips. Where those two crowds meet is the price you actually see.",
      },
      {
        question: 'How does compound interest work?',
        answer:
          "Picture a snowball rolling downhill — it doesn't just collect snow, it picks up snow on top of the snow it already grabbed, so it grows faster the longer it rolls. Compound interest works the same way: you earn interest, then next period you earn interest on that interest too. Give it enough time and that snowball effect does more work than the original amount ever could.",
      },
    ],
  },
  {
    label: 'Psychology',
    intro: TOPIC_INTRO,
    qas: [
      {
        question: 'Why do embarrassing memories feel so loud?',
        answer:
          'Your amygdala — the brain’s alarm bell — tags emotionally intense moments as important and stamps them in extra vividly, the same way it would for real danger. It couldn’t tell the difference between "tripped in front of the class" and "actual threat," so it filed both as urgent. That’s why the memory replays louder than a thousand ordinary Tuesdays.',
      },
      {
        question: 'What is confirmation bias?',
        answer:
          'Your brain acts like a lawyer building a case, not a judge weighing the evidence — it goes looking for facts that support what it already believes and quietly skips the ones that don’t. That’s confirmation bias: not lying to yourself, just never calling the witnesses who’d disagree. Noticing it starts with asking, "what would change my mind?"',
      },
      {
        question: 'Does venting anger actually help?',
        answer:
          'Not really — studies on "catharsis" find that punching pillows or yelling tends to rehearse the anger and keep it hot rather than burn it off. What actually works is reappraisal: reframing the situation ("they’re stressed too, not out to get me") so the emotion has less fuel to begin with. Venting feels productive in the moment; reframing is what actually cools you down.',
      },
    ],
  },
];

type Phase = 'idle' | 'typing' | 'answered';

const TYPING_DELAY_MS = 1400;

interface TryItLiveWidgetProps {
  /** Called when the visitor taps "Start learning" — hands off to signup. */
  onStartLearning: () => void;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function TryItLiveWidget({ onStartLearning }: TryItLiveWidgetProps) {
  const [topic, setTopic] = useState<number | null>(null);
  const [question, setQuestion] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  // The answer streams in word by word (see `revealAnswer`); `revealedAnswer`
  // is what's shown so far, and `revealDone` gates the footer so "Ask
  // another"/"Start learning" don't appear mid-sentence.
  const [revealedAnswer, setRevealedAnswer] = useState('');
  const [revealDone, setRevealDone] = useState(false);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Bumped on every reset so an in-flight reveal loop knows to stop appending
  // (e.g. the visitor picks another question before the last one finished typing).
  const revealToken = useRef(0);

  useEffect(
    () => () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      revealToken.current++;
    },
    [],
  );

  function clearPending() {
    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
      typingTimeout.current = null;
    }
    revealToken.current++;
  }

  // Reveals `text` word by word with human-ish jitter and longer pauses after
  // sentence/clause endings, so it reads like Maestro is actually typing the
  // answer rather than pasting it in. Bails out if `clearPending` invalidated
  // this run (a newer question was picked, or the widget reset) in the meantime.
  async function revealAnswer(text: string, token: number) {
    const chunks = text.match(/\s*\S+/g) ?? [text];
    let acc = '';
    for (const chunk of chunks) {
      if (revealToken.current !== token) return;
      acc += chunk;
      setRevealedAnswer(acc);
      const trimmed = chunk.trim();
      let delay = 22 + Math.random() * 22;
      if (/[.?!]["')]?$/.test(trimmed)) delay += 160;
      else if (/[,;:]["')]?$/.test(trimmed)) delay += 60;
      await sleep(delay);
    }
    if (revealToken.current === token) setRevealDone(true);
  }

  function pickTopic(index: number) {
    clearPending();
    setTopic(index);
    setQuestion(null);
    setPhase('idle');
  }

  function pickQuestion(index: number) {
    clearPending();
    const token = revealToken.current;
    const answerText = TOPICS[topic!].qas[index].answer;
    setQuestion(index);
    setPhase('typing');
    setRevealedAnswer('');
    setRevealDone(false);
    typingTimeout.current = setTimeout(() => {
      setPhase('answered');
      void revealAnswer(answerText, token);
    }, TYPING_DELAY_MS);
  }

  function pickDifferentDegree() {
    clearPending();
    setTopic(null);
    setQuestion(null);
    setPhase('idle');
  }

  function askAnother() {
    clearPending();
    setQuestion(null);
    setPhase('idle');
  }

  const activeTopic = topic !== null ? TOPICS[topic] : null;
  const activeQA = activeTopic && question !== null ? activeTopic.qas[question] : null;

  return (
    <div className="tw-stage">
      <div className="tw-card">
        <div className="tw-card__header">
          <span className="tw-avatar">
            <img src={maestroIcon} alt="" width={20} height={20} />
          </span>
          <span className="tw-header__meta">
            <span className="tw-header__name">Maestro · your tutor</span>
            <span className="tw-header__sub">Open session · no sign-up</span>
          </span>
          <span className="tw-live-pill">
            <span className="tw-live-dot" aria-hidden="true" />
            Live now
          </span>
        </div>

        <div className="tw-body">
          <p className="tw-msg tw-msg--tutor">
            Hi — I&rsquo;m Maestro. Which degree are you curious about?
          </p>

          {!activeTopic && (
            <div className="tw-chip-group">
              <span className="tw-chip-hint">
                <span className="tw-chip-hint__icon">
                  <PointerIcon size={12} />
                </span>
                Tap one to try it
              </span>
              {TOPICS.map((t, i) => (
                <button
                  type="button"
                  key={t.label}
                  className="tw-chip"
                  onClick={() => pickTopic(i)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {activeTopic && (
            <p className="tw-msg tw-msg--student" key={`topic-msg-${topic}`}>
              {activeTopic.label}
            </p>
          )}

          {activeTopic && (
            <p className="tw-msg tw-msg--tutor" key={`topic-intro-${topic}`}>
              {activeTopic.intro}
            </p>
          )}

          {activeTopic && question === null && (
            <div className="tw-chip-group" key={`q-chips-${topic}`}>
              {activeTopic.qas.map((qa, i) => (
                <button
                  type="button"
                  key={qa.question}
                  className="tw-chip"
                  onClick={() => pickQuestion(i)}
                >
                  {qa.question}
                </button>
              ))}
              <button
                type="button"
                className="tw-different-link"
                onClick={pickDifferentDegree}
              >
                Pick a different degree
              </button>
            </div>
          )}

          {activeQA && (
            <p className="tw-msg tw-msg--student" key={`q-msg-${topic}-${question}`}>
              {activeQA.question}
            </p>
          )}

          {activeQA && phase === 'typing' && (
            <div
              className="tw-msg tw-msg--tutor tw-typing"
              key={`typing-${topic}-${question}`}
              aria-label="Maestro is typing"
            >
              <span className="tw-typing__dot" />
              <span className="tw-typing__dot" />
              <span className="tw-typing__dot" />
            </div>
          )}

          {activeQA && phase === 'answered' && (
            <p className="tw-msg tw-msg--tutor" key={`answer-${topic}-${question}`}>
              {revealedAnswer}
              {!revealDone && <span className="tw-cursor" aria-hidden="true" />}
            </p>
          )}
        </div>

        {activeQA && phase === 'answered' && revealDone && (
          <div className="tw-footer">
            <p className="tw-footer__note">
              That&rsquo;s your tutor. Now imagine it for a whole degree.
            </p>
            <div className="tw-footer__actions">
              <button
                type="button"
                className="tw-pill-btn tw-pill-btn--ghost"
                onClick={askAnother}
              >
                Ask another
              </button>
              <button
                type="button"
                className="tw-pill-btn tw-pill-btn--primary"
                onClick={onStartLearning}
              >
                Start learning
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
