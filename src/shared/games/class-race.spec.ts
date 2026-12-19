// OTOMATIK KOPYA: OdivonSchool/src/app/games/class-race.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { classTower, clamp01, heroForUid, raceLanes, towerGoal } from './class-race';

describe('Sınıf Kulesi ve 3B yarış', () => {
  it('gives each uid a stable free hero', () => {
    expect(heroForUid('abc')).toBe(heroForUid('abc'));
    const heroes = new Set(['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8'].map(heroForUid));
    expect(heroes.size).toBeGreaterThan(1);
  });

  it('keeps the leaders and me, in a stable order', () => {
    const racers = Array.from({ length: 12 }, (_, i) => ({ id: `u${String(i).padStart(2, '0')}`, name: `Ö${i}`, progress: i / 12 }));
    const lanes = raceLanes(racers, 5, 'u00');
    expect(lanes.length).toBe(5);
    expect(lanes.some((r) => r.id === 'u00')).toBeTrue();
    expect(lanes.some((r) => r.id === 'u11')).toBeTrue();
    expect(lanes.map((r) => r.id)).toEqual([...lanes.map((r) => r.id)].sort());
    expect(clamp01(2)).toBe(1);
    expect(clamp01(NaN)).toBe(0);
  });

  it('builds the class tower from the weekly league', () => {
    expect(towerGoal(2)).toBe(10);
    expect(towerGoal(25)).toBe(75);
    expect(towerGoal(500)).toBe(120);
    const t = classTower([{ displayName: 'Ali', xp: 450 }, { displayName: 'Ece', xp: 980 }, { displayName: 'Can', xp: 0 }], 3);
    expect(t.xp).toBe(1430);
    expect(t.floors).toBe(14);
    expect(t.goal).toBe(10);
    expect(t.reached).toBeTrue();
    expect(t.pct).toBe(100);
    expect(t.top.map((x) => x.name)).toEqual(['Ece', 'Ali']);
  });
});
