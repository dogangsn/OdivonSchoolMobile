// OTOMATIK KOPYA: OdivonSchool/src/app/games/adventure3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { SPEED_PRESETS, generateProblem, presetById, shuffled, Difficulty } from './math-generator';
import { MATCH_SETS, matchSetById } from './match-sets';
import { TRUEFALSE_SETS, statementsForGame, trueFalseSetById, answerLabel } from './truefalse-sets';
import { CLOCK_PRESETS, ClockTime, clockPresetById, generateClockProblem } from './clock-game';
import { FRACTION_PRESETS, Fraction, fractionLabel, fractionPresetById, generateFractionProblem } from './fraction-game';
import { COORD_PRESETS, ENGLISH_WORD_SETS, MOLECULE_PRESETS, coordRounds, moleculeRounds, wordRounds } from './ortaokul-games';
import { MAP_PRESETS, PLANET_PRESETS, SYLLABLE_SETS, mapRounds, planetRounds, syllableRounds } from './explore-games';

/**
 * 3B Macera oyunları: the same learning content as Hız Turu, Doğru/Yanlış and
 * Eşleştir, played by an animated 3D hero (see features/games/adventure3d).
 * Everything here is plain logic so it can be unit-tested without WebGL.
 */

export type AdventureId =
  | 'kosu'
  | 'kule'
  | 'ada'
  | 'labirent'
  | 'uzay'
  | 'pasta'
  | 'saat'
  | 'lgs'
  | 'kelime'
  | 'koordinat'
  | 'molekul'
  | 'kopru'
  | 'harita'
  | 'gezegen';

/** Adventures whose rounds come from the Firestore question pool (setId = category id). */
export const POOL_ADVENTURES: AdventureId[] = ['labirent', 'lgs'];

export interface AdventureDef {
  id: AdventureId;
  title: string;
  emoji: string;
  /** One line for the hub tile and the intro screen. */
  pitch: string;
  /** How to play, shown on the intro screen. */
  howTo: string;
  rounds: number;
  /** Sınıf range for pool adventures (others follow their sets). */
  grades?: [number, number];
}

