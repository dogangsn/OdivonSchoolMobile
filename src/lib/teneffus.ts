/**
 * Teneffüs Oyunları istemcisi (web: core/services/teneffus-socket.service.ts).
 * Oyun kuralları Worker'daki TeneffusRoom / TeneffusLobby Durable Object'lerindedir;
 * uygulama aynı uçlara (/api/teneffus/*) bağlanır, sunucunun gönderdiği görünümü
 * çizer ve hamle yollar. Web ile uygulama aynı odada birlikte oynar.
 * Mobilde Teneffüs üyelere açıktır (misafir modu oyunları kapatır), bu yüzden
 * kimlik her zaman Firebase token'ıdır.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { API_URL, WEB_URL } from '@/lib/config';
import { auth } from '@/lib/firebase';
import type { GradeBand, TeneffusGameId } from '@/shared/models/teneffus/catalog';
import type { DrawStroke } from '@/shared/models/teneffus/games';
import type {
  LobbyClientMsg,
  LobbyServerMsg,
  LobbyStats,
  TeneffusClientMsg,
  TeneffusErrorCode,
  TeneffusEvent,
  TeneffusRoomSnapshot,
  TeneffusServerMsg,
} from '@/shared/models/teneffus/protocol';

export type LinkStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface CreateRoomParams {
  gameId: TeneffusGameId;
  gradeBand?: GradeBand;
  classroomMode?: boolean;
  hostPlays?: boolean;
  vsBot?: boolean;
  maxPlayers?: number;
  gameOptions?: Record<string, unknown>;
}

const EMPTY_STATS: LobbyStats = { totalOnline: 0, byGame: {}, requireAuth: false };

async function idToken(): Promise<string | null> {
  return (await auth.currentUser?.getIdToken().catch(() => null)) ?? null;
}

function displayName(): string | undefined {
  return auth.currentUser?.displayName || undefined;
}

/** Worker yalnız Odivon kökenine izin verebilir; RN de aynı kökeni yollar (Düello ile aynı). */
function openSocket(path: string): WebSocket {
  const url = `${API_URL}/${path}`.replace(/^http/, 'ws');
  return new (
    WebSocket as unknown as new (u: string, p?: string[], o?: { headers: Record<string, string> }) => WebSocket
  )(url, undefined, { headers: { Origin: WEB_URL } });
}

export async function fetchTeneffusStats(): Promise<LobbyStats> {
  try {
    const res = await fetch(`${API_URL}/teneffus/stats`);
    if (!res.ok) return EMPTY_STATS;
    return (await res.json()) as LobbyStats;
  } catch {
    return EMPTY_STATS;
  }
}

