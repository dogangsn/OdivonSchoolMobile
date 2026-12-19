// OTOMATIK KOPYA: OdivonSchool/src/app/core/remedial.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { QuizItem } from '../models/classroom';
import type { Question } from '../models/question';
import type { ExamQuestion } from '../models/teacher-question';

/** One kazanım (or konu, when the questions carry no kazanım code) the class did poorly on. */
export interface WeakArea {
  key: string; // 'o:<outcomeCode>' | 'c:<categoryId>'
  label: string;
  outcomeCode: string | null;
  categoryId: string | null;
  subject: string;
  questions: number;
  pct: number; // class success 0-100
  /** Students under the student threshold on this area. */
  strugglers: string[];
}

export interface StudentMarks {
  uid: string;
  marks: (boolean | null)[];
}

export const REMEDIAL_CLASS_THRESHOLD = 70;
export const REMEDIAL_STUDENT_THRESHOLD = 50;
export const REMEDIAL_MAX_ITEMS = 12;

/** Groups the exam's questions by kazanım (else konu) and returns the weak ones, weakest first. */
export function weakAreas(
  questions: ExamQuestion[],
  results: StudentMarks[],
  classThreshold = REMEDIAL_CLASS_THRESHOLD,
  studentThreshold = REMEDIAL_STUDENT_THRESHOLD
): WeakArea[] {
  const groups = new Map<string, { q: ExamQuestion; idx: number[] }>();
  questions.forEach((q, i) => {
    const key = q.outcomeCode ? `o:${q.outcomeCode}` : q.categoryId ? `c:${q.categoryId}` : null;
    if (!key) return;
    const g = groups.get(key) ?? { q, idx: [] };
    g.idx.push(i);
    groups.set(key, g);
  });
  if (!results.length) return [];
  const out: WeakArea[] = [];
  for (const [key, { q, idx }] of groups) {
    let correct = 0;
    const strugglers: string[] = [];
    for (const r of results) {
      const c = idx.filter((i) => r.marks[i] === true).length;
      correct += c;
      if ((c / idx.length) * 100 < studentThreshold) strugglers.push(r.uid);
    }
    const pct = Math.round((correct / (idx.length * results.length)) * 100);
    if (pct >= classThreshold && !strugglers.length) continue;
    out.push({
      key,
      label: q.outcomeCode ? `${q.outcomeCode}${q.topic ? ' · ' + q.topic : ''}` : q.topic || 'Konu',
      outcomeCode: q.outcomeCode,
      categoryId: q.categoryId,
      subject: q.subject,
      questions: idx.length,
      pct,
      strugglers,
    });
  }
  return out.sort((a, b) => a.pct - b.pct || b.strugglers.length - a.strugglers.length);
}

export function poolToQuizItem(q: Question): QuizItem {
  const correctIndex = Math.max(0, q.options.findIndex((o) => o.id === q.correctOptionId));
  return { prompt: q.prompt, options: q.options.map((o) => o.text), correctIndex, explanation: q.explanation || '' };
}

/**
 * Picks practice questions for the chosen weak areas from the konu's approved pool:
 * same kazanım first, then the rest of the konu; never a question that was in the exam.
 * Spreads the slots evenly over the areas (weakest gets the remainder).
 */
export function pickRemedialItems(
  areas: WeakArea[],
  poolByCategory: Record<string, Question[]>,
  usedPoolIds: Iterable<string>,
  max = REMEDIAL_MAX_ITEMS,
  rand: () => number = Math.random
): QuizItem[] {
  if (!areas.length) return [];
  const used = new Set(usedPoolIds);
  const usedPrompts = new Set<string>();
  const per = Math.max(1, Math.floor(max / areas.length));
  const extra = max - per * areas.length;
  const items: QuizItem[] = [];
  const shuffled = (xs: Question[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  areas.forEach((area, ai) => {
    const want = per + (ai < extra ? 1 : 0);
    const pool = shuffled((area.categoryId && poolByCategory[area.categoryId]) || []).filter(
      (q) => !used.has(q.id) && q.options?.length >= 2
    );
    const ranked = area.outcomeCode
      ? [...pool.filter((q) => q.outcomeCode === area.outcomeCode), ...pool.filter((q) => q.outcomeCode !== area.outcomeCode)]
      : pool;
    let taken = 0;
    for (const q of ranked) {
      if (taken >= want || items.length >= max) break;
      const p = q.prompt.trim().toLocaleLowerCase('tr');
      if (usedPrompts.has(p)) continue;
      usedPrompts.add(p);
      used.add(q.id);
      items.push(poolToQuizItem(q));
      taken++;
    }
  });
  return items;
}

/** Is this assignment meant for the student? (missing / empty audience = whole class) */
export function isForStudent(a: { audience?: string[] | null }, uid: string): boolean {
  return !a.audience?.length || a.audience.includes(uid);
}
