// OTOMATIK KOPYA: OdivonSchool/src/app/core/animations3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** 3B canlandırmalar: sahne listesi ve sahnelerin arkasındaki saf veri/hesaplar. */

export interface Anim3dInfo {
  slug: string;
  title: string;
  emoji: string;
  subject: 'Fen Bilimleri' | 'Matematik';
  grades: string;
  summary: string;
  /** Short tasks shown beside the scene. */
  tasks: string[];
}

export const ANIMATIONS_3D: Anim3dInfo[] = [
  {
    slug: 'gunes-sistemi',
    title: 'Güneş Sistemi',
    emoji: '🪐',
    subject: 'Fen Bilimleri',
    grades: '4-7',
    summary: 'Gezegenleri Güneş’in çevresinde döndür, hızlandır, birine dokunup özelliklerini incele.',
    tasks: ['Güneş’e en yakın gezegeni bul.', 'Halkalı gezegene dokun: adı ne?', 'Hızı artır: hangi gezegen turunu en önce tamamlıyor?'],
  },
  {
    slug: 'mevsimler',
    title: 'Dünya’nın hareketleri ve mevsimler',
    emoji: '🌍',
    subject: 'Fen Bilimleri',
    grades: '5-8',
    summary: 'Eksen eğikliğiyle Dünya’yı Güneş’in çevresinde dolaştır; gece-gündüz ve mevsimleri gör.',
    tasks: ['Kuzey yarım kürede yaz hangi konumda?', 'Eksen eğikliğini 0° yap: mevsimler ne olur?', 'Gece ile gündüzü ayıran çizgiyi izle.'],
  },
  {
    slug: 'hucre',
    title: 'Hayvan hücresi',
    emoji: '🧫',
    subject: 'Fen Bilimleri',
    grades: '6-7',
    summary: 'Hücreyi çevir, yakınlaş; organellere dokunarak görevlerini öğren.',
    tasks: ['Hücrenin enerji santralini bul.', 'Kalıtım bilgisi nerede saklanır?', 'Hücre zarını gizle ve içeriye bak.'],
  },
  {
    slug: 'geometrik-cisimler',
    title: 'Geometrik cisimler',
    emoji: '🧊',
    subject: 'Matematik',
    grades: '5-8',
    summary: 'Küp, prizma, piramit, silindir, koni ve küreyi çevir; köşe, ayrıt ve yüz say.',
    tasks: ['Kare prizmanın kaç ayrıtı var?', 'Hangi cisimlerin köşesi yok?', 'Köşe − ayrıt + yüz her çokyüzlüde kaç çıkıyor?'],
  },
  {
    slug: 'atom-modeli',
    title: 'Atom modeli',
    emoji: '⚛️',
    subject: 'Fen Bilimleri',
    grades: '7-8',
    summary: 'İlk 20 elementin çekirdeğini ve katmanlardaki elektronlarını 3B incele.',
    tasks: ['Karbonun kaç elektron katmanı var?', 'Son katmanında 8 elektron olan elementleri bul.', 'Proton sayısı artınca ne değişiyor?'],
  },
  {
    slug: 'dna-sarmali',
    title: 'DNA Çift Sarmalı & Eşlenme',
    emoji: '🧬',
    subject: 'Fen Bilimleri',
    grades: '8-12',
    summary: 'Işıltılı 3B DNA çift sarmalını döndür, baz çiftlerine dokun ve helikaz sürgüsüyle sarmalı fermuar gibi aç.',
    tasks: ['Adenin (A) hangi bazla eşleşir ve aralarında kaç hidrojen bağı vardır?', 'Sarmalı aç sürgüsünü %100 yapıp iki zincirin ayrılışını izle.', 'Guanin (G) – Sitozin (C) çiftine dokunup bağ sayısını kontrol et.'],
  },
  {
    slug: 'dalga-laboratuvari',
    title: '3B Dalga & Girişim Laboratuvarı',
    emoji: '🌊',
    subject: 'Fen Bilimleri',
    grades: '7-12',
    summary: 'Tek kaynak, çift kaynak Young girişimi ve duran dalgaları canlı 3B renk haritasıyla gözlemle.',
    tasks: ['Çift Kaynak Girişimi modunda yapıcı (parlak tepe) ve yıkıcı (düğüm) çizgilerini incele.', 'Frekansı artırdıkça dalga boyu nasıl değişiyor?', 'Duran dalga modunda sabit kalan düğüm noktalarını bul.'],
  },
  {
    slug: '3b-fonksiyon-yuzeyi',
    title: '3B Matematik Yüzeyleri',
    emoji: '🌌',
    subject: 'Matematik',
    grades: '9-12',
    summary: 'Eyer yüzeyi, paraboloid, 3B sinc dalgası ve Möbius şeridi gibi ileri yüzeyleri canlı parametrelerle keşfet.',
    tasks: ['Eyer yüzeyinde (z = x² − y²) bir yönde yukarı, dik yönde aşağı bükülmeyi incele.', '3B Dalga Tepesi (sinc) yüzeyinde ölçek parametresini artır.', 'Möbius şeridini çevirip kaç yüzü olduğunu takip et.'],
  },
  {
    slug: 'manyetik-alan',
    title: '3B Manyetik Alan & Pusula',
    emoji: '🧲',
    subject: 'Fen Bilimleri',
    grades: '6-11',
    summary: 'Çubuk mıknatısın 3B alan çizgilerini, N→S akış parçacıklarını ve çevresinde dönen pusula iğnesini gözlemle.',
    tasks: ['Alan çizgileri hangi kutuptan çıkıp hangi kutba giriyor?', 'Kutupları ters çevirince pusula iğnesi nasıl yön değiştiriyor?', 'Pusula açısını kaydırıp ekvator ve kutup noktalarındaki yönelimi karşılaştır.'],
  },
  {
    slug: 'kimyasal-molekuller',
    title: '3B Molekül Geometrisi (VSEPR)',
    emoji: '🧪',
    subject: 'Fen Bilimleri',
    grades: '8-12',
    summary: 'Su, karbondioksit, metan, amonyak ve benzen halkasının 3B bağ açılarını ve elektron bulutlarını incele.',
    tasks: ['Su (H₂O) neden doğrusal değil de 104,5° kırık doğrudur?', 'Metan (CH₄) molekülünü çevirip düzgün dörtyüzlü simetrisini gör.', 'Benzen (C₆H₆) halkasındaki karbon sayısını say.'],
  },
  {
    slug: 'dunya-katmanlari',
    title: 'Dünya’nın Katmanları (3B Kesit)',
    emoji: '🌋',
    subject: 'Fen Bilimleri',
    grades: '5-10',
    summary: 'Yer kabuğu, manto, dış çekirdek ve iç çekirdeği patlatılmış 3B kesit modeliyle katman katman keşfet.',
    tasks: ['Katmanları Ayır sürgüsünü artırıp iç çekirdeğe dokun.', 'Dünya’nın manyetik alanını hangi sıvı katman oluşturur?', 'En sıcak ve en ince katmanları karşılaştır.'],
  },
  {
    slug: 'fraktal-agac',
    title: '3B Fraktal & Altın Oran Bahçesi',
    emoji: '🌿',
    subject: 'Matematik',
    grades: '6-12',
    summary: 'Özyinelemeli 3B fraktal ağaç dallanmasını ve doğadaki 137,5° Altın Açı (Fibonacci) ayçiçeği spiralini keşfet.',
    tasks: ['Fraktal derinliğini artırırken dal sayısının nasıl üssel büyüdüğünü izle.', 'Dallanma açısını 20° ile 45° arasında değiştir.', 'Altın Oran Spirali moduna geçip doğadaki Fibonacci dizilimini incele.'],
  },
  {
    slug: 'kalp-dolasim',
    title: '3B Atan Kalp & Kan Dolaşımı',
    emoji: '❤️',
    subject: 'Fen Bilimleri',
    grades: '6-11',
    summary: 'Gerçek zamanlı atan 3B kalbi, temiz (kırmızı) ve kirli (mavi) kan hücrelerinin büyük-küçük dolaşımını incele.',
    tasks: ['Nabzı 140 BPM’e çıkarıp (koşu hâli) kan akış hızını gözlemle.', 'Kalbin sol ve sağ odacıklarına dokunup görevlerini oku.', 'Mavi (oksijensiz) kanın akciğerlerde nasıl kırmızıya döndüğünü takip et.'],
  },
  {
    slug: 'elektrik-devresi',
    title: '3B Elektrik Devresi & Elektron Akışı',
    emoji: '⚡',
    subject: 'Fen Bilimleri',
    grades: '5-10',
    summary: 'Seri ve paralel devrelerde voltaj ve direnci değiştir; ampul parlaklığı ile 3B elektron akış hızını canlı izle.',
    tasks: ['Voltajı artırıp akımın (I = V/R) ve ampul parlaklığının nasıl arttığını gör.', 'Seri devreden paralel devreye geç: ampullerin parlaklığı neden artıyor?', 'Direnci yükseltince elektronların hızı nasıl değişiyor?'],
  },
  {
    slug: 'optik-prizma',
    title: '3B Optik Prizma & Işık Kırılması',
    emoji: '🌈',
    subject: 'Fen Bilimleri',
    grades: '7-10',
    summary: 'Beyaz ışığın cam prizmada 7 gökkuşağı rengine ayrılışını (dispersiyon) geliş açısı ve ortam indisiyle keşfet.',
    tasks: ['Hangi renk ışık en az, hangisi en çok kırılıyor?', 'Ortamı Su’dan Elmas’a geçirip renklerin yayılma açısını karşılaştır.', 'Geliş açısını değiştirerek kırılma yönünü incele.'],
  },
  {
    slug: 'ay-evreleri',
    title: '3B Ay’ın Evreleri & Tutulmalar',
    emoji: '🌙',
    subject: 'Fen Bilimleri',
    grades: '5-8',
    summary: 'Ay’ı Dünya çevresinde döndür; Yeni Ay, İlk Dördün, Dolunay, Son Dördün evreleri ile Güneş ve Ay tutulmasını gör.',
    tasks: ['Dolunay evresinde Güneş, Dünya ve Ay nasıl sıralanır?', 'Güneş Tutulması düğmesine basıp Ay’ın gölgesinin nereye düştüğünü gör.', 'Yeni Ay ile Dolunay arasındaki açı kaç derecedir?'],
  },
];

