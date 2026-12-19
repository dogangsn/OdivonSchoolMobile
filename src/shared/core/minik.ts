// OTOMATIK KOPYA: OdivonSchool/src/app/core/minik.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Minik (okul öncesi, 4-6 yaş): etkinlik üreticileri, puanlama, günlük süre
 * sınırı ve veliye "evde yapın" önerileri. Hepsi saf fonksiyon (rng enjekte edilir).
 *
 * Kazanımlar MEB Okul Öncesi Eğitim Programı'nın bilişsel, dil ve motor
 * gelişim alanlarından seçildi; ilkokula hazır bulunuşluğu hedefler.
 */

export type Rng = () => number;
export type MinikAge = 4 | 5;

export type MinikActivityId = 'sayma' | 'renkler' | 'sekiller' | 'oruntu' | 'karsilastir' | 'farkli' | 'sesler' | 'cizgi' | 'balon' | 'bahce' | 'tren';

export interface MinikActivity {
  id: MinikActivityId;
  title: string;
  emoji: string;
  color: string;
  area: 'Bilişsel' | 'Dil' | 'Motor';
  /** Kazanım, in plain words for the veli. */
  goal: string;
  /** "Evde yapın": screen-free follow-up for the family. */
  home: string;
  /** 3B oyun: the round is shown in a three.js scene (2D buttons stay as a fallback). */
  three?: 'balon' | 'bahce' | 'tren';
}

export const MINIK_ACTIVITIES: MinikActivity[] = [
  { id: 'sayma', title: 'Saymaca', emoji: '🍎', color: '#fb7185', area: 'Bilişsel', goal: 'Nesneleri sayar, sayıyı rakamla eşleştirir.', home: 'Sofrayı kurarken tabakları ve kaşıkları birlikte sayın: “Kaç kişiyiz, kaç tabak lazım?”' },
  { id: 'renkler', title: 'Renkler', emoji: '🎨', color: '#f59e0b', area: 'Bilişsel', goal: 'Renkleri tanır ve adlandırır.', home: 'Evde “kırmızı avı” yapın: 1 dakikada bulabildiğiniz kırmızı eşyaları toplayın.' },
  { id: 'sekiller', title: 'Şekiller', emoji: '🔺', color: '#10b981', area: 'Bilişsel', goal: 'Daire, kare, üçgen ve dikdörtgeni tanır.', home: 'Mutfakta şekil arayın: tabak daire, kesme tahtası dikdörtgen, peçete kare…' },
  { id: 'oruntu', title: 'Sıradaki ne?', emoji: '🧩', color: '#8b5cf6', area: 'Bilişsel', goal: 'Basit örüntüleri fark eder ve sürdürür.', home: 'Çatal-kaşık-çatal-kaşık diye dizin, sırayı çocuğunuz tamamlasın. Sonra o bir örüntü kursun.' },
  { id: 'karsilastir', title: 'Çok mu, az mı?', emoji: '⚖️', color: '#0ea5e9', area: 'Bilişsel', goal: 'Nesne gruplarını çok-az yönünden karşılaştırır.', home: 'İki tabağa farklı sayıda üzüm koyun: “Hangisinde daha çok var? Saymadan tahmin et, sonra sayalım.”' },
  { id: 'farkli', title: 'Farklı olanı bul', emoji: '🔍', color: '#14b8a6', area: 'Bilişsel', goal: 'Dikkatini verir, benzerlik ve farklılıkları ayırt eder.', home: 'Üç meyve bir oyuncak koyun: “Hangisi gruba uymuyor, neden?” Nedenini anlatmasını isteyin.' },
  { id: 'sesler', title: 'Sesler ve sözcükler', emoji: '🔤', color: '#ec4899', area: 'Dil', goal: 'Sözcükleri resimlerle eşleştirir, sözcüğün ilk sesini fark eder.', home: '“Ben bir şey görüyorum, adı /k/ sesiyle başlıyor” oyunu oynayın (kapı, kedi, kalem…).' },
  { id: 'cizgi', title: 'Çizgi takibi', emoji: '✏️', color: '#6366f1', area: 'Motor', goal: 'Kalemi kontrollü kullanır; yazıya hazırlık için çizgi izler.', home: 'Kâğıda kesik çizgilerle yollar çizin, çocuğunuz boya kalemiyle üzerinden geçsin.' },
  { id: 'balon', title: 'Balon Çiftliği', emoji: '🎈', color: '#f43f5e', area: 'Bilişsel', three: 'balon', goal: 'Uçan balonları sayar, sayıyı rakamla eşleştirir.', home: 'Parkta ya da pencereden gördüğünüz kuşları, arabaları birlikte sayın; parmakla tek tek göstererek saymasını isteyin.' },
  { id: 'bahce', title: 'Renk Bahçesi', emoji: '🌷', color: '#22c55e', area: 'Bilişsel', three: 'bahce', goal: 'Renkleri ve şekilleri üç boyutlu nesnelerde tanır.', home: 'Oyuncak kutusundan bir şekil ve bir renk seçin: “Mavi bir top bul”, “Kare bir şey getir” diye ev içinde hazine avı yapın.' },
  { id: 'tren', title: 'Hayvan Treni', emoji: '🚂', color: '#f59e0b', area: 'Dil', three: 'tren', goal: 'Hayvanları sesleriyle eşleştirir, dinlediğini ayırt eder.', home: 'Siz bir hayvan sesi çıkarın, çocuğunuz hangi hayvan olduğunu bulsun. Sonra sıra onda: o ses çıkarsın, siz tahmin edin.' },
];

