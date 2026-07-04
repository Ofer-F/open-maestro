/**
 * Practice-on-mobile drill: a small set of games generated *on-device* from the
 * current lesson, then encoded into a URL hash so a phone can run the drill from
 * a QR scan alone — no backend, no companion app, no sync. The payload lives in
 * the fragment (`#practice=…`) so it never touches a server, matching the app's
 * local-first, $0-COGS ethos.
 *
 * A drill is a list of `DrillItem`s of mixed kinds. Each kind reuses the Phase
 * 5.4 discipline: a grammar-constrained model call, deterministic validation,
 * then a compact positional encoding. New game types slot in by adding a
 * `DrillItem` variant + a generator + a compact tuple tag.
 */
import type { Lesson } from '../types/curriculum';
import { complete } from '../clients/sippClient';
import { buildLessonMessages } from '../prompts/messages';
import { parseQuiz, QUIZ_GRAMMAR, QUIZ_PROMPT } from '../prompts/quiz';
import {
  OUTPUT_PROMPT,
  parseTrueFalse,
  TRUE_FALSE_GRAMMAR,
  TRUE_FALSE_PROMPT,
} from '../prompts/games';
import { createLogger } from './logger';

const log = createLogger('practice');

/** One playable item in a drill. `mcq`/`output` share the multiple-choice shape. */
export type DrillItem =
  | { kind: 'mcq'; question: string; options: string[]; answerIndex: number }
  | { kind: 'output'; question: string; options: string[]; answerIndex: number }
  | { kind: 'truefalse'; statement: string; answer: boolean };

export type DrillKind = DrillItem['kind'];

export interface PracticeDrill {
  title: string;
  items: DrillItem[];
}

/** The game types a student can pick from, with their display labels. */
export const DRILL_KINDS: { kind: DrillKind; label: string }[] = [
  { kind: 'mcq', label: 'Multiple choice' },
  { kind: 'output', label: 'Guess the output' },
  { kind: 'truefalse', label: 'True or false' },
];

/** How many items to try to generate for a mobile drill. */
export const DRILL_SIZE = 4;

/** Hash prefix that marks a URL as a shared practice drill. */
export const PRACTICE_HASH_PREFIX = '#practice=';

/** The de-dup / "avoid repeats" text for an item, regardless of kind. */
function itemText(item: DrillItem): string {
  return item.kind === 'truefalse' ? item.statement : item.question;
}

/** Generate a single item of the given kind, or null if it failed/was invalid. */
async function generateItem(
  lesson: Lesson,
  kind: DrillKind,
  avoid: string,
): Promise<DrillItem | null> {
  try {
    if (kind === 'truefalse') {
      const result = await complete(
        buildLessonMessages(lesson, TRUE_FALSE_PROMPT + avoid, [], false),
        { grammar: TRUE_FALSE_GRAMMAR, maxTokens: 160, temperature: 0.7 },
      );
      const tf = parseTrueFalse(result.text);
      return tf ? { kind: 'truefalse', ...tf } : null;
    }
    // mcq + output share the quiz JSON shape; only the prompt differs.
    const prompt = kind === 'output' ? OUTPUT_PROMPT : QUIZ_PROMPT;
    const result = await complete(buildLessonMessages(lesson, prompt + avoid, [], false), {
      grammar: QUIZ_GRAMMAR,
      maxTokens: 220,
      temperature: 0.7,
    });
    const quiz = parseQuiz(result.text);
    return quiz ? { kind, ...quiz } : null;
  } catch (err) {
    log.warn(`drill: generation failed for a ${kind} item`, err);
    return null;
  }
}

/**
 * Generate a drill by asking the on-device model for `count` grounded items,
 * cycling through the selected `kinds` so the student gets a mix. Each request
 * is told what's already been asked so it varies; malformed or duplicate items
 * are skipped rather than shown. Returns whatever was produced — the caller
 * decides if there are enough to be worth a QR.
 */
export async function generateDrill(
  lesson: Lesson,
  opts: { count?: number; kinds?: DrillKind[] } = {},
): Promise<PracticeDrill> {
  const count = opts.count ?? DRILL_SIZE;
  const kinds = opts.kinds?.length ? opts.kinds : DRILL_KINDS.map((k) => k.kind);
  const items: DrillItem[] = [];

  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length];
    const asked = items.map((it) => `"${itemText(it)}"`).join('; ');
    const avoid = asked ? ` Ask about a different idea than these already asked: ${asked}.` : '';
    const item = await generateItem(lesson, kind, avoid);
    if (!item) continue;
    const key = itemText(item).trim().toLowerCase();
    if (items.some((it) => itemText(it).trim().toLowerCase() === key)) {
      log.debug('drill: skipping duplicate item');
      continue;
    }
    items.push(item);
  }

  log.info(`drill: generated ${items.length}/${count} items`);
  return { title: lesson.lessonTitle, items };
}