export async function createTeneffusRoom(params: CreateRoomParams): Promise<string> {
  const token = await idToken();
  if (!token) throw new Error('Oda kurmak için giriş yapmalısın.');
  const res = await fetch(`${API_URL}/teneffus/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, Origin: WEB_URL },
    body: JSON.stringify({ ...params, name: displayName() }),
  });
  const data = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  if (!res.ok || !data.code) throw new Error(data.message || 'Oda kurulamadı.');
  return data.code;
}

/** Odaya katılım bağlantısı (web ile aynı adres: uygulama yüklüyse uygulamada açılır). */
export function teneffusShareUrl(code: string): string {
  return `${WEB_URL}/teneffus/oda/${code}`;
}

// ---------------------------------------------------------------- oda

export interface TeneffusRoomState {
  status: LinkStatus;
  room: TeneffusRoomSnapshot | null;
  uid: string | null;
  isHost: boolean;
  isBoard: boolean;
  error: { code: TeneffusErrorCode | 'auth'; message: string } | null;
  lastEvent: TeneffusEvent | null;
  reactions: { id: number; uid: string; idx: number }[];
  clockOffset: number;
}

export const INITIAL_ROOM_STATE: TeneffusRoomState = {
  status: 'connecting',
  room: null,
  uid: null,
  isHost: false,
  isBoard: false,
  error: null,
  lastEvent: null,
  reactions: [],
  clockOffset: 0,
};

/** Bu hatalarda yeniden bağlanmanın anlamı yok. */
const FINAL_ERRORS: (TeneffusErrorCode | 'auth')[] = [
  'room_not_found',
  'kicked',
  'room_full',
  'auth_required',
  'invalid_token',
  'auth',
];
const MAX_ATTEMPTS = 6;

export class TeneffusRoomConnection {
  state: TeneffusRoomState = INITIAL_ROOM_STATE;
  private listeners = new Set<(s: TeneffusRoomState) => void>();
  private ws: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private closedByUs = false;
  private reactSeq = 0;
  private appSub: { remove: () => void };

  constructor(readonly code: string) {
    this.connect();
    this.appSub = AppState.addEventListener('change', (s) => {
      if (this.closedByUs || this.state.status === 'closed') return;
      if (s === 'active' && !this.ws) {
        // Arka plandan dönüş: hemen yeniden bağlan (sunucu oyuncuyu "koptu" sayar, yerini korur).
        if (this.retryTimer) clearTimeout(this.retryTimer);
        this.attempts = 0;
        this.connect();
      } else if (s === 'background' && this.ws) {
        // Arka planda soket zaten askıya alınır; temiz kapatıp dönüşte bağlanırız.
        const ws = this.ws;
        this.ws = null;
        this.stopPing();
        try {
          ws.close(1000, 'background');
        } catch {
          /* */
        }
        this.set({ status: 'reconnecting' });
      }
    });
  }

  subscribe(fn: (s: TeneffusRoomState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  private set(patch: Partial<TeneffusRoomState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  serverNow(): number {
    return Date.now() + this.state.clockOffset;
  }

  private stopPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  }

  private connect(): void {
    if (this.closedByUs) return;
    this.set({ status: this.attempts === 0 && !this.state.room ? 'connecting' : 'reconnecting' });
    let ws: WebSocket;
    try {
      ws = openSocket(`teneffus/ws?code=${encodeURIComponent(this.code)}`);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;
    ws.onopen = async () => {
      if (this.ws !== ws) return;
      const token = await idToken();
      if (!token) {
        this.set({ error: { code: 'auth', message: 'Oynamak için giriş yapmalısın.' } });
        this.close();
        return;
      }
      this.raw({ type: 'auth', token, name: displayName() });
      this.stopPing();
      this.pingTimer = setInterval(() => this.raw({ type: 'ping', t: Date.now() }), 20_000);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.onMessage(String(ev.data));
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.stopPing();
      if (this.closedByUs) this.set({ status: 'closed' });
      else this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (this.closedByUs) return;
    if (this.attempts >= MAX_ATTEMPTS) {
      this.set({ status: 'closed' });
      return;
    }
    this.attempts++;
    this.set({ status: 'reconnecting' });
    this.retryTimer = setTimeout(() => this.connect(), Math.min(4000, 600 * this.attempts));
  }

  private onMessage(data: string): void {
    let msg: TeneffusServerMsg;
    try {
      msg = JSON.parse(data) as TeneffusServerMsg;
    } catch {
      return;
    }
    switch (msg.type) {
      case 'welcome':
        this.attempts = 0;
        this.set({
          status: 'open',
          uid: msg.uid,
          isHost: msg.isHost,
          isBoard: msg.isBoard,
          clockOffset: msg.serverNow - Date.now(),
          error: null,
        });
        break;
      case 'state':
        this.set({ room: msg.room, clockOffset: msg.room.serverNow - Date.now() });
        break;
      case 'event':
        this.set({ lastEvent: msg.event });
        break;
      case 'react': {
        const id = ++this.reactSeq;
        this.set({ reactions: [...this.state.reactions.slice(-6), { id, uid: msg.uid, idx: msg.idx }] });
        setTimeout(() => this.set({ reactions: this.state.reactions.filter((x) => x.id !== id) }), 2600);
        break;
      }
      case 'pong':
        this.set({ clockOffset: msg.serverNow - Date.now() });
        break;
      case 'error':
        if (FINAL_ERRORS.includes(msg.code)) this.closedByUs = true;
        this.set({ error: { code: msg.code, message: msg.message } });
        break;
      case 'closed':
        this.closedByUs = true;
        this.set({ error: { code: 'room_not_found', message: msg.reason }, status: 'closed' });
        break;
    }
  }

  private raw(msg: TeneffusClientMsg): boolean {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  send(msg: Exclude<TeneffusClientMsg, { type: 'auth' } | { type: 'ping' }>): boolean {
    if (this.state.error && !FINAL_ERRORS.includes(this.state.error.code)) this.set({ error: null });
    return this.raw(msg);
  }

  action(payload: unknown): boolean {
    return this.send({ type: 'action', payload });
  }

  /** Odadan çık: sunucuya haber ver ve bağlantıyı kapat. */
  leave(): void {
    this.raw({ type: 'leave' });
    this.close();
  }

  close(): void {
    this.closedByUs = true;
    this.stopPing();
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.appSub.remove();
    const ws = this.ws;
    this.ws = null;
    try {
      ws?.close(1000, 'leave');
    } catch {
      /* */
    }
    this.set({ status: 'closed' });
  }
}

/**
 * Ekran açıkken odaya bağlı kalır; ekrandan çıkınca odadan ayrılır.
 * `serverNow` sunucu saatidir ve 4 Hz yenilenir (render içinde conn.serverNow() çağırmayın).
 */
export function useTeneffusRoom(code: string): {
  conn: TeneffusRoomConnection | null;
  state: TeneffusRoomState;
  serverNow: number;
} {
  const ref = useRef<TeneffusRoomConnection | null>(null);
  const [state, setState] = useState<TeneffusRoomState>(INITIAL_ROOM_STATE);
  const [serverNow, setServerNow] = useState(() => Date.now());
  useEffect(() => {
    if (!code) return;
    const c = new TeneffusRoomConnection(code);
    ref.current = c;
    const off = c.subscribe(setState);
    const tick = setInterval(() => setServerNow(c.serverNow()), 250);
    return () => {
      clearInterval(tick);
      off();
      c.leave();
      ref.current = null;
    };
  }, [code]);
  return { conn: ref.current, state, serverNow };
}

/** Sunucu süresinden kalan saniye (yoksa null). */
export function secondsLeft(deadline: number | null | undefined, serverNow: number): number | null {
  if (!deadline) return null;
  return Math.max(0, Math.ceil((deadline - serverNow) / 1000));
}

// ---------------------------------------------------------------- lobi (hızlı eşleşme)

export interface LobbyState {
  status: LinkStatus;
  stats: LobbyStats;
  queuedGame: TeneffusGameId | null;
  waiting: number;
  match: { code: string; gameId: TeneffusGameId } | null;
  error: string | null;
}

export class TeneffusLobbyConnection {
  state: LobbyState = {
    status: 'connecting',
    stats: EMPTY_STATS,
    queuedGame: null,
    waiting: 0,
    match: null,
    error: null,
  };
  private listeners = new Set<(s: LobbyState) => void>();
  private ws: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private closedByUs = false;
  private pendingJoin: { gameId: TeneffusGameId; gradeBand: GradeBand } | null = null;
  private welcomed = false;

  constructor() {
    this.connect();
  }

  subscribe(fn: (s: LobbyState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  private set(patch: Partial<LobbyState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  private connect(): void {
    let ws: WebSocket;
    try {
      ws = openSocket('teneffus/lobby');
    } catch {
      this.set({ status: 'closed', error: 'Eşleşme sunucusuna bağlanılamadı.' });
      return;
    }
    this.ws = ws;
    ws.onopen = async () => {
      const token = await idToken();
      this.raw({ type: 'auth', token: token ?? undefined, name: displayName() });
      this.set({ status: 'open' });
      this.pingTimer = setInterval(() => this.raw({ type: 'ping', t: Date.now() }), 25_000);
    };
    ws.onmessage = (ev) => {
      let msg: LobbyServerMsg;
      try {
        msg = JSON.parse(String(ev.data)) as LobbyServerMsg;
      } catch {
        return;
      }
      if (msg.type === 'welcome') {
        // Sunucu kimliği doğruladıktan sonra kuyruğa gir (web ile aynı sıra).
        this.welcomed = true;
        this.set({ stats: msg.stats });
        if (this.pendingJoin) {
          this.raw({ type: 'queue_join', ...this.pendingJoin });
          this.pendingJoin = null;
        }
      } else if (msg.type === 'stats') this.set({ stats: msg.stats });
      else if (msg.type === 'queue_status') this.set({ queuedGame: msg.gameId, waiting: msg.waiting });
      else if (msg.type === 'match_found')
        this.set({ queuedGame: null, match: { code: msg.code, gameId: msg.gameId } });
      else if (msg.type === 'error') this.set({ error: msg.message });
    };
    ws.onclose = () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      this.ws = null;
      this.welcomed = false;
      this.set({
        status: 'closed',
        ...(this.state.queuedGame && !this.closedByUs
          ? { queuedGame: null, error: 'Eşleşme bağlantısı koptu, tekrar dene.' }
          : {}),
      });
    };
  }

  private raw(msg: LobbyClientMsg): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  joinQueue(gameId: TeneffusGameId, gradeBand: GradeBand): void {
    this.set({ error: null, match: null, queuedGame: gameId, waiting: 0 });
    if (this.welcomed && this.ws?.readyState === WebSocket.OPEN) this.raw({ type: 'queue_join', gameId, gradeBand });
    else this.pendingJoin = { gameId, gradeBand };
  }

  leaveQueue(): void {
    this.pendingJoin = null;
    this.set({ queuedGame: null });
    this.raw({ type: 'queue_leave' });
  }

  close(): void {
    this.closedByUs = true;
    if (this.pingTimer) clearInterval(this.pingTimer);
    try {
      this.ws?.close(1000, 'bye');
    } catch {
      /* */
    }
    this.ws = null;
  }
}

/** Kullanıcının sınıfından kademe (eşleşmede yaşıtlarla buluşmak için). */
export function gradeBandFor(grade: number | null | undefined): GradeBand {
  if (!grade) return 'genel';
  if (grade <= 4) return 'ilkokul';
  if (grade <= 8) return 'ortaokul';
  if (grade <= 12) return 'lise';
  return 'genel';
}

/** Sunucu (engines/drawGuess.ts) çizgi başına en çok 120 nokta saklar. */
export const MAX_STROKE_POINTS = 120;

/** Çizimi sunucunun kabul ettiği boyda parçalara böler; parçalar uç uca bağlı kalır. */
export function splitStroke(stroke: DrawStroke): DrawStroke[] {
  const pts = stroke.points;
  if (pts.length <= MAX_STROKE_POINTS) return pts.length ? [stroke] : [];
  const out: DrawStroke[] = [];
  for (let i = 0; i < pts.length - 1; i += MAX_STROKE_POINTS - 1) {
    out.push({ ...stroke, points: pts.slice(i, i + MAX_STROKE_POINTS) });
  }
  return out;
}