export function minikActivity(id: string): MinikActivity | undefined {
  return MINIK_ACTIVITIES.find((a) => a.id === id);
}

// ---------------------------------------------------------------- vocabulary
export interface Word {
  w: string;
  e: string;
  cat: 'meyve' | 'hayvan' | 'tasit' | 'esya' | 'doga' | 'yiyecek';
}

export const WORDS: Word[] = [
  { w: 'elma', e: '🍎', cat: 'meyve' },
  { w: 'armut', e: '🍐', cat: 'meyve' },
  { w: 'muz', e: '🍌', cat: 'meyve' },
  { w: 'çilek', e: '🍓', cat: 'meyve' },
  { w: 'üzüm', e: '🍇', cat: 'meyve' },
  { w: 'karpuz', e: '🍉', cat: 'meyve' },
  { w: 'kiraz', e: '🍒', cat: 'meyve' },
  { w: 'portakal', e: '🍊', cat: 'meyve' },
  { w: 'kedi', e: '🐱', cat: 'hayvan' },
  { w: 'köpek', e: '🐶', cat: 'hayvan' },
  { w: 'at', e: '🐴', cat: 'hayvan' },
  { w: 'inek', e: '🐮', cat: 'hayvan' },
  { w: 'tavşan', e: '🐰', cat: 'hayvan' },
  { w: 'ayı', e: '🐻', cat: 'hayvan' },
  { w: 'arı', e: '🐝', cat: 'hayvan' },
  { w: 'balık', e: '🐟', cat: 'hayvan' },
  { w: 'fil', e: '🐘', cat: 'hayvan' },
  { w: 'aslan', e: '🦁', cat: 'hayvan' },
  { w: 'maymun', e: '🐒', cat: 'hayvan' },
  { w: 'ördek', e: '🦆', cat: 'hayvan' },
  { w: 'zürafa', e: '🦒', cat: 'hayvan' },
  { w: 'domuz', e: '🐷', cat: 'hayvan' },
  { w: 'araba', e: '🚗', cat: 'tasit' },
  { w: 'uçak', e: '✈️', cat: 'tasit' },
  { w: 'gemi', e: '🚢', cat: 'tasit' },
  { w: 'otobüs', e: '🚌', cat: 'tasit' },
  { w: 'bisiklet', e: '🚲', cat: 'tasit' },
  { w: 'tren', e: '🚂', cat: 'tasit' },
  { w: 'top', e: '⚽', cat: 'esya' },
  { w: 'kitap', e: '📖', cat: 'esya' },
  { w: 'kalem', e: '✏️', cat: 'esya' },
  { w: 'saat', e: '⏰', cat: 'esya' },
  { w: 'şemsiye', e: '☂️', cat: 'esya' },
  { w: 'balon', e: '🎈', cat: 'esya' },
  { w: 'anahtar', e: '🔑', cat: 'esya' },
  { w: 'makas', e: '✂️', cat: 'esya' },
  { w: 'gözlük', e: '👓', cat: 'esya' },
  { w: 'ev', e: '🏠', cat: 'esya' },
  { w: 'güneş', e: '☀️', cat: 'doga' },
  { w: 'yıldız', e: '⭐', cat: 'doga' },
  { w: 'çiçek', e: '🌸', cat: 'doga' },
  { w: 'ağaç', e: '🌳', cat: 'doga' },
  { w: 'bulut', e: '☁️', cat: 'doga' },
  { w: 'ekmek', e: '🍞', cat: 'yiyecek' },
  { w: 'peynir', e: '🧀', cat: 'yiyecek' },
  { w: 'dondurma', e: '🍦', cat: 'yiyecek' },
  { w: 'pasta', e: '🎂', cat: 'yiyecek' },
  { w: 'yumurta', e: '🥚', cat: 'yiyecek' },
];

