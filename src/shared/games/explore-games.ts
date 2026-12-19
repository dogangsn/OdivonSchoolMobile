// OTOMATIK KOPYA: OdivonSchool/src/app/games/explore-games.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { AdventureRound } from './adventure3d';
import { shuffled } from './math-generator';
import { PROVINCES, REGIONS, RegionId } from './bookworm';

/**
 * Kelime Köprüsü (Türkçe hece), Harita Kaşifi (Türkiye haritası) and Gezegen
 * Turu (Güneş sistemi): content and round builders, no WebGL here.
 */

function pickThree(rng: () => number, answer: string, pool: string[]): { options: string[]; correct: number } {
  const others = shuffled(rng, Array.from(new Set(pool.filter((o) => o !== answer)))).slice(0, 2);
  const options = shuffled(rng, [answer, ...others]);
  return { options, correct: options.indexOf(answer) };
}

// ------------------------------------------------------------------ Kelime Köprüsü

const VOWELS = 'aeıioöuüâîû';

/** Turkish syllables: one vowel each; a lone consonant between vowels starts the next syllable. */
export function syllables(word: string): string[] {
  const w = word.toLocaleLowerCase('tr');
  const vowelAt: number[] = [];
  for (let i = 0; i < w.length; i++) if (VOWELS.includes(w[i])) vowelAt.push(i);
  if (vowelAt.length <= 1) return [w];
  const cuts: number[] = [];
  for (let k = 0; k < vowelAt.length - 1; k++) {
    const between = vowelAt[k + 1] - vowelAt[k] - 1;
    // 0 → cut right after the vowel; 1 → before the consonant; 2+ → before the last consonant.
    cuts.push(between === 0 ? vowelAt[k] + 1 : vowelAt[k + 1] - 1);
  }
  const out: string[] = [];
  let start = 0;
  for (const c of cuts) {
    out.push(w.slice(start, c));
    start = c;
  }
  out.push(w.slice(start));
  return out;
}

export interface SyllableSet {
  id: string;
  grades: number[];
  title: string;
  description: string;
  emoji: string;
  words: string[];
}

export const SYLLABLE_SETS: SyllableSet[] = [
  {
    id: 'hece-iki',
    grades: [1, 2],
    title: 'İki Heceli Kelimeler',
    description: 'el-ma, ka-pı, ke-di…',
    emoji: '🌉',
    words: ['elma', 'kapı', 'kedi', 'masa', 'kalem', 'kitap', 'okul', 'balık', 'çiçek', 'araba', 'bulut', 'güneş', 'anne', 'baba', 'kuzu', 'limon', 'portakal', 'ayva', 'deniz', 'tavuk'].filter((w) => syllables(w).length === 2),
  },
  {
    id: 'hece-uc',
    grades: [1, 2, 3],
    title: 'Üç Heceli Kelimeler',
    description: 'a-ra-ba, ka-le-mi, pa-ta-tes…',
    emoji: '🌁',
    words: ['araba', 'patates', 'kelebek', 'karınca', 'çikolata', 'öğretmen', 'pencere', 'kaplumbağa', 'portakal', 'sandalye', 'domates', 'tavşanlar', 'bisiklet', 'zürafa', 'maymunlar', 'yastıklar', 'salıncak', 'oyuncak'].filter((w) => syllables(w).length === 3),
  },
  {
    id: 'hece-uzun',
    grades: [2, 3],
    title: 'Uzun Kelimeler',
    description: 'Dört ve daha çok heceli kelimeler',
    emoji: '🏗️',
    words: ['çikolata', 'kaplumbağa', 'televizyon', 'buzdolabı', 'arkadaşlık', 'kütüphane', 'ayakkabı', 'öğretmenim', 'bilgisayar', 'gökkuşağı', 'karpuzcular', 'hastaneler', 'uçurtmalar', 'yumurtalar', 'çiçekçiler'].filter((w) => syllables(w).length >= 4),
  },
];

