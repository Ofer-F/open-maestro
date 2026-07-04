import { useRef, useState, type FormEvent } from 'react';
import maestroIcon from '../../assets/maestro-icon.png';
import { getOnboardingProfile, saveOnboardingProfile, MOCK_ACCOUNT_NAME } from '../../utils/onboarding';
import { useTheme, type Theme } from '../../hooks/useTheme';
import { PlanSelectionScreen } from './PlanSelectionScreen';
import { TryItLiveWidget } from './TryItLiveWidget';
import {
  AppleIcon,
  ArrowRight,
  BarChartIcon,
  BoltIcon,
  BookIcon,
  BrainIcon,
  BriefcaseIcon,
  CalendarIcon,
  CapIcon,
  CheckIcon,
  ChevronLeft,
  ClockIcon,
  CodeIcon,
  GlobeIcon,
  GoogleIcon,
  MoonIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SparkIcon,
  StarIcon,
  SunIcon,
  SunriseIcon,
  SunsetIcon,
  TrendUpIcon,
  UserIcon,
  XIcon,
} from '../common/icons';

type Tone = 'evergreen' | 'lavender' | 'sunset' | 'gold';
type IconComp = (props: { size?: number }) => JSX.Element;

interface Option {
  label: string;
  sublabel?: string;
  tone: Tone;
  Icon: IconComp;
}

interface Question {
  id: string;
  summaryLabel: string;
  title: string;
  subtitle: string;
  options: Option[];
}

const QUESTIONS: Question[] = [
  {
    id: 'motivation',
    summaryLabel: 'Motivation',
    title: 'What brings you to Maestro?',
    subtitle: 'Your guide uses this to shape your path.',
    options: [
      { label: 'Earn my degree', tone: 'evergreen', Icon: CapIcon },
      { label: 'Advance my career', tone: 'lavender', Icon: TrendUpIcon },
      { label: 'Change my field', tone: 'sunset', Icon: RefreshIcon },
      { label: 'Learn for life', tone: 'gold', Icon: SparkIcon },
    ],
  },
  {
    id: 'subject',
    summaryLabel: 'First subject',
    title: 'What do you want to study first?',
    subtitle: 'You can add more subjects any time.',
    options: [
      { label: 'Business', tone: 'evergreen', Icon: BriefcaseIcon },
      { label: 'Computer Science', tone: 'lavender', Icon: CodeIcon },
      { label: 'Psychology', tone: 'sunset', Icon: BrainIcon },
      { label: 'Data Science', tone: 'gold', Icon: BarChartIcon },
    ],
  },
  {
    id: 'goal',
    summaryLabel: 'Weekly goal',
    title: "What's your weekly goal?",
    subtitle: 'Small and steady beats cramming.',
    options: [
      { label: '3 hrs', sublabel: 'Casual', tone: 'evergreen', Icon: ClockIcon },
      { label: '6 hrs', sublabel: 'Steady', tone: 'lavender', Icon: ClockIcon },
      { label: '10 hrs', sublabel: 'Focused', tone: 'sunset', Icon: ClockIcon },
      { label: 'Full-time', sublabel: 'All in', tone: 'gold', Icon: BoltIcon },
    ],
  },
  {
    id: 'time',
    summaryLabel: 'Study time',
    title: 'When do you study best?',
    subtitle: "We'll nudge you at the right time.",
    options: [
      { label: 'Morning', tone: 'gold', Icon: SunriseIcon },
      { label: 'Midday', tone: 'sunset', Icon: SunIcon },
      { label: 'Evening', tone: 'lavender', Icon: SunsetIcon },
      { label: 'Late night', tone: 'evergreen', Icon: MoonIcon },
    ],
  },
];

// Screen order: landing -> sign in/up -> model loading -> personal
// preferences (meet-Maestro + the N questions + all-set) -> the app.
const LANDING = 0;
const SIGNIN = 1;
const MODEL_LOADING = 2;
const MEET = 3;
const FIRST_QUESTION = 4;
const DONE = FIRST_QUESTION + QUESTIONS.length;

