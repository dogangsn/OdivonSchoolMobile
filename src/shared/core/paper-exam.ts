// OTOMATIK KOPYA: OdivonSchool/src/app/core/paper-exam.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { seededShuffle } from './mock-exam';

/** Yazılı sınav kağıdı: A/B grupları, puan dağıtımı ve cevap anahtarı. */
export interface PaperItem {
  prompt: string;
  options: string[];
  correct: number;
  topic?: string | null;
}

export interface PaperQuestion {
  prompt: string;
  options: string[];
  correct: number; // index in the shuffled options
  points: number;
  topic: string | null;
}

/** Splits `total` points over n questions in whole numbers (the first ones get the remainder). */
export function distributePoints(n: number, total = 100): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

/**
 * Group A keeps the teacher's order; group B shuffles the questions and the
 * options (same questions, same points per question) so neighbours differ.
 */
export function buildGroup(items: PaperItem[], group: 'A' | 'B', seed: string, total = 100): PaperQuestion[] {
  const points = distributePoints(items.length, total);
  const withPts = items.map((q, i) => ({ q, pts: points[i] }));
  const order = group === 'A' ? withPts : seededShuffle(withPts, `${seed}:order`);
  return order.map(({ q, pts }, i) => {
    if (group === 'A') return { prompt: q.prompt, options: q.options.slice(), correct: q.correct, points: pts, topic: q.topic ?? null };
    const idx = seededShuffle(q.options.map((_, k) => k), `${seed}:${i}`);
    return {
      prompt: q.prompt,
      options: idx.map((k) => q.options[k]),
      correct: idx.indexOf(q.correct),
      points: pts,
      topic: q.topic ?? null,
    };
  });
}

/** "1-B 2-D 3-A …" */
export function answerKey(questions: PaperQuestion[], letters = ['A', 'B', 'C', 'D', 'E']): string[] {
  return questions.map((q, i) => `${i + 1}-${letters[q.correct] ?? '?'}`);
}

/** Current school year label, e.g. "2026-2027" (new year starts in September). */
export function schoolYear(now = new Date()): string {
  const y = now.getFullYear();
  return now.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}