const CAT_LABEL: Record<Word['cat'], string> = {
  meyve: 'meyve',
  hayvan: 'hayvan',
  tasit: 'taşıt',
  esya: 'eşya',
  doga: 'doğa',
  yiyecek: 'yiyecek',
};

/** First sound of a Turkish word, uppercased the Turkish way (i → İ). */
export function firstSound(w: string): string {
  return w.charAt(0).toLocaleUpperCase('tr');
}

// ---------------------------------------------------------------- colors & shapes
export const COLORS: { id: string; name: string; hex: string }[] = [
  { id: 'kirmizi', name: 'kırmızı', hex: '#ef4444' },
  { id: 'mavi', name: 'mavi', hex: '#3b82f6' },
  { id: 'sari', name: 'sarı', hex: '#facc15' },
  { id: 'yesil', name: 'yeşil', hex: '#22c55e' },
  { id: 'turuncu', name: 'turuncu', hex: '#f97316' },
  { id: 'mor', name: 'mor', hex: '#a855f7' },
  { id: 'pembe', name: 'pembe', hex: '#f472b6' },
  { id: 'kahverengi', name: 'kahverengi', hex: '#92400e' },
];

export type ShapeId = 'daire' | 'kare' | 'ucgen' | 'dikdortgen' | 'yildiz' | 'kalp';

export const SHAPES: { id: ShapeId; name: string }[] = [
  { id: 'daire', name: 'daire' },
  { id: 'kare', name: 'kare' },
  { id: 'ucgen', name: 'üçgen' },
  { id: 'dikdortgen', name: 'dikdörtgen' },
  { id: 'yildiz', name: 'yıldız' },
  { id: 'kalp', name: 'kalp' },
];

// ---------------------------------------------------------------- rounds
export type MinikOption =
  | { kind: 'emoji'; value: string; label?: string }
  | { kind: 'number'; value: number }
  | { kind: 'shape'; shape: ShapeId; color: string }
  | { kind: 'group'; items: string[] };

export type MinikVisual =
  | { kind: 'items'; items: string[] }
  | { kind: 'pattern'; items: string[] }
  | null;

export interface MinikRound {
  /** Short text on screen. */
  prompt: string;
  /** What is read aloud (longer, friendlier). */
  speech: string;
  visual: MinikVisual;
  options: MinikOption[];
  correct: number;
  /** Said after a correct answer. */
  praise?: string;
}

export const ROUNDS_PER_GAME = 5;

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `n` distinct items from `list`. */
function sample<T>(list: readonly T[], n: number, rng: Rng): T[] {
  return shuffle(list, rng).slice(0, n);
}

/** Options with the answer at a random place; returns the answer's index too. */
function placeAnswer<T>(answer: T, others: T[], rng: Rng): { options: T[]; correct: number } {
  const options = shuffle([answer, ...others], rng);
  return { options, correct: options.indexOf(answer) };
}

function counting(age: MinikAge, rng: Rng, fixed?: Word): MinikRound {
  const max = age === 4 ? 5 : 10;
  const n = 1 + Math.floor(rng() * max);
  const word = fixed ?? pick(WORDS.filter((w) => w.cat === 'meyve' || w.cat === 'hayvan'), rng);
  const others = shuffle(
    Array.from({ length: max }, (_, i) => i + 1).filter((x) => x !== n && Math.abs(x - n) <= 3),
    rng
  ).slice(0, 2);
  while (others.length < 2) others.push(n + others.length + 1);
  const { options, correct } = placeAnswer(n, others, rng);
  return {
    prompt: `Kaç tane ${word.w} var?`,
    speech: `Haydi sayalım! Kaç tane ${word.w} var?`,
    visual: { kind: 'items', items: Array(n).fill(word.e) },
    options: options.map((v) => ({ kind: 'number', value: v })),
    correct,
    praise: `Evet, ${n} tane!`,
  };
}

