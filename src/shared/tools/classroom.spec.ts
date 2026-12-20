// OTOMATIK KOPYA: OdivonSchool/src/app/tools/classroom.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { freshPicker, loudness, noiseZone, pick, syncPicker } from './classroom';

describe('classroom tools', () => {
  it('measures loudness on a log scale', () => {
    expect(loudness(new Uint8Array(128).fill(128))).toBe(0);
    const loud = Array.from({ length: 256 }, (_, i) => (i % 2 ? 255 : 1));
    expect(loudness(loud)).toBeGreaterThan(95);
    const soft = Array.from({ length: 256 }, (_, i) => (i % 2 ? 130 : 126));
    const l = loudness(soft);
    expect(l).toBeGreaterThan(10);
    expect(l).toBeLessThan(50);
    expect(noiseZone(80, 70)).toBe('yuksek');
    expect(noiseZone(55, 70)).toBe('normal');
    expect(noiseZone(20, 70)).toBe('sessiz');
  });

  it('picks everyone once before repeating', () => {
    const names = ['A', 'B', 'C', 'D'];
    let s = freshPicker(names);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = pick(s, names, 1, true);
      seen.push(...r.picked);
      s = r.state;
      expect(r.newRound).toBeFalse();
    }
    expect([...seen].sort()).toEqual(names);
    const r = pick(s, names, 2, true);
    expect(r.newRound).toBeTrue();
    expect(new Set(r.picked).size).toBe(2);
  });

  it('keeps the round when the list changes', () => {
    let s = freshPicker(['A', 'B', 'C']);
    s = { remaining: ['B', 'C'], history: ['A'] };
    const n = syncPicker(s, ['A', 'C', 'E']);
    expect(n.remaining.sort()).toEqual(['C', 'E']);
    expect(n.history).toEqual(['A']);
  });
});
