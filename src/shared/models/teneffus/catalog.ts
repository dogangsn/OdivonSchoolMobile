// OTOMATIK KOPYA: OdivonSchool/src/app/models/teneffus/catalog.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Teneffüs Oyunları (/teneffus) katalog tanımları.
 * Hem Angular hem Cloudflare Worker tarafından ortak kullanılır (Angular bağımlılığı yoktur).
 */

export type TeneffusGameId =
  | 'xox'
  | 'sos'
  | 'battleship'
  | 'isim_sehir'
  | 'tabu'
  | 'connect4'
  | 'hangman'
  | 'word_chain'
  | 'rps'
  | 'memory_vs'
  | 'draw_guess';

export type TeneffusCategory = 'strateji' | 'kelime' | 'parti' | 'hiz';
export type GradeBand = 'ilkokul' | 'ortaokul' | 'lise' | 'genel';

export interface TeneffusGameMeta {
  id: TeneffusGameId;
  title: string;
  subtitle: string;
  emoji: string;
  category: TeneffusCategory;
  minPlayers: number;
  maxPlayers: number;
  /** Sınıf / Akıllı Tahta modunda izin verilen en fazla oyuncu sayısı. */
  classroomMaxPlayers: number;
  avgDurationMin: number;
  supportsQuickMatch: boolean;
  supportsBot: boolean;
  /** Akıllı tahta / sınıfça oynama modu türü. */
  classroomMode: 'full' | 'king_of_hill';
  accent: string;
  bgTint: string;
  tags: string[];
}

export const TENEFFUS_GAMES: readonly TeneffusGameMeta[] = [
  {
    id: 'xox',
    title: 'XOX',
    subtitle: '3×3 klasik veya 5×5 dörtlü sıra kapışması',
    emoji: '❌',
    category: 'strateji',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 2,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#ef4444',
    bgTint: '#fef2f2',
    tags: ['1v1', 'Hızlı', 'Klasik'],
  },
  {
    id: 'sos',
    title: 'SOS',
    subtitle: 'S ve O yerleştir, SOS yaptıkça ekstra hamle kazan',
    emoji: '🆘',
    category: 'strateji',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 3,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#f59e0b',
    bgTint: '#fffbeb',
    tags: ['1v1', 'Zekâ', 'Teneffüs Klasiği'],
  },
  {
    id: 'battleship',
    title: 'Amiral Battı',
    subtitle: 'Filonu gizlice yerleştir, rakibin gemilerini batır',
    emoji: '🚢',
    category: 'strateji',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 4,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#0284c7',
    bgTint: '#f0f9ff',
    tags: ['1v1', 'Gizli Bilgi', 'Strateji'],
  },
  {
    id: 'isim_sehir',
    title: 'İsim / Şehir / Hayvan',
    subtitle: 'Rastgele harfle kategorileri en hızlı sen doldur',
    emoji: '📝',
    category: 'kelime',
    minPlayers: 2,
    maxPlayers: 12,
    classroomMaxPlayers: 40,
    avgDurationMin: 5,
    supportsQuickMatch: true,
    supportsBot: false,
    classroomMode: 'full',
    accent: '#16a34a',
    bgTint: '#f0fdf4',
    tags: ['2–40 Kişi', 'Sınıfça', 'Kelime'],
  },
  {
    id: 'tabu',
    title: 'Tabu',
    subtitle: 'Yasaklı kelimeleri kullanmadan takımına anlat',
    emoji: '🗣️',
    category: 'parti',
    minPlayers: 2,
    maxPlayers: 16,
    classroomMaxPlayers: 40,
    avgDurationMin: 5,
    supportsQuickMatch: true,
    supportsBot: false,
    classroomMode: 'full',
    accent: '#9333ea',
    bgTint: '#faf5ff',
    tags: ['Takımlı', 'Sınıfça', 'Parti'],
  },
  {
    id: 'connect4',
    title: 'Dörtlü Bağla',
    subtitle: 'Pulları bırak, yatay-dikey-çapraz 4’lü ilk sen kur',
    emoji: '🔴',
    category: 'strateji',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 3,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#dc2626',
    bgTint: '#fef2f2',
    tags: ['1v1', '7×6 Tahta', 'Strateji'],
  },
  {
    id: 'hangman',
    title: 'Adam Asmaca',
    subtitle: 'Gizli Türkçe kelimeyi 6 hak dolmadan çöz',
    emoji: '🪢',
    category: 'kelime',
    minPlayers: 2,
    maxPlayers: 12,
    classroomMaxPlayers: 40,
    avgDurationMin: 3,
    supportsQuickMatch: true,
    supportsBot: false,
    classroomMode: 'full',
    accent: '#ea580c',
    bgTint: '#fff7ed',
    tags: ['2–40 Kişi', 'Sınıfça', 'Kelime'],
  },
  {
    id: 'word_chain',
    title: 'Kelime Zinciri',
    subtitle: 'Son harften 12 saniyede yeni kelime türet, elenme',
    emoji: '🔗',
    category: 'kelime',
    minPlayers: 2,
    maxPlayers: 12,
    classroomMaxPlayers: 40,
    avgDurationMin: 3,
    supportsQuickMatch: true,
    supportsBot: false,
    classroomMode: 'full',
    accent: '#0d9488',
    bgTint: '#f0fdfa',
    tags: ['2–40 Kişi', 'Sınıfça', 'Hızlı'],
  },
  {
    id: 'rps',
    title: 'Taş – Kağıt – Makas',
    subtitle: 'Gizli seçimle 5 turluk anlık refleks düellosu',
    emoji: '✊',
    category: 'hiz',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 1,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#eab308',
    bgTint: '#fefce8',
    tags: ['1v1', '1 Dakika', 'Anlık'],
  },
  {
    id: 'memory_vs',
    title: 'Hafıza Kartları 1v1',
    subtitle: 'Ortak tahtada çiftleri yakala, üst üste oyna',
    emoji: '🃏',
    category: 'hiz',
    minPlayers: 2,
    maxPlayers: 2,
    classroomMaxPlayers: 20,
    avgDurationMin: 3,
    supportsQuickMatch: true,
    supportsBot: true,
    classroomMode: 'king_of_hill',
    accent: '#ec4899',
    bgTint: '#fdf2f8',
    tags: ['1v1', 'Hafıza', 'Dikkat'],
  },
  {
    id: 'draw_guess',
    title: 'Çiz ve Bil',
    subtitle: 'Canlı tuvalde çiz, arkadaşların saniyeler içinde tahmin etsin',
    emoji: '🎨',
    category: 'parti',
    minPlayers: 2,
    maxPlayers: 12,
    classroomMaxPlayers: 40,
    avgDurationMin: 5,
    supportsQuickMatch: true,
    supportsBot: false,
    classroomMode: 'full',
    accent: '#4f46e5',
    bgTint: '#eef2ff',
    tags: ['Çizim', 'Sınıfça', 'Parti'],
  },
] as const;

export const TENEFFUS_GAME_MAP: Readonly<Record<TeneffusGameId, TeneffusGameMeta>> = Object.fromEntries(
  TENEFFUS_GAMES.map((g) => [g.id, g]),
) as Record<TeneffusGameId, TeneffusGameMeta>;

export function isTeneffusGameId(v: unknown): v is TeneffusGameId {
  return typeof v === 'string' && v in TENEFFUS_GAME_MAP;
}

export function getTeneffusGame(id: TeneffusGameId): TeneffusGameMeta {
  return TENEFFUS_GAME_MAP[id];
}
