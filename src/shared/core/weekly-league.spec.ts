// OTOMATIK KOPYA: OdivonSchool/src/app/core/weekly-league.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { isoWeekId, nextTierMeta, rankLeagueEntries, tierForTotalXp, type WeeklyLeagueEntry } from './weekly-league';

describe('weekly-league', () => {
  it('maps total XP to Bronze, Silver, Gold, Diamond tiers', () => {
    expect(tierForTotalXp(0)).toBe('bronze');
    expect(tierForTotalXp(499)).toBe('bronze');
    expect(tierForTotalXp(500)).toBe('silver');
    expect(tierForTotalXp(2000)).toBe('gold');
    expect(tierForTotalXp(5000)).toBe('diamond');
    expect(nextTierMeta('bronze')?.id).toBe('silver');
    expect(nextTierMeta('diamond')).toBeNull();
  });

  it('produces valid ISO week IDs', () => {
    expect(isoWeekId(new Date('2026-01-01T12:00:00Z'))).toBe('2026-W01');
    expect(isoWeekId(new Date('2026-12-14T12:00:00Z'))).toMatch(/^2026-W\d{2}$/);
  });

  it('sorts entries by weeklyXp descending and updatedAt ascending on tie', () => {
    const entries: WeeklyLeagueEntry[] = [
      { uid: 'b', name: 'B', tier: 'bronze', weeklyXp: 120, totalXp: 200, updatedAt: 2000 },
      { uid: 'a', name: 'A', tier: 'bronze', weeklyXp: 120, totalXp: 200, updatedAt: 1000 },
      { uid: 'c', name: 'C', tier: 'bronze', weeklyXp: 300, totalXp: 400, updatedAt: 3000 },
    ];
    expect(rankLeagueEntries(entries).map((e) => e.uid)).toEqual(['c', 'a', 'b']);
  });
});