export function syllableRounds(setId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const set = SYLLABLE_SETS.find((s) => s.id === setId);
  if (!set) return [];
  const out: AdventureRound[] = [];
  for (const word of shuffled(rng, set.words)) {
    if (out.length >= count) break;
    const parts = syllables(word);
    const label = parts.join('-');
    if (out.length % 3 === 2) {
      // How many syllables?
      const n = String(parts.length);
      const { options, correct } = pickThree(rng, n, ['1', '2', '3', '4', '5'].filter((x) => Math.abs(Number(x) - parts.length) <= 2));
      out.push({ prompt: `“${word}” kaç heceli?`, options, correct, explanation: `${label}: ${parts.length} hece.`, visual: { kind: 'syllables', parts } });
      continue;
    }
    // Put the syllable stones in the right order.
    const wrong = new Set<string>();
    for (let t = 0; t < 30 && wrong.size < 2; t++) {
      const p = shuffled(rng, parts);
      const j = p.join('');
      if (j !== word && p.join('-') !== label) wrong.add(j);
    }
    if (parts.length === 2) wrong.add(word.slice(0, 1) + parts[1] + parts[0].slice(1));
    const { options, correct } = pickThree(rng, word, [...wrong]);
    if (options.length < 3) continue;
    out.push({
      prompt: 'Hece taşlarını doğru sırayla dizersen hangi kelime olur?',
      options,
      correct,
      explanation: `${label} → ${word}`,
      visual: { kind: 'syllables', parts: shuffled(rng, parts) },
    });
  }
  return out;
}

// ------------------------------------------------------------------ Harita Kaşifi

/** Approximate centre (longitude, latitude) of some iller for the map. */
export const PROVINCE_POINTS: Record<string, [number, number]> = {
  'İstanbul': [28.98, 41.01], 'Edirne': [26.56, 41.68], 'Bursa': [29.06, 40.19], 'Kocaeli': [29.92, 40.77], 'Çanakkale': [26.41, 40.15], 'Balıkesir': [27.88, 39.65],
  'İzmir': [27.14, 38.42], 'Manisa': [27.43, 38.61], 'Muğla': [28.36, 37.21], 'Denizli': [29.09, 37.78], 'Aydın': [27.84, 37.85], 'Afyonkarahisar': [30.54, 38.76],
  'Antalya': [30.71, 36.89], 'Mersin': [34.64, 36.81], 'Adana': [35.32, 37.0], 'Hatay': [36.16, 36.2], 'Isparta': [30.55, 37.76], 'Kahramanmaraş': [36.94, 37.58],
  'Ankara': [32.86, 39.93], 'Konya': [32.48, 37.87], 'Kayseri': [35.49, 38.73], 'Eskişehir': [30.52, 39.78], 'Sivas': [37.02, 39.75], 'Nevşehir': [34.71, 38.62],
  'Trabzon': [39.72, 41.0], 'Samsun': [36.33, 41.29], 'Rize': [40.52, 41.02], 'Zonguldak': [31.79, 41.45], 'Sinop': [35.15, 42.02], 'Artvin': [41.82, 41.18],
  'Erzurum': [41.27, 39.9], 'Van': [43.38, 38.49], 'Malatya': [38.31, 38.35], 'Kars': [43.1, 40.6], 'Ağrı': [43.05, 39.72], 'Elazığ': [39.22, 38.67],
  'Diyarbakır': [40.23, 37.91], 'Gaziantep': [37.38, 37.06], 'Şanlıurfa': [38.79, 37.16], 'Mardin': [40.73, 37.31], 'Batman': [41.13, 37.88], 'Adıyaman': [38.28, 37.76],
};

