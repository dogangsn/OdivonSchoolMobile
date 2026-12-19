// OTOMATIK KOPYA: OdivonSchool/src/app/games/ortaokul-games.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { adventureSetsFor, mapRegions, roundsFor } from './adventure3d';
import { ENGLISH_WORD_SETS } from './english-words';
import { COORD_PRESETS, MOLECULES, MOLECULE_PRESETS, coordRounds, moleculeRounds, quadrantLabel, wordRounds } from './ortaokul-games';

function seeded(seed = 7): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function checkRounds(rounds: { options: string[]; correct: number }[], ctx: string) {
  for (const r of rounds) {
    expect(r.options.length).withContext(ctx).toBe(3);
    expect(new Set(r.options).size).withContext(ctx).toBe(3);
    expect(r.options[r.correct]).withContext(ctx).toBeDefined();
  }
}

describe('Ortaokul 3B Macera', () => {
  it('İngilizce setlerinde anlamlar ve kelimeler benzersiz', () => {
    for (const s of ENGLISH_WORD_SETS) {
      expect(new Set(s.words.map((w) => w[0])).size).withContext(s.id).toBe(s.words.length);
      expect(new Set(s.words.map((w) => w[1])).size).withContext(s.id).toBe(s.words.length);
      expect(s.words.length).toBeGreaterThanOrEqual(10);
    }
    for (const g of [5, 6, 7, 8]) expect(ENGLISH_WORD_SETS.filter((s) => s.grade === g).length).toBeGreaterThanOrEqual(3);
  });

  it('Kelime Labirenti turları doğru anlamı içerir', () => {
    for (const s of ENGLISH_WORD_SETS) {
      const rounds = wordRounds(s.id, 10, seeded(3));
      expect(rounds.length).toBe(10);
      checkRounds(rounds, s.id);
      for (const r of rounds) {
        const [en, tr] = r.explanation.split(' = ');
        expect(s.words.some((w) => w[0] === en && w[1] === tr)).toBeTrue();
        expect(r.options[r.correct] === tr || r.options[r.correct] === en).toBeTrue();
      }
    }
  });

  it('Koordinat Avcısı: doğru sıralı ikili ve bölge', () => {
    expect(quadrantLabel(2, 3)).toBe('1. bölge');
    expect(quadrantLabel(-2, 3)).toBe('2. bölge');
    expect(quadrantLabel(-2, -3)).toBe('3. bölge');
    expect(quadrantLabel(2, -3)).toBe('4. bölge');
    expect(quadrantLabel(0, -3)).toBe('y ekseni');
    for (const p of COORD_PRESETS) {
      for (let seed = 1; seed < 15; seed++) {
        const rounds = coordRounds(p.id, 8, seeded(seed));
        expect(rounds.length).withContext(p.id).toBe(8);
        checkRounds(rounds, p.id);
        for (const r of rounds) {
          const v = r.visual!;
          expect(v.kind).toBe('grid');
          if (v.kind !== 'grid') continue;
          const want = p.quadrantQuestions ? quadrantLabel(v.x, v.y) : `(${v.x}, ${v.y})`;
          expect(r.options[r.correct]).toBe(want);
          if (!p.allQuadrants) expect(v.x >= 0 && v.y >= 0).toBeTrue();
        }
      }
    }
  });

  it('Molekül Atölyesi: formül, atom sayısı, element/bileşik', () => {
    for (const m of MOLECULES) {
      expect(m.element).withContext(m.id).toBe(new Set(m.atoms.map((a) => a.el)).size === 1);
      for (const [a, b] of m.bonds) expect(m.atoms[a] && m.atoms[b]).withContext(m.id).toBeTruthy();
    }
    for (const p of MOLECULE_PRESETS) {
      const rounds = moleculeRounds(p.id, 8, seeded(5));
      expect(rounds.length).toBe(8);
      checkRounds(rounds, p.id);
      for (const r of rounds) {
        const v = r.visual!;
        if (v.kind !== 'molecule') fail('molecule visual');
        const m = MOLECULES.find((x) => v.kind === 'molecule' && x.id === v.id)!;
        const right = r.options[r.correct];
        if (r.prompt.includes('formül')) expect(right).toBe(m.formula);
        else if (r.prompt.includes('kaç atom')) expect(right).toBe(String(m.atoms.length));
        else expect(right).toBe(m.element ? 'Element molekülü' : 'Bileşik molekülü');
      }
    }
  });

  it('ortaokul sınıflarında oyun ve harita bölgeleri var', () => {
    for (const g of [5, 6, 7, 8]) {
      const n = (['kelime', 'koordinat', 'molekul'] as const).reduce((k, id) => k + adventureSetsFor(id, g).length, 0);
      expect(n).withContext(String(g)).toBeGreaterThan(0);
      expect(mapRegions(g, {}).length).withContext(String(g)).toBeGreaterThan(0);
    }
    expect(roundsFor('koordinat', 'koordinat-tum', seeded(2)).length).toBe(8);
    expect(roundsFor('lgs', 'any')).toEqual([]);
  });
});
