// OTOMATIK KOPYA: OdivonSchool/src/app/games/explore-games.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  MAP_PRESETS,
  PLANETS,
  PLANET_PRESETS,
  PROVINCE_POINTS,
  SYLLABLE_SETS,
  mapRounds,
  planetById,
  planetRounds,
  provinceRegion,
  syllableRounds,
  syllables,
} from './explore-games';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('explore-games', () => {
  it('splits Turkish words into syllables', () => {
    expect(syllables('elma')).toEqual(['el', 'ma']);
    expect(syllables('kapı')).toEqual(['ka', 'pı']);
    expect(syllables('Türkçe')).toEqual(['türk', 'çe']);
    expect(syllables('kaplumbağa')).toEqual(['kap', 'lum', 'ba', 'ğa']);
    expect(syllables('saat')).toEqual(['sa', 'at']);
    expect(syllables('su')).toEqual(['su']);
  });

  it('keeps every syllable set big enough and correctly sized', () => {
    for (const set of SYLLABLE_SETS) {
      expect(set.words.length).withContext(set.id).toBeGreaterThanOrEqual(8);
      for (const w of set.words) {
        const n = syllables(w).length;
        if (set.id === 'hece-iki') expect(n).toBe(2);
        if (set.id === 'hece-uc') expect(n).toBe(3);
        if (set.id === 'hece-uzun') expect(n).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('builds valid syllable rounds', () => {
    for (const set of SYLLABLE_SETS) {
      const rounds = syllableRounds(set.id, 8, seeded(7));
      expect(rounds.length).withContext(set.id).toBe(8);
      for (const r of rounds) {
        expect(r.options.length).toBe(3);
        expect(new Set(r.options).size).toBe(3);
        expect(r.correct).toBeGreaterThanOrEqual(0);
        expect(r.visual?.kind).toBe('syllables');
      }
    }
  });

  it('knows the region of every province on the map', () => {
    for (const name of Object.keys(PROVINCE_POINTS)) {
      expect(provinceRegion(name)).withContext(name).toBeDefined();
    }
  });

  it('builds map rounds whose answer is the flagged province or its region', () => {
    for (const preset of MAP_PRESETS) {
      const rounds = mapRounds(preset.id, 8, seeded(3));
      expect(rounds.length).toBe(8);
      for (const r of rounds) {
        expect(new Set(r.options).size).toBe(3);
        expect(r.visual?.kind).toBe('province');
        const name = (r.visual as { name: string }).name;
        if (preset.mode === 'il') expect(r.options[r.correct]).toBe(name);
        else expect(r.explanation).toContain(r.options[r.correct]);
      }
    }
  });

  it('builds planet rounds for every preset', () => {
    expect(PLANETS.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const preset of PLANET_PRESETS) {
      const rounds = planetRounds(preset.id, 8, seeded(11));
      expect(rounds.length).toBe(8);
      for (const r of rounds) {
        expect(new Set(r.options).size).toBe(3);
        const id = (r.visual as { id: string }).id;
        expect(planetById(id)).toBeDefined();
      }
    }
  });
});
