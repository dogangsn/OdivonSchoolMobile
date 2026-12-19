// OTOMATIK KOPYA: OdivonSchool/src/app/core/yazili.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { SeenMap, rotationOrder } from './question-rotation';

/**
 * Okul Yazılısı (/yazili): öğrencinin seçtiği ünitelerden, okuldaki yazılı
 * kağıdı gibi test + klasik (açık uçlu) karışık sınav. Klasik sorular soru
 * havuzunun şıklara bakmadan cevaplanabilen sorularından seçilir; cevap
 * anahtarı doğru şıkkın metni ve sorunun açıklamasıdır.
 */

export type YaziliItemType = 'test' | 'klasik';
/** Klasik soru öz değerlendirmesi: tam puan, yarım puan, puan yok. */
export type YaziliMark = 'tam' | 'yarim' | 'yok';
export type YaziliStatus = 'ready' | 'active' | 'done' | 'graded';

export interface YaziliItem {
  id: string;
  type: YaziliItemType;
  points: number;
  categoryId: string;
}

export interface YaziliUnit {
  id: string;
  name: string;
}

export interface YaziliTopicResult {
  id: string;
  name: string;
  earned: number;
  max: number;
}

export interface YaziliResult {
  score: number;
  testPoints: number;
  testMax: number;
  testCorrect: number;
  testWrong: number;
  testEmpty: number;
  klasikPoints: number;
  klasikMax: number;
  klasikFull: number;
  klasikHalf: number;
  usedSec: number;
  topics: YaziliTopicResult[];
}

/** users/{uid}/yazililar/{id} */
export interface YaziliDoc {
  title: string;
  term: string;
  school: string;
  grade: number;
  subject: string;
  units: YaziliUnit[];
  minutes: number;
  items: YaziliItem[];
  status: YaziliStatus;
  startedAt: number | null;
  answers: Record<string, string>;
  marks: Record<string, YaziliMark>;
  createdAt: number;
  finishedAt: number | null;
  result: YaziliResult | null;
}

/** Minimal question shape the pure helpers need (a Question fits). */
export interface YaziliQuestion {
  id: string;
  categoryId: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation?: string;
}

export const YAZILI_MAX_ITEMS = 30;
export const KLASIK_MAX_CHARS = 1500;

export interface YaziliDefaults {
  test: number;
  klasik: number;
  minutes: number;
}

/** Typical paper for the grade: ilkokulda kısa, yukarı sınıflarda bir ders saati. */
export function yaziliDefaults(grade: number): YaziliDefaults {
  if (grade <= 2) return { test: 8, klasik: 3, minutes: 30 };
  if (grade <= 4) return { test: 10, klasik: 4, minutes: 40 };
  return { test: 10, klasik: 5, minutes: 40 };
}

/** Exam title like "2026-2027 Eğitim-Öğretim Yılı 1. Dönem 1. Yazılı Sınavı". */
export function yaziliTerms(year: string): string[] {
  return [1, 2].flatMap((d) => [1, 2].map((y) => `${year} Eğitim-Öğretim Yılı ${d}. Dönem ${y}. Yazılı Sınavı`));
}

// ---------------------------------------------------------------------------
// Klasik soru seçimi
// ---------------------------------------------------------------------------

/** Prompts that only make sense next to the options. */
const OPTION_BOUND_PROMPT =
  /hangisi|hangileri|aşağıdaki|yukarıdaki|verilenler|seçenek|şıklar|şıkta|hangi\s+(cümle|sözcük|kelime|ifade|örnek|seçenek|dize|eşleştirme)/i;
/** Correct answers that point at other options or at numbered statements. */
const OPTION_BOUND_ANSWER = /^(yalnız|hepsi|hiçbiri|tümü|ikisi de)/;
const ROMAN_ANSWER = /^[IVX]+(?=[\s,.)]|$)/;

export function correctText(q: YaziliQuestion): string {
  return q.options.find((o) => o.id === q.correctOptionId)?.text?.trim() ?? '';
}

/** Can the question be asked open-ended (without its options) and still be answered? */
export function isKlasikCandidate(q: YaziliQuestion): boolean {
  const a = correctText(q);
  if (!a || a.length > 90) return false;
  if (OPTION_BOUND_PROMPT.test(q.prompt)) return false;
  if (OPTION_BOUND_ANSWER.test(a.toLocaleLowerCase('tr')) || ROMAN_ANSWER.test(a)) return false;
  return q.prompt.trim().length >= 12;
}

// ---------------------------------------------------------------------------
// Kağıdı kurma
// ---------------------------------------------------------------------------

export interface YaziliPoolCategory {
  id: string;
  name: string;
  order: number;
  questions: YaziliQuestion[];
  seen?: SeenMap;
}

