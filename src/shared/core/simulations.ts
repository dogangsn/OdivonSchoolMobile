// OTOMATIK KOPYA: OdivonSchool/src/app/core/simulations.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Pure math behind the etkileşimli simülasyonlar (5-8. sınıf fen ve geometri). */

export interface SimInfo {
  slug: string;
  title: string;
  emoji: string;
  subject: 'Matematik' | 'Fen Bilimleri';
  grades: string;
  summary: string;
  outcome: string; // MEB kazanım hint
}

export const SIMULATIONS: SimInfo[] = [
  { slug: 'acilar', title: 'Açılar', emoji: '📐', subject: 'Matematik', grades: '5-6', summary: 'Işını döndür; dar, dik, geniş ve doğru açıyı keşfet.', outcome: 'Açıyı ölçer ve türlerine göre sınıflandırır.' },
  { slug: 'ucgen', title: 'Üçgenin açıları', emoji: '🔺', subject: 'Matematik', grades: '5-7', summary: 'Köşeleri sürükle: iç açıların toplamı hep 180° mi?', outcome: 'Üçgenin iç açılarının ölçüleri toplamının 180° olduğunu keşfeder.' },
  { slug: 'alan-cevre', title: 'Alan ve çevre', emoji: '🟩', subject: 'Matematik', grades: '5-6', summary: 'Dikdörtgeni büyüt, küçült; alan ve çevre nasıl değişiyor?', outcome: 'Dikdörtgenin alanını ve çevresini hesaplar, aralarındaki ilişkiyi açıklar.' },
  { slug: 'ayin-evreleri', title: "Ay'ın evreleri", emoji: '🌓', subject: 'Fen Bilimleri', grades: '5', summary: "Ay'ı Dünya'nın çevresinde döndür, Dünya'dan nasıl göründüğünü izle.", outcome: "Ay'ın evrelerinin oluşumunu açıklar." },
  { slug: 'elektrik-devresi', title: 'Basit elektrik devresi', emoji: '💡', subject: 'Fen Bilimleri', grades: '6-7', summary: 'Pil ve ampul ekle, seri ve paralel bağla; parlaklık nasıl değişir?', outcome: 'Devre elemanlarının sayısı ve bağlanma şeklinin ampul parlaklığına etkisini keşfeder.' },
  { slug: 'yogunluk', title: 'Yüzer mi, batar mı?', emoji: '🧊', subject: 'Fen Bilimleri', grades: '6-7', summary: 'Kütleyi, hacmi ve sıvıyı değiştir; cisim yüzer mi, batar mı?', outcome: 'Yoğunluğu hesaplar ve yüzme-batmayı yoğunlukla ilişkilendirir.' },
];

// ---------------------------------------------------------------- açılar
export type AngleKind = 'sıfır' | 'dar' | 'dik' | 'geniş' | 'doğru' | 'tam' | 'yansıma';

export function angleKind(deg: number): AngleKind {
  const d = Math.round(deg);
  if (d <= 0) return 'sıfır';
  if (d < 90) return 'dar';
  if (d === 90) return 'dik';
  if (d < 180) return 'geniş';
  if (d === 180) return 'doğru';
  if (d < 360) return 'yansıma';
  return 'tam';
}