export const ADVENTURES: AdventureDef[] = [
  {
    id: 'kosu',
    title: 'Sayı Koşusu',
    emoji: '🏃',
    pitch: 'Kahramanın koşuyor, doğru cevabın kapısından geç!',
    howTo: 'Yolda üç kapı belirir. Doğru cevabın yazdığı kapıyı seç, kahramanın o şeride geçip kapıdan koşsun.',
    rounds: 10,
  },
  {
    id: 'kule',
    title: 'Kule Ustası',
    emoji: '🏗️',
    pitch: 'Her doğru cevap kuleye bir kat ekler. En yükseğe çık!',
    howTo: 'Cümleyi oku: doğru mu, yanlış mı? Bilirsen blok kuleye oturur ve kahramanın bir kat yükselir.',
    rounds: 10,
  },
  {
    id: 'ada',
    title: 'Ada Atlama',
    emoji: '🏝️',
    pitch: 'Doğru eşi taşıyan adaya zıpla, karşı kıyıya ulaş!',
    howTo: 'Önündeki üç adadan doğru eşi taşıyana zıpla. Yanlış ada suya batar, dikkat et!',
    rounds: 8,
  },
  {
    id: 'labirent',
    title: 'Labirent Kaçışı',
    emoji: '🌀',
    pitch: 'Doğru kapıyı aç, labirentten çıkıp hazineyi bul!',
    howTo: 'Her odada üç kapı var. Doğru cevabın kapısı açılır, yanlış kapı kilitli kalır. Sonda hazine sandığı seni bekliyor.',
    rounds: 8,
  },
  {
    id: 'uzay',
    title: 'Uzay Kargo',
    emoji: '🚀',
    pitch: 'Roketinle doğru gezegene kargoyu ulaştır!',
    howTo: 'Önünde üç gezegen var. İşlemin cevabını taşıyan gezegeni seç, roketin oraya uçup kargoyu indirsin.',
    rounds: 10,
  },
  {
    id: 'pasta',
    title: 'Kesir Pastanesi',
    emoji: '🎂',
    pitch: 'Pastanın ne kadarı çilekli? Kesri bul, müşteriyi sevindir!',
    howTo: 'Pastaya bak: kaç eş dilime bölünmüş, kaç dilimi çilekli? Doğru kesri seç. Bazen iki pastayı karşılaştıracaksın.',
    rounds: 8,
  },
  {
    id: 'saat',
    title: 'Saat Kulesi',
    emoji: '🕰️',
    pitch: 'Meydandaki kule saatini oku, kuşları uçur!',
    howTo: 'Kule saatinin akrebine ve yelkovanına bak. Saati doğru okursan kuleden kuşlar havalanır.',
    rounds: 8,
  },
  {
    id: 'lgs',
    title: 'LGS Koşusu',
    emoji: '🏁',
    pitch: 'Ortaokul konularında hızlı koşu: doğru kapıdan geç, rekor kır!',
    howTo: 'Soru havuzundan gelen soruyu oku, doğru cevabın kapısını seç. Seriler puanını katlar.',
    rounds: 10,
    grades: [5, 8],
  },
  {
    id: 'kelime',
    title: 'Kelime Labirenti',
    emoji: '🔤',
    pitch: 'İngilizce kelimenin kapısını bul, labirentten çık!',
    howTo: 'Her odada üç kapı var. Kelimenin anlamını taşıyan kapıyı seç. Bazen Türkçeden İngilizceye soracağım.',
    rounds: 10,
  },
  {
    id: 'koordinat',
    title: 'Koordinat Avcısı',
    emoji: '🧭',
    pitch: 'Koordinat düzleminde hazineyi bul, kahramanını oraya yürüt!',
    howTo: 'Hazine sandığının yerine bak. Önce x eksenini, sonra y eksenini oku ve doğru sıralı ikiliyi seç.',
    rounds: 8,
  },
  {
    id: 'molekul',
    title: 'Molekül Atölyesi',
    emoji: '⚗️',
    pitch: 'Dönen molekül modelini incele: formülü ne, element mi bileşik mi?',
    howTo: 'Beyaz hidrojen, kırmızı oksijen, siyah karbon, mavi azot, yeşil klor. Modeldeki atomları say ve doğru cevabı seç.',
    rounds: 8,
  },
  {
    id: 'kopru',
    title: 'Kelime Köprüsü',
    emoji: '🌉',
    pitch: 'Hece taşlarını doğru sıraya diz, köprüden karşıya geç!',
    howTo: 'Nehirde hece taşları yüzüyor. Taşlar doğru sırayla dizilince hangi kelime olur? Doğru kelimeyi seç, köprü kurulsun.',
    rounds: 8,
  },
  {
    id: 'harita',
    title: 'Harita Kaşifi',
    emoji: '🗺️',
    pitch: 'Kahramanın Türkiye haritasında uçuyor, bayrağı nereye dikti?',
    howTo: 'Kahraman bir ilimize uçup bayrak diker. Haritaya bak: bayrak hangi bölgede ya da hangi ilde? Denizler yolunu bulmana yardım eder.',
    rounds: 8,
  },
  {
    id: 'gezegen',
    title: 'Gezegen Turu',
    emoji: '🪐',
    pitch: 'Güneş sisteminde gezegenden gezegene zıpla!',
    howTo: 'Kahraman bir gezegene konar. Rengine, büyüklüğüne ve Güneş\'e uzaklığına bakıp hangi gezegen olduğunu bul.',
    rounds: 8,
  },
];

export function adventureById(id: string): AdventureDef | undefined {
  return ADVENTURES.find((a) => a.id === id);
}

// ------------------------------------------------------------------ heroes

export type HeroId = 'odi' | 'fistik' | 'pamuk' | 'kurbi' | 'tospi' | 'ponpon' | 'bilge' | 'alev';

export interface HeroDef {
  id: HeroId;
  name: string;
  emoji: string;
  /** Short personality line shown under the name. */
  tagline: string;
  /** What the hero says when it cheers (spoken + shown). */
  cheers: string[];
  /** Player level that unlocks the hero (see games/scoring levelForXp). */
  level: number;
  premium?: boolean;
}

