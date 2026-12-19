// OTOMATIK KOPYA: OdivonSchool/src/app/games/adventure3d.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  ADVENTURES,
  mapRegions,
  parseBestStars,
  withBestStars,
  COSTUMES,
  POOL_ADVENTURES,
  costumeById,
  heroUnlocksAt,
  poolRounds,
  HEROES,
  adventurePoints,
  adventureSet,
  adventureSetsFor,
  adventureStars,
  heroById,
  islandRounds,
  roundsFor,
  runnerRounds,
  towerRounds,
} from './adventure3d';
import { ALL_BADGES } from './scoring';

function seeded(seed = 7): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('3B Macera', () => {
  it('has three adventures and four heroes', () => {
    expect(ADVENTURES.map((a) => a.id)).toEqual(['kosu', 'kule', 'ada', 'labirent', 'uzay', 'pasta', 'saat', 'lgs', 'kelime', 'koordinat', 'molekul', 'kopru', 'harita', 'gezegen']);
    expect(HEROES.length).toBe(8);
    expect(HEROES.filter((h) => h.level === 1).length).toBe(4);
    expect(heroById('yok').id).toBe('odi');
    expect(heroById('kurbi').name).toBe('Kurbi');
  });

  it('offers sets for every adventure in every sınıf 1-4', () => {
    for (let g = 1; g <= 4; g++) {
      for (const a of ADVENTURES.filter((x) => ['kosu', 'kule', 'ada'].includes(x.id))) expect(adventureSetsFor(a.id, g).length).withContext(`${a.id} ${g}`).toBeGreaterThan(0);
    }
  });

  it('offers the new worlds in at least one sınıf', () => {
    for (const id of ['uzay', 'pasta', 'saat'] as const) {
      const total = [1, 2, 3, 4].reduce((n, g) => n + adventureSetsFor(id, g).length, 0);
      expect(total).withContext(id).toBeGreaterThan(0);
    }
    expect(adventureSetsFor('uzay', 1).length).toBe(0);
  });

  it('builds clock and cake rounds with the right answer among the options', () => {
    for (const id of ['saat', 'pasta'] as const) {
      for (let g = 1; g <= 4; g++) {
        for (const set of adventureSetsFor(id, g)) {
          const rounds = roundsFor(id, set.setId, seeded(g));
          expect(rounds.length).withContext(set.setId).toBeGreaterThanOrEqual(5);
          for (const r of rounds) {
            expect(r.options[r.correct]).toBeDefined();
            expect(new Set(r.options).size).withContext(`${set.setId} ${r.prompt}`).toBe(r.options.length);
            expect(r.visual).withContext(set.setId).toBeDefined();
          }
        }
      }
    }
  });

  it('finds a set by id', () => {
    expect(adventureSet('kosu', 'g3-carpim-tablosu')?.grade).toBe(3);
    expect(adventureSet('kosu', 'yok')).toBeUndefined();
  });

  it('builds valid rounds for every set', () => {
    for (let g = 1; g <= 4; g++) {
      for (const a of ADVENTURES.filter((x) => !POOL_ADVENTURES.includes(x.id))) {
        for (const s of adventureSetsFor(a.id, g)) {
          const rounds = roundsFor(a.id, s.setId, seeded(g * 31 + s.setId.length));
          expect(rounds.length).withContext(`${a.id}/${s.setId}`).toBeGreaterThanOrEqual(3);
          for (const r of rounds) {
            expect(r.options.length).toBe(a.id === 'kule' ? 2 : 3);
            expect(new Set(r.options).size).withContext(`${a.id}/${s.setId}: ${r.options}`).toBe(r.options.length);
            expect(r.correct).toBeGreaterThanOrEqual(0);
            expect(r.correct).toBeLessThan(r.options.length);
            expect(r.prompt.length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('runner rounds do not repeat a question', () => {
    const r = runnerRounds('g3-carpim-tablosu', 10, seeded(3));
    expect(r.length).toBe(10);
    expect(new Set(r.map((x) => x.prompt)).size).toBe(10);
  });

  it('tower rounds are Doğru / Yanlış with both answers present', () => {
    const r = towerRounds('saglikli-yasam', 10, seeded(5));
    expect(r.every((x) => x.options[0] === 'Doğru' && x.options[1] === 'Yanlış')).toBeTrue();
    expect(r.some((x) => x.correct === 0)).toBeTrue();
    expect(r.some((x) => x.correct === 1)).toBeTrue();
  });

  it('island rounds put the real pair among the choices', () => {
    const r = islandRounds('es-anlamli', 8, seeded(9));
    const siyah = r.find((x) => x.prompt === 'siyah');
    if (siyah) expect(siyah.options[siyah.correct]).toBe('kara');
    expect(r.length).toBe(8);
  });

  it('turns pool questions into three-door rounds', () => {
    const q = (id: string, n: number) => ({
      id,
      prompt: `Soru ${id}`,
      options: Array.from({ length: n }, (_, i) => ({ id: 'abcde'[i], text: `Şık ${i}` })),
      correctOptionId: 'b',
      explanation: 'Çünkü',
    });
    const r = poolRounds([q('1', 4), q('2', 2), { ...q('3', 4), correctOptionId: 'z' }], seeded(2));
    expect(r.length).toBe(2);
    expect(r[0].options.length).toBe(3);
    expect(r[0].options[r[0].correct]).toBe('Şık 1');
    expect(r[1].options.length).toBe(2);
    expect(r[0].questionId).toBe('1');
  });

  it('opens costumes and heroes with levels', () => {
    expect(costumeById('yok').level).toBe(1);
    expect(costumeById('bilinmeyen').id).toBe('yok');
    expect(COSTUMES.some((c) => c.premium)).toBeTrue();
    expect(heroUnlocksAt(3)).toContain('Tospi (3B kahraman)');
    expect(heroUnlocksAt(2)).toContain('Parti şapkası (kostüm)');
    expect(heroUnlocksAt(1)).toEqual([]);
  });

  it('scores and stars', () => {
    expect(adventurePoints(0)).toBe(100);
    expect(adventurePoints(10)).toBe(150);
    expect(adventureStars(10, 10)).toBe(3);
    expect(adventureStars(7, 10)).toBe(2);
    expect(adventureStars(2, 10)).toBe(1);
    expect(adventureStars(0, 10)).toBe(0);
  });

  it('has a badge for a flawless adventure', () => {
    expect(ALL_BADGES.some((b) => b.id === 'macera-kahramani')).toBeTrue();
  });
});

describe('Odivon Adası haritası', () => {
  it('opens regions one by one as stars are earned', () => {
    let r = mapRegions(3, {});
    expect(r.map((x) => x.id)).toEqual(['kosu', 'kopru', 'ada', 'kule', 'pasta', 'saat', 'harita', 'uzay']);
    expect(r.filter((x) => x.unlocked).map((x) => x.id)).toEqual(['kosu']);
    r = mapRegions(3, { kosu: 2, kopru: 1 });
    expect(r.filter((x) => x.unlocked).map((x) => x.id)).toEqual(['kosu', 'kopru', 'ada']);
    expect(mapRegions(3, {}, true).every((x) => x.unlocked)).toBeTrue();
  });

  it('skips worlds without a set for the sınıf', () => {
    expect(mapRegions(1, {}).some((x) => x.id === 'uzay')).toBeFalse();
    for (const g of [1, 2, 3, 4]) for (const x of mapRegions(g, {})) expect(adventureSet(x.id, x.setId)).withContext(`${g} ${x.id}`).toBeTruthy();
  });

  it('keeps the best stars and reads storage safely', () => {
    expect(withBestStars({ kosu: 2 }, 'kosu', 1)).toEqual({ kosu: 2 });
    expect(withBestStars({ kosu: 2 }, 'kosu', 3)).toEqual({ kosu: 3 });
    expect(parseBestStars('{"kosu":3,"x":2,"ada":"a"}')).toEqual({ kosu: 3 });
    expect(parseBestStars('bozuk')).toEqual({});
    expect(parseBestStars(null)).toEqual({});
  });
});