interface OnboardingFlowProps {
  /** Called when the student finishes onboarding and enters the app. */
  onComplete: () => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [theme, toggleTheme] = useTheme();
  const [step, setStep] = useState(LANDING);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const next = () => setStep((s) => Math.min(DONE, s + 1));
  const back = () => setStep((s) => Math.max(LANDING, s - 1));

  function choose(questionId: string, optionIndex: number) {
    setAnswers((a) => ({ ...a, [questionId]: optionIndex }));
  }

  function restart() {
    setAnswers({});
    setStep(FIRST_QUESTION);
  }

  // After the (mock) Google/Apple account screen: new students go on to set
  // their personal preferences, while a returning student — one who already has
  // a saved onboarding profile — skips straight into the app.
  function afterSignIn() {
    if (Object.keys(getOnboardingProfile()).length > 0) onComplete();
    else next();
  }

  // Persist the resolved answers (question id → chosen label) so the rest of the
  // app can personalize — e.g. the first lesson greets the student in light of
  // their motivation — then hand off to the app.
  function finish() {
    const profile: Record<string, string> = {};
    for (const q of QUESTIONS) {
      const choice = answers[q.id];
      if (choice !== undefined) profile[q.id] = q.options[choice].label;
    }
    saveOnboardingProfile(profile);
    onComplete();
  }