export const HEROES: HeroDef[] = [
  { id: 'odi', name: 'Odi', emoji: '🤖', tagline: 'Meraklı robot, her şeyi hesaplar', cheers: ['Hesap tamam!', 'Bip bop, harika!', 'Süper işlem!'], level: 1 },
  { id: 'fistik', name: 'Fıstık', emoji: '🐿️', tagline: 'Çevik sincap, hiç durmaz', cheers: ['Hop, buldum!', 'Çok hızlısın!', 'Yaşasın!'], level: 1 },
  { id: 'pamuk', name: 'Pamuk', emoji: '🐑', tagline: 'Yumuşacık kuzu, cesur kalpli', cheers: ['Mee, aferin!', 'Pamuk gibi oldu!', 'Bravo!'], level: 1 },
  { id: 'kurbi', name: 'Kurbi', emoji: '🐸', tagline: 'Zıpzıp kurbağa, en uzağa atlar', cheers: ['Vrak, doğru!', 'Zıp diye bildin!', 'Harikasın!'], level: 1 },
  { id: 'tospi', name: 'Tospi', emoji: '🐢', tagline: 'Sakin kaplumbağa, hiç pes etmez', cheers: ['Yavaş ama emin!', 'Aferin sana!', 'Tam isabet!'], level: 3 },
  { id: 'ponpon', name: 'Ponpon', emoji: '🐧', tagline: 'Neşeli penguen, buzda kayar', cheers: ['Vıy, süper!', 'Buz gibi doğru!', 'Kaydık gidiyoruz!'], level: 5 },
  { id: 'bilge', name: 'Bilge', emoji: '🦉', tagline: 'Akıllı baykuş, her kitabı okur', cheers: ['Huu, çok doğru!', 'Bilgin parlıyor!', 'Mükemmel!'], level: 7 },
  { id: 'alev', name: 'Alev', emoji: '🐲', tagline: 'Minik ejderha, cesaretin ateşi', cheers: ['Ateş gibi!', 'Rooar, doğru!', 'Efsanesin!'], level: 9 },
];

/** Kostümler: every 3D hero can wear them; they open with the player's level. */
export type CostumeId = 'yok' | 'sapka' | 'gozluk' | 'pelerin' | 'kep' | 'canta' | 'tac' | 'astronot';

export interface CostumeDef {
  id: CostumeId;
  label: string;
  emoji: string;
  level: number;
  premium?: boolean;
}

export const COSTUMES: CostumeDef[] = [
  { id: 'yok', label: 'Kostümsüz', emoji: '🙂', level: 1 },
  { id: 'sapka', label: 'Parti şapkası', emoji: '🥳', level: 2 },
  { id: 'gozluk', label: 'Kaşif gözlüğü', emoji: '👓', level: 3 },
  { id: 'pelerin', label: 'Kahraman pelerini', emoji: '🦸', level: 4 },
  { id: 'kep', label: 'Mezuniyet kepi', emoji: '🎓', level: 6 },
  { id: 'canta', label: 'Kaşif çantası', emoji: '🎒', level: 8 },
  { id: 'tac', label: 'Altın taç', emoji: '👑', level: 10 },
  { id: 'astronot', label: 'Astronot kaskı', emoji: '🧑‍🚀', level: 1, premium: true },
];

export const COSTUME_STORAGE_KEY = 'odivon.costume';

export function costumeById(id: string | null | undefined): CostumeDef {
  return COSTUMES.find((c) => c.id === id) ?? COSTUMES[0];
}

/** Hero and costume names that open exactly at `level` (for the level-up message). */
export function heroUnlocksAt(level: number): string[] {
  return [
    ...HEROES.filter((h) => !h.premium && h.level === level && level > 1).map((h) => `${h.name} (3B kahraman)`),
    ...COSTUMES.filter((c) => !c.premium && c.level === level && level > 1).map((c) => `${c.label} (kostüm)`),
  ];
}

export const HERO_STORAGE_KEY = 'odivon.hero';

export function heroById(id: string | null | undefined): HeroDef {
  return HEROES.find((h) => h.id === id) ?? HEROES[0];
}

// ------------------------------------------------------------------ rounds

/** One question of an adventure, whatever the content source. */
export interface AdventureRound {
  /** Pool question id (Labirent), for soru rotasyonu. */
  questionId?: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
  /** Filled in while playing. */
  answeredRight?: boolean;
  /** What the world draws for this round (clock hands, cake slices). */
  visual?: RoundVisual;
}

export type RoundVisual =
  | { kind: 'clock'; time: ClockTime }
  | { kind: 'cake'; parts: number; filled: number }
  | { kind: 'cakes'; left: Fraction; right: Fraction }
  | { kind: 'grid'; x: number; y: number }
  | { kind: 'molecule'; id: string }
  | { kind: 'syllables'; parts: string[] }
  | { kind: 'province'; name: string }
  | { kind: 'planet'; id: string };

/** What the hub needs to list a playable set. */
export interface AdventureSet {
  adventure: AdventureId;
  setId: string;
  title: string;
  description: string;
  emoji: string;
  subject: string;
  /** Single grade when the set has one, otherwise null. */
  grade: number | null;
}