/** A simplified outline of Türkiye (longitude, latitude), clockwise from Edirne. */
export const TURKEY_OUTLINE: [number, number][] = [
  [26.0, 41.7], [26.6, 41.97], [27.5, 42.0], [28.0, 41.98], [29.1, 41.25], [30.3, 41.2], [31.4, 41.3], [32.3, 41.73], [33.3, 42.0], [34.9, 42.05],
  [35.2, 42.03], [36.0, 41.7], [36.6, 41.35], [37.5, 41.1], [38.4, 40.95], [39.7, 41.05], [40.6, 41.1], [41.5, 41.5], [42.5, 41.45], [43.4, 41.1],
  [43.7, 40.6], [44.8, 39.7], [44.3, 39.4], [44.4, 38.4], [44.3, 37.8], [44.8, 37.2], [43.4, 37.3], [42.4, 37.1], [41.2, 37.1], [40.0, 36.85],
  [38.4, 36.85], [37.0, 36.65], [36.6, 36.8], [36.2, 36.0], [35.8, 35.9], [35.9, 36.6], [35.4, 36.6], [34.6, 36.8], [33.7, 36.2], [32.6, 36.1],
  [31.5, 36.6], [30.7, 36.85], [30.4, 36.2], [29.6, 36.2], [28.3, 36.7], [27.4, 37.0], [27.2, 37.8], [26.3, 38.3], [26.8, 38.7], [26.7, 39.4],
  [26.1, 39.5], [26.2, 40.05], [26.5, 40.3], [26.2, 40.6], [26.0, 40.9],
];

/** Marmara Denizi, drawn as water over the land. */
export const MARMARA_OUTLINE: [number, number][] = [
  [26.7, 40.45], [27.5, 40.95], [28.4, 41.0], [29.0, 40.95], [29.4, 40.7], [29.0, 40.4], [28.0, 40.35], [27.3, 40.35],
];

export interface MapPreset {
  id: string;
  grades: number[];
  title: string;
  description: string;
  emoji: string;
  mode: 'bolge' | 'il';
}

export const MAP_PRESETS: MapPreset[] = [
  { id: 'harita-bolge', grades: [3, 4, 5], title: 'Bölge Avı', description: 'Bayrak hangi coğrafi bölgede?', emoji: '🗺️', mode: 'bolge' },
  { id: 'harita-il', grades: [4, 5, 6], title: 'Büyük Şehirler', description: 'Bayrağın dikildiği il hangisi?', emoji: '🏙️', mode: 'il' },
];

const regionName = (id: RegionId) => REGIONS.find((r) => r.id === id)?.name ?? id;

export function provinceRegion(name: string): RegionId | undefined {
  return PROVINCES.find((p) => p.name === name)?.region;
}

export function mapRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = MAP_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [];
  const names = shuffled(rng, Object.keys(PROVINCE_POINTS).filter((n) => provinceRegion(n)));
  return names.slice(0, count).map((name) => {
    const region = provinceRegion(name)!;
    if (preset.mode === 'bolge') {
      const answer = regionName(region);
      const { options, correct } = pickThree(rng, answer, REGIONS.map((r) => r.name));
      return {
        prompt: 'Kahramanın bayrak diktiği yer hangi bölgede?',
        options,
        correct,
        explanation: `Bayrak ${name} ilinde. ${name}, ${answer} Bölgesi'ndedir.`,
        visual: { kind: 'province', name },
      };
    }
    // Il: distractors from other regions so the map position decides.
    const pool = Object.keys(PROVINCE_POINTS).filter((n) => provinceRegion(n) !== region);
    const { options, correct } = pickThree(rng, name, pool);
    return {
      prompt: 'Bayrak hangi ilimize dikildi?',
      options,
      correct,
      explanation: `Bu ${name}, ${regionName(region)} Bölgesi'nde.`,
      visual: { kind: 'province', name },
    };
  });
}

// ------------------------------------------------------------------ Gezegen Turu

export interface PlanetDef {
  id: string;
  name: string;
  /** Order from the Sun, 1-8. */
  order: number;
  color: number;
  radius: number;
  rings?: boolean;
  /** One short, true sentence a child can remember. */
  fact: string;
}

