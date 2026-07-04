/**
 * Types mirroring the shape of `data/program.json`.
 * A Program contains Courses, each Course has Modules, each Module has Lessons.
 */

/**
 * A single slide in a Presentation Mode deck (see docs/PRESENTATION_MODE.md §2).
 * The board is a static, pre-authored presentation: each slide is what the
 * student SEES, and `narration` is what Maestro "says" about it — both authored
 * before class, so nothing is generated at runtime.
 */
export interface BoardSlide {
  /** Stable id for React keys + "student is on slide X" chat context. */
  id: string;
  /** Optional slide heading. */
  title?: string;
  /** The board content (Markdown). What the student sees. */
  body: string;
  /** Optional fenced code sample rendered on the board. */
  code?: string;
  /** Optional image/diagram asset path (reserved for future use). */
  image?: string;
  /**
   * What Maestro says about this slide — pre-generated and grounded in `body`,
   * shown beside the board. Never invented at runtime.
   */
  narration: string;
}

/** One selectable answer in a multiple-choice quiz question. */
export interface QuizChoice {
  id: string;
  text: string;
}

/**
 * A single end-of-lesson quiz question (docs/PRESENTATION_MODE.md). Static and
 * pre-authored (never generated at runtime), graded deterministically:
 * - `choice` — multiple choice; correct when the picked id is `correctChoiceId`.
 * - `code`   — the student writes Python that is executed (Pyodide) and graded
 *   by comparing its stdout to `expectedOutput` (trimmed). This is what powers
 *   the "write code to pass" moment in the demo.
 */
export interface QuizQuestion {
  id: string;
  kind: 'choice' | 'code';
  prompt: string;
  /** `choice` only. */
  choices?: QuizChoice[];
  correctChoiceId?: string;
  /** `code` only: optional starter code shown in the editor. */
  starter?: string;
  /** `code` only: the exact stdout a correct program must print. */
  expectedOutput?: string;
  /** Optional one-line teaching aid revealed after grading. */
  explanation?: string;
}

/**
 * The end-of-lesson quiz. The student must answer every question correctly to
 * complete the lesson and unlock the next one (gating lives in
 * `useLessonPresentation`). Authored from the lesson's `masteryOutcomes`.
 */
export interface Quiz {
  questions: QuizQuestion[];
}

export interface Lesson {
  lessonId: string;
  lessonTitle: string;
  content: string;
  /**
   * A pre-authored opening message shown to the student when they first enter
   * this lesson. Present only on the first lesson of a module: it recaps the
   * previous lesson, briefs today's lesson, and connects the two. Optional —
   * lessons without it fall back to the dynamic kickoff.
   */
  firstMessage?: string;
  /**
   * What the student should be able to do by the end of the lesson. Used to
   * model-judge mastery (gating the quiz + "Next lesson"). Optional: some
   * lessons (e.g. unit reviews) have none.
   */
  masteryOutcomes?: string[];
  /**
   * Presentation Mode deck (docs/PRESENTATION_MODE.md). When present, this
   * lesson renders as a static slide deck with pre-generated narration instead
   * of the live teaching board. Optional — lessons without it use the live board.
   */
  slides?: BoardSlide[];
  /**
   * End-of-lesson quiz shown after the last slide (Presentation Mode). Passing
   * it is required to complete the lesson and unlock the next one. Optional —
   * lessons without it complete on reaching the final slide.
   */
  quiz?: Quiz;
  /**
   * Extra reference material for the raise-a-hand chat (docs/PRESENTATION_MODE.md
   * §6b). Deeper authored facts the tutor MAY use to answer questions but that are
   * never shown on the board/slides — it *widens the closed knowledge base*, it
   * does not relax the refusal contract. Only consulted by the grounded chat
   * (`includeKnowledgeBase`), never the teaching board. Optional.
   */
  knowledgeBase?: string;
}

export interface Module {
  moduleId: string;
  moduleTitle: string;
  lessons: Lesson[];
}

export interface Course {
  courseId: string;
  courseTitle: string;
  /** 1-indexed academic year. */
  academicYear: number;
  /** 0-indexed term within the overall program timeline. */
  term: number;
  modules: Module[];
}

export interface Program {
  programId: string;
  programTitle: string;
  courses: Course[];
}