export interface YaziliDraft {
  items: YaziliItem[];
  units: YaziliUnit[];
  wanted: { test: number; klasik: number };
  /** Klasik yerine teste kayan soru sayısı (havuzda yeterli açık uçlu soru yoksa). */
  movedToTest: number;
  fresh: number;
}

/** Round-robin over the units so every chosen ünite gets questions. */
function takeRoundRobin(queues: YaziliQuestion[][], count: number, used: Set<string>, accept: (q: YaziliQuestion) => boolean): YaziliQuestion[] {
  const out: YaziliQuestion[] = [];
  const cursors = queues.map(() => 0);
  let progress = true;
  while (out.length < count && progress) {
    progress = false;
    for (let i = 0; i < queues.length && out.length < count; i++) {
      const q = queues[i];
      while (cursors[i] < q.length && (used.has(q[cursors[i]].id) || !accept(q[cursors[i]]))) cursors[i]++;
      if (cursors[i] < q.length) {
        const pick = q[cursors[i]++];
        used.add(pick.id);
        out.push(pick);
        progress = true;
      }
    }
  }
  return out;
}

/**
 * Splits 100 points: a klasik question weighs twice a test question
 * (5 + 10 style). Whole numbers, sum exactly `total`; the remainder goes to
 * the first questions.
 */
export function weightedPoints(testCount: number, klasikCount: number, total = 100): { test: number[]; klasik: number[] } {
  const weights = [...Array(testCount).fill(1), ...Array(klasikCount).fill(2)] as number[];
  const sum = weights.reduce((n, w) => n + w, 0);
  if (!sum) return { test: [], klasik: [] };
  const raw = weights.map((w) => (w * total) / sum);
  const pts = raw.map(Math.floor);
  let left = total - pts.reduce((n, p) => n + p, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    pts[i]++;
    left--;
  }
  return { test: pts.slice(0, testCount), klasik: pts.slice(testCount) };
}

export function buildYazili(pool: YaziliPoolCategory[], testCount: number, klasikCount: number, rng: () => number = Math.random): YaziliDraft {
  const cats = pool.filter((c) => c.questions.length).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const queues = cats.map((c) => rotationOrder(c.questions, c.seen ?? {}, rng));
  const used = new Set<string>();
  const klasik = takeRoundRobin(queues, klasikCount, used, isKlasikCandidate);
  const movedToTest = klasikCount - klasik.length;
  const test = takeRoundRobin(queues, testCount + movedToTest, used, () => true);
  const catOrder = new Map(cats.map((c, i) => [c.id, i]));
  const byUnit = (a: YaziliQuestion, b: YaziliQuestion) => (catOrder.get(a.categoryId) ?? 0) - (catOrder.get(b.categoryId) ?? 0);
  test.sort(byUnit);
  klasik.sort(byUnit);
  const pts = weightedPoints(test.length, klasik.length);
  const items: YaziliItem[] = [
    ...test.map((q, i) => ({ id: q.id, type: 'test' as const, points: pts.test[i], categoryId: q.categoryId })),
    ...klasik.map((q, i) => ({ id: q.id, type: 'klasik' as const, points: pts.klasik[i], categoryId: q.categoryId })),
  ];
  const seenAll = new Map<string, boolean>();
  for (const c of cats) for (const q of c.questions) seenAll.set(q.id, !!c.seen?.[q.id]);
  const usedCats = new Set(items.map((i) => i.categoryId));
  return {
    items,
    units: cats.filter((c) => usedCats.has(c.id)).map((c) => ({ id: c.id, name: c.name })),
    wanted: { test: testCount, klasik: klasikCount },
    movedToTest: Math.max(0, Math.min(movedToTest, test.length - testCount)),
    fresh: items.filter((i) => !seenAll.get(i.id)).length,
  };
}

export function newYaziliDoc(
  meta: { title: string; term: string; school: string; grade: number; subject: string; minutes: number },
  draft: YaziliDraft,
  now: number
): YaziliDoc {
  return {
    ...meta,
    units: draft.units,
    items: draft.items,
    status: 'ready',
    startedAt: null,
    answers: {},
    marks: {},
    createdAt: now,
    finishedAt: null,
    result: null,
  };
}

export function remainingSec(d: Pick<YaziliDoc, 'minutes' | 'startedAt'>, now: number): number {
  if (d.startedAt == null) return d.minutes * 60;
  return Math.max(0, Math.round(d.minutes * 60 - (now - d.startedAt) / 1000));
}

// ---------------------------------------------------------------------------
// Değerlendirme
// ---------------------------------------------------------------------------

