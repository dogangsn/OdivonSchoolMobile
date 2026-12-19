// OTOMATIK KOPYA: OdivonSchool/src/app/games/ortaokul-games.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { AdventureRound } from './adventure3d';
import { shuffled } from './math-generator';
import { ENGLISH_WORD_SETS, englishSetById } from './english-words';

/**
 * Ortaokul 3B Macera içerikleri: Kelime Labirenti (İngilizce), Koordinat
 * Avcısı (Matematik) ve Molekül Atölyesi (Fen). Plain logic, no WebGL.
 */

function pickThree(rng: () => number, answer: string, pool: string[]): { options: string[]; correct: number } {
  const others = shuffled(rng, Array.from(new Set(pool.filter((o) => o !== answer)))).slice(0, 2);
  const options = shuffled(rng, [answer, ...others]);
  return { options, correct: options.indexOf(answer) };
}

// ------------------------------------------------------------------ Kelime Labirenti

/** Half EN → TR, half TR → EN, each word at most once. */
export function wordRounds(setId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const set = englishSetById(setId);
  if (!set) return [];
  const words = shuffled(rng, set.words).slice(0, count);
  return words.map(([en, tr], i) => {
    const toTr = i % 2 === 0;
    const { options, correct } = toTr
      ? pickThree(rng, tr, set.words.map((w) => w[1]))
      : pickThree(rng, en, set.words.map((w) => w[0]));
    return {
      prompt: toTr ? `“${en}” ne demek?` : `“${tr}” İngilizcede hangisi?`,
      options,
      correct,
      explanation: `${en} = ${tr}`,
    };
  });
}

export { ENGLISH_WORD_SETS };

// ------------------------------------------------------------------ Koordinat Avcısı

export interface CoordPreset {
  id: string;
  grades: number[];
  title: string;
  description: string;
  emoji: string;
  /** Only the first quadrant (0..5) or all four (-5..5). */
  allQuadrants: boolean;
  /** Ask for the quadrant / axis instead of the ordered pair. */
  quadrantQuestions: boolean;
}

export const COORD_PRESETS: CoordPreset[] = [
  { id: 'koordinat-ilk', grades: [5, 6], title: 'İlk Bölgede Hazine', description: 'Sıralı ikili: önce x, sonra y', emoji: '🗺️', allQuadrants: false, quadrantQuestions: false },
  { id: 'koordinat-tum', grades: [6, 7], title: 'Dört Bölgede Hazine', description: 'Negatif koordinatlar da var', emoji: '🧭', allQuadrants: true, quadrantQuestions: false },
  { id: 'koordinat-bolge', grades: [7, 8], title: 'Bölge Avı', description: 'Nokta hangi bölgede ya da eksende?', emoji: '📍', allQuadrants: true, quadrantQuestions: true },
];

export function coordPresetById(id: string): CoordPreset | undefined {
  return COORD_PRESETS.find((p) => p.id === id);
}

export const pairLabel = (x: number, y: number) => `(${x}, ${y})`;

export function quadrantLabel(x: number, y: number): string {
  if (x === 0 && y === 0) return 'Orijin';
  if (x === 0) return 'y ekseni';
  if (y === 0) return 'x ekseni';
  if (x > 0 && y > 0) return '1. bölge';
  if (x < 0 && y > 0) return '2. bölge';
  if (x < 0 && y < 0) return '3. bölge';
  return '4. bölge';
}

