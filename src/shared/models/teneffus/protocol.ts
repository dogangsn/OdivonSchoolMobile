// OTOMATIK KOPYA: OdivonSchool/src/app/models/teneffus/protocol.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Teneffüs Oyunları soket protokolü ve ortak oda tipleri.
 * Hem Angular istemcisi hem Cloudflare Worker Durable Object'leri kullanır.
 */
import type { GradeBand, TeneffusGameId } from './catalog';

export type TeneffusPhase = 'lobby' | 'playing' | 'paused' | 'finished' | 'closed';

/** Güvenli hazır tepkiler (serbest sohbet yerine). */
export const TENEFFUS_REACTIONS = [
  { emoji: '👏', label: 'Harika!' },
  { emoji: '😄', label: 'Güzel hamle' },
  { emoji: '🔥', label: 'Alev aldı' },
  { emoji: '😮', label: 'Vay be' },
  { emoji: '🤔', label: 'Düşünüyorum' },
  { emoji: '🤝', label: 'Tebrikler' },
] as const;

export interface TeneffusRoomConfig {
  gameId: TeneffusGameId;
  gradeBand: GradeBand;
  maxPlayers: number;
  /** Sınıf / Akıllı Tahta modu: büyük kapasite, öğretmen hakem kontrolleri. */
  classroomMode: boolean;
  /** Akıllı tahta / hakem modu: oda kurucusu oynamaz, tahtayı yönetir. */
  hostPlays: boolean;
  /** Bot ile oynama (1v1 oyunlarda tek kişi anında başlar). */
  vsBot: boolean;
  /** Oyuna özel isteğe bağlı ayarlar (tahta boyutu, tur sayısı vb.). */
  gameOptions?: Record<string, unknown>;
}

export interface TeneffusPlayerView {
  uid: string;
  name: string;
  isGuest: boolean;
  isBot: boolean;
  connected: boolean;
  ready: boolean;
  left: boolean;
  score: number;
  team: 'A' | 'B' | null;
  /** 1v1 sınıf meydan okuma modunda aktif oyuncu mu yoksa sırada mı. */
  activeSeat: boolean;
}

export interface TeneffusRanking {
  uid: string;
  name: string;
  score: number;
  place: number;
  team: 'A' | 'B' | null;
  isBot: boolean;
}

export interface TeneffusGameResult {
  winnerUids: string[];
  winnerTeam?: 'A' | 'B' | 'draw' | null;
  summary: string;
  rankings: TeneffusRanking[];
}

export interface TeneffusEvent {
  id: number;
  kind: 'info' | 'hit' | 'miss' | 'sink' | 'score' | 'tabu' | 'round' | 'win';
  text: string;
  byUid?: string;
}

export interface TeneffusRoomSnapshot {
  code: string;
  gameId: TeneffusGameId;
  phase: TeneffusPhase;
  hostUid: string;
  config: TeneffusRoomConfig;
  players: TeneffusPlayerView[];
  /** Oyuna özel ve izleyiciye göre filtrelenmiş durum (projectState çıktısı). */
  gameView: unknown;
  result: TeneffusGameResult | null;
  /** Rövanş için oy veren oyuncu uid'leri. */
  rematchVotes: string[];
  /** Sunucu zamanı (ms). */
  serverNow: number;
  /** Bir sonraki süre sonu (ms) veya null. */
  deadlineAt: number | null;
}

export type TeneffusErrorCode =
  | 'auth_required'
  | 'invalid_token'
  | 'room_not_found'
  | 'room_full'
  | 'invalid_action'
  | 'not_host'
  | 'rate_limited'
  | 'kicked'
  | 'internal';

/** İstemci → MolaRoom / TeneffusRoom */
export type TeneffusClientMsg =
  | { type: 'auth'; token: string; name?: string; guestToken?: string }
  | { type: 'ready'; ready: boolean }
  | { type: 'start' }
  | { type: 'action'; payload: unknown }
  | { type: 'react'; idx: number }
  | { type: 'rematch' }
  | { type: 'set_team'; uid: string; team: 'A' | 'B' }
  | { type: 'auto_teams' }
  | { type: 'host_pause'; paused: boolean }
  | { type: 'host_kick'; uid: string }
  | { type: 'host_skip' }
  | { type: 'host_next_challenger' }
  | { type: 'leave' }
  | { type: 'ping'; t: number };

/** TeneffusRoom → İstemci */
export type TeneffusServerMsg =
  | { type: 'welcome'; uid: string; isGuest: boolean; isHost: boolean; isBoard: boolean; serverNow: number }
  | { type: 'state'; room: TeneffusRoomSnapshot }
  | { type: 'event'; event: TeneffusEvent }
  | { type: 'react'; uid: string; idx: number }
  | { type: 'pong'; t: number; serverNow: number }
  | { type: 'error'; code: TeneffusErrorCode; message: string }
  | { type: 'closed'; reason: string };

/** İstemci → TeneffusLobby */
export type LobbyClientMsg =
  | { type: 'auth'; token?: string; guestToken?: string; name?: string }
  | { type: 'queue_join'; gameId: TeneffusGameId; gradeBand: GradeBand }
  | { type: 'queue_leave' }
  | { type: 'ping'; t: number };

/** TeneffusLobby → İstemci */
export type LobbyServerMsg =
  | { type: 'welcome'; uid: string; stats: LobbyStats }
  | { type: 'queue_status'; gameId: TeneffusGameId; waiting: number; since: number }
  | { type: 'match_found'; code: string; gameId: TeneffusGameId }
  | { type: 'stats'; stats: LobbyStats }
  | { type: 'pong'; t: number }
  | { type: 'error'; code: TeneffusErrorCode; message: string };

export interface LobbyStats {
  totalOnline: number;
  byGame: Partial<Record<TeneffusGameId, { waiting: number; activeRooms: number }>>;
  requireAuth: boolean;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeTeneffusCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function randomTeneffusCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}