function colors(age: MinikAge, rng: Rng): MinikRound {
  const palette = age === 4 ? COLORS.slice(0, 4) : COLORS;
  const [target, ...rest] = sample(palette, 3, rng);
  const shape = pick(SHAPES.slice(0, 4), rng).id;
  const { options, correct } = placeAnswer(target, rest, rng);
  return {
    prompt: `${cap(target.name)} olanı bul`,
    speech: `${cap(target.name)} olana dokun.`,
    visual: null,
    options: options.map((c) => ({ kind: 'shape', shape, color: c.hex })),
    correct,
    praise: `Harika, bu ${target.name}!`,
  };
}

function shapes(age: MinikAge, rng: Rng): MinikRound {
  const set = age === 4 ? SHAPES.filter((s) => s.id !== 'dikdortgen' && s.id !== 'kalp') : SHAPES;
  const [target, ...rest] = sample(set, age === 4 ? 3 : 4, rng);
  const color = pick(COLORS, rng).hex;
  const { options, correct } = placeAnswer(target, rest, rng);
  return {
    prompt: `Hangisi ${target.name}?`,
    speech: `Hangisi ${target.name}? Bul bakalım.`,
    visual: null,
    // Same color for all, so only the shape tells them apart.
    options: options.map((s) => ({ kind: 'shape', shape: s.id, color })),
    correct,
    praise: `Doğru, bu bir ${target.name}!`,
  };
}

/** AB, AAB, ABB or ABC patterns; 4-5 yaş gets AB only. */
export const PATTERNS = ['AB', 'AAB', 'ABB', 'ABC'] as const;

function pattern(age: MinikAge, rng: Rng): MinikRound {
  const kind = age === 4 ? 'AB' : pick(PATTERNS, rng);
  const letters = [...new Set(kind)];
  const words = sample(WORDS, letters.length + 1, rng);
  const map = Object.fromEntries(letters.map((l, i) => [l, words[i].e]));
  const unit = [...kind].map((l) => map[l]);
  const shown = age === 4 ? 5 : 7;
  const seq = Array.from({ length: shown + 1 }, (_, i) => unit[i % unit.length]);
  const answer = seq[shown];
  const distract = [...new Set([...letters.map((l) => map[l]), words[letters.length].e])].filter((e) => e !== answer).slice(0, 2);
  const { options, correct } = placeAnswer(answer, distract, rng);
  return {
    prompt: 'Sırada hangisi var?',
    speech: 'Sıraya dikkatle bak. Sırada hangisi gelmeli?',
    visual: { kind: 'pattern', items: seq.slice(0, shown) },
    options: options.map((e) => ({ kind: 'emoji', value: e })),
    correct,
    praise: 'Örüntüyü buldun!',
  };
}

function compare(age: MinikAge, rng: Rng): MinikRound {
  const max = age === 4 ? 5 : 9;
  const a = 1 + Math.floor(rng() * max);
  let b = 1 + Math.floor(rng() * max);
  // 4-5 yaş: clearly different amounts.
  const minGap = age === 4 ? 2 : 1;
  while (Math.abs(a - b) < minGap) b = 1 + Math.floor(rng() * max);
  const more = rng() < 0.5 || age === 4;
  const e = pick(WORDS.filter((w) => w.cat !== 'tasit'), rng).e;
  const groups = [Array(a).fill(e), Array(b).fill(e)];
  const correct = more ? (a > b ? 0 : 1) : a < b ? 0 : 1;
  return {
    prompt: more ? 'Hangisinde daha çok var?' : 'Hangisinde daha az var?',
    speech: more ? 'Hangi kutuda daha çok var?' : 'Hangi kutuda daha az var?',
    visual: null,
    options: groups.map((items) => ({ kind: 'group', items })),
    correct,
    praise: more ? 'Evet, burada daha çok!' : 'Evet, burada daha az!',
  };
}