export function coordRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const p = coordPresetById(presetId);
  if (!p) return [];
  const out: AdventureRound[] = [];
  const seen = new Set<string>();
  const rnd = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  for (let guard = 0; out.length < count && guard < count * 40; guard++) {
    const lo = p.allQuadrants ? -5 : 0;
    let x = rnd(lo, 5);
    let y = rnd(lo, 5);
    if (!p.quadrantQuestions && (x === y || x === 0 || y === 0)) continue;
    if (p.quadrantQuestions && rng() < 0.75 && (x === 0 || y === 0)) {
      // Mostly points inside a quadrant; some on an axis.
      x = x || 2;
      y = y || -3;
    }
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (p.quadrantQuestions) {
      const answer = quadrantLabel(x, y);
      const pool = ['1. bölge', '2. bölge', '3. bölge', '4. bölge', 'x ekseni', 'y ekseni'];
      const { options, correct } = pickThree(rng, answer, pool);
      out.push({
        prompt: `${pairLabel(x, y)} noktası nerede?`,
        options,
        correct,
        explanation: x && y ? `x ${x > 0 ? 'pozitif' : 'negatif'}, y ${y > 0 ? 'pozitif' : 'negatif'}: ${answer}.` : `Bir koordinatı 0 olan nokta eksen üzerindedir: ${answer}.`,
        visual: { kind: 'grid', x, y },
      });
      continue;
    }
    const answer = pairLabel(x, y);
    const wrong = [pairLabel(y, x), pairLabel(x, -y), pairLabel(-x, y), pairLabel(x + 1, y), pairLabel(x, y - 1)].filter(
      (w) => w !== answer && (p.allQuadrants || !w.includes('-'))
    );
    const { options, correct } = pickThree(rng, answer, wrong);
    out.push({
      prompt: 'Hazine hangi noktada?',
      options,
      correct,
      explanation: `Önce x ekseninde ${x} birim, sonra y ekseninde ${y} birim: ${answer}. Sıralı ikilide önce x yazılır.`,
      visual: { kind: 'grid', x, y },
    });
  }
  return out;
}

// ------------------------------------------------------------------ Molekül Atölyesi

export type ElementSym = 'H' | 'O' | 'C' | 'N' | 'Cl';

export interface MoleculeDef {
  id: string;
  name: string;
  formula: string;
  /** Element molekülü (one kind of atom) or bileşik. */
  element: boolean;
  atoms: { el: ElementSym; p: [number, number, number] }[];
  bonds: [number, number, number?][];
}

const T = 0.95; // bond length in scene units

