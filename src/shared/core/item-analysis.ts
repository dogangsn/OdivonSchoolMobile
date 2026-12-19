// OTOMATIK KOPYA: OdivonSchool/src/app/core/item-analysis.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Sınav (madde) analizi: soru güçlüğü (p), ayırt edicilik (D, üst-alt %27),
 * çeldirici dağılımı, KR-20 güvenirlik, kazanım başarısı ve MEB not aralıkları.
 */

export interface AnalysisQuestion {
  label: string; // "1", "2"…
  outcome: string | null;
  points: number;
}

export interface AnalysisSheet {
  name: string;
  /** option index, null = boş, -1 = birden çok işaret */
  answers: (number | null)[];
}

export interface AnalysisInput {
  title: string;
  className: string;
  subject: string;
  options: number;
  questions: AnalysisQuestion[];
  key: number[];
  sheets: AnalysisSheet[];
}

export interface StudentResultRow {
  name: string;
  correct: number;
  wrong: number;
  blank: number;
  score: number; // 0-100 (points)
  band: number; // MEB 1-5
}

export interface QuestionStat {
  label: string;
  outcome: string | null;
  p: number; // 0-1
  d: number; // -1..1
  difficulty: 'çok zor' | 'zor' | 'orta' | 'kolay' | 'çok kolay';
  quality: 'çok iyi' | 'iyi' | 'düzeltilmeli' | 'çıkarılmalı';
  counts: number[]; // per option
  blank: number;
  multi: number;
}

export interface OutcomeStat {
  outcome: string;
  questions: string[];
  pct: number;
}

export interface AnalysisResult {
  n: number;
  students: StudentResultRow[];
  questions: QuestionStat[];
  outcomes: OutcomeStat[];
  mean: number;
  median: number;
  sd: number;
  min: number;
  max: number;
  successRate: number; // % of students ≥ 50
  kr20: number | null;
  bands: number[]; // count per MEB band 1..5 (index 0..4)
}

/** MEB ortaöğretim puan aralıkları: 0-49 (1), 50-59 (2), 60-69 (3), 70-84 (4), 85-100 (5). */
export function mebBand(score: number): number {
  if (score >= 85) return 5;
  if (score >= 70) return 4;
  if (score >= 60) return 3;
  if (score >= 50) return 2;
  return 1;
}

export function difficultyLabel(p: number): QuestionStat['difficulty'] {
  if (p < 0.2) return 'çok zor';
  if (p < 0.4) return 'zor';
  if (p < 0.6) return 'orta';
  if (p < 0.8) return 'kolay';
  return 'çok kolay';
}

/** Ebel's guide for the discrimination index. */
export function qualityLabel(d: number): QuestionStat['quality'] {
  if (d >= 0.4) return 'çok iyi';
  if (d >= 0.3) return 'iyi';
  if (d >= 0.2) return 'düzeltilmeli';
  return 'çıkarılmalı';
}

const round = (x: number, k = 2) => Math.round(x * 10 ** k) / 10 ** k;

export function analyze(input: AnalysisInput): AnalysisResult {
  const qn = input.questions.length;
  const totalPts = input.questions.reduce((a, q) => a + q.points, 0) || qn;
  const marks = input.sheets.map((s) => input.key.map((k, i) => s.answers[i] === k && k >= 0));
  const students: StudentResultRow[] = input.sheets.map((s, si) => {
    let correct = 0, wrong = 0, blank = 0, pts = 0;
    input.key.forEach((_, i) => {
      const a = s.answers[i];
      if (marks[si][i]) {
        correct++;
        pts += input.questions[i]?.points ?? 1;
      } else if (a === null || a === undefined) blank++;
      else wrong++;
    });
    const score = Math.round((pts / totalPts) * 100);
    return { name: s.name, correct, wrong, blank, score, band: mebBand(score) };
  });
  const n = students.length;
  const scores = students.map((s) => s.score);
  const sorted = [...scores].sort((a, b) => a - b);
  const mean = n ? scores.reduce((a, b) => a + b, 0) / n : 0;
  const sd = n ? Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / n) : 0;
  const median = n ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2) : 0;

  // Upper / lower 27% by raw correct count (at least one student each).
  const order = students.map((s, i) => ({ i, c: s.correct })).sort((a, b) => b.c - a.c);
  const g = Math.max(1, Math.round(n * 0.27));
  const upper = order.slice(0, g).map((x) => x.i);
  const lower = order.slice(-g).map((x) => x.i);

  const questions: QuestionStat[] = input.questions.map((q, i) => {
    const counts = Array.from({ length: input.options }, () => 0);
    let blank = 0, multi = 0, right = 0;
    input.sheets.forEach((s, si) => {
      const a = s.answers[i];
      if (a === null || a === undefined) blank++;
      else if (a < 0) multi++;
      else if (a < counts.length) counts[a]++;
      if (marks[si][i]) right++;
    });
    const p = n ? right / n : 0;
    const pu = upper.filter((si) => marks[si][i]).length / g;
    const pl = lower.filter((si) => marks[si][i]).length / g;
    const d = n >= 2 ? pu - pl : 0;
    return { label: q.label, outcome: q.outcome, p: round(p), d: round(d), difficulty: difficultyLabel(p), quality: qualityLabel(d), counts, blank, multi };
  });

  const byOutcome = new Map<string, number[]>();
  input.questions.forEach((q, i) => {
    if (!q.outcome) return;
    byOutcome.set(q.outcome, [...(byOutcome.get(q.outcome) ?? []), i]);
  });
  const outcomes: OutcomeStat[] = [...byOutcome.entries()]
    .map(([outcome, idx]) => {
      const right = idx.reduce((a, i) => a + marks.filter((m) => m[i]).length, 0);
      return { outcome, questions: idx.map((i) => input.questions[i].label), pct: n ? Math.round((right / (idx.length * n)) * 100) : 0 };
    })
    .sort((a, b) => a.pct - b.pct);

  // KR-20 on raw correct counts.
  let kr20: number | null = null;
  if (n >= 2 && qn >= 2) {
    const raw = students.map((s) => s.correct);
    const m = raw.reduce((a, b) => a + b, 0) / n;
    const variance = raw.reduce((a, b) => a + (b - m) ** 2, 0) / n;
    let pq = 0;
    for (let i = 0; i < qn; i++) {
      const p = marks.filter((mk) => mk[i]).length / n;
      pq += p * (1 - p);
    }
    kr20 = variance > 0 ? round((qn / (qn - 1)) * (1 - pq / variance)) : null;
  }

  const bands = [0, 0, 0, 0, 0];
  students.forEach((s) => bands[s.band - 1]++);
  return {
    n,
    students,
    questions,
    outcomes,
    mean: round(mean, 1),
    median: round(median, 1),
    sd: round(sd, 1),
    min: n ? sorted[0] : 0,
    max: n ? sorted[n - 1] : 0,
    successRate: n ? Math.round((scores.filter((s) => s >= 50).length / n) * 100) : 0,
    kr20,
    bands,
  };
}

export const ANALYSIS_KEY = 'odv-analysis-v1';