/** All sets an adventure can be played with for a sınıf (1-8). */
export function adventureSetsFor(adventure: AdventureId, grade: number): AdventureSet[] {
  switch (adventure) {
    case 'labirent':
    case 'lgs':
      return []; // pool categories, listed from Firestore
    case 'kelime':
      return ENGLISH_WORD_SETS.filter((w) => w.grade === grade).map((w) => ({
        adventure,
        setId: w.id,
        title: w.title,
        description: `${w.grade}. sınıf İngilizce · ${w.words.length} kelime`,
        emoji: w.emoji,
        subject: 'İngilizce',
        grade: w.grade,
      }));
    case 'koordinat':
      return COORD_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Matematik',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'kopru':
      return SYLLABLE_SETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Türkçe',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'harita':
      return MAP_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: grade <= 3 ? 'Hayat Bilgisi' : 'Sosyal Bilgiler',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'gezegen':
      return PLANET_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Fen Bilimleri',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'molekul':
      return MOLECULE_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Fen Bilimleri',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'uzay':
      return SPEED_PRESETS.filter((p) => p.grade === grade && p.grade >= 2).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Matematik',
        grade: p.grade,
      }));
    case 'pasta':
      return FRACTION_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Matematik',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'saat':
      return CLOCK_PRESETS.filter((p) => p.grades.includes(grade)).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Matematik',
        grade: p.grades.length === 1 ? p.grades[0] : null,
      }));
    case 'kosu':
      return SPEED_PRESETS.filter((p) => p.grade === grade).map((p) => ({
        adventure,
        setId: p.id,
        title: p.title,
        description: p.description,
        emoji: p.emoji,
        subject: 'Matematik',
        grade: p.grade,
      }));
    case 'kule':
      return TRUEFALSE_SETS.filter((s) => s.grades.includes(grade)).map((s) => ({
        adventure,
        setId: s.id,
        title: s.title,
        description: s.description,
        emoji: s.emoji,
        subject: s.subject,
        grade: s.grades.length === 1 ? s.grades[0] : null,
      }));
    case 'ada':
      return MATCH_SETS.filter((s) => s.grades.includes(grade) && ((s.pairs?.length ?? 0) >= 3 || !!s.mathPresetId)).map((s) => ({
        adventure,
        setId: s.id,
        title: s.title,
        description: s.description,
        emoji: s.emoji,
        subject: s.subject,
        grade: s.grades.length === 1 ? s.grades[0] : null,
      }));
  }
}

export function adventureSet(adventure: AdventureId, setId: string): AdventureSet | undefined {
  for (let g = 1; g <= 8; g++) {
    const hit = adventureSetsFor(adventure, g).find((s) => s.setId === setId);
    if (hit) return hit;
  }
  return undefined;
}

/** Three choices from Hız Turu's four: the answer and two distractors, shuffled. */
function threeOf(rng: () => number, answer: string, options: string[]): { options: string[]; correct: number } {
  const others = shuffled(rng, options.filter((o) => o !== answer)).slice(0, 2);
  const opts = shuffled(rng, [answer, ...others]);
  return { options: opts, correct: opts.indexOf(answer) };
}

/** Sayı Koşusu: generated arithmetic, getting a bit harder in the second half. */
export function runnerRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = presetById(presetId);
  if (!preset) return [];
  const out: AdventureRound[] = [];
  const seen = new Set<string>();
  for (let guard = 0; out.length < count && guard < count * 20; guard++) {
    const d = (out.length < count / 2 ? 1 : 2) as Difficulty;
    const p = generateProblem(preset, d, rng);
    if (seen.has(p.text)) continue;
    seen.add(p.text);
    const { options, correct } = threeOf(rng, p.answer, p.options);
    out.push({ prompt: p.text, options, correct, explanation: p.explanation });
  }
  return out;
}

/** Kule Ustası: Doğru / Yanlış statements (balanced, see statementsForGame). */
export function towerRounds(setId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const set = trueFalseSetById(setId);
  if (!set) return [];
  return statementsForGame(set, rng, count).map((s) => ({
    prompt: s.text,
    options: [answerLabel(true), answerLabel(false)],
    correct: s.answer ? 0 : 1,
    explanation: s.explanation,
  }));
}