export const MOLECULES: MoleculeDef[] = [
  { id: 'h2', name: 'hidrojen', formula: 'H₂', element: true, atoms: [{ el: 'H', p: [-0.45, 0, 0] }, { el: 'H', p: [0.45, 0, 0] }], bonds: [[0, 1]] },
  { id: 'o2', name: 'oksijen', formula: 'O₂', element: true, atoms: [{ el: 'O', p: [-0.6, 0, 0] }, { el: 'O', p: [0.6, 0, 0] }], bonds: [[0, 1, 2]] },
  { id: 'n2', name: 'azot', formula: 'N₂', element: true, atoms: [{ el: 'N', p: [-0.55, 0, 0] }, { el: 'N', p: [0.55, 0, 0] }], bonds: [[0, 1, 3]] },
  { id: 'cl2', name: 'klor', formula: 'Cl₂', element: true, atoms: [{ el: 'Cl', p: [-0.7, 0, 0] }, { el: 'Cl', p: [0.7, 0, 0] }], bonds: [[0, 1]] },
  { id: 'o3', name: 'ozon', formula: 'O₃', element: true, atoms: [{ el: 'O', p: [0, 0.35, 0] }, { el: 'O', p: [-0.95, -0.3, 0] }, { el: 'O', p: [0.95, -0.3, 0] }], bonds: [[0, 1, 2], [0, 2]] },
  {
    id: 'h2o', name: 'su', formula: 'H₂O', element: false,
    atoms: [{ el: 'O', p: [0, 0.2, 0] }, { el: 'H', p: [-0.8, -0.4, 0] }, { el: 'H', p: [0.8, -0.4, 0] }],
    bonds: [[0, 1], [0, 2]],
  },
  {
    id: 'co2', name: 'karbondioksit', formula: 'CO₂', element: false,
    atoms: [{ el: 'C', p: [0, 0, 0] }, { el: 'O', p: [-1.15, 0, 0] }, { el: 'O', p: [1.15, 0, 0] }],
    bonds: [[0, 1, 2], [0, 2, 2]],
  },
  { id: 'co', name: 'karbonmonoksit', formula: 'CO', element: false, atoms: [{ el: 'C', p: [-0.55, 0, 0] }, { el: 'O', p: [0.55, 0, 0] }], bonds: [[0, 1, 3]] },
  { id: 'hcl', name: 'hidrojen klorür', formula: 'HCl', element: false, atoms: [{ el: 'Cl', p: [0.3, 0, 0] }, { el: 'H', p: [-0.75, 0, 0] }], bonds: [[0, 1]] },
  {
    id: 'nh3', name: 'amonyak', formula: 'NH₃', element: false,
    atoms: [{ el: 'N', p: [0, 0.3, 0] }, { el: 'H', p: [0, -0.15, T] }, { el: 'H', p: [-0.82, -0.15, -0.47] }, { el: 'H', p: [0.82, -0.15, -0.47] }],
    bonds: [[0, 1], [0, 2], [0, 3]],
  },
  {
    id: 'ch4', name: 'metan', formula: 'CH₄', element: false,
    atoms: [
      { el: 'C', p: [0, 0, 0] },
      { el: 'H', p: [0, T, 0] },
      { el: 'H', p: [0, -0.32, 0.9] },
      { el: 'H', p: [-0.78, -0.32, -0.45] },
      { el: 'H', p: [0.78, -0.32, -0.45] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
  },
];

export interface MoleculePreset {
  id: string;
  grades: number[];
  title: string;
  description: string;
  emoji: string;
}

export const MOLECULE_PRESETS: MoleculePreset[] = [
  { id: 'molekul-formul', grades: [7, 8], title: 'Formülü Bul', description: 'Modelden formüle, kaç atom var?', emoji: '⚗️' },
  { id: 'molekul-element', grades: [7, 8], title: 'Element mi Bileşik mi?', description: 'Aynı tür atom mu, farklı tür mü?', emoji: '🧪' },
];

export function moleculeById(id: string): MoleculeDef | undefined {
  return MOLECULES.find((m) => m.id === id);
}

export const ELEMENT_NAMES: Record<ElementSym, string> = { H: 'hidrojen', O: 'oksijen', C: 'karbon', N: 'azot', Cl: 'klor' };

export function moleculeRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = MOLECULE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [];
  const out: AdventureRound[] = [];
  const list = shuffled(rng, MOLECULES);
  for (let i = 0; out.length < count && i < list.length * 2; i++) {
    const m = list[i % list.length];
    const visual = { kind: 'molecule' as const, id: m.id };
    if (preset.id === 'molekul-element') {
      const kinds = new Set(m.atoms.map((a) => a.el));
      const answer = m.element ? 'Element molekülü' : 'Bileşik molekülü';
      const options = ['Element molekülü', 'Bileşik molekülü', 'Karışım'];
      out.push({
        prompt: 'Bu model neyi gösteriyor?',
        options,
        correct: options.indexOf(answer),
        explanation: m.element
          ? `${m.formula} (${m.name}) yalnızca ${ELEMENT_NAMES[m.atoms[0].el]} atomlarından oluşur: element molekülü.`
          : `${m.formula} (${m.name}) ${[...kinds].map((k) => ELEMENT_NAMES[k]).join(' ve ')} atomlarından oluşur: bileşik molekülü. Tek bir madde olduğu için karışım değildir.`,
        visual,
      });
      continue;
    }
    if (out.length % 3 === 2) {
      // Every third round: count the atoms.
      const n = m.atoms.length;
      const { options, correct } = pickThree(rng, String(n), ['2', '3', '4', '5', '6'].filter((x) => x !== String(n)).concat(String(n)));
      out.push({ prompt: 'Bu molekülde kaç atom var?', options, correct, explanation: `${m.formula}: ${n} atom.`, visual });
      continue;
    }
    const { options, correct } = pickThree(
      rng,
      m.formula,
      MOLECULES.filter((x) => x.id !== m.id).map((x) => x.formula)
    );
    out.push({ prompt: 'Bu molekülün formülü hangisi?', options, correct, explanation: `Bu ${m.name} molekülü: ${m.formula}.`, visual });
  }
  return out;
}
