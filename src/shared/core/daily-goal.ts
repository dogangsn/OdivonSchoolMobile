// OTOMATIK KOPYA: OdivonSchool/src/app/core/daily-goal.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { localDay } from '../games/scoring';

/**
 * Günlük hedef ve seri koruma (Duolingo tarzı).
 *
 * - Günlük hedef: bugün cevaplanan soru sayısı (test, tekrar, oyun hepsi sayılır).
 * - Seri: her gün en az bir çalışma. Kaçırılan günleri "seri koruma" hakları
 *   kapatır; her 7 günlük seride bir hak kazanılır. Ücretsiz pakette en fazla
 *   1, Pro/VIP'te en fazla 3 hak birikir.
 */
export const DAILY_GOAL_CHOICES = [5, 10, 20, 30] as const;
export const DEFAULT_DAILY_GOAL = 10;
export const FREE_MAX_FREEZES = 1;
export const PREMIUM_MAX_FREEZES = 3;
/** Hard bound also enforced by firestore.rules. */
export const MAX_FREEZES = 3;

export interface DailyState {
  lastPlayedDate?: string;
  streakDays?: number;
  streakFreezes?: number;
  dailyGoal?: number;
  goalDay?: string;
  goalDone?: number;
}

export interface DailyUpdate {
  lastPlayedDate: string;
  streakDays: number;
  streakFreezes: number;
  goalDay: string;
  goalDone: number;
}

export interface DailyResult {
  update: DailyUpdate;
  goal: number;
  goalReachedNow: boolean;
  freezesUsed: number;
  freezeEarned: boolean;
}

const DAY = 86_400_000;

function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
}

/** Whole calendar days from `from` to `to` (YYYY-MM-DD keys). */
export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function goalOf(s: DailyState): number {
  const g = s.dailyGoal ?? DEFAULT_DAILY_GOAL;
  return (DAILY_GOAL_CHOICES as readonly number[]).includes(g) ? g : DEFAULT_DAILY_GOAL;
}

/** Today's progress toward the goal (0 when the stored day is not today). */
export function goalProgress(s: DailyState, now = new Date()): { done: number; goal: number; pct: number } {
  const goal = goalOf(s);
  const done = s.goalDay === localDay(now) ? (s.goalDone ?? 0) : 0;
  return { done, goal, pct: Math.min(100, Math.round((done / goal) * 100)) };
}

/** The streak as it stands today (0 when it already broke and no freeze can save it). */
export function currentStreak(s: DailyState, now = new Date()): number {
  const streak = s.streakDays ?? 0;
  if (!s.lastPlayedDate || !streak) return 0;
  const gap = daysBetween(s.lastPlayedDate, localDay(now));
  if (gap <= 1) return streak;
  return gap - 1 <= (s.streakFreezes ?? 0) ? streak : 0;
}

/** Played yesterday (or saved by a freeze) but not yet today: the evening reminder case. */
export function streakAtRisk(s: DailyState, now = new Date()): boolean {
  return currentStreak(s, now) > 0 && s.lastPlayedDate !== localDay(now);
}

/** Applies `answered` questions of study done at `now`. */
export function applyStudy(s: DailyState, answered: number, now: Date, maxFreezes: number): DailyResult {
  const today = localDay(now);
  const prevStreak = s.streakDays ?? 0;
  let freezes = Math.min(s.streakFreezes ?? 0, MAX_FREEZES);
  let streak: number;
  let freezesUsed = 0;

  if (s.lastPlayedDate === today) {
    streak = Math.max(1, prevStreak);
  } else if (!s.lastPlayedDate || !prevStreak) {
    streak = 1;
  } else {
    const gap = daysBetween(s.lastPlayedDate, today);
    if (gap === 1) streak = prevStreak + 1;
    else if (gap > 1 && gap - 1 <= freezes) {
      freezesUsed = gap - 1;
      freezes -= freezesUsed;
      streak = prevStreak + 1;
    } else streak = 1;
  }

  let freezeEarned = false;
  if (streak !== prevStreak && streak > 0 && streak % 7 === 0 && freezes < maxFreezes) {
    freezes += 1;
    freezeEarned = true;
  }
  freezes = Math.min(freezes, Math.max(maxFreezes, 0), MAX_FREEZES);

  const goal = goalOf(s);
  const before = s.goalDay === today ? (s.goalDone ?? 0) : 0;
  const goalDone = Math.min(before + Math.max(0, Math.round(answered)), 1000);

  return {
    update: { lastPlayedDate: today, streakDays: streak, streakFreezes: freezes, goalDay: today, goalDone },
    goal,
    goalReachedNow: before < goal && goalDone >= goal,
    freezesUsed,
    freezeEarned,
  };
}
