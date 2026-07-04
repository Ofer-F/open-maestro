# Maestro Open

> A local-first, **$0-COGS** AI tutoring platform that runs **Llama-3.2-3B-Instruct** entirely in the browser via **Sipp / WebGPU** — no backend, no per-token inference cost.

Maestro Open delivers pre-authored, slide-based lessons ("Presentation Mode") augmented by a live **raise-a-hand** AI tutor. The tutor is powered by a single on-device 3B model orchestrated as a **three-agent pipeline** (Router → Tutor → conditional Critic), with **Pyodide** for real Python execution and code verification. All progress, chat history, and notes are stored locally (localStorage / IndexedDB).

---

## Table of Contents

- [Highlights](#highlights)
- [Tech Stack](#tech-stack)
- [Platform Architecture](#platform-architecture)
- [AI Subsystem](#ai-subsystem)
- [Data Model](#data-model)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Evaluation Harness](#evaluation-harness)
- [Configuration](#configuration)
- [Deployment](#deployment)

---

## Highlights

- **Zero server, zero inference COGS.** The model runs client-side on WebGPU. The app is a static SPA.
- **One model, three roles.** A Router, a Tutor, and a Critic are differentiated by system prompts — not by separate models — and coordinated by a deterministic TypeScript orchestrator.
- **Grounded, verifiable answers.** The Critic re-runs any drafted Python through Pyodide and corrects the Tutor before the student ever sees the answer.
- **Local-first persistence.** Progress, chat sessions, and notes live in `localStorage` and IndexedDB.
- **Offline-capable.** A service worker caches the app shell in production.
- **Headless eval harness.** Scenario, failure-mode, and correctness suites run in Node against any OpenAI-compatible endpoint.

---

## Tech Stack

| Category | Choice |
|----------|--------|
| Language | TypeScript 5.6 (strict) |
| UI | React 18.3 |
| Build tool | Vite 6 (`@vitejs/plugin-react`) |
| Local LLM runtime | `@sipphq/sipp` (WebGPU, Web Worker, GGUF) |
| Python runtime | Pyodide 0.26.4 (jsDelivr CDN) |
| Code editor | CodeMirror 6 (Python lang, VS Code theme) |
| Markdown | `react-markdown` |
| QR codes | `qrcode` (mobile practice drills) |
| Lint / format | ESLint 9 + Prettier 3 |

External runtime dependencies loaded from CDN (not npm): the **GGUF model weights** (~2 GB from Hugging Face) and **Pyodide**.

---

## Platform Architecture

There is **no application backend**. Everything runs in the browser:

```
┌───────────────────────────────────────────────────────────────┐
│                        Browser (React SPA)                      │
│                                                                 │
│  ┌────────────┐   ┌─────────────────────────────────────────┐  │
│  │ Presentation│   │            AI Subsystem                 │  │
│  │    Mode     │   │  Router → Tutor → (conditional) Critic  │  │
│  │  (slides,   │──▶│  orchestrated in plain TypeScript       │  │
│  │  quiz, rail)│   └───────────────┬─────────────────────────┘  │
│  └────────────┘                    │                            │
│                                    ▼                            │
│                    ┌──────────────────────────┐                │
│                    │  Sipp Web Worker          │                │
│                    │  → WebGPU                 │                │
│                    │  → Llama-3.2-3B (GGUF)    │                │
│                    └──────────────────────────┘                │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Pyodide (CDN)│  │ IndexedDB /  │  │ Service Worker (prod) │  │
│  │ Python exec  │  │ localStorage │  │ offline app shell     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

### Navigation

No React Router — `src/App.tsx` is a state-based screen router:

| Screen | Trigger | Component |
|--------|---------|-----------|
| Onboarding | `localStorage maestro.onboarded !== '1'` | `OnboardingFlow` |
| Practice drill | URL hash `#practice=…` | `PracticeScreen` |
| Roadmap | default | `RoadmapScreen` |
| Course | open a course | `CourseScreen` |
| Lesson | open a lesson | `LessonScreen` → `PresentationLessonScreen` |

### Presentation Mode

Every lesson is a **pre-authored slide deck**, not a live-generated board:

- `useLessonPresentation` — slide index, quiz gating, completion.
- `SlideBoard` — static Markdown + optional code per slide.
- `LectureRail` — pre-written narration (typed-out animation) plus the **Raise a hand** chat.
- `QuizBoard` — end-of-lesson MCQ + code questions, graded via Pyodide.

The **only live inference** happens in raise-a-hand chat and workspace features (AI notes, practice-drill generation).

### State & persistence

- React `useState` / `useEffect` + `useSyncExternalStore` for lesson completion.
- `localStorage` — onboarding profile, completed lessons, Pro trial, theme.
- IndexedDB (`utils/idb.ts`) — per-lesson chat sessions and module notes.

### Styling

A single global `src/index.css` design system (CSS variables, `[data-theme="dark"]`, Wix Madefor fonts). No Tailwind or CSS-in-JS.

---

## AI Subsystem

**Design principle:** one local 3B model plays three roles, differentiated by system prompts. A **deterministic TypeScript orchestrator** (`src/agents/orchestrator.ts`) controls routing, gating, and when to invoke the Critic — the model is never trusted to police itself.

### Model

| Setting | Value |
|---------|-------|
| Model | `Llama-3.2-3B-Instruct` GGUF `Q4_K_M` (~2 GB) |
| Source | `bartowski/Llama-3.2-3B-Instruct-GGUF` (Hugging Face) |
| Context window | `N_CTX = 4096` |
| KV cache | per-agent context keys: `agent:router`, `agent:tutor`, `agent:critic` |
| Runtime | Sipp on WebGPU, in a Web Worker, weights cached in OPFS |

### The pipeline

```mermaid
flowchart TD
  A[Student message] --> B[Pass 1: Router]
  B -->|prompt_injection| R[Safe refusal]
  B -->|out_of_scope + FREEMIUM| U[Upsell card]
  B -->|challenge active| H[Hint pass · temp 0]
  B -->|needsCritic or computational| D[Pass 2: hidden Tutor draft]
  D --> E[Code check + Pyodide execution]
  E --> F[Pass 3: Critic streams corrected answer]
  B -->|otherwise| G[Pass 2: Tutor streams directly]
  F --> V[Done]
  G --> V
  H --> V
```

#### Pass 1 — Router (`src/agents/router.ts`)

A fast scope/intent classifier ("gatekeeper"). It sees only the **lesson title** (not the body — ~2× faster) and emits GBNF-grammar-constrained JSON:

```json
{ "bin": "in_scope" | "out_of_scope" | "prompt_injection",
  "intent": "explain" | "quiz" | "code_breakdown" | "general_qa",
  "needsCritic": true | false }
```

Params: `maxTokens: 40`, `temperature: 0`. A `looksComputational()` heuristic can force the Critic even when the Router says `needsCritic: false`. Invalid JSON falls back safely to `in_scope` / `general_qa`.

#### Pass 2 — Tutor (`src/agents/tutor.ts`, `src/prompts/tutor.ts`, `src/prompts/messages.ts`)

The grounded educator. `buildLessonSystemPrompt` assembles:

- An enthusiastic Python-tutor persona.
- Zero-hallucination grounding rules and an exact refusal phrase for out-of-scope questions.
- The full lesson `content` (verbatim, with an optional truncation budget).
- Optional blocks: orientation mode, course map, motivation, current slide, knowledge base, previous lessons.
- Intent directives (per Router intent) and a soft agenda of remaining `masteryOutcomes`.
- **Hint mode** — when a challenge is active, only no-spoiler hints are allowed.

`buildLessonMessages` budgets the 4096-token window (reserving ~320 output + 128 safety tokens), dropping oldest history first while always keeping the system prompt and current turn.

#### Pass 3 — Critic (`src/agents/critic.ts`)

Conditional verification / refinement, triggered when `needsCritic === true` or the question looks computational:

1. The Tutor produces a **hidden draft** (non-streamed, ≤200 tokens).
2. `checkAnswerCode()` performs a structural Python fence/delimiter check.
3. `runDraftCode()` executes the draft through Pyodide to obtain **ground-truth output**.
4. The Critic streams the corrected answer to the student.

Params: `maxTokens: 512`, `temperature: 0.2`. Its grounding flags mirror the Tutor pass.

#### Orchestrator (`src/agents/orchestrator.ts`)

Entry point: `runTurnPipeline(lesson, question, history, handlers, backend, remainingOutcomes, options, codeExecutor?)`.

| Path | maxTokens | temperature |
|------|-----------|-------------|
| Router | 40 | 0 |
| Tutor draft (3-pass) | 200 | 0.3 |
| Tutor stream (2-pass) | 512 | 0.3 |
| Critic | 512 | 0.2 |
| Challenge hint | 160 | 0 |

### Backend abstraction

`src/clients/chatBackend.ts` defines an injectable `ChatBackend` (`complete` + `streamChat`). Production uses `sippBackend` (WebGPU); the eval harness uses `makePipelineBackend()` wrapping any OpenAI-compatible HTTP API — so the exact same pipeline is tested and shipped.

### Prompt modules (`src/prompts/`)

| File | Purpose |
|------|---------|
| `tutor.ts` | Persona, grounding rules, refusal detection, `buildLessonSystemPrompt` |
| `messages.ts` | `buildLessonMessages`, token budgeting |
| `quiz.ts` | Pop-quiz MCQ grammar + parser |
| `games.ts` | Practice-drill prompts, grammars, parsers |
| `note.ts` | AI study-note prompt |

### Deterministic checks (`src/pipeline/checks.ts`)

`extractCodeBlocks`, `balancedDelimiters`, `checkAnswerCode`, the `CodeExecutor` interface, and `runDraftCode` — the non-LLM guardrails the orchestrator relies on.

---

## Data Model

### Curriculum (`src/types/curriculum.ts`, `data/program.json`)

```
Program
 └── Course (courseId, courseTitle, academicYear, term)
      └── Module (moduleId, moduleTitle)
           └── Lesson
                ├── lessonId, lessonTitle, content
                ├── firstMessage?      (scripted opener)
                ├── masteryOutcomes?   (gating + tutor agenda)
                ├── slides?            (BoardSlide[])
                ├── quiz?              (choice / code questions)
                └── knowledgeBase?     (raise-hand reference only)
```

- **`BoardSlide`**: `id`, `title?`, `body`, `code?`, `image?`, `narration`
- **`QuizQuestion`**: `kind: 'choice' | 'code'`, choices + `correctChoiceId`, or `starter` + `expectedOutput`

### Runtime data

- **`ChatTurn`** (`utils/chatHistory.ts`): `{ role, text, quiz?, upsell? }`
- **`LessonSession`** (IndexedDB): `{ turns, mastered[] }`
- **`DrillItem`** (`utils/practiceDrill.ts`): `mcq` | `output` | `truefalse`, URL-encoded into the practice hash

---

## Project Structure

```
open-maestro/
├── data/program.json        # Static curriculum (imported at build time)
├── index.html               # Vite entry
├── public/sw.js             # Service worker (offline shell, prod only)
├── vite.config.ts           # COOP/COEP headers for SharedArrayBuffer
├── vercel.json              # SPA rewrites + COI headers
├── evals/                   # Node eval harness (scenarios, rubrics, results)
├── spike/                   # Phase 0 throwaway benchmark app
└── src/
    ├── agents/              # router, tutor, critic, orchestrator, types
    ├── prompts/             # system prompts, GBNF grammars, message assembly
    ├── pipeline/            # deterministic checks + code execution
    ├── clients/             # sippClient, chatBackend, pyodide
    ├── components/
    │   ├── screens/         # Roadmap, Course, Lesson, Practice
    │   ├── lesson/          # slides, rail, quiz, chat, workspace, notes
    │   ├── onboarding/      # landing, onboarding, plan selection
    │   └── common/          # breadcrumb, markdown, icons, model status
    ├── hooks/               # useModel, useOptionalChat, useLessonPresentation…
    ├── curriculum/          # program loader + helpers
    ├── types/               # curriculum.ts, board.ts
    ├── utils/               # progress, notes, chatHistory, idb, practiceDrill
    ├── config.ts            # feature flags
    ├── App.tsx              # state-based screen router
    └── main.tsx             # bootstrap + demo seed + SW registration
```

---

## Getting Started

**Requirements:** a WebGPU-capable browser (recent Chrome/Edge) and ~2 GB free for the model download (cached after first load).

```bash
npm install
npm run dev        # → http://localhost:5173
```

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | `tsc -b && vite build` → `dist/` |
| `npm run preview` | Preview production build → http://localhost:4173 |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier over `src/**/*.{ts,tsx,css}` |

On first launch the model (~2 GB GGUF) downloads from Hugging Face and is cached in OPFS; subsequent loads are fast.

---

## Evaluation Harness

The `evals/` harness runs the **exact production pipeline** in Node against any OpenAI-compatible endpoint. See `evals/EVALS.md` for full details.

```bash
# Dry run (no API calls)
npx tsx evals/harness/run.ts

# Full runs (require env vars, see below)
npx tsx evals/harness/run.ts --full --suite=scenarios     # persona lessons
npx tsx evals/harness/run.ts --full --suite=maestro       # failure-mode prompts
npx tsx evals/harness/run.ts --full --suite=correctness   # deterministic code checks

# Typecheck the harness
npx tsc -p evals/tsconfig.json --noEmit
```

| Suite | Source | Tests |
|-------|--------|-------|
| `scenarios` | `evals/scenarios.jsonc` | `firstMessage` → GPT student → pipeline → GPT judge |
| `maestro` | `evals/tutorbench-maestro.csv` | Authored failure-mode prompts vs gold answers |
| `correctness` | `evals/code-correctness.jsonc` | Deterministic `mustContain` / `mustNotContain` |

Results are written to `evals/results/`.

---

## Configuration

### Feature flags (`src/config.ts`)

| Flag | Default | Effect |
|------|---------|--------|
| `FREEMIUM_ENABLED` | `false` | Out-of-scope → upsell; refusal → upsell card |
| `DEMO_SEED_COMPLETED` | `true` | Marks the first Python module complete on startup |
| `LECTURE_LAYOUT` | `'rail'` | Slide layout: `rail` \| `presenter` \| `theater` |

### Eval-only environment variables (see `evals/EVALS.md`)

```ini
# Tutor under test (e.g. Ollama serving the same 3B weights)
EVAL_TUTOR_BASE_URL=http://localhost:11434/v1
EVAL_TUTOR_MODEL=llama3.2:3b

# GPT judge (rubric grading)
EVAL_JUDGE_BASE_URL=https://api.openai.com/v1
EVAL_JUDGE_MODEL=gpt-4o
EVAL_JUDGE_API_KEY=sk-...

# GPT student (persona scenarios)
EVAL_STUDENT_MODEL=gpt-4o

# Correctness suite (Python analog of Pyodide in Node)
EVAL_PYTHON=python3
EVAL_PYTHON_TIMEOUT_MS=5000
```

---

## Deployment

- **Vercel** via `vercel.json` — SPA rewrites plus **COOP `same-origin` / COEP `credentialless`** headers, which are required for `SharedArrayBuffer` (and therefore Sipp/WebGPU).
- The **service worker** registers only in production builds to cache the app shell for offline use.

---

## In One Sentence

**Maestro Open = static curriculum (JSON) + Presentation Mode UI + a raise-a-hand tutor powered by a three-agent local LLM pipeline (Router → Tutor → conditional Critic) on Llama-3.2-3B via Sipp/WebGPU, with Pyodide for code verification and IndexedDB/localStorage for progress — zero server, zero runtime inference cost.**
