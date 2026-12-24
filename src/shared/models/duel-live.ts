// OTOMATIK KOPYA: OdivonSchool/src/app/models/duel-live.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Düello 2.0: canlı düello odası. Odanın hakemi sunucudaki bir Durable Object
 * (cloudflare/src/duel); oyuncular ona WebSocket ile bağlanır. Bu dosya hem
 * Angular uygulaması hem de Worker tarafından kullanılır, Angular'a bağımlı
 * bir şey içermez.
 *
 * Kapış: soruyu ilk doğru bilen alır (100 + en çok 50 hız puanı), yanlış
 * yapan o soruda kilitlenir. Herkes Cevaplar: doğru bilen herkes puan alır.
 */

export type DuelMode = 'kapis' | 'herkes';
export type DuelSourceKind = 'pool' | 'speed';
export type RoomPhase = 'lobby' | 'question' | 'reveal' | 'finished' | 'closed';

/** Oda kurulurken seçilenler (istemci → /api/duelCreate). */
export interface DuelRoomConfig {
  source: DuelSourceKind;
  /** pool: kategori id'leri (bir konu ya da karışık için birden çok); speed: Hız Turu preset id'si. */
  refs: string[];
  /** Ekranda görünen adlar. */
  title: string;
  subject: string;
  /** "6. Sınıf", "LGS", "KPSS" gibi. */
  levelLabel: string;
  grade: number | null;
  mode: DuelMode;
  /** 5, 10 ya da 15. */
  count: number;
  /** Soru başına süre: 15, 20 ya da 30 sn. */
  secPerQ: number;
  /** Öğrenci odası 2-8, öğretmen odası en çok 40. */
  maxPlayers: number;
  /** Öğretmen odayı yönetir ama oynamaz. */
  hostPlays: boolean;
  /** Öğretmenin sınıf için açtığı oda. */
  classId: string | null;
}

export interface DuelAvatar {
  a: string;
  bg: string;
  f: string;
}

/** Oyuncunun herkese görünen hali. */
export interface RoomPlayerView {
  uid: string;
  name: string;
  avatar: DuelAvatar | null;
  grade: number | null;
  connected: boolean;
  /** 30 sn'den uzun kopan ya da odadan çıkan oyuncu. */
  left: boolean;
  score: number;
  correct: number;
  /** Bu soruda cevap verdi mi (ne verdiği görünmez). */
  answered: boolean;
  /** Kapış: yanlış yapıp bu soruda kilitlendi. */
  locked: boolean;
  /** Son ölçülen gecikme (ms). */
  rtt: number;
  /** Ücretsiz hesapta bugünkü düello hakkı bitti. */
  limitReached: boolean;
}

/** Soru, cevabı olmadan. */
export interface RoomQuestionView {
  index: number;
  prompt: string;
  options: string[];
  golden: boolean;
}

export interface RevealAnswer {
  uid: string;
  choice: number;
  correct: boolean;
  ms: number;
  points: number;
}

/** Soru kapanınca herkese giden açıklama. */
export interface RevealView {
  index: number;
  correctIndex: number;
  explanation: string;
  /** Kapış'ta soruyu alan (kimse alamadıysa null). */
  winnerUid: string | null;
  winnerMs: number | null;
  answers: RevealAnswer[];
  /** Öğrenme kaydı için (Yanlış Radarı, Akıllı Tekrar). Üretilen sorularda null. */
  questionId: string | null;
  categoryId: string | null;
  outcomeCode: string | null;
  optionIds: string[] | null;
}

export interface DuelRanking {
  uid: string;
  name: string;
  avatar: DuelAvatar | null;
  score: number;
  correct: number;
  /** Doğru cevaplarda harcanan toplam süre (beraberlik bozucu). */
  answeredMs: number;
  place: number;
  left: boolean;
  tabAway: number;
}

export interface RoomView {
  code: string;
  matchId: string;
  phase: RoomPhase;
  hostUid: string;
  config: Omit<DuelRoomConfig, 'refs'>;
  players: RoomPlayerView[];
  /** Soru sayısı (altın soru hariç). */
  total: number;
  qIndex: number;
  /** Sunucu saatiyle (ms). */
  showAt: number;
  endsAt: number;
  revealUntil: number;
  question: RoomQuestionView | null;
  reveal: RevealView | null;
  ranking: DuelRanking[] | null;
  /** Hükmen bitti: rakip ayrıldı. */
  forfeit: boolean;
  /** Bitişte kazanılan rozetler (oyuncu başına). */
  badges: Record<string, string[]> | null;
  message: string | null;
}

/** İstemci → sunucu. */
export type ClientMsg =
  | { t: 'hello'; token: string }
  | { t: 'ping'; c: number; rtt?: number }
  | { t: 'start' }
  | { t: 'answer'; q: number; choice: number }
  | { t: 'away' }
  | { t: 'react'; e: number }
  | { t: 'rematch' }
  | { t: 'leave' }
  | { t: 'kick'; uid: string };

/** Sunucu → istemci. */
export type ServerMsg =
  | { t: 'state'; room: RoomView; now: number; mine: { choice: number; correct: boolean } | null }
  | { t: 'welcome'; uid: string; now: number }
  | { t: 'pong'; c: number; s: number }
  | { t: 'react'; uid: string; e: number }
  | { t: 'error'; code: DuelErrorCode; message: string };

export type DuelErrorCode =
  | 'not-found'
  | 'auth'
  | 'full'
  | 'started'
  | 'not-host'
  | 'limit'
  | 'questions'
  | 'bad';