function oddOne(age: MinikAge, rng: Rng): MinikRound {
  if (age === 4) {
    const [same, diff] = sample(WORDS, 2, rng);
    const items = Array(3).fill(same.e);
    const at = Math.floor(rng() * 4);
    items.splice(at, 0, diff.e);
    return {
      prompt: 'Farklı olanı bul',
      speech: 'Bunlardan biri ötekilerden farklı. Hangisi?',
      visual: null,
      options: items.map((e) => ({ kind: 'emoji', value: e })),
      correct: at,
      praise: 'Çok dikkatlisin!',
    };
  }
  // 5-6 yaş: same category vs one from another category.
  const cats = shuffle(['meyve', 'hayvan', 'tasit', 'esya'] as const, rng);
  const group = sample(WORDS.filter((w) => w.cat === cats[0]), 3, rng);
  const odd = pick(WORDS.filter((w) => w.cat === cats[1]), rng);
  const { options, correct } = placeAnswer(odd, group, rng);
  return {
    prompt: 'Hangisi gruba uymuyor?',
    speech: `Üçü ${CAT_LABEL[cats[0]]}, biri değil. Hangisi gruba uymuyor?`,
    visual: null,
    options: options.map((w) => ({ kind: 'emoji', value: w.e, label: w.w })),
    correct,
    praise: `Evet, ${odd.w} bir ${CAT_LABEL[odd.cat]}!`,
  };
}

function sounds(age: MinikAge, rng: Rng): MinikRound {
  if (age === 4) {
    const [target, ...rest] = sample(WORDS, 3, rng);
    const { options, correct } = placeAnswer(target, rest, rng);
    return {
      prompt: `Hangisi ${target.w}?`,
      speech: `Hangisi ${target.w}? Dokun bakalım.`,
      visual: null,
      options: options.map((w) => ({ kind: 'emoji', value: w.e })),
      correct,
      praise: `Evet, bu bir ${target.w}!`,
    };
  }
  // İlk ses: three words with different first sounds.
  let chosen: Word[] = [];
  for (let tries = 0; tries < 50; tries++) {
    chosen = sample(WORDS, 3, rng);
    if (new Set(chosen.map((w) => firstSound(w.w))).size === 3) break;
  }
  const [target, ...rest] = chosen;
  const s = firstSound(target.w);
  const { options, correct } = placeAnswer(target, rest, rng);
  return {
    prompt: `Hangisi “${s}” sesiyle başlıyor?`,
    speech: `Dinle: ${options.map((w) => w.w).join(', ')}. Hangisinin adı ${s} sesiyle başlıyor?`,
    visual: null,
    options: options.map((w) => ({ kind: 'emoji', value: w.e, label: w.w })),
    correct,
    praise: `Evet! ${cap(target.w)}, ${s} sesiyle başlıyor.`,
  };
}

// ---------------------------------------------------------------- 3B oyunlar

const BALLOON: Word = { w: 'balon', e: '🎈', cat: 'esya' };

function balloons(age: MinikAge, rng: Rng): MinikRound {
  const r = counting(age, rng, BALLOON);
  const n = r.visual?.kind === 'items' ? r.visual.items.length : 0;
  return { ...r, speech: `Çiftlikte balonlar uçuyor! Kaç tane balon var? Birlikte sayalım.`, praise: `Evet, ${n} balon! Uçun balonlar!` };
}

function garden(age: MinikAge, rng: Rng): MinikRound {
  return rng() < 0.5 ? colors(age, rng) : shapes(age, rng);
}

/** Animals and the sounds they make (Turkish onomatopoeia). */
export const ANIMAL_SOUNDS: { w: string; e: string; sound: string }[] = [
  { w: 'kedi', e: '🐱', sound: 'miyav miyav' },
  { w: 'köpek', e: '🐶', sound: 'hav hav' },
  { w: 'inek', e: '🐮', sound: 'möö möö' },
  { w: 'koyun', e: '🐑', sound: 'mee mee' },
  { w: 'ördek', e: '🦆', sound: 'vak vak' },
  { w: 'tavuk', e: '🐔', sound: 'gıt gıt gıdak' },
  { w: 'kurbağa', e: '🐸', sound: 'vrak vrak' },
  { w: 'arı', e: '🐝', sound: 'vızzz' },
  { w: 'aslan', e: '🦁', sound: 'grooaar' },
  { w: 'baykuş', e: '🦉', sound: 'hu hu' },
  { w: 'at', e: '🐴', sound: 'ihihihi' },
];