/** Lowercase (Turkish), no punctuation, single spaces; keeps digits, comma and slash for numbers. */
export function normalizeAnswer(s: string): string {
  return (s ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[âà]/g, 'a')
    .replace(/[îì]/g, 'i')
    .replace(/[ûù]/g, 'u')
    .replace(/[^\p{L}\p{N}/,\s]/gu, ' ')
    .replace(/(\D),|,(\D)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(s: string): number | null {
  const t = s.replace(/\s/g, '');
  const frac = /^(-?\d+)\/(\d+)$/.exec(t);
  if (frac) return Number(frac[2]) ? Number(frac[1]) / Number(frac[2]) : null;
  if (/^-?\d+(,\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  return null;
}

/**
 * True when the student's open answer clearly equals the key: same text,
 * same number (4/5 = 0,8), or a short key (1-2 words / a number) appearing
 * as whole words in a short answer ("8 tavşan vardır").
 */
export function autoMatch(given: string, key: string): boolean {
  const g = normalizeAnswer(given);
  const k = normalizeAnswer(key);
  if (!g || !k) return false;
  if (g === k) return true;
  const kn = toNumber(k);
  const gTokens = g.split(' ');
  if (kn != null) {
    return gTokens.length <= 8 && gTokens.some((t) => {
      const n = toNumber(t);
      return n != null && Math.abs(n - kn) < 1e-9;
    });
  }
  const kTokens = k.split(' ');
  if (kTokens.length > 2 || gTokens.length > 8) return false;
  for (let i = 0; i + kTokens.length <= gTokens.length; i++) {
    if (kTokens.every((t, j) => gTokens[i + j] === t)) return true;
  }
  return false;
}

/** Klasik soruların otomatik eşleşenleri ("tam"); kalanlar öğrencinin öz değerlendirmesini bekler. */
export function autoMarks(items: YaziliItem[], answers: Record<string, string>, questions: Map<string, YaziliQuestion>): Record<string, YaziliMark> {
  const out: Record<string, YaziliMark> = {};
  for (const it of items) {
    if (it.type !== 'klasik') continue;
    const q = questions.get(it.id);
    const a = (answers[it.id] ?? '').trim();
    if (!a) out[it.id] = 'yok';
    else if (q && autoMatch(a, correctText(q))) out[it.id] = 'tam';
  }
  return out;
}

export function markPoints(points: number, mark: YaziliMark | undefined): number {
  if (mark === 'tam') return points;
  if (mark === 'yarim') return Math.round(points / 2);
  return 0;
}

/** Klasik questions still waiting for a mark. */
export function pendingMarks(items: YaziliItem[], marks: Record<string, YaziliMark>): string[] {
  return items.filter((i) => i.type === 'klasik' && !marks[i.id]).map((i) => i.id);
}

export function scoreYazili(
  d: Pick<YaziliDoc, 'items' | 'units' | 'startedAt' | 'minutes'>,
  answers: Record<string, string>,
  marks: Record<string, YaziliMark>,
  questions: Map<string, YaziliQuestion>,
  usedSec: number
): YaziliResult {
  const r: YaziliResult = {
    score: 0,
    testPoints: 0,
    testMax: 0,
    testCorrect: 0,
    testWrong: 0,
    testEmpty: 0,
    klasikPoints: 0,
    klasikMax: 0,
    klasikFull: 0,
    klasikHalf: 0,
    usedSec,
    topics: [],
  };
  const names = new Map(d.units.map((u) => [u.id, u.name]));
  const topics = new Map<string, YaziliTopicResult>();
  for (const it of d.items) {
    let earned = 0;
    if (it.type === 'test') {
      r.testMax += it.points;
      const a = answers[it.id];
      const q = questions.get(it.id);
      if (!a) r.testEmpty++;
      else if (q && a === q.correctOptionId) {
        r.testCorrect++;
        earned = it.points;
      } else r.testWrong++;
      r.testPoints += earned;
    } else {
      r.klasikMax += it.points;
      const m = marks[it.id];
      if (m === 'tam') r.klasikFull++;
      if (m === 'yarim') r.klasikHalf++;
      earned = markPoints(it.points, m);
      r.klasikPoints += earned;
    }
    const t = topics.get(it.categoryId) ?? { id: it.categoryId, name: names.get(it.categoryId) ?? 'Diğer', earned: 0, max: 0 };
    t.earned += earned;
    t.max += it.points;
    topics.set(it.categoryId, t);
  }
  r.score = r.testPoints + r.klasikPoints;
  r.topics = [...topics.values()];
  return r;
}

/** MEB ortaokul/lise puan aralıkları (5'lik ölçek); ilkokulda null. */
export function gradeBand(score: number, grade: number): { note: number; label: string } | null {
  if (grade < 5) return null;
  if (score >= 85) return { note: 5, label: 'Pekiyi' };
  if (score >= 70) return { note: 4, label: 'İyi' };
  if (score >= 60) return { note: 3, label: 'Orta' };
  if (score >= 50) return { note: 2, label: 'Geçer' };
  return { note: 1, label: grade >= 9 ? 'Başarısız' : 'Geçmez' };
}
