// OTOMATIK KOPYA: OdivonSchool/src/app/core/radar.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { RadarStatus, ReviewCard, WrongReason, WrongSource } from '../models/learning';
import type { TestCategory } from '../models/test-category';

/**
 * Yanlış Tespit Radarı: every open wrong answer (a review card) with the
 * student's verdict, and "ters iz sürme": from a wrong kazanım walk back
 * through its önkoşul kazanımlar to find where the gap really starts.
 */

export const REASON_LABELS: Record<WrongReason, { icon: string; label: string; hint: string }> = {
  bilgi: { icon: '📚', label: 'Bilmiyordum', hint: 'Konuyu bilmiyorum ya da karıştırıyorum' },
  dikkat: { icon: '👀', label: 'Dikkatsizlik', hint: 'Biliyordum ama işlem ya da şık hatası yaptım' },
  sure: { icon: '⏱️', label: 'Süre yetmedi', hint: 'Acele ettim ya da boş bıraktım' },
  okuma: { icon: '🔍', label: 'Yanlış okudum', hint: 'Soru kökünü ya da "değildir" gibi ifadeyi kaçırdım' },
};
export const REASONS = Object.keys(REASON_LABELS) as WrongReason[];

export const SOURCE_LABELS: Record<WrongSource, string> = {
  test: 'Test',
  deneme: 'Deneme',
  tekrar: 'Akıllı Tekrar',
  quiz: 'Bilgi Yarışması',
  ders: 'Mini ders',
  odev: 'Ödev',
  sinav: 'Sınav',
  duello: 'Düello',
};

export type RadarFilter = 'all' | 'open' | 'notYet' | 'understood';

export interface RadarCounts {
  total: number;
  /** No verdict yet. */
  open: number;
  notYet: number;
  understood: number;
  byReason: Record<WrongReason, number>;
}

export function radarCounts(cards: ReviewCard[]): RadarCounts {
  const byReason = { bilgi: 0, dikkat: 0, sure: 0, okuma: 0 } as Record<WrongReason, number>;
  const c: RadarCounts = { total: cards.length, open: 0, notYet: 0, understood: 0, byReason };
  for (const card of cards) {
    if (card.status === 'understood') c.understood++;
    else if (card.status === 'notYet') c.notYet++;
    else c.open++;
    if (card.reason && card.reason in byReason) byReason[card.reason]++;
  }
  return c;
}

export function filterCards(cards: ReviewCard[], f: RadarFilter, subject: string | null = null): ReviewCard[] {
  return cards
    .filter((c) => !subject || c.subject === subject)
    .filter((c) => {
      if (f === 'open') return !c.status;
      if (f === 'notYet') return c.status === 'notYet';
      if (f === 'understood') return c.status === 'understood';
      return true;
    })
    .sort((a, b) => statusRank(a.status) - statusRank(b.status) || b.wrongCount - a.wrongCount || b.updatedAt - a.updatedAt);
}

function statusRank(s: RadarStatus | undefined): number {
  return s === 'notYet' ? 0 : !s ? 1 : 2;
}

export interface SubjectLoad {
  subject: string;
  /** Wrong cards not yet marked "Anladım". */
  open: number;
  total: number;
  /** 0-1 share of the busiest subject, for the radar chart. */
  load: number;
}

/** Wrong answers per ders: the shape the radar chart draws. */
export function subjectLoads(cards: ReviewCard[]): SubjectLoad[] {
  const m = new Map<string, { open: number; total: number }>();
  for (const c of cards) {
    const s = (c.subject || 'Diğer').split(' - ')[0].trim() || 'Diğer';
    const e = m.get(s) ?? { open: 0, total: 0 };
    e.total++;
    if (c.status !== 'understood') e.open++;
    m.set(s, e);
  }
  const max = Math.max(1, ...[...m.values()].map((e) => e.open));
  return [...m.entries()]
    .map(([subject, e]) => ({ subject, ...e, load: e.open / max }))
    .sort((a, b) => b.open - a.open || a.subject.localeCompare(b.subject, 'tr'));
}

/** SVG points for a radar polygon: values 0-1 on `n` evenly spread axes, starting at 12 o'clock. */
export function radarPoints(values: number[], cx: number, cy: number, r: number): { x: number; y: number }[] {
  const n = values.length;
  return values.map((v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const rr = r * Math.max(0, Math.min(1, v));
    return { x: Math.round((cx + rr * Math.cos(a)) * 10) / 10, y: Math.round((cy + rr * Math.sin(a)) * 10) / 10 };
  });
}

// ---------------------------------------------------------------------------
// Ters iz sürme

/** One step back from the wrong kazanım. code null = konu-level step (KPSS, categories without kazanım). */
export interface TraceStep {
  code: string | null;
  text: string;
  categoryId: string;
  /** Why this step: 'onceki' = earlier kazanım in the same tema, 'alt-sinif' = lower sınıf, 'onceki-konu' = earlier konu. */
  kind: 'onceki' | 'alt-sinif' | 'onceki-konu';
}

export const TRACE_MAX_STEPS = 3;
export const TRACE_QUESTIONS_PER_STEP = 2;