export function anim3d(slug: string): Anim3dInfo | undefined {
  return ANIMATIONS_3D.find((a) => a.slug === slug);
}

// ------------------------------------------------------------ Güneş Sistemi
export interface Planet {
  name: string;
  /** Average distance from the Sun, AU. */
  au: number;
  /** Orbital period in Earth days. */
  periodDays: number;
  /** Mean radius, km. */
  radiusKm: number;
  moons: number;
  color: number;
  rings?: boolean;
  fact: string;
  kind: 'karasal' | 'gazlı';
}

export const PLANETS: Planet[] = [
  { name: 'Merkür', au: 0.39, periodDays: 88, radiusKm: 2440, moons: 0, color: 0x9ca3af, kind: 'karasal', fact: 'Güneş’e en yakın ve en küçük gezegendir.' },
  { name: 'Venüs', au: 0.72, periodDays: 225, radiusKm: 6052, moons: 0, color: 0xe7c17a, kind: 'karasal', fact: 'Kalın atmosferi yüzünden en sıcak gezegendir.' },
  { name: 'Dünya', au: 1, periodDays: 365.25, radiusKm: 6371, moons: 1, color: 0x3b82f6, kind: 'karasal', fact: 'Yüzeyinde sıvı su ve yaşam olduğu bilinen tek gezegendir.' },
  { name: 'Mars', au: 1.52, periodDays: 687, radiusKm: 3390, moons: 2, color: 0xdc6b3c, kind: 'karasal', fact: 'Toprağındaki demir oksit nedeniyle kızıl görünür.' },
  { name: 'Jüpiter', au: 5.2, periodDays: 4333, radiusKm: 69911, moons: 95, color: 0xd6a77a, kind: 'gazlı', fact: 'Güneş Sistemi’nin en büyük gezegenidir.' },
  { name: 'Satürn', au: 9.58, periodDays: 10759, radiusKm: 58232, moons: 146, color: 0xe9d39b, rings: true, kind: 'gazlı', fact: 'Belirgin halkaları buz ve kaya parçalarından oluşur.' },
  { name: 'Uranüs', au: 19.2, periodDays: 30687, radiusKm: 25362, moons: 28, color: 0x93e0e3, kind: 'gazlı', fact: 'Ekseni çok eğik olduğu için yan yatmış gibi döner.' },
  { name: 'Neptün', au: 30.05, periodDays: 60190, radiusKm: 24622, moons: 16, color: 0x3f6fd8, kind: 'gazlı', fact: 'Güneş’e en uzak gezegendir; çok güçlü rüzgârları vardır.' },
];