// ---------------------------------------------------------------- üçgen
export interface Pt {
  x: number;
  y: number;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Interior angles at A, B, C in degrees (rounded to 0.1). */
export function triangleAngles(a: Pt, b: Pt, c: Pt): [number, number, number] {
  const ab = dist(a, b),
    bc = dist(b, c),
    ca = dist(c, a);
  const ang = (opp: number, s1: number, s2: number) => {
    const v = (s1 * s1 + s2 * s2 - opp * opp) / (2 * s1 * s2 || 1);
    return (Math.acos(Math.max(-1, Math.min(1, v))) * 180) / Math.PI;
  };
  const A = ang(bc, ab, ca);
  const B = ang(ca, ab, bc);
  const C = 180 - A - B;
  return [A, B, C].map((x) => Math.round(x * 10) / 10) as [number, number, number];
}

/** Rounded whole-degree angles that still add up to exactly 180 (for display). */
export function displayAngles(angles: [number, number, number]): [number, number, number] {
  const r = angles.map((x) => Math.round(x)) as [number, number, number];
  const diff = 180 - (r[0] + r[1] + r[2]);
  if (diff !== 0) {
    const i = angles.map((x, k) => [Math.abs(x - r[k]), k] as const).sort((p, q) => q[0] - p[0])[0][1];
    r[i] += diff;
  }
  return r;
}

export function triangleByAngles(angles: number[]): 'dar açılı' | 'dik açılı' | 'geniş açılı' {
  const max = Math.max(...angles.map((x) => Math.round(x)));
  return max === 90 ? 'dik açılı' : max > 90 ? 'geniş açılı' : 'dar açılı';
}

export function triangleBySides(a: Pt, b: Pt, c: Pt, tolerance = 0.03): 'eşkenar' | 'ikizkenar' | 'çeşitkenar' {
  const s = [dist(a, b), dist(b, c), dist(c, a)];
  const eq = (x: number, y: number) => Math.abs(x - y) <= tolerance * Math.max(x, y);
  const pairs = [eq(s[0], s[1]), eq(s[1], s[2]), eq(s[0], s[2])].filter(Boolean).length;
  return pairs === 3 ? 'eşkenar' : pairs >= 1 ? 'ikizkenar' : 'çeşitkenar';
}

// ---------------------------------------------------------------- alan / çevre
export const rectArea = (w: number, h: number) => w * h;
export const rectPerimeter = (w: number, h: number) => 2 * (w + h);

// ---------------------------------------------------------------- ay'ın evreleri
/**
 * θ: Ay'ın Dünya çevresindeki açısı, derece. 0 = Güneş ile Dünya arasında (Yeni Ay),
 * 180 = Dünya'nın arkasında (Dolunay). Büyüyen yarı 0-180.
 */
export function moonIllumination(theta: number): number {
  const t = (((theta % 360) + 360) % 360) * (Math.PI / 180);
  return Math.round(((1 - Math.cos(t)) / 2) * 1000) / 1000;
}

export function moonPhaseName(theta: number): string {
  const t = ((theta % 360) + 360) % 360;
  if (t < 12 || t >= 348) return 'Yeni Ay';
  if (t < 78) return 'Hilal (büyüyen)';
  if (t < 102) return 'İlk Dördün';
  if (t < 168) return 'Şişkin Ay (büyüyen)';
  if (t < 192) return 'Dolunay';
  if (t < 258) return 'Şişkin Ay (küçülen)';
  if (t < 282) return 'Son Dördün';
  return 'Hilal (küçülen)';
}

/**
 * SVG path of the lit part of the Moon as seen from Earth (northern hemisphere:
 * a waxing moon is lit on the right). Circle of radius r centred at (cx, cy).
 */
export function moonLitPath(theta: number, cx: number, cy: number, r: number): string {
  const t = ((theta % 360) + 360) % 360;
  const k = Math.cos((t * Math.PI) / 180); // 1 = new, -1 = full
  const waxing = t <= 180;
  const rx = Math.abs(k) * r;
  const top = `${cx} ${cy - r}`;
  const bottom = `${cx} ${cy + r}`;
  // Outer half: the lit limb (right when waxing, left when waning).
  const limbSweep = waxing ? 1 : 0;
  // Terminator: bulges towards the lit side when less than half lit (crescent).
  const crescent = k > 0;
  const termSweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  if (t < 0.5 || t > 359.5) return '';
  return `M ${top} A ${r} ${r} 0 0 ${limbSweep} ${bottom} A ${rx} ${r} 0 0 ${termSweep} ${top} Z`;
}

// ---------------------------------------------------------------- elektrik
export interface Circuit {
  batteries: number; // 1-4, in series, 1.5 V each
  bulbs: number; // 1-4
  parallel: boolean;
  closed: boolean;
}

export const CELL_VOLT = 1.5;
export const BULB_OHM = 3;

/** Brightness of one bulb relative to 1 pil + 1 ampul (=1). Also total current in A. */
export function circuitState(c: Circuit): { brightness: number; current: number; voltage: number } {
  const V = c.batteries * CELL_VOLT;
  if (!c.closed || c.bulbs < 1 || c.batteries < 1) return { brightness: 0, current: 0, voltage: V };
  const base = (CELL_VOLT * CELL_VOLT) / BULB_OHM;
  if (c.parallel) {
    const p = (V * V) / BULB_OHM;
    return { brightness: round2(p / base), current: round2((V / BULB_OHM) * c.bulbs), voltage: V };
  }
  const I = V / (BULB_OHM * c.bulbs);
  return { brightness: round2((I * I * BULB_OHM) / base), current: round2(I), voltage: V };
}

const round2 = (x: number) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------- yoğunluk
export const LIQUIDS = [
  { id: 'zeytinyagi', label: 'Zeytinyağı', density: 0.92, color: '#d9c25a' },
  { id: 'su', label: 'Su', density: 1, color: '#60a5fa' },
  { id: 'tuzlu-su', label: 'Tuzlu su', density: 1.03, color: '#38bdf8' },
  { id: 'gliserin', label: 'Gliserin', density: 1.26, color: '#c4b5fd' },
  { id: 'bal', label: 'Bal', density: 1.42, color: '#f59e0b' },
];

export function density(massG: number, volumeCm3: number): number {
  return volumeCm3 > 0 ? Math.round((massG / volumeCm3) * 100) / 100 : 0;
}

/** 'yüzer' with the share under the surface, 'askıda' or 'batar'. */
export function floatState(objDensity: number, liquidDensity: number): { state: 'yüzer' | 'askıda' | 'batar'; submerged: number } {
  if (Math.abs(objDensity - liquidDensity) < 0.005) return { state: 'askıda', submerged: 1 };
  if (objDensity < liquidDensity) return { state: 'yüzer', submerged: Math.round((objDensity / liquidDensity) * 100) / 100 };
  return { state: 'batar', submerged: 1 };
}