/** Ada Atlama: left term → pick its pair among three islands. */
export function islandRounds(setId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const set = matchSetById(setId);
  if (!set) return [];
  let pairs: [string, string][];
  if (set.mathPresetId) {
    const preset = presetById(set.mathPresetId);
    if (!preset) return [];
    // Generated pairs with unique answers, so distractors are never also right.
    pairs = [];
    const answers = new Set<string>();
    for (let guard = 0; pairs.length < count + 4 && guard < 600; guard++) {
      const p = generateProblem(preset, 2, rng);
      if (answers.has(p.answer) || p.text.includes('?') || p.text.includes('☐')) continue;
      answers.add(p.answer);
      pairs.push([p.text, p.answer]);
    }
  } else {
    pairs = shuffled(rng, set.pairs ?? []);
  }
  const all = pairs.map((p) => p[1]);
  return pairs.slice(0, count).map(([left, right]) => {
    const wrong = shuffled(rng, Array.from(new Set(all.filter((r) => r !== right)))).slice(0, 2);
    const options = shuffled(rng, [right, ...wrong]);
    return {
      prompt: left,
      options,
      correct: options.indexOf(right),
      explanation: `${left} → ${right}`,
    };
  });
}

export function roundsFor(adventure: AdventureId, setId: string, rng: () => number = Math.random): AdventureRound[] {
  const n = adventureById(adventure)?.rounds ?? 10;
  switch (adventure) {
    case 'kosu':
      return runnerRounds(setId, n, rng);
    case 'kule':
      return towerRounds(setId, n, rng);
    case 'ada':
      return islandRounds(setId, n, rng);
    case 'labirent':
    case 'lgs':
      return []; // async, see poolRounds
    case 'kelime':
      return wordRounds(setId, n, rng);
    case 'koordinat':
      return coordRounds(setId, n, rng);
    case 'molekul':
      return moleculeRounds(setId, n, rng);
    case 'kopru':
      return syllableRounds(setId, n, rng);
    case 'harita':
      return mapRounds(setId, n, rng);
    case 'gezegen':
      return planetRounds(setId, n, rng);
    case 'uzay':
      return runnerRounds(setId, n, rng);
    case 'pasta':
      return cakeRounds(setId, n, rng);
    case 'saat':
      return clockRounds(setId, n, rng);
  }
}

/** Saat Kulesi: read the tower clock, three digital times to choose from. */
export function clockRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = clockPresetById(presetId);
  if (!preset) return [];
  const out: AdventureRound[] = [];
  const seen = new Set<string>();
  for (let guard = 0; out.length < count && guard < count * 20; guard++) {
    const p = generateClockProblem(preset, 'read', rng);
    if (seen.has(p.digital)) continue;
    seen.add(p.digital);
    const { options, correct } = threeOf(rng, p.digital, p.options);
    out.push({ prompt: 'Kule saati kaçı gösteriyor?', options, correct, explanation: p.explanation, visual: { kind: 'clock', time: p.target } });
  }
  return out;
}

/** 2. sınıf names: yarım, çeyrek, üç çeyrek, bütün. */
function wordsLabel(f: Fraction): string {
  if (f.n === f.d) return `bütün (${fractionLabel(f)})`;
  if (f.n * 2 === f.d) return f.d === 2 ? 'yarım (1/2)' : `iki çeyrek (${fractionLabel(f)})`;
  if (f.d === 4 && f.n === 1) return 'çeyrek (1/4)';
  if (f.d === 4 && f.n === 3) return 'üç çeyrek (3/4)';
  return fractionLabel(f);
}

/** Kesir Pastanesi: name the frosted part of a cake, or compare two cakes. */
export function cakeRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = fractionPresetById(presetId);
  if (!preset) return [];
  const out: AdventureRound[] = [];
  const seen = new Set<string>();
  for (let guard = 0; out.length < count && guard < count * 30; guard++) {
    const p = generateFractionProblem(preset, rng);
    if (p.kind === 'compare') {
      const key = `c${fractionLabel(p.left)}-${fractionLabel(p.right)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        prompt: p.prompt,
        options: p.options,
        correct: p.options.indexOf(p.answer),
        explanation: p.explanation,
        visual: { kind: 'cakes', left: p.left, right: p.right },
      });
      continue;
    }
    const t = p.target;
    const label = preset.words ? wordsLabel(t) : fractionLabel(t);
    const key = `s${p.answer}/${p.parts}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // Distractors: the unfrosted part, one slice more or less, a neighbouring denominator.
    const cands: Fraction[] = preset.words
      ? [{ n: 1, d: 2 }, { n: 1, d: 4 }, { n: 3, d: 4 }, { n: 4, d: 4 }]
      : [{ n: t.d - t.n, d: t.d }, { n: t.n + 1, d: t.d }, { n: t.n - 1, d: t.d }, { n: t.n, d: t.d + 1 }, { n: t.n, d: t.d - 1 }, { n: t.d, d: t.n }];
    const labels = new Set<string>();
    for (const c of shuffled(rng, cands)) {
      if (c.n <= 0 || c.d <= 1 || c.n > c.d || c.n * t.d === t.n * c.d) continue;
      const l = preset.words ? wordsLabel(c) : fractionLabel(c);
      if (l !== label) labels.add(l);
      if (labels.size === 2) break;
    }
    if (labels.size < 2) continue;
    const options = shuffled(rng, [label, ...labels]);
    out.push({
      prompt: 'Pastanın ne kadarı çilekli?',
      options,
      correct: options.indexOf(label),
      explanation: `Pasta ${p.parts} eş dilime bölünmüş, ${p.answer} dilimi çilekli: ${p.answer}/${p.parts}${p.parts !== t.d ? ` = ${fractionLabel(t)}` : ''}.`,
      visual: { kind: 'cake', parts: p.parts, filled: p.answer },
    });
  }
  return out;
}

