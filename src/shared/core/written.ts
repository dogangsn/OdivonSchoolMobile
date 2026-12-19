// OTOMATIK KOPYA: OdivonSchool/src/app/core/written.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { Submission, WrittenAnswer, WrittenPrompt } from '../models/classroom';
import { quizStars } from '../games/scoring';

export const WRITTEN_MAX_PROMPTS = 10;
export const WRITTEN_MAX_ANSWER = 3000;
export const WRITTEN_MAX_TOTAL = 100;
export const WRITTEN_FEEDBACK_MAX = 1000;

/** Problems with a written assignment, in Turkish; empty = OK. */
export function validatePrompts(prompts: WrittenPrompt[]): string[] {
  const errors: string[] = [];
  if (!prompts.length) errors.push('En az bir soru ekleyin.');
  if (prompts.length > WRITTEN_MAX_PROMPTS) errors.push(`En fazla ${WRITTEN_MAX_PROMPTS} soru olabilir.`);
  prompts.forEach((p, i) => {
    if (p.prompt.trim().length < 5) errors.push(`${i + 1}. soru çok kısa.`);
    if (!Number.isInteger(p.points) || p.points < 1 || p.points > 100) errors.push(`${i + 1}. sorunun puanı 1-100 arası olmalı.`);
  });
  const total = totalPoints(prompts);
  if (total > WRITTEN_MAX_TOTAL) errors.push(`Puanların toplamı ${WRITTEN_MAX_TOTAL}'ü geçemez (şu an ${total}).`);
  return errors;
}

export const totalPoints = (prompts: WrittenPrompt[]) => prompts.reduce((s, p) => s + (p.points || 0), 0);

/** Splits 100 (or `total`) over n questions, remainder on the first ones. */
export function evenPoints(n: number, total = WRITTEN_MAX_TOTAL): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => base + (i < total - base * n ? 1 : 0));
}

/** Clamps each mark to 0..points (whole numbers). */
export function clampMarks(prompts: WrittenPrompt[], scores: (number | null | undefined)[]): number[] {
  return prompts.map((p, i) => {
    const v = Math.round(Number(scores[i] ?? 0));
    return Number.isFinite(v) ? Math.max(0, Math.min(p.points, v)) : 0;
  });
}

/** The class submission written by the teacher when marking (feeds the not defteri and tracking). */
export function gradedSubmission(
  prompts: WrittenPrompt[],
  answer: Pick<WrittenAnswer, 'uid' | 'displayName' | 'submittedAt'>,
  scores: number[],
  prev: Submission | null,
  now = Date.now()
): Submission {
  const total = totalPoints(prompts);
  const correct = clampMarks(prompts, scores).reduce((a, b) => a + b, 0);
  const score = total ? Math.round((correct / total) * 100) : 0;
  const stars = quizStars(correct, total);
  return {
    uid: answer.uid,
    displayName: answer.displayName,
    score,
    stars,
    correct,
    total,
    durationMs: 0,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    bestStars: Math.max(prev?.bestStars ?? 0, stars),
    attempts: prev?.attempts ?? 1,
    mistakes: [],
    firstCompletedAt: prev?.firstCompletedAt ?? answer.submittedAt,
    completedAt: now,
  };
}

export function canEditAnswer(a: WrittenAnswer | null): boolean {
  return !a || a.status !== 'graded';
}