  return (
    <div className="app ob" data-theme={theme}>
      {step === LANDING && (
        <Landing
          onStart={next}
          onSignIn={next}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
      {step !== LANDING && (
        <div className="ob-topbar">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      )}
      {step === SIGNIN && <SignInStep onBack={back} onContinue={afterSignIn} />}
      {step === MODEL_LOADING && <PlanSelectionScreen onContinue={next} />}
      {step === MEET && <MeetMaestro onBack={back} onContinue={next} />}
      {step >= FIRST_QUESTION && step < DONE && (
        <QuestionStep
          question={QUESTIONS[step - FIRST_QUESTION]}
          index={step - FIRST_QUESTION}
          total={QUESTIONS.length}
          selected={answers[QUESTIONS[step - FIRST_QUESTION].id]}
          onSelect={(i) => choose(QUESTIONS[step - FIRST_QUESTION].id, i)}
          onBack={back}
          onContinue={next}
        />
      )}
      {step === DONE && <AllSet answers={answers} onStart={finish} onRestart={restart} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Landing (marketing hero)                                            */
/* ------------------------------------------------------------------ */

export function Landing({
  onStart,
  onSignIn,
  theme,
  onToggleTheme,
}: {
  onStart: () => void;
  onSignIn: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const featuresRef = useRef<HTMLDivElement>(null);

  return (
    <div className="ob-landing">
      <nav className="ob-nav">
        <div className="ob-logo">
          <span className="ob-logo__badge">
            <img src={maestroIcon} alt="maestro" width={32} height={32} />
          </span>
          <span>maestro</span>
        </div>
        <div className="ob-nav__actions">
          <button
            type="button"
            className="ob-link"
            onClick={() => featuresRef.current?.scrollIntoView({ behavior: 'smooth' })}
          >
            How it works
          </button>
          <button type="button" className="ob-link">
            Programs
          </button>
          <button type="button" className="ob-link" onClick={onSignIn}>
            Sign in
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </nav>

      <div className="ob-hero">
        <div className="ob-hero__copy">
          <span className="ob-eyebrow">THE AI-NATIVE UNIVERSITY</span>
          <h1 className="ob-hero__title">A university that adapts to you</h1>
          <p className="ob-hero__sub">
            Accredited degrees. An AI guide in your corner. Bite-size lessons that fit
            real life.
          </p>
          <div className="ob-hero__cta">
            <button type="button" className="ob-btn ob-btn--primary" onClick={onStart}>
              Start free <ArrowRight />
            </button>
            <span className="ob-hero__note">Free to start · no card needed</span>
          </div>

          <div className="ob-trust">
            <div className="ob-trust__avatars">
              <span className="ob-av ob-av--evergreen">A</span>
              <span className="ob-av ob-av--lavender">R</span>
              <span className="ob-av ob-av--sunset">M</span>
              <span className="ob-av ob-av--gold">+</span>
            </div>
            <div className="ob-trust__text">
              <span className="ob-stars">
                <StarIcon />
                <StarIcon />
                <StarIcon />
                <StarIcon />
                <StarIcon />
              </span>
              <span>
                Join <strong>50,000+</strong> learners
              </span>
            </div>
          </div>
        </div>

        <TryItLiveWidget onStartLearning={onStart} />
      </div>

      <div className="ob-stats">
        <Stat
          icon={<ShieldCheckIcon size={24} />}
          tone="evergreen"
          value="Accredited"
          label="degrees, fully recognized"
        />
        <Stat
          icon={<StarIcon size={22} />}
          tone="gold"
          value="4.9"
          label="average learner rating"
        />
        <Stat
          icon={<GlobeIcon size={24} />}
          tone="lavender"
          value="50k+"
          label="learners worldwide"
        />
      </div>

      <button type="button" className="ob-meet" onClick={onStart}>
        <span className="ob-meet__icon">
          <img src={maestroIcon} alt="" width={40} height={40} />
        </span>
        <span className="ob-meet__body">
          <span className="ob-meet__title">Meet Maestro, your AI guide</span>
          <span className="ob-meet__sub">
            A tutor that knows your goals and adapts to every step.
          </span>
        </span>
        <span className="ob-btn ob-btn--light ob-meet__cta">
          Continue <ArrowRight />
        </span>
      </button>

      <div className="ob-features" ref={featuresRef}>
        <Feature
          tone="evergreen"
          icon={<ShieldCheckIcon size={26} />}
          title="Private by design"
          desc="Your tutor runs on your device. Your questions never leave the browser."
        />
        <Feature
          tone="lavender"
          icon={<BookIcon size={28} />}
          title="Grounded in the lesson"
          desc="Answers come straight from the coursework — no invented facts."
        />
        <Feature
          tone="gold"
          icon={<SparkIcon size={24} />}
          title="Free to start"
          desc="The core tutor costs $0 to run, so you can learn as much as you like."
        />
      </div>
    </div>
  );
}

function Feature({
  tone,
  icon,
  title,
  desc,
}: {
  tone: Tone;
  icon: JSX.Element;
  title: string;
  desc: string;
}) {
  return (
    <div className="ob-feature">
      <span className={`ob-icon ob-icon--${tone}`}>{icon}</span>
      <span className="ob-feature__title">{title}</span>
      <span className="ob-feature__desc">{desc}</span>
    </div>
  );
}

function Stat({
  icon,
  tone,
  value,
  label,
}: {
  icon: JSX.Element;
  tone: Tone;
  value: string;
  label: string;
}) {
  return (
    <div className="ob-stat">
      <span className={`ob-icon ob-icon--${tone} ob-icon--sm`}>{icon}</span>
      <span className="ob-stat__body">
        <span className="ob-stat__value">{value}</span>
        <span className="ob-stat__label">{label}</span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sign in / sign up                                                   */
/* ------------------------------------------------------------------ */

function SignInStep({
  onBack,
  onContinue,
}: {
  onBack: () => void;
  onContinue: () => void;
}) {
  const [googleOpen, setGoogleOpen] = useState(false);
  const [manual, setManual] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function submitManual(e: FormEvent) {
    e.preventDefault();
    onContinue();
  }

  return (
    <div className="ob-card">
      <button type="button" className="ob-back" onClick={onBack} aria-label="Go back">
        <ChevronLeft size={20} />
      </button>
      <div className="ob-card__center">
        <span className="ob-mascot">
          <img src={maestroIcon} alt="" width={64} height={64} />
        </span>
        <h2 className="ob-card__title">Sign in or sign up</h2>
        <p className="ob-card__sub">
          Continue with an account to save your progress across devices.
        </p>

        {!manual ? (
          <>
            <div className="ob-signin__options">
              <button
                type="button"
                className="ob-signin__btn"
                onClick={() => setGoogleOpen(true)}
              >
                <GoogleIcon size={18} /> Continue with Google
              </button>
              <button type="button" className="ob-signin__btn" onClick={onContinue}>
                <AppleIcon size={18} /> Continue with Apple
              </button>
            </div>
            <button
              type="button"
              className="ob-signin__manual-link"
              onClick={() => setManual(true)}
            >
              Sign in manually
            </button>
          </>
        ) : (
          <form className="ob-signin__form" onSubmit={submitManual}>
            <label className="ob-signin__label" htmlFor="signin-email">
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              className="ob-signin__input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="ob-signin__label" htmlFor="signin-password">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              className="ob-signin__input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit" className="ob-btn ob-btn--light ob-btn--wide">
              Continue
            </button>
            <button
              type="button"
              className="ob-signin__manual-link"
              onClick={() => setManual(false)}
            >
              Back to sign-in options
            </button>
          </form>
        )}
      </div>

      {googleOpen && (
        <GoogleChooserModal
          onContinue={() => {
            setGoogleOpen(false);
            onContinue();
          }}
          onCancel={() => setGoogleOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * A believable stand-in for the real Google account chooser — this app has
 * no OAuth behind it, but the demo should still feel like something happened
 * when you click "Continue with Google".
 */
function GoogleChooserModal({
  onContinue,
  onCancel,
}: {
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-center">
      <div className="modal-card" role="dialog" aria-modal="true">
        <button
          type="button"
          className="modal-card__close"
          onClick={onCancel}
          aria-label="Close"
        >
          <XIcon size={14} />
        </button>
        <GoogleIcon size={28} />
        <h2 className="modal-card__title">Sign in with Google</h2>
        <p className="modal-card__body">to continue to Maestro</p>
        <button type="button" className="google-chooser__account" onClick={onContinue}>
          <span className="google-chooser__avatar">
            <UserIcon size={18} />
          </span>
          <span className="google-chooser__body">
            <span className="google-chooser__name">{MOCK_ACCOUNT_NAME}</span>
            <span className="google-chooser__email">ofer.feinstein@gmail.com</span>
          </span>
        </button>
        <button type="button" className="modal-card__ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meet Maestro                                                        */
/* ------------------------------------------------------------------ */

function MeetMaestro({
  onBack,
  onContinue,
}: {
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="ob-card">
      <button type="button" className="ob-back" onClick={onBack} aria-label="Go back">
        <ChevronLeft size={20} />
      </button>
      <div className="ob-card__center">
        <span className="ob-mascot">
          <img src={maestroIcon} alt="" width={64} height={64} />
        </span>
        <h2 className="ob-card__title">
          Hi, I&rsquo;m Maestro.
          <br />
          I&rsquo;ll be your personal tutor.
        </h2>
        <p className="ob-card__sub">A few quick questions so I know you better!</p>
      </div>
      <div className="ob-card__footer">
        <button
          type="button"
          className="ob-btn ob-btn--light ob-btn--wide"
          onClick={onContinue}
        >
          Continue <ArrowRight />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Question step                                                       */
/* ------------------------------------------------------------------ */

function QuestionStep({
  question,
  index,
  total,
  selected,
  onSelect,
  onBack,
  onContinue,
}: {
  question: Question;
  index: number;
  total: number;
  selected: number | undefined;
  onSelect: (optionIndex: number) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="ob-card">
      <div className="ob-progress">
        <button
          type="button"
          className="ob-back ob-back--inline"
          onClick={onBack}
          aria-label="Go back"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="ob-progress__track">
          {Array.from({ length: total }).map((_, i) => (
            <span
              key={i}
              className={`ob-progress__seg${i <= index ? ' is-filled' : ''}`}
            />
          ))}
        </div>
        <span className="ob-progress__count">
          {index + 1} / {total}
        </span>
      </div>

      <div className="ob-card__center">
        <span className="ob-mascot ob-mascot--sm">
          <img src={maestroIcon} alt="" width={48} height={48} />
        </span>
        <h2 className="ob-card__title">{question.title}</h2>
        <p className="ob-card__sub">{question.subtitle}</p>

        <div className="ob-options">
          {question.options.map((opt, i) => {
            const Icon = opt.Icon;
            return (
              <button
                type="button"
                key={opt.label}
                className={`ob-option${selected === i ? ' is-selected' : ''}`}
                onClick={() => onSelect(i)}
              >
                <span className={`ob-icon ob-icon--${opt.tone}`}>
                  <Icon size={26} />
                </span>
                <span className="ob-option__label">{opt.label}</span>
                {opt.sublabel && <span className="ob-option__sub">{opt.sublabel}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ob-card__footer">
        <button
          type="button"
          className="ob-btn ob-btn--light ob-btn--wide"
          onClick={onContinue}
          disabled={selected === undefined}
        >
          Continue <ArrowRight />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* All set                                                             */
/* ------------------------------------------------------------------ */

function AllSet({
  answers,
  onStart,
  onRestart,
}: {
  answers: Record<string, number>;
  onStart: () => void;
  onRestart: () => void;
}) {
  // Demo-only: there's no real calendar integration, just a visible toggle
  // (idempotent, matching the "Save notes" pattern used elsewhere).
  const [calendarSynced, setCalendarSynced] = useState(false);

  return (
    <div className="ob-card">
      <div className="ob-card__center">
        <span className="ob-check">
          <svg
            width={30}
            height={30}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#141311"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12l5 5L19 7" />
          </svg>
        </span>
        <h2 className="ob-card__title">You&rsquo;re all set.</h2>
        <p className="ob-card__sub">Here&rsquo;s the plan your guide built for you.</p>

        <div className="ob-summary">
          {QUESTIONS.map((q) => {
            const choice = answers[q.id];
            const opt = choice !== undefined ? q.options[choice] : undefined;
            if (!opt) return null;
            const Icon = opt.Icon;
            return (
              <div className="ob-summary__item" key={q.id}>
                <span className={`ob-icon ob-icon--${opt.tone} ob-icon--sm`}>
                  <Icon size={20} />
                </span>
                <span className="ob-summary__body">
                  <span className="ob-summary__label">
                    {q.summaryLabel.toUpperCase()}
                  </span>
                  <span className="ob-summary__value">{opt.label}</span>
                </span>
              </div>
            );
          })}
        </div>

        <div className="ob-calendar">
          <span className="ob-icon ob-icon--lavender ob-icon--sm">
            <CalendarIcon size={20} />
          </span>
          <span className="ob-calendar__body">
            <span className="ob-calendar__title">Sync with your calendar</span>
            <span className="ob-calendar__sub">
              Add your lesson schedule so study time shows up automatically.
            </span>
          </span>
          {calendarSynced ? (
            <span className="ob-calendar__done">
              <CheckIcon size={12} /> Synced
            </span>
          ) : (
            <button
              type="button"
              className="ob-calendar__btn"
              onClick={() => setCalendarSynced(true)}
            >
              Connect
            </button>
          )}
        </div>
      </div>

      <div className="ob-card__footer">
        <button
          type="button"
          className="ob-btn ob-btn--primary ob-btn--wide"
          onClick={onStart}
        >
          Start my first lesson
        </button>
        <button type="button" className="ob-restart" onClick={onRestart}>
          Start over
        </button>
      </div>
    </div>
  );
}
