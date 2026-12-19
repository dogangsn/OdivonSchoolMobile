// OTOMATIK KOPYA: OdivonSchool/src/app/core/parent-summary.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { TestAttempt } from '../models/test-attempt';
import type { OutcomeStat } from '../models/learning';
import { weakestOutcomes } from './learning';

export const PARENT_INVITE_TTL_MS = 24 * 60 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPRSTUVYZ23456789'; // no 0/O, 1/I, Q, W, X

/** 6-character, easy-to-read code. */
export function makeParentCode(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return s;
}

export function normalizeParentCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export interface GameLite {
  createdAt: number;
  correct: number;
  total: number;
  title?: string;
}

export interface SubjectRow {
  subject: string;
  tests: number;
  pct: number;
}

export interface WeekSummary {
  tests: number;
  questions: number;
  pct: number | null;
  games: number;
  /** Days of the last 7 (oldest first) with any activity. */
  activeDays: boolean[];
  subjects: SubjectRow[];
  /** Change in success vs. the 7 days before (percentage points), when both weeks have tests. */
  trend: number | null;
}

const DAY = 24 * 60 * 60 * 1000;

function dayIndex(at: number, todayStart: number): number {
  return 6 - Math.floor((todayStart + DAY - 1 - at) / DAY);
}

function rate(list: TestAttempt[]): number | null {
  const total = list.reduce((a, t) => a + t.totalCount, 0);
  if (!total) return null;
  return Math.round((list.reduce((a, t) => a + t.correctCount, 0) / total) * 100);
}

/** Last 7 days of a child's study, for the veli paneli. */
export function weekSummary(attempts: TestAttempt[], games: GameLite[], now = Date.now()): WeekSummary {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const todayStart = d.getTime();
  const weekStart = todayStart - 6 * DAY;
  const prevStart = weekStart - 7 * DAY;

  const week = attempts.filter((a) => a.startedAt >= weekStart);
  const prev = attempts.filter((a) => a.startedAt >= prevStart && a.startedAt < weekStart);
  const weekGames = games.filter((g) => g.createdAt >= weekStart);

  const activeDays = Array.from({ length: 7 }, () => false);
  for (const at of [...week.map((a) => a.startedAt), ...weekGames.map((g) => g.createdAt)]) {
    const i = dayIndex(at, todayStart);
    if (i >= 0 && i < 7) activeDays[i] = true;
  }

  const bySubject = new Map<string, TestAttempt[]>();
  for (const a of week) {
    const subject = (a.subject || 'Diğer').split(' - ')[0];
    bySubject.set(subject, [...(bySubject.get(subject) ?? []), a]);
  }
  const subjects = [...bySubject.entries()]
    .map(([subject, list]) => ({ subject, tests: list.length, pct: rate(list) ?? 0 }))
    .sort((a, b) => b.tests - a.tests);

  const pct = rate(week);
  const prevPct = rate(prev);
  return {
    tests: week.length,
    questions: week.reduce((a, t) => a + t.totalCount, 0),
    pct,
    games: weekGames.length,
    activeDays,
    subjects,
    trend: pct !== null && prevPct !== null ? pct - prevPct : null,
  };
}

/** Plain-language advice for the parent. */
export function parentTips(
  summary: WeekSummary,
  weak: OutcomeStat[],
  dueReview: number,
  radar: { notYet: number; root: string | null } = { notYet: 0, root: null }
): string[] {
  const tips: string[] = [];
  const active = summary.activeDays.filter(Boolean).length;
  if (active === 0) tips.push('Bu hafta hiç çalışma yok. Günde 15 dakikalık kısa bir çalışma alışkanlığı başlatmak iyi olur.');
  else if (active < 4) tips.push(`Bu hafta ${active} gün çalıştı. Haftada en az 4-5 gün düzenli çalışma hedefleyebilirsiniz.`);
  else tips.push(`Harika! Bu hafta ${active} gün çalıştı. Bu düzeni övgüyle destekleyin.`);
  if (summary.trend !== null && summary.trend <= -10) tips.push(`Başarı geçen haftaya göre ${-summary.trend} puan düştü; zorlandığı konuları birlikte konuşun.`);
  if (summary.trend !== null && summary.trend >= 10) tips.push(`Başarı geçen haftaya göre ${summary.trend} puan arttı. 👏`);
  if (dueReview > 0) tips.push(`${dueReview} soru akıllı tekrarda bekliyor. Bugün "Günün tekrarı"nı yapmasını hatırlatabilirsiniz.`);
  if (weak.length) tips.push(`En çok zorlandığı kazanım: ${weak[0].code}. Bu konudan birkaç soru çözmesi faydalı olur.`);
  if (radar.root) tips.push(`Yanlış Tespit Radarı asıl eksiği daha geride buldu: ${radar.root}. Önce bu konuyu pekiştirmesi, sonraki konuları da kolaylaştırır.`);
  else if (radar.notYet >= 3) tips.push(`${radar.notYet} soruda "Hâlâ anlamadım" dedi. Radar'da bu sorularla geriye doğru iz sürmesini önerebilirsiniz.`);
  return tips;
}

export { weakestOutcomes };