// Compact on-the-wire shape (v2): a leading single-char tag per item keeps the
// encoded URL (and QR) small.  m = mcq, o = output (both choice tuples), t = t/f.
type CompactChoice = ['m' | 'o', string, string[], number];
type CompactTrueFalse = ['t', string, 0 | 1];
type CompactItem = CompactChoice | CompactTrueFalse;
interface CompactDrill {
  v: 2;
  t: string;
  i: CompactItem[];
}

function toCompact(item: DrillItem): CompactItem {
  switch (item.kind) {
    case 'mcq':
      return ['m', item.question, item.options, item.answerIndex];
    case 'output':
      return ['o', item.question, item.options, item.answerIndex];
    case 'truefalse':
      return ['t', item.statement, item.answer ? 1 : 0];
  }
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(payload: string): string {
  const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Encode a drill into a URL-safe base64 payload. */
export function encodeDrill(drill: PracticeDrill): string {
  const compact: CompactDrill = { v: 2, t: drill.title, i: drill.items.map(toCompact) };
  return toBase64Url(JSON.stringify(compact));
}

/** Validate a choice tuple ([tag, question, options, answerIndex]) → its fields. */
function parseChoice(
  entry: unknown[],
): { question: string; options: string[]; answerIndex: number } | null {
  if (entry.length !== 4) return null;
  const [, question, options, answerIndex] = entry;
  if (typeof question !== 'string' || !question.trim()) return null;
  if (!Array.isArray(options) || options.length < 2) return null;
  if (!options.every((o) => typeof o === 'string' && o.trim())) return null;
  if (
    typeof answerIndex !== 'number' ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex >= options.length
  ) {
    return null;
  }
  return { question, options: options as string[], answerIndex };
}

function decodeV2(raw: Record<string, unknown>): PracticeDrill | null {
  if (typeof raw.t !== 'string' || !Array.isArray(raw.i)) return null;
  const items: DrillItem[] = [];
  for (const entry of raw.i) {
    if (!Array.isArray(entry) || entry.length < 2) return null;
    const tag = entry[0];
    if (tag === 'm' || tag === 'o') {
      const parsed = parseChoice(entry);
      if (!parsed) return null;
      items.push({ kind: tag === 'm' ? 'mcq' : 'output', ...parsed });
    } else if (tag === 't') {
      const [, statement, ans] = entry;
      if (typeof statement !== 'string' || !statement.trim()) return null;
      if (ans !== 0 && ans !== 1) return null;
      items.push({ kind: 'truefalse', statement, answer: ans === 1 });
    } else {
      return null;
    }
  }
  if (items.length === 0) return null;
  return { title: raw.t, items };
}

// v1 (legacy) payload: `{ t, q: [[question, options, answerIndex], ...] }`, all MCQ.
function decodeLegacy(raw: Record<string, unknown>): PracticeDrill | null {
  if (typeof raw.t !== 'string' || !Array.isArray(raw.q)) return null;
  const items: DrillItem[] = [];
  for (const entry of raw.q) {
    if (!Array.isArray(entry)) return null;
    const parsed = parseChoice(['m', ...entry]);
    if (!parsed) return null;
    items.push({ kind: 'mcq', ...parsed });
  }
  if (items.length === 0) return null;
  return { title: raw.t, items };
}

/** Decode + validate a payload back into a drill, or null if malformed. */
export function decodeDrill(payload: string): PracticeDrill | null {
  try {
    const raw = JSON.parse(fromBase64Url(payload)) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') return null;
    if (raw.v === 2) return decodeV2(raw);
    if (Array.isArray(raw.q)) return decodeLegacy(raw);
    return null;
  } catch {
    return null;
  }
}

/** Build the absolute URL a phone opens to run this drill (payload in the hash). */
export function buildPracticeUrl(drill: PracticeDrill): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}${PRACTICE_HASH_PREFIX}${encodeDrill(drill)}`;
}

/** If the current location is a shared practice drill, decode it; else null. */
export function readDrillFromLocation(): PracticeDrill | null {
  const hash = window.location.hash;
  if (!hash.startsWith(PRACTICE_HASH_PREFIX)) return null;
  return decodeDrill(hash.slice(PRACTICE_HASH_PREFIX.length));
}