function train(age: MinikAge, rng: Rng): MinikRound {
  const [target, ...rest] = sample(age === 4 ? ANIMAL_SOUNDS.slice(0, 7) : ANIMAL_SOUNDS, age === 4 ? 3 : 4, rng);
  const { options, correct } = placeAnswer(target, rest, rng);
  return {
    prompt: `Kim “${target.sound}” der?`,
    speech: `Tren geldi! Dinle: ${target.sound}! Bu sesi çıkaran hayvan hangi vagonda?`,
    visual: null,
    options: options.map((a) => ({ kind: 'emoji', value: a.e, label: a.w })),
    correct,
    praise: `Evet, ${target.w} ${target.sound} der!`,
  };
}

const GENERATORS: Record<Exclude<MinikActivityId, 'cizgi'>, (age: MinikAge, rng: Rng) => MinikRound> = {
  balon: balloons,
  bahce: garden,
  tren: train,
  sayma: counting,
  renkler: colors,
  sekiller: shapes,
  oruntu: pattern,
  karsilastir: compare,
  farkli: oddOne,
  sesler: sounds,
};

export function buildRounds(id: MinikActivityId, age: MinikAge, rng: Rng = Math.random, n = ROUNDS_PER_GAME): MinikRound[] {
  if (id === 'cizgi') return [];
  const gen = GENERATORS[id];
  const out: MinikRound[] = [];
  for (let i = 0; i < n * 4 && out.length < n; i++) {
    const r = gen(age, rng);
    // Avoid two identical prompts in a row.
    if (out.length && out[out.length - 1].prompt === r.prompt && JSON.stringify(out[out.length - 1].options) === JSON.stringify(r.options)) continue;
    out.push(r);
  }
  return out;
}

function cap(s: string): string {
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

// ---------------------------------------------------------------- scoring
/** Stars for a game: 3 = all first try, 2 = most, 1 = finished. */
export function starsFor(firstTry: number, total: number): 1 | 2 | 3 {
  if (total <= 0) return 1;
  const r = firstTry / total;
  if (r >= 1) return 3;
  if (r >= 0.6) return 2;
  return 1;
}

// ---------------------------------------------------------------- çizgi takibi
export interface Pt {
  x: number;
  y: number;
}

export interface TracePath {
  id: string;
  name: string;
  /** Points in a 0-100 box. */
  points: Pt[];
}

function wave(n: number, amp: number, periods: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => ({ x: 10 + (80 * i) / n, y: 50 + amp * Math.sin((i / n) * periods * Math.PI * 2) }));
}

export const TRACE_PATHS: TracePath[] = [
  { id: 'duz', name: 'Düz yol', points: [{ x: 10, y: 50 }, { x: 90, y: 50 }] },
  { id: 'egik', name: 'Eğik yol', points: [{ x: 15, y: 80 }, { x: 85, y: 20 }] },
  { id: 'zikzak', name: 'Zikzak', points: [{ x: 10, y: 30 }, { x: 30, y: 70 }, { x: 50, y: 30 }, { x: 70, y: 70 }, { x: 90, y: 30 }] },
  { id: 'dalga', name: 'Dalga', points: wave(24, 20, 2) },
  { id: 'merdiven', name: 'Merdiven', points: [{ x: 10, y: 80 }, { x: 30, y: 80 }, { x: 30, y: 60 }, { x: 50, y: 60 }, { x: 50, y: 40 }, { x: 70, y: 40 }, { x: 70, y: 20 }, { x: 90, y: 20 }] },
  {
    id: 'daire',
    name: 'Daire',
    points: Array.from({ length: 33 }, (_, i) => ({ x: 50 + 30 * Math.cos(-Math.PI / 2 + (i / 32) * Math.PI * 2), y: 50 + 30 * Math.sin(-Math.PI / 2 + (i / 32) * Math.PI * 2) })),
  },
];

