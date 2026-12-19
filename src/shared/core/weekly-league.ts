// OTOMATIK KOPYA: OdivonSchool/src/app/core/weekly-league.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Bireysel Haftalık Ligler (Bronz → Gümüş → Altın → Elmas).
 * Sınıfa bağlı olmayan öğrenciler de haftalık XP toplayarak kendi liginde yarışır.
 */

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface TierMeta {
  id: LeagueTier;
  label: string;
  emoji: string;
  minTotalXp: number;
  accent: string;
}

export const LEAGUE_TIERS: readonly TierMeta[] = [
  { id: 'bronze', label: 'Bronz Ligi', emoji: '🥉', minTotalXp: 0, accent: '#b45309' },
  { id: 'silver', label: 'Gümüş Ligi', emoji: '🥈', minTotalXp: 500, accent: '#475569' },
  { id: 'gold', label: 'Altın Ligi', emoji: '🥇', minTotalXp: 2000, accent: '#ca8a04' },
  { id: 'diamond', label: 'Elmas Ligi', emoji: '💎', minTotalXp: 5000, accent: '#2563eb' },
];

export interface WeeklyLeagueEntry {
  uid: string;
  name: string;
  grade?: number | null;
  tier: LeagueTier;
  weeklyXp: number;
  totalXp: number;
  updatedAt: number;
}

export function tierForTotalXp(totalXp: number): LeagueTier {
  const xp = Math.max(0, Number(totalXp) || 0);
  if (xp >= 5000) return 'diamond';
  if (xp >= 2000) return 'gold';
  if (xp >= 500) return 'silver';
  return 'bronze';
}

export function tierMeta(tier: LeagueTier): TierMeta {
  return LEAGUE_TIERS.find((t) => t.id === tier) ?? LEAGUE_TIERS[0];
}

export function nextTierMeta(tier: LeagueTier): TierMeta | null {
  const idx = LEAGUE_TIERS.findIndex((t) => t.id === tier);
  return idx >= 0 && idx + 1 < LEAGUE_TIERS.length ? LEAGUE_TIERS[idx + 1] : null;
}

/** ISO-8601 hafta kimliği (ör. "2026-W50"). */
export function isoWeekId(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function rankLeagueEntries(entries: readonly WeeklyLeagueEntry[]): WeeklyLeagueEntry[] {
  return [...entries].sort((a, b) => b.weeklyXp - a.weeklyXp || a.updatedAt - b.updatedAt);
}