/** Kapış'ta tepki olarak gönderilebilen hazır emojiler (yazı yok). */
export const DUEL_REACTIONS = ['👏', '😮', '🔥', '😅', '🤝', '🎉'] as const;

/** Oda kodu alfabesi: karışan 0/O, 1/I/L yok. */
export const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const ROOM_CODE_LENGTH = 6;

/** Kullanıcının yazdığı kodu sadeleştirir ("k7m 4px" → "K7M4PX"); geçersizse null. */
export function normalizeRoomCode(raw: string | null | undefined): string | null {
  const s = (raw ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== ROOM_CODE_LENGTH) return null;
  for (const ch of s) if (!ROOM_CODE_ALPHABET.includes(ch)) return null;
  return s;
}

/** Ücretsiz hesapta günlük düello hakkı (öğretmen odaları sayılmaz). */
export const FREE_DAILY_DUELS = 5;
export const DUEL_COUNTS = [5, 10, 15] as const;
export const DUEL_SECONDS = [15, 20, 30] as const;
export const MAX_STUDENT_ROOM = 8;
export const MAX_TEACHER_ROOM = 40;

/** users/{uid}/duelHistory/{matchId}: sunucu yazar. */
export interface DuelHistoryEntry {
  matchId: string;
  code: string;
  title: string;
  subject: string;
  mode: DuelMode;
  players: { uid: string; name: string; score: number; place: number }[];
  myScore: number;
  myCorrect: number;
  total: number;
  place: number;
  /** 'win' | 'loss' | 'draw' (2 kişide), kalabalıkta ilk 3 = win. */
  outcome: 'win' | 'loss' | 'draw';
  forfeit: boolean;
  at: number;
}

/** duelStats/{uid}: sunucu yazar, giriş yapan herkes okur (arkadaş ligi). */
export interface DuelStats {
  uid: string;
  name: string;
  avatar: DuelAvatar | null;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
  /** Günlük hak sayacı (İstanbul günü, YYYY-MM-DD). */
  day: string;
  dayPlayed: number;
  /** Haftalık arkadaş ligi (ISO hafta, ör. 2026-W51). */
  week: string;
  weekWins: number;
  weekPoints: number;
  /** Düello ELO puanı (varsayılan 1000). */
  elo?: number;
  bestElo?: number;
  updatedAt: number;
}

/** users/{uid}/friends/{friendUid} */
export interface FriendEntry {
  uid: string;
  name: string;
  avatar: DuelAvatar | null;
  since: number;
  /** Bu arkadaşa karşı (benim gözümden). */
  wins: number;
  losses: number;
  draws: number;
}

/** friendRequests/{from}_{to} */
export interface FriendRequest {
  id: string;
  from: string;
  to: string;
  fromName: string;
  fromAvatar: DuelAvatar | null;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

/** users/{uid}/duelInvites/{id}: sunucu yazar, 2 dk geçerli. */
export interface DuelInvite {
  id: string;
  fromUid: string;
  fromName: string;
  code: string;
  title: string;
  subject: string;
  createdAt: number;
  expiresAt: number;
}

export const DUEL_INVITE_TTL_MS = 2 * 60 * 1000;

/** Düello rozetleri (games/badges kataloğunda da tanımlı). */
export const DUEL_BADGES = {
  first: 'duello-ilk',
  streak5: 'duello-seri-5',
  kapis8: 'duello-kapis-ustasi',
  wins25: 'duello-25-galibiyet',
} as const;

export const DEFAULT_DUEL_ELO = 1000;
export const DUEL_XP = { win: 30, draw: 20, loss: 15 } as const;

export interface DuelRank {
  id: string;
  label: string;
  emoji: string;
  minElo: number;
}

export const DUEL_RANKS: readonly DuelRank[] = [
  { id: 'cirak', label: 'Çırak', emoji: '🌱', minElo: 0 },
  { id: 'savasci', label: 'Savaşçı', emoji: '⚔️', minElo: 1050 },
  { id: 'usta', label: 'Usta', emoji: '🛡️', minElo: 1200 },
  { id: 'sampiyon', label: 'Şampiyon', emoji: '🏆', minElo: 1400 },
  { id: 'efsane', label: 'Efsane', emoji: '👑', minElo: 1600 },
];

export function duelRankForElo(elo: number | undefined | null): DuelRank {
  const val = typeof elo === 'number' && Number.isFinite(elo) ? elo : DEFAULT_DUEL_ELO;
  let current = DUEL_RANKS[0];
  for (const r of DUEL_RANKS) if (val >= r.minElo) current = r;
  return current;
}

/** Standart Elo değişimi (K=32, taban puan 600). */
export function computeEloDelta(myElo: number, oppAvgElo: number, outcome: 'win' | 'loss' | 'draw'): number {
  const expected = 1 / (1 + Math.pow(10, (oppAvgElo - myElo) / 400));
  const actual = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
  return Math.round(32 * (actual - expected));
}

/** İstanbul saatine göre gün (YYYY-MM-DD). */
export function istanbulDay(now: number): string {
  return new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
}

/** ISO hafta (İstanbul), ör. "2026-W51". */
export function istanbulWeek(now: number): string {
  const d = new Date(now + 3 * 3600_000);
  const day = (d.getUTCDay() + 6) % 7; // Pazartesi = 0
  const thursday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = 1 + Math.floor((thursday.getTime() - yearStart) / (7 * 86400_000));
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