/** Trace paths for an age group (4-5 yaş: straight lines and gentle curves). */
export function tracePathsFor(age: MinikAge): TracePath[] {
  return age === 4 ? TRACE_PATHS.filter((p) => ['duz', 'egik', 'dalga', 'zikzak'].includes(p.id)) : TRACE_PATHS;
}

/** Evenly spaced checkpoints along a polyline (every `step` units). */
export function checkpoints(points: Pt[], step = 4): Pt[] {
  const out: Pt[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

/**
 * How well a drawn stroke follows the path: share of checkpoints the stroke
 * passed near (`coverage`) and share of stroke points that stayed on the road
 * (`accuracy`), both 0-1.
 */
export function traceScore(path: Pt[], stroke: Pt[], tolerance = 7): { coverage: number; accuracy: number } {
  const cps = checkpoints(path);
  if (!stroke.length) return { coverage: 0, accuracy: 0 };
  const near = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y) <= tolerance;
  const covered = cps.filter((c) => stroke.some((s) => near(s, c))).length;
  const onRoad = stroke.filter((s) => cps.some((c) => near(s, c))).length;
  return { coverage: covered / cps.length, accuracy: onRoad / stroke.length };
}

/** A trace counts as done when most of the road is covered without wandering off. */
export function traceDone(score: { coverage: number; accuracy: number }): boolean {
  return score.coverage >= 0.85 && score.accuracy >= 0.6;
}

// ---------------------------------------------------------------- günlük süre
export const DEFAULT_DAILY_MINUTES = 15;
export const DAILY_MINUTE_CHOICES = [10, 15, 20, 30];

export function remainingSeconds(limitMinutes: number, usedSeconds: number): number {
  if (limitMinutes <= 0) return Infinity;
  return Math.max(0, limitMinutes * 60 - usedSeconds);
}

/** Simple "Yetişkin misiniz?" question for the veli ayarları. */
export function parentGate(rng: Rng = Math.random): { q: string; a: number } {
  const x = 6 + Math.floor(rng() * 4); // 6-9
  const y = 3 + Math.floor(rng() * 6); // 3-8
  return { q: `${x} × ${y} = ?`, a: x * y };
}

// ---------------------------------------------------------------- progress
export interface MinikActStats {
  played: number;
  stars: number;
  best: number;
  lastAt: number;
}

export interface MinikProgress {
  /** YYYY-MM-DD → seconds played that day (last 60 days kept). */
  days: Record<string, number>;
  acts: Partial<Record<MinikActivityId, MinikActStats>>;
  stars: number;
  updatedAt: number;
}

export function emptyProgress(): MinikProgress {
  return { days: {}, acts: {}, stars: 0, updatedAt: 0 };
}

export function recordGame(p: MinikProgress, id: MinikActivityId, stars: number, now: number): MinikProgress {
  const prev = p.acts[id] ?? { played: 0, stars: 0, best: 0, lastAt: 0 };
  return {
    ...p,
    acts: { ...p.acts, [id]: { played: prev.played + 1, stars: prev.stars + stars, best: Math.max(prev.best, stars), lastAt: now } },
    stars: p.stars + stars,
    updatedAt: now,
  };
}

export function addTime(p: MinikProgress, day: string, seconds: number, keepDays = 60): MinikProgress {
  const days = { ...p.days, [day]: (p.days[day] ?? 0) + Math.max(0, Math.round(seconds)) };
  const keys = Object.keys(days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - keepDays))) delete days[k];
  return { ...p, days };
}

/** Veli özeti: last 7 days' minutes and the activity played least lately (a suggestion). */
export function weeklySummary(p: MinikProgress, today: string): { minutes: number; activeDays: number; suggest: MinikActivity } {
  const t = Date.parse(today + 'T12:00:00');
  let minutes = 0;
  let activeDays = 0;
  for (const [d, s] of Object.entries(p.days)) {
    const age = (t - Date.parse(d + 'T12:00:00')) / 86_400_000;
    if (age >= 0 && age < 7 && s > 0) {
      minutes += s / 60;
      activeDays++;
    }
  }
  const suggest = MINIK_ACTIVITIES.slice().sort((a, b) => (p.acts[a.id]?.lastAt ?? 0) - (p.acts[b.id]?.lastAt ?? 0))[0];
  return { minutes: Math.round(minutes), activeDays, suggest };
}