export const PLANETS: PlanetDef[] = [
  { id: 'merkur', name: 'Merkür', order: 1, color: 0x9ca3af, radius: 0.32, fact: "Güneş'e en yakın ve en küçük gezegen." },
  { id: 'venus', name: 'Venüs', order: 2, color: 0xfcd34d, radius: 0.5, fact: 'En sıcak gezegen; kalın bulutlarla kaplı.' },
  { id: 'dunya', name: 'Dünya', order: 3, color: 0x3b82f6, radius: 0.52, fact: 'Bildiğimiz kadarıyla canlıların yaşadığı tek gezegen.' },
  { id: 'mars', name: 'Mars', order: 4, color: 0xdc2626, radius: 0.4, fact: 'Kızıl gezegen; toprağındaki demir yüzünden kırmızı görünür.' },
  { id: 'jupiter', name: 'Jüpiter', order: 5, color: 0xd6a36a, radius: 1.05, fact: 'Güneş sisteminin en büyük gezegeni.' },
  { id: 'saturn', name: 'Satürn', order: 6, color: 0xf3d58b, radius: 0.9, rings: true, fact: 'Görkemli halkalarıyla ünlü gezegen.' },
  { id: 'uranus', name: 'Uranüs', order: 7, color: 0x67e8f9, radius: 0.7, fact: 'Yan yatmış gibi dönen buz devi.' },
  { id: 'neptun', name: 'Neptün', order: 8, color: 0x2563eb, radius: 0.68, fact: "Güneş'e en uzak gezegen; çok rüzgârlıdır." },
];

export interface PlanetPreset {
  id: string;
  grades: number[];
  title: string;
  description: string;
  emoji: string;
}

export const PLANET_PRESETS: PlanetPreset[] = [
  { id: 'gezegen-tani', grades: [4, 5, 6], title: 'Gezegeni Tanı', description: 'Kahraman hangi gezegene kondu?', emoji: '🪐' },
  { id: 'gezegen-sira', grades: [6, 7], title: 'Sıra ve Bilgi', description: "Güneş'e kaçıncı sırada, hangi bilgi doğru?", emoji: '☀️' },
];

export function planetRounds(presetId: string, count: number, rng: () => number = Math.random): AdventureRound[] {
  const preset = PLANET_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [];
  const list = shuffled(rng, PLANETS);
  const out: AdventureRound[] = [];
  for (let i = 0; out.length < count && i < list.length * 2; i++) {
    const p = list[i % list.length];
    const visual = { kind: 'planet' as const, id: p.id };
    const kind = preset.id === 'gezegen-tani' ? (i < list.length ? 'name' : 'fact') : ['order', 'fact', 'name'][out.length % 3];
    if (kind === 'name') {
      const { options, correct } = pickThree(rng, p.name, PLANETS.map((x) => x.name));
      out.push({ prompt: 'Kahraman hangi gezegene kondu?', options, correct, explanation: `${p.name}: ${p.fact}`, visual });
    } else if (kind === 'order') {
      const answer = `${p.order}. sırada`;
      const pool = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => Math.abs(n - p.order) <= 3).map((n) => `${n}. sırada`);
      const { options, correct } = pickThree(rng, answer, pool);
      out.push({ prompt: `${p.name} Güneş'e göre kaçıncı sırada?`, options, correct, explanation: `Sıra: Merkür, Venüs, Dünya, Mars, Jüpiter, Satürn, Uranüs, Neptün. ${p.name} ${p.order}. sırada.`, visual });
    } else {
      const { options, correct } = pickThree(rng, p.fact, PLANETS.map((x) => x.fact));
      out.push({ prompt: `Hangisi ${p.name} için doğru?`, options, correct, explanation: `${p.name}: ${p.fact}`, visual });
    }
  }
  return out;
}

export function planetById(id: string): PlanetDef | undefined {
  return PLANETS.find((p) => p.id === id);
}
