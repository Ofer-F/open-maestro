import { useEffect, useMemo, useState } from 'react';
import { coursesWithContent, findLesson, program } from './curriculum/program';
import { Breadcrumb, type Crumb } from './components/common/Breadcrumb';
import { RoadmapScreen } from './components/screens/RoadmapScreen';
import { CourseScreen } from './components/screens/CourseScreen';
import { LessonScreen } from './components/screens/LessonScreen';
import { ModelStatusBar } from './components/common/ModelStatusBar';
import { Landing, OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { PracticeScreen } from './components/screens/PracticeScreen';
import { HomeIcon, LogOutIcon, MoonIcon, SunIcon } from './components/common/icons';
import { useTheme } from './hooks/useTheme';
import { PRACTICE_HASH_PREFIX, readDrillFromLocation } from './utils/practiceDrill';

type Screen = 'roadmap' | 'course' | 'lesson';

/** localStorage flag: set once the landing + onboarding flow is completed. */
const ONBOARDED_KEY = 'maestro.onboarded';

export function App() {
  const [theme, toggleTheme] = useTheme();
  // Shared practice drills carry their payload in the URL hash. Scanning the QR
  // (or opening the link) drops the phone straight into the drill — ahead of
  // onboarding and the model gate, since the drill needs neither.
  const [drill, setDrill] = useState(() => readDrillFromLocation());
  useEffect(() => {
    const onHashChange = () => setDrill(readDrillFromLocation());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [onboarded, setOnboarded] = useState(
    () => localStorage.getItem(ONBOARDED_KEY) === '1',
  );
  // The tutor model (and, before it, personal preferences) is loaded inside
  // `OnboardingFlow` itself now, so both a returning and a freshly onboarded
  // student land straight on their roadmap.
  const [screen, setScreen] = useState<Screen>('roadmap');
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  // Lets an already-onboarded student revisit the marketing/sign-in home page
  // without losing their place — "Start free"/"Sign in" just dismiss it again,
  // since they're already signed in locally.
  const [showLanding, setShowLanding] = useState(false);

  const course = useMemo(
    () => program.courses.find((c) => c.courseId === courseId) ?? null,
    [courseId],
  );
  const module = useMemo(
    () => course?.modules.find((m) => m.lessons.length > 0) ?? null,
    [course],
  );
  const active = useMemo(() => (lessonId ? findLesson(lessonId) : null), [lessonId]);

  function openCourse(id: string) {
    setCourseId(id);
    setScreen('course');
  }

  function openLesson(id: string) {
    setLessonId(id);
    setScreen('lesson');
  }

  // Jumps straight into a lesson from the degree-progress "Continue" CTA,
  // skipping the course/lesson-path screen — needs both ids set together so
  // the `module` lookup (derived from courseId) actually matches.
  function continueCourse(courseId: string, lessonId: string) {
    setCourseId(courseId);
    setLessonId(lessonId);
    setScreen('lesson');
  }

  // Ends the session and drops back to the landing page. This only clears
  // the "onboarded" flag — progress, notes, and the Pro trial are tied to
  // this device, not this session, so signing back in picks up right where
  // it left off.
  function logOut() {
    localStorage.removeItem(ONBOARDED_KEY);
    setOnboarded(false);
    setScreen('roadmap');
    setCourseId(null);
    setLessonId(null);
    setShowLanding(false);
  }

  const segments: Crumb[] = [
    {
      label: program.programTitle,
      onClick: () => setScreen('roadmap'),
      current: screen === 'roadmap',
    },
  ];
  if (screen !== 'roadmap' && course) {
    segments.push({
      label: course.courseId,
      onClick: () => setScreen('course'),
      current: screen === 'course',
    });
  }
  if (screen === 'lesson' && active) {
    segments.push({ label: active.lesson.lessonTitle, current: true });
  }

  if (drill) {
    return (
      <div className="app" data-theme={theme}>
        <PracticeScreen
          drill={drill}
          onExit={() => {
            // Drop the practice payload from the URL and fall back to the app.
            if (window.location.hash.startsWith(PRACTICE_HASH_PREFIX)) {
              history.replaceState(
                null,
                '',
                window.location.pathname + window.location.search,
              );
            }
            setDrill(null);
          }}
        />
      </div>
    );
  }

  if (!onboarded) {
    return (
      <OnboardingFlow
        onComplete={() => {
          localStorage.setItem(ONBOARDED_KEY, '1');
          setOnboarded(true);
        }}
      />
    );
  }

  if (showLanding) {
    return (
      <div className="app" data-theme={theme}>
        <Landing
          onStart={() => setShowLanding(false)}
          onSignIn={() => setShowLanding(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>
    );
  }

  const themeToggle = (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  );

  const homeButton = (
    <button
      type="button"
      className="home-btn"
      onClick={() => setShowLanding(true)}
      aria-label="Back to home"
      title="Back to home"
    >
      <HomeIcon size={16} />
    </button>
  );

  const logOutButton = (
    <button type="button" className="logout-btn" onClick={logOut}>
      <LogOutIcon size={15} /> Log out
    </button>
  );

  return (
    <div className="app" data-theme={theme}>
      <div className="app-topbar">
        <div className="app-topbar__left">
          {homeButton}
          <Breadcrumb segments={segments} />
        </div>
        <div className="app-topbar__right">
          {themeToggle}
          {logOutButton}
        </div>
      </div>
      {screen === 'lesson' && module && active ? (
        <>
          <div className="model-bar-wrap">
            <ModelStatusBar hideWhenReady />
          </div>
          <LessonScreen
            key={active.lesson.lessonId}
            module={module}
            lesson={active.lesson}
            onNext={openLesson}
            onBack={() => setScreen('course')}
          />
        </>
      ) : screen === 'roadmap' ? (
        <div className="roadmap">
          <ModelStatusBar hideWhenReady />
          <RoadmapScreen
            onOpenCourse={(id) => {
              const found = coursesWithContent().some((c) => c.courseId === id);
              if (found) openCourse(id);
            }}
            onContinue={continueCourse}
          />
        </div>
      ) : (
        <div className="column">
          <ModelStatusBar hideWhenReady />
          {screen === 'course' && course && module && (
            <CourseScreen course={course} module={module} onOpenLesson={openLesson} />
          )}
        </div>
      )}
    </div>
  );
}