interface ParsedCode {
  prefix: string;
  grade: number;
  theme: number;
  n: number;
}

/** MAT.5.1.3 → { prefix MAT, grade 5, theme 1, n 3 }. Lise/İngilizce codes with extra parts keep the last as n. */
export function parseOutcomeCode(code: string): ParsedCode | null {
  const parts = code.trim().split('.');
  if (parts.length < 3) return null;
  const nums = parts.slice(1).map((p) => Number(p));
  if (nums.some((x) => !Number.isFinite(x))) return null;
  return { prefix: parts[0], grade: nums[0], theme: nums.length > 2 ? nums[1] : 0, n: nums[nums.length - 1] };
}

const STOP = new Set(['ve', 'ile', 'bir', 'bu', 'için', 'olan', 'ilgili', 'gibi', 'veya', 'da', 'de', 'eder', 'yapar', 'ifade']);

/** Turkish-ish word stems (first 5 letters) for a rough "same subject matter" match. */
export function stems(text: string): Set<string> {
  return new Set(
    text
      .toLocaleLowerCase('tr')
      .replace(/[^a-zçğıöşü0-9 ]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP.has(w))
      .map((w) => w.slice(0, 5))
  );
}

function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n;
}

/**
 * Önkoşul chain for a wrong answer, closest first:
 * 1-2 earlier kazanımlar of the same tema (same sınıf), then the most similar
 * kazanım of the same ders one sınıf lower. Without kazanım codes (KPSS),
 * the previous konular of the same ders by order.
 */
export function prerequisiteSteps(
  target: { outcomeCode: string | null; categoryId: string },
  categories: TestCategory[],
  max = TRACE_MAX_STEPS
): TraceStep[] {
  const steps: TraceStep[] = [];
  const parsed = target.outcomeCode ? parseOutcomeCode(target.outcomeCode) : null;
  const targetCat = categories.find((c) => c.id === target.categoryId);

  if (parsed && target.outcomeCode) {
    const all: { code: string; text: string; categoryId: string; p: ParsedCode }[] = [];
    for (const c of categories)
      for (const o of c.outcomes ?? []) {
        const p = parseOutcomeCode(o.code);
        if (p && p.prefix === parsed.prefix) all.push({ code: o.code, text: o.text, categoryId: c.id, p });
      }
    // Same sınıf, same tema, earlier kazanım (closest first).
    const earlier = all
      .filter((o) => o.p.grade === parsed.grade && o.p.theme === parsed.theme && o.p.n < parsed.n)
      .sort((a, b) => b.p.n - a.p.n)
      .slice(0, 2);
    for (const o of earlier) steps.push({ code: o.code, text: o.text, categoryId: o.categoryId, kind: 'onceki' });

    // One sınıf lower: the kazanım that shares the most words with the target (and its konu).
    const targetText = all.find((o) => o.code === target.outcomeCode)?.text ?? '';
    const want = stems(`${targetText} ${targetCat?.topic ?? ''}`);
    let best: (typeof all)[number] | null = null;
    let bestScore = 0;
    for (const o of all) {
      if (o.p.grade !== parsed.grade - 1) continue;
      const s = overlap(want, stems(o.text));
      if (s > bestScore) {
        best = o;
        bestScore = s;
      }
    }
    if (best && bestScore >= 1) steps.push({ code: best.code, text: best.text, categoryId: best.categoryId, kind: 'alt-sinif' });
  }

  if (!steps.length && targetCat) {
    // Konu level: previous konular of the same ders (same grades when known).
    const same = categories
      .filter((c) => c.subject === targetCat.subject && c.level === targetCat.level && c.id !== targetCat.id)
      .filter((c) => !targetCat.grades?.length || !c.grades?.length || c.grades.some((g) => g <= Math.max(...targetCat.grades!)))
      .filter((c) => (c.order ?? 0) < (targetCat.order ?? 0))
      .sort((a, b) => (b.order ?? 0) - (a.order ?? 0))
      .slice(0, 2);
    for (const c of same) steps.push({ code: null, text: c.topic, categoryId: c.id, kind: 'onceki-konu' });
  }
  return steps.slice(0, max);
}

export interface StepResult {
  step: TraceStep;
  correct: number;
  total: number;
}

/** A step counts as solid when every diagnostic question on it was right. */
export function stepPassed(r: StepResult): boolean {
  return r.total > 0 && r.correct === r.total;
}

/**
 * Walk back along the chain: stop at the first solid step. The root is the
 * last step that failed before it; if the very first step is solid, the gap is
 * the wrong kazanım itself.
 */
export function traceRoot(results: StepResult[]): { root: TraceStep | null; stopAt: number } {
  let root: TraceStep | null = null;
  for (let i = 0; i < results.length; i++) {
    if (results[i].total === 0) continue;
    if (stepPassed(results[i])) return { root, stopAt: i };
    root = results[i].step;
  }
  return { root, stopAt: results.length };
}

/** Should the walk continue after this step? Only while the student keeps missing. */
export function shouldGoDeeper(r: StepResult): boolean {
  return r.total === 0 || !stepPassed(r);
}
