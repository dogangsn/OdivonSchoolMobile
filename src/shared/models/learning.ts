// OTOMATIK KOPYA: OdivonSchool/src/app/models/learning.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Akıllı tekrar: each question a student gets wrong becomes a review card.
 * Cards move up a Leitner box every time they are answered right and come
 * back after a growing number of days; a wrong answer sends a card back to
 * box 1. Outcome (kazanım) totals feed the kazanım haritası.
 */

/** users/{uid}/reviewCards/{questionId} */
export interface ReviewCard {
  questionId: string;
  categoryId: string;
  subject: string;
  outcomeCode: string | null;
  /** 1-5; a right answer in box 5 retires the card. */
  box: number;
  dueAt: number;
  wrongCount: number;
  updatedAt: number;
  /** Yanlış Tespit Radarı: the option the student picked last time they got it wrong. */
  chosen?: string | null;
  /** Where the last wrong answer came from (test, deneme, tekrar...). */
  source?: WrongSource;
  /** Student's own verdict after reading the çözüm. Reset by every new wrong answer. */
  status?: RadarStatus;
  /** Why the student thinks it went wrong. */
  reason?: WrongReason;
  /** Ters iz sürme result: the kazanım code (or konu id) found as the real gap. */
  root?: string | null;
  rootText?: string | null;
}

export type WrongSource = 'test' | 'deneme' | 'tekrar' | 'quiz' | 'ders' | 'odev' | 'sinav' | 'duello';
export type RadarStatus = 'understood' | 'notYet';
export type WrongReason = 'bilgi' | 'dikkat' | 'sure' | 'okuma';

/** One kazanım's running totals. */
export interface OutcomeStat {
  code: string;
  categoryId: string;
  correct: number;
  total: number;
  lastAt: number;
}

/** users/{uid}/learning/outcomes */
export interface OutcomeStatsDoc {
  outcomes: Record<string, OutcomeStat>;
  updatedAt: number;
}

/** A pool question the student just answered. */
export interface AnsweredPoolQuestion {
  questionId: string;
  categoryId: string;
  subject: string;
  outcomeCode: string | null;
  correct: boolean;
  /** Option the student picked (null = left empty). */
  chosen?: string | null;
  /** Counts for kazanım totals only (not a pool question, so no review card). */
  noCard?: boolean;
}

export type OutcomeMastery = 'none' | 'weak' | 'learning' | 'mastered';