/** Minimal pool question shape (models/question Question). */
export interface PoolQuestionLike {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation?: string;
}

/** Labirent rounds from pool questions: the right option plus two others, shuffled. */
export function poolRounds(questions: PoolQuestionLike[], rng: () => number = Math.random): AdventureRound[] {
  const out: AdventureRound[] = [];
  for (const q of questions) {
    const right = q.options.find((o) => o.id === q.correctOptionId);
    if (!right || !q.prompt.trim()) continue;
    const others = shuffled(rng, q.options.filter((o) => o.id !== right.id && o.text.trim() && o.text !== right.text)).slice(0, 2);
    if (!others.length) continue;
    const options = shuffled(rng, [right.text, ...others.map((o) => o.text)]);
    out.push({ questionId: q.id, prompt: q.prompt, options, correct: options.indexOf(right.text), explanation: q.explanation ?? '' });
  }
  return out;
}

// ------------------------------------------------------------------ scoring

/** 100 per correct answer plus up to +50 for a streak. */
export function adventurePoints(streakBefore: number): number {
  return 100 + Math.min(50, 10 * Math.max(0, streakBefore));
}

export function adventureStars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (!total || !correct) return 0;
  const r = correct / total;
  if (r >= 0.9) return 3;
  if (r >= 0.7) return 2;
  return 1;
}

// ------------------------------------------------------------------ Odivon Adası haritası

/** The order of the regions on the Odivon Adası map. */
export const MAP_ORDER: AdventureId[] = ['kosu', 'kopru', 'ada', 'kule', 'pasta', 'saat', 'harita', 'uzay', 'gezegen', 'kelime', 'koordinat', 'molekul'];
export const BEST_STARS_KEY = 'odivon.advStars';

export type BestStars = Partial<Record<AdventureId, number>>;

export interface MapRegion {
  id: AdventureId;
  title: string;
  emoji: string;
  /** First set for the player's sınıf; the map's region button opens it. */
  setId: string;
  stars: number;
  unlocked: boolean;
}

export function parseBestStars(raw: string | null | undefined): BestStars {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const out: BestStars = {};
    for (const id of MAP_ORDER) {
      const n = Number(v?.[id]);
      if (Number.isFinite(n) && n > 0) out[id] = Math.min(3, Math.round(n));
    }
    return out;
  } catch {
    return {};
  }
}

/** Keeps the best result per adventure. */
export function withBestStars(best: BestStars, id: AdventureId, stars: number): BestStars {
  return (best[id] ?? 0) >= stars ? best : { ...best, [id]: stars };
}

/**
 * Regions for one sınıf: an adventure without a set for that sınıf is left
 * out; the first region is always open and each next one opens once the
 * previous one has at least one star. Teachers can open them all.
 */
export function mapRegions(grade: number, best: BestStars, openAll = false): MapRegion[] {
  const out: MapRegion[] = [];
  for (const id of MAP_ORDER) {
    const set = adventureSetsFor(id, grade)[0];
    const def = adventureById(id);
    if (!set || !def) continue;
    const prev = out[out.length - 1];
    out.push({
      id,
      title: def.title,
      emoji: def.emoji,
      setId: set.setId,
      stars: best[id] ?? 0,
      unlocked: openAll || !prev || (prev.unlocked && prev.stars > 0),
    });
  }
  return out;
}