/**
 * Real distances do not fit on a screen, so the scene uses a square-root scale
 * (order is kept, inner planets stay visible).
 */
export function sceneDistance(au: number): number {
  return 6 + Math.sqrt(au) * 9;
}

export function sceneRadius(radiusKm: number): number {
  return 0.35 + Math.cbrt(radiusKm / 6371) * 0.55;
}

/** Angle (radians) after `days` of simulated time. */
export function orbitAngle(periodDays: number, days: number): number {
  return ((days / periodDays) * Math.PI * 2) % (Math.PI * 2);
}

// ------------------------------------------------------------ Mevsimler
/**
 * Earth's position angle around the Sun (0 = 21 Haziran for the scene) → mevsim in
 * the northern hemisphere. With no tilt there are no seasons.
 */
export function northSeason(angleRad: number, tiltDeg: number): 'Yaz' | 'Sonbahar' | 'Kış' | 'İlkbahar' | 'Mevsim yok' {
  if (Math.abs(tiltDeg) < 1) return 'Mevsim yok';
  const a = ((angleRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const q = Math.floor(((a + Math.PI / 4) % (2 * Math.PI)) / (Math.PI / 2));
  return (['Yaz', 'Sonbahar', 'Kış', 'İlkbahar'] as const)[q];
}

/** Calendar label for the four key positions. */
export function keyDate(angleRad: number): string | null {
  const a = ((angleRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const near = (t: number) => Math.abs(a - t) < 0.06 || Math.abs(a - t - 2 * Math.PI) < 0.06;
  if (near(0)) return '21 Haziran: Kuzey yarım kürede en uzun gündüz';
  if (near(Math.PI / 2)) return '23 Eylül: Gece ve gündüz eşit';
  if (near(Math.PI)) return '21 Aralık: Kuzey yarım kürede en uzun gece';
  if (near((3 * Math.PI) / 2)) return '21 Mart: Gece ve gündüz eşit';
  return null;
}

// ------------------------------------------------------------ Hücre
export interface Organelle {
  id: string;
  name: string;
  job: string;
  color: number;
}

export const ORGANELLES: Organelle[] = [
  { id: 'zar', name: 'Hücre zarı', job: 'Hücreyi çevreler, madde giriş-çıkışını denetler.', color: 0x60a5fa },
  { id: 'sitoplazma', name: 'Sitoplazma', job: 'Organellerin içinde bulunduğu sıvı; birçok tepkime burada olur.', color: 0xbfdbfe },
  { id: 'cekirdek', name: 'Çekirdek', job: 'Kalıtım maddesini (DNA) taşır, hücrenin yönetim merkezidir.', color: 0x8b5cf6 },
  { id: 'mitokondri', name: 'Mitokondri', job: 'Besinlerden enerji üretir: hücrenin enerji santrali.', color: 0xf97316 },
  { id: 'ribozom', name: 'Ribozom', job: 'Protein üretir.', color: 0x1e293b },
  { id: 'golgi', name: 'Golgi cisimciği', job: 'Üretilen maddeleri paketler ve salgılar.', color: 0xfacc15 },
  { id: 'er', name: 'Endoplazmik retikulum', job: 'Hücre içinde madde taşıyan kanallar.', color: 0x22c55e },
  { id: 'lizozom', name: 'Lizozom', job: 'Sindirim enzimleri taşır, yıpranan parçaları sindirir.', color: 0xef4444 },
  { id: 'koful', name: 'Koful', job: 'Su ve maddeleri depolar; hayvan hücresinde küçüktür.', color: 0x67e8f9 },
  { id: 'sentrozom', name: 'Sentrozom', job: 'Hücre bölünmesinde görev alır (bitki hücresinde yoktur).', color: 0xa3a3a3 },
];

// ------------------------------------------------------------ Geometrik cisimler
export interface Solid {
  id: string;
  name: string;
  /** Köşe, ayrıt, yüz: shown only for polyhedra (curved solids are described in `note`). */
  vertices: number;
  edges: number;
  faces: number;
  polyhedron: boolean;
  volume: string;
  note: string;
}

export const SOLIDS: Solid[] = [
  { id: 'kup', name: 'Küp', vertices: 8, edges: 12, faces: 6, polyhedron: true, volume: 'V = a³', note: 'Bütün yüzleri eş karedir.' },
  { id: 'kare-prizma', name: 'Kare prizma', vertices: 8, edges: 12, faces: 6, polyhedron: true, volume: 'V = a² · h', note: 'Tabanları kare, yan yüzleri dikdörtgendir.' },
  { id: 'ucgen-prizma', name: 'Üçgen prizma', vertices: 6, edges: 9, faces: 5, polyhedron: true, volume: 'V = (taban alanı) · h', note: 'İki üçgen taban, üç dikdörtgen yan yüz.' },
  { id: 'kare-piramit', name: 'Kare piramit', vertices: 5, edges: 8, faces: 5, polyhedron: true, volume: 'V = (a² · h) / 3', note: 'Yan yüzleri tepe noktasında birleşen üçgenlerdir.' },
  { id: 'silindir', name: 'Silindir', vertices: 0, edges: 2, faces: 3, polyhedron: false, volume: 'V = π · r² · h', note: 'İki daire taban ve kıvrık bir yan yüzeyden oluşur; köşesi yoktur.' },
  { id: 'koni', name: 'Koni', vertices: 1, edges: 1, faces: 2, polyhedron: false, volume: 'V = (π · r² · h) / 3', note: 'Bir daire taban, kıvrık bir yan yüzey ve bir tepe noktasından oluşur.' },
  { id: 'kure', name: 'Küre', vertices: 0, edges: 0, faces: 1, polyhedron: false, volume: 'V = (4/3) · π · r³', note: 'Yüzeyindeki her nokta merkeze eşit uzaklıktadır; köşesi ve tabanı yoktur.' },
];

/** Euler: V − E + F = 2 for every convex polyhedron. */
export function eulerValue(s: Pick<Solid, 'vertices' | 'edges' | 'faces'>): number {
  return s.vertices - s.edges + s.faces;
}

// ------------------------------------------------------------ Atom modeli
export const ELEMENTS: { z: number; symbol: string; name: string }[] = [
  { z: 1, symbol: 'H', name: 'Hidrojen' },
  { z: 2, symbol: 'He', name: 'Helyum' },
  { z: 3, symbol: 'Li', name: 'Lityum' },
  { z: 4, symbol: 'Be', name: 'Berilyum' },
  { z: 5, symbol: 'B', name: 'Bor' },
  { z: 6, symbol: 'C', name: 'Karbon' },
  { z: 7, symbol: 'N', name: 'Azot' },
  { z: 8, symbol: 'O', name: 'Oksijen' },
  { z: 9, symbol: 'F', name: 'Flor' },
  { z: 10, symbol: 'Ne', name: 'Neon' },
  { z: 11, symbol: 'Na', name: 'Sodyum' },
  { z: 12, symbol: 'Mg', name: 'Magnezyum' },
  { z: 13, symbol: 'Al', name: 'Alüminyum' },
  { z: 14, symbol: 'Si', name: 'Silisyum' },
  { z: 15, symbol: 'P', name: 'Fosfor' },
  { z: 16, symbol: 'S', name: 'Kükürt' },
  { z: 17, symbol: 'Cl', name: 'Klor' },
  { z: 18, symbol: 'Ar', name: 'Argon' },
  { z: 19, symbol: 'K', name: 'Potasyum' },
  { z: 20, symbol: 'Ca', name: 'Kalsiyum' },
];

/** Electrons per shell for Z = 1…20 (2, 8, 8, 2 rule taught in ortaokul). */
export function shells(z: number): number[] {
  const caps = [2, 8, 8, 2];
  const out: number[] = [];
  let left = Math.max(0, Math.min(20, Math.floor(z)));
  for (const cap of caps) {
    if (left <= 0) break;
    const n = Math.min(cap, left);
    out.push(n);
    left -= n;
  }
  return out;
}

/** Most common isotope's neutron count for Z = 1…20 (for drawing the nucleus). */
export const NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];

export function periodAndGroup(z: number): { period: number; group: number } {
  const s = shells(z);
  const last = s[s.length - 1] ?? 0;
  const period = s.length;
  // 1A-8A grup (He is 8A).
  const group = z === 2 ? 8 : last;
  return { period, group };
}

// ------------------------------------------------------------ DNA Çift Sarmalı
export type DnaBaseCode = 'A' | 'T' | 'G' | 'C';

export interface DnaBaseInfo {
  code: DnaBaseCode;
  name: string;
  pair: DnaBaseCode;
  bonds: 2 | 3;
  color: number;
  note: string;
}

export const DNA_BASES: Record<DnaBaseCode, DnaBaseInfo> = {
  A: { code: 'A', name: 'Adenin', pair: 'T', bonds: 2, color: 0x10b981, note: 'Pürin bazıdır; her zaman Timin (T) ile 2 zayıf hidrojen bağı kurar.' },
  T: { code: 'T', name: 'Timin', pair: 'A', bonds: 2, color: 0xf59e0b, note: 'Pirimidin bazıdır; yalnızca DNA’da bulunur ve Adenin (A) ile 2 bağ kurar.' },
  G: { code: 'G', name: 'Guanin', pair: 'C', bonds: 3, color: 0x38bdf8, note: 'Pürin bazıdır; Sitozin (C) ile 3 hidrojen bağı kurarak sarmalı güçlendirir.' },
  C: { code: 'C', name: 'Sitozin', pair: 'G', bonds: 3, color: 0xf43f5e, note: 'Pirimidin bazıdır; Guanin (G) ile 3 zayıf hidrojen bağı kurar.' },
};

export function dnaComplement(seq: readonly DnaBaseCode[]): DnaBaseCode[] {
  return seq.map((b) => DNA_BASES[b].pair);
}

// ------------------------------------------------------------ 3B Dalga Laboratuvarı
export type WaveMode = 'single' | 'interference' | 'standing';

export const WAVE_MODES: readonly { id: WaveMode; label: string }[] = [
  { id: 'single', label: 'Tek Kaynak' },
  { id: 'interference', label: 'Çift Kaynak Girişimi' },
  { id: 'standing', label: 'Duran Dalga' },
];

export function waveHeight(x: number, z: number, t: number, freq: number, amp: number, mode: WaveMode): number {
  const k = freq * 1.1;
  const w = freq * 2.6;
  if (mode === 'single') {
    const r = Math.hypot(x, z);
    return Math.sin(k * r - w * t) * amp * Math.exp(-r * 0.045);
  }
  if (mode === 'interference') {
    const r1 = Math.hypot(x - 3.2, z);
    const r2 = Math.hypot(x + 3.2, z);
    const w1 = Math.sin(k * r1 - w * t) * Math.exp(-r1 * 0.035);
    const w2 = Math.sin(k * r2 - w * t) * Math.exp(-r2 * 0.035);
    return (w1 + w2) * amp * 0.65;
  }
  // standing wave
  return Math.sin(x * freq * 0.55) * Math.sin(z * freq * 0.55) * Math.cos(w * t) * amp;
}

// ------------------------------------------------------------ 3B Matematik Yüzeyleri
export type Surface3dId = 'saddle' | 'paraboloid' | 'sinc' | 'mobius';

export interface Surface3dSpec {
  id: Surface3dId;
  name: string;
  formula: string;
  desc: string;
}

export const SURFACES_3D: readonly Surface3dSpec[] = [
  { id: 'saddle', name: 'Eyer Yüzeyi', formula: 'z = a · (x² − y²) / 4', desc: 'Hiperbolik paraboloid: bir eksende çukur, dik eksende tümsek; mimaride ince kabuk çatılarda kullanılır.' },
  { id: 'paraboloid', name: 'Paraboloid Çanak', formula: 'z = a · (x² + y²) / 6 − 2', desc: 'Uydu antenleri ve güneş ocakları gelen paralel ışınları bu yüzeyin odağında toplar.' },
  { id: 'sinc', name: '3B Dalga Tepesi', formula: 'z = 3 · sin(a·r) / (a·r)', desc: 'Sinyal işleme ve optik kırınımda ortaya çıkan radyal sinc yüzeyi.' },
  { id: 'mobius', name: 'Möbius Şeridi', formula: 'Tek yüzlü topolojik yüzey', desc: 'Bir şeridi 180° büküp uçlarını birleştirince tek yüzü ve tek kenarı olan şaşırtıcı bir yüzey oluşur.' },
];

export function surfaceHeight(id: Exclude<Surface3dId, 'mobius'>, x: number, z: number, a: number): number {
  if (id === 'saddle') return (a * (x * x - z * z)) / 6;
  if (id === 'paraboloid') return (a * (x * x + z * z)) / 8 - 2.2;
  const r = Math.hypot(x, z) * Math.max(0.4, a);
  return r < 0.001 ? 3 : (3 * Math.sin(r)) / r;
}

// ------------------------------------------------------------ 3B Moleküller (VSEPR)
export type MoleculeId = 'h2o' | 'co2' | 'ch4' | 'nh3' | 'c6h6';

export interface MoleculeSpec {
  id: MoleculeId;
  name: string;
  formula: string;
  geometry: string;
  angle: string;
  polarity: 'Polar' | 'Apolar';
  desc: string;
}

export const MOLECULES_3D: readonly MoleculeSpec[] = [
  { id: 'h2o', name: 'Su', formula: 'H₂O', geometry: 'Kırık Doğru', angle: '104,5°', polarity: 'Polar', desc: 'Oksijen üzerindeki 2 ortaklanmamış elektron çifti bağları iterek 104,5° açı oluşturur.' },
  { id: 'co2', name: 'Karbondioksit', formula: 'CO₂', geometry: 'Doğrusal', angle: '180°', polarity: 'Apolar', desc: 'Karbon iki oksijenle çift bağ (O=C=O) yapar; simetrik olduğu için apolardır.' },
  { id: 'ch4', name: 'Metan', formula: 'CH₄', geometry: 'Düzgün Dörtyüzlü', angle: '109,5°', polarity: 'Apolar', desc: 'Doğal gazın ana bileşeni; 4 hidrojen uzayda birbirinden en uzak 109,5° açıyla yerleşir.' },
  { id: 'nh3', name: 'Amonyak', formula: 'NH₃', geometry: 'Üçgen Piramit', angle: '107°', polarity: 'Polar', desc: 'Azot üzerindeki 1 elektron çifti üç hidrojeni aşağı iterek piramit şekli verir.' },
  { id: 'c6h6', name: 'Benzen', formula: 'C₆H₆', geometry: 'Düzlemsel Altıgen', angle: '120°', polarity: 'Apolar', desc: '6 karbonun oluşturduğu aromatik halka; organik kimyanın en temel yapılarından biridir.' },
];

// ------------------------------------------------------------ Dünya'nın Katmanları
export interface EarthLayerSpec {
  id: string;
  name: string;
  depth: string;
  temp: string;
  state: string;
  color: number;
  radius: number;
  desc: string;
}

export const EARTH_LAYERS: readonly EarthLayerSpec[] = [
  { id: 'ic-cekirdek', name: 'İç Çekirdek', depth: '5.150 – 6.371 km', temp: '~5.500 °C', state: 'Katı (Demir-Nikel)', color: 0xfef08a, radius: 1.5, desc: 'Aşırı yüksek basınç nedeniyle Güneş yüzeyi kadar sıcak olmasına rağmen katı hâldedir.' },
  { id: 'dis-cekirdek', name: 'Dış Çekirdek', depth: '2.900 – 5.150 km', temp: '4.000 – 5.000 °C', state: 'Sıvı (Erimiş Demir)', color: 0xf97316, radius: 2.7, desc: 'Sıvı metalin dönme hareketi Dünya’yı güneş rüzgârlarından koruyan manyetik alanı üretir.' },
  { id: 'manto', name: 'Manto', depth: '35 – 2.900 km', temp: '1.000 – 3.700 °C', state: 'Yarı Akışkan (Magma)', color: 0xdc2626, radius: 4.3, desc: 'Dünya hacminin %84’ünü oluşturur; konveksiyon akımları kıtaları ve depremleri hareket ettirir.' },
  { id: 'kabuk', name: 'Yer Kabuğu (Litosfer)', depth: '0 – 35 km', temp: 'Ortalama 15 °C', state: 'Katı Kayaç', color: 0x2563eb, radius: 4.75, desc: 'Üzerinde yaşadığımız en ince katman; okyanus tabanlarında ince, dağların altında kalındır.' },
];

// ------------------------------------------------------------ 3B Fraktal & Altın Oran
export const GOLDEN_ANGLE_RAD = Math.PI * (3 - Math.sqrt(5)); // ~137.5077°

export function fibonacciSpiralPoint(index: number, scale = 0.28): { x: number; y: number; z: number } {
  const r = scale * Math.sqrt(index);
  const theta = index * GOLDEN_ANGLE_RAD;
  const y = -2.2 + Math.sqrt(index) * 0.24;
  return { x: r * Math.cos(theta), y, z: r * Math.sin(theta) };
}

// ------------------------------------------------------------ Elektrik Devresi (Ohm Kanunu)
export type CircuitMode = 'series' | 'parallel';

export function circuitMetrics(voltage: number, resistance: number, mode: CircuitMode): {
  totalR: number;
  totalI: number;
  bulbPower: number;
} {
  const v = Math.max(1, voltage);
  const r = Math.max(0.5, resistance);
  // 2 özdeş ampul
  const totalR = mode === 'series' ? r * 2 : r / 2;
  const totalI = v / totalR;
  const bulbI = mode === 'series' ? totalI : totalI / 2;
  const bulbPower = bulbI * bulbI * r;
  return {
    totalR: Math.round(totalR * 100) / 100,
    totalI: Math.round(totalI * 100) / 100,
    bulbPower: Math.round(bulbPower * 100) / 100,
  };
}

// ------------------------------------------------------------ Ay'ın Evreleri
export function moonPhaseName(angleDeg: number): string {
  const a = ((angleDeg % 360) + 360) % 360;
  if (a < 22.5 || a >= 337.5) return 'Yeni Ay (Güneş Tutulması hizası)';
  if (a < 67.5) return 'Hilal (Büyüyen)';
  if (a < 112.5) return 'İlk Dördün';
  if (a < 157.5) return 'Şişkin Ay (Büyüyen)';
  if (a < 202.5) return 'Dolunay (Ay Tutulması hizası)';
  if (a < 247.5) return 'Şişkin Ay (Küçülen)';
  if (a < 292.5) return 'Son Dördün';
  return 'Hilal (Küçülen)';
}
