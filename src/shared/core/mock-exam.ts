// OTOMATIK KOPYA: OdivonSchool/src/app/core/mock-exam.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { isoWeekKey } from './live-scoring';

/**
 * Haftalık deneme sınavı: her sınıf için haftada bir ortak deneme.
 * Herkes aynı soruları çözer, net hesaplanır, Odivon geneli sıralama çıkar.
 *
 * - 8. sınıf LGS gibi: 3 yanlış 1 doğruyu götürür.
 * - 9-12 TYT gibi: 4 yanlış 1 doğruyu götürür.
 * - 1-7: yanlış götürmez (net = doğru).
 */

export interface SectionPlan {
  subject: string;
  count: number;
}

export interface MockSection {
  subject: string;
  questionIds: string[];
}

/** mockExams/{examId} */
export interface MockExam {
  grade: number;
  week: string;
  title: string;
  durationMin: number;
  sections: MockSection[];
  createdAt: number;
  createdBy: string;
}

export interface SectionScore {
  subject: string;
  correct: number;
  wrong: number;
  empty: number;
  net: number;
}

/** mockResults/{examId}_{uid}: what the leaderboard shows (no answers). */
export interface MockResult {
  examId: string;
  uid: string;
  name: string;
  grade: number;
  week: string;
  net: number;
  correct: number;
  wrong: number;
  empty: number;
  total: number;
  sections: SectionScore[];
  durationSec: number;
  createdAt: number;
  /** Sıralama yeri (core/deneme.ts RankPlace); eski sonuçlarda yok. */
  city?: string | null;
  district?: string | null;
  schoolId?: string | null;
  classId?: string | null;
}

/** LGS ağırlıkları (gerçek sınavın yarısı); diğer sınıflarda her derse eşit. */
const LGS_WEIGHTS: Record<string, number> = {
  'Türkçe': 10,
  'Matematik': 10,
  'Fen Bilimleri': 10,
  'T.C. İnkılap Tarihi ve Atatürkçülük': 5,
  'İnkılap Tarihi': 5,
  'Din Kültürü ve Ahlak Bilgisi': 5,
  'İngilizce': 5,
};

export const MAX_SECTIONS = 6;
export const MINUTES_PER_QUESTION = 1.5;

export function weekOf(now = Date.now()): string {
  return isoWeekKey(now);
}

export function examIdFor(grade: number, week: string): string {
  return `g${grade}_${week}`;
}

/** Wrong answers that cancel one correct one (0 = no penalty). */
export function penaltyFor(grade: number): number {
  if (grade === 8) return 3;
  if (grade >= 9) return 4;
  return 0;
}

export function netOf(correct: number, wrong: number, grade: number): number {
  const p = penaltyFor(grade);
  const net = p ? correct - wrong / p : correct;
  return Math.round(net * 100) / 100;
}

/** Which subjects and how many questions this grade's deneme has. */
export function planFor(grade: number, subjects: string[]): SectionPlan[] {
  const per = grade <= 4 ? 8 : 10;
  const ordered = grade === 8
    ? [...subjects].sort((a, b) => (LGS_WEIGHTS[b] ?? 0) - (LGS_WEIGHTS[a] ?? 0))
    : subjects;
  return ordered.slice(0, MAX_SECTIONS).map((subject) => ({
    subject,
    count: grade === 8 ? LGS_WEIGHTS[subject] ?? 5 : per,
  }));
}

export function durationFor(questionCount: number): number {
  return Math.max(10, Math.round(questionCount * MINUTES_PER_QUESTION));
}

/** Deterministic PRNG so every client builds the same exam from the same pool. */
export function seededRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(list: readonly T[], seed: string): T[] {
  const rng = seededRng(seed);
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks questions for a section spread over its konular: round-robin over the
 * (shuffled) categories so one konu does not fill the whole section.
 */
export function pickSection(byCategory: Map<string, string[]>, count: number, seed: string): string[] {
  const cats = seededShuffle([...byCategory.keys()].sort(), seed);
  const queues = cats.map((c) => seededShuffle([...(byCategory.get(c) ?? [])].sort(), `${seed}:${c}`));
  const out: string[] = [];
  let progress = true;
  while (out.length < count && progress) {
    progress = false;
    for (const q of queues) {
      const next = q.shift();
      if (next) {
        out.push(next);
        progress = true;
        if (out.length >= count) break;
      }
    }
  }
  return out;
}

export function scoreSections(
  sections: MockSection[],
  answers: Record<string, string | null>,
  correctOf: (id: string) => string | undefined,
  grade: number
): { sections: SectionScore[]; correct: number; wrong: number; empty: number; net: number } {
  const out: SectionScore[] = sections.map((s) => {
    let correct = 0;
    let wrong = 0;
    let empty = 0;
    for (const id of s.questionIds) {
      const a = answers[id];
      if (!a) empty++;
      else if (a === correctOf(id)) correct++;
      else wrong++;
    }
    return { subject: s.subject, correct, wrong, empty, net: netOf(correct, wrong, grade) };
  });
  const correct = out.reduce((n, s) => n + s.correct, 0);
  const wrong = out.reduce((n, s) => n + s.wrong, 0);
  const empty = out.reduce((n, s) => n + s.empty, 0);
  return { sections: out, correct, wrong, empty, net: netOf(correct, wrong, grade) };
}

/** "Bu hafta" window end (next Monday 00:00 local). */
export function weekEndsAt(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() + (8 - day));
  return d.getTime();
}
