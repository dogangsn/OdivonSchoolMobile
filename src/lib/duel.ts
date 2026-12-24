/**
 * Düello 2.0 istemcisi (web: core/services/duel-live.ts + friends.ts).
 * Oda hakemi Worker'daki DuelRoom Durable Object'idir; uygulama aynı
 * WebSocket'e (/api/duel/ws?code=) bağlanır, aynı callable'ları
 * (/api/duelCreate, /api/duelInvite, arkadaş uçları) çağırır ve aynı
 * Firestore yollarını okur. Böylece web ile uygulama aynı odada oynar.
 */
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { API_URL, WEB_URL } from '@/lib/config';
import { auth, db } from '@/lib/firebase';
import {
  istanbulWeek,
  type ClientMsg,
  type DuelErrorCode,
  type DuelHistoryEntry,
  type DuelInvite,
  type DuelRoomConfig,
  type DuelStats,
  type FriendEntry,
  type FriendRequest,
  type RoomView,
  type ServerMsg,
} from '@/shared/models/duel-live';

// ---------------------------------------------------------------- callable

/** Worker callable'ı (Firebase callable protokolü: {data} → {result} | {error}). */
export async function callApi<O>(name: string, data: unknown): Promise<O> {
  const user = auth.currentUser;
  if (!user) throw new Error('Önce giriş yapmalısın.');
  const token = await user.getIdToken();
  const res = await fetch(`${API_URL}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ data }),
  });
  const json = (await res.json().catch(() => null)) as {
    result?: O;
    error?: { message?: string; status?: string };
  } | null;
  if (!res.ok || json?.error) {
    const err = new Error(json?.error?.message || 'Bir sorun oldu, biraz sonra tekrar dene.') as Error & {
      code?: string;
    };
    // Callable durumları (RESOURCE_EXHAUSTED …) → "resource-exhausted" (aiErrorMessage bunu bekler).
    if (json?.error?.status) err.code = json.error.status.toLowerCase().replace(/_/g, '-');
    throw err;
  }
  return json?.result as O;
}

export function duelErrorText(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? '';
  if (
    msg &&
    !/^(internal|INTERNAL)$/.test(msg) &&
    !msg.startsWith('Firebase') &&
    !msg.includes('Network request failed')
  )
    return msg;
  return 'Bir sorun oldu. İnternet bağlantını kontrol edip tekrar dene.';
}

export const createDuel = (config: DuelRoomConfig) => callApi<{ code: string; count: number }>('duelCreate', config);
export const inviteToDuel = (code: string, to: string) => callApi<{ ok: true }>('duelInvite', { code, to });
export const duelShareUrl = (code: string) => `${WEB_URL}/duello/${code}`;

// ---------------------------------------------------------------- canlı bağlantı

export type LinkStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';

/** Saat farkı: en düşük gecikmeli örnek en güvenilir olanıdır. */
export class ClockSync {
  private samples: { rtt: number; offset: number }[] = [];
  private roughOffset: number | null = null;
  /** Gecikmesi bilinmeyen kaba örnek (state.now): ping gelene kadar kullanılır. */
  rough(serverAt: number, got: number): void {
    if (Number.isFinite(serverAt) && serverAt > 0) this.roughOffset = serverAt - got;
  }
  add(sent: number, serverAt: number, got: number): void {
    const rtt = Math.max(0, got - sent);
    this.samples.push({ rtt, offset: serverAt - (sent + rtt / 2) });
    if (this.samples.length > 10) this.samples.shift();
  }
  get offset(): number {
    if (this.samples.length) return [...this.samples].sort((a, b) => a.rtt - b.rtt)[0].offset;
    return this.roughOffset ?? 0;
  }
  get rtt(): number {
    return this.samples.at(-1)?.rtt ?? 0;
  }
}

export interface DuelState {
  status: LinkStatus;
  room: RoomView | null;
  mine: { choice: number; correct: boolean } | null;
  uid: string | null;
  error: { code: DuelErrorCode; message: string } | null;
  rtt: number;
  reactions: { id: number; uid: string; e: number }[];
  /** Gönderilen ama sunucunun henüz onaylamadığı cevap (çift dokunmayı önler). */
  pending: { q: number; choice: number } | null;
}

const INITIAL: DuelState = {
  status: 'connecting',
  room: null,
  mine: null,
  uid: null,
  error: null,
  rtt: 0,
  reactions: [],
  pending: null,
};

/** Bu kadar süre hiç mesaj gelmezse bağlantı ölü sayılır (ping 2 sn'de bir). */
export const SILENCE_MS = 7000;
/** Gönderilen cevap bu sürede onaylanmazsa yeniden dokunmaya izin verilir. */
export const ANSWER_TIMEOUT_MS = 2000;

export class DuelConnection {
  state: DuelState = INITIAL;
  readonly clock = new ClockSync();
  private listeners = new Set<(s: DuelState) => void>();
  private ws: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private closedByUs = false;
  private reactionId = 0;
  private lastMsgAt = 0;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;
  private appSub: { remove: () => void };

  constructor(readonly code: string) {
    this.connect();
    this.appSub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (this.closedByUs || this.state.status === 'closed') return;
        if (!this.ws) {
          // Arka plandan dönüş: bekleme süresini atla, hemen bağlan.
          this.attempts = Math.min(this.attempts, 1);
          this.connect();
        } else {
          // Bağlantı sessizce ölmüş olabilir: hemen ping at, bekçi gerisini halleder.
          this.lastMsgAt = Math.min(this.lastMsgAt, Date.now() - SILENCE_MS + 2500);
          this.ping();
        }
      } else if (this.state.room?.phase === 'question') this.raw({ t: 'away' });
    });
  }

  subscribe(fn: (s: DuelState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  private set(patch: Partial<DuelState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  serverNow(): number {
    return Date.now() + this.clock.offset;
  }

  private connect(): void {
    if (this.closedByUs) return;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.set({ status: this.attempts === 0 ? 'connecting' : 'reconnecting' });
    let ws: WebSocket;
    try {
      const url = `${API_URL}/duel/ws?code=${encodeURIComponent(this.code)}`.replace(/^http/, 'ws');
      // Worker yalnız Odivon kökenine izin verir; RN de aynı kökeni yollar.
      ws = new (WebSocket as unknown as new (
        u: string,
        p?: string[],
        o?: { headers: Record<string, string> }
      ) => WebSocket)(url, undefined, {
        headers: { Origin: WEB_URL },
      });
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;
    ws.onopen = async () => {
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      if (!token) {
        this.set({
          error: {
            code: 'auth',
            message: 'Düelloya katılmak için giriş yapmalısın.',
          },
        });
        this.close();
        return;
      }
      this.lastMsgAt = Date.now();
      this.raw({ t: 'hello', token });
      // Geri sayımdan önce saat farkını iyi ölçmek için kısa ping serisi.
      this.ping();
      setTimeout(() => this.ping(), 250);
      setTimeout(() => this.ping(), 600);
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.tick(), 2000);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.lastMsgAt = Date.now();
      this.onMessage(String(ev.data));
    };
    ws.onclose = (ev) => {
      if (this.ws !== ws) return; // bekçinin bıraktığı eski bağlantı
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      this.ws = null;
      const final = this.closedByUs || ev.code === 4004 || ev.code === 4001 || this.state.room?.phase === 'closed';
      if (final) this.set({ status: 'closed' });
      else this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (this.closedByUs) return;
    this.set({ status: 'reconnecting' });
    this.attempts++;
    // Canlı oyunda uzun bekleme olmaz: 1, 2, 4, 5, 5… sn.
    const wait = Math.min(5000, 500 * 2 ** Math.min(this.attempts, 4));
    this.retryTimer = setTimeout(() => this.connect(), wait);
  }

  private onMessage(data: string): void {
    let msg: ServerMsg;
    try {
      msg = JSON.parse(data) as ServerMsg;
    } catch {
      return;
    }
    switch (msg.t) {
      case 'welcome':
        this.attempts = 0;
        this.set({ uid: msg.uid, error: null, status: 'open' });
        break;
      case 'state': {
        this.clock.rough(msg.now, Date.now());
        const p = this.state.pending;
        const settled = !!p && (!!msg.mine || msg.room.phase !== 'question' || msg.room.qIndex !== p.q);
        if (settled) this.clearPending();
        this.set({ room: msg.room, mine: msg.mine, ...(settled ? { pending: null } : {}) });
        break;
      }
      case 'pong':
        this.clock.add(msg.c, msg.s, Date.now());
        this.set({ rtt: this.clock.rtt });
        break;
      case 'react': {
        const id = ++this.reactionId;
        this.set({
          reactions: [...this.state.reactions.slice(-11), { id, uid: msg.uid, e: msg.e }],
        });
        setTimeout(
          () =>
            this.set({
              reactions: this.state.reactions.filter((x) => x.id !== id),
            }),
          2600
        );
        break;
      }
      case 'error':
        this.set({ error: { code: msg.code, message: msg.message } });
        break;
    }
  }

  /** Ping + bekçi: uzun sessizlik = ölü bağlantı (mobil ağ değişimi), yeniden bağlan. */
  private tick(): void {
    const ws = this.ws;
    if (ws && Date.now() - this.lastMsgAt > SILENCE_MS) {
      this.ws = null;
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      try {
        ws.close(4900);
      } catch {
        /* */
      }
      this.scheduleRetry();
      return;
    }
    this.ping();
  }

  private ping(): void {
    this.raw({ t: 'ping', c: Date.now(), rtt: this.clock.rtt });
  }

  private raw(msg: ClientMsg): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  send(msg: Exclude<ClientMsg, { t: 'hello' } | { t: 'ping' } | { t: 'answer' }>): void {
    this.set({ error: null });
    this.raw(msg);
  }

  get online(): boolean {
    return this.ws?.readyState === WebSocket.OPEN && this.state.status === 'open';
  }

  /**
   * Cevap gönderir. Onay (state.mine) gelene kadar ikinci dokunuş yok sayılır;
   * onay gelmezse (erken basış, kopukluk) kısa süre sonra yeniden denenebilir.
   */
  answer(q: number, choice: number): boolean {
    if (this.state.pending || this.state.mine) return false;
    if (!this.online) {
      this.set({
        error: { code: 'bad', message: 'Bağlantı yok, cevabın gönderilemedi. Yeniden bağlanınca tekrar dokun.' },
      });
      return false;
    }
    this.raw({ t: 'answer', q, choice });
    this.set({ error: null, pending: { q, choice } });
    this.clearPending();
    this.pendingTimer = setTimeout(() => {
      this.pendingTimer = null;
      if (!this.state.pending || this.state.mine) return;
      this.set({
        pending: null,
        error: { code: 'bad', message: 'Cevabın ulaşmadı, tekrar dokun.' },
      });
    }, ANSWER_TIMEOUT_MS);
    return true;
  }

  private clearPending(): void {
    if (this.pendingTimer) clearTimeout(this.pendingTimer);
    this.pendingTimer = null;
  }

  close(): void {
    this.closedByUs = true;
    this.appSub.remove();
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.clearPending();
    try {
      this.ws?.close(1000);
    } catch {
      /* */
    }
    this.ws = null;
    this.set({ status: 'closed' });
  }
}

/**
 * Ekran açıkken odaya bağlı kalır; ekran kapanınca bağlantıyı kapatır.
 * `serverNow` sunucu saatidir ve 10 Hz yenilenir. Render içinde
 * conn.serverNow() çağırmayın: React Compiler bu çağrıyı önbelleğe alır ve
 * geri sayım donar; saat burada, zamanlayıcı geri çağrısında okunur.
 */
export function useDuelRoom(code: string): {
  conn: DuelConnection | null;
  state: DuelState;
  serverNow: number;
} {
  const ref = useRef<DuelConnection | null>(null);
  const [state, setState] = useState<DuelState>(INITIAL);
  const [serverNow, setServerNow] = useState(() => Date.now());
  useEffect(() => {
    if (!code) return;
    const c = new DuelConnection(code);
    ref.current = c;
    const off = c.subscribe(setState);
    const tick = setInterval(() => setServerNow(c.serverNow()), 100);
    return () => {
      clearInterval(tick);
      off();
      c.close();
      ref.current = null;
    };
  }, [code]);
  return { conn: ref.current, state, serverNow };
}

// ---------------------------------------------------------------- arkadaşlar, davetler, geçmiş

function watch<T>(
  q: Parameters<typeof onSnapshot>[0],
  map: (id: string, d: Record<string, unknown>) => T,
  next: (l: T[]) => void
): () => void {
  return onSnapshot(
    q as never,
    (snap: { docs: { id: string; data: () => Record<string, unknown> }[] }) =>
      next(snap.docs.map((d) => map(d.id, d.data()))),
    () => next([])
  );
}

export function watchFriends(uid: string, next: (l: FriendEntry[]) => void) {
  return watch(
    collection(db, `users/${uid}/friends`),
    (id, d) => ({ ...(d as unknown as FriendEntry), uid: id }),
    (l) => next([...l].sort((a, b) => a.name.localeCompare(b.name, 'tr')))
  );
}

export function watchIncoming(uid: string, next: (l: FriendRequest[]) => void) {
  const q = query(collection(db, 'friendRequests'), where('to', '==', uid), where('status', '==', 'pending'));
  return watch(q, (id, d) => ({ ...(d as unknown as FriendRequest), id }), next);
}

export function watchOutgoing(uid: string, next: (l: FriendRequest[]) => void) {
  const q = query(collection(db, 'friendRequests'), where('from', '==', uid), where('status', '==', 'pending'));
  return watch(q, (id, d) => ({ ...(d as unknown as FriendRequest), id }), next);
}

export function watchInvites(uid: string, next: (l: DuelInvite[]) => void) {
  const q = query(collection(db, `users/${uid}/duelInvites`), where('expiresAt', '>', Date.now()));
  return watch(q, (id, d) => ({ ...(d as unknown as DuelInvite), id }), next);
}

export async function dismissInvite(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, `users/${uid}/duelInvites/${id}`)).catch(() => undefined);
}

export function watchHistory(uid: string, n: number, next: (l: DuelHistoryEntry[]) => void) {
  const q = query(collection(db, `users/${uid}/duelHistory`), orderBy('at', 'desc'), limit(n));
  return watch(q, (_id, d) => d as unknown as DuelHistoryEntry, next);
}

export async function duelStats(uids: string[]): Promise<DuelStats[]> {
  const out: DuelStats[] = [];
  const unique = [...new Set(uids)].slice(0, 120);
  for (let i = 0; i < unique.length; i += 30) {
    const part = unique.slice(i, i + 30);
    const snap = await getDocs(query(collection(db, 'duelStats'), where(documentId(), 'in', part))).catch(() => null);
    snap?.forEach((d) => out.push(d.data() as DuelStats));
  }
  return out;
}

export interface Classmate {
  uid: string;
  name: string;
  classId: string;
  className: string;
}

let classmatesCache: Promise<Classmate[]> | null = null;
export function classmates(): Promise<Classmate[]> {
  classmatesCache ??= callApi<{ classmates: Classmate[] }>('sinifArkadaslari', {})
    .then((r) => r.classmates ?? [])
    .catch(() => {
      classmatesCache = null;
      return [];
    });
  return classmatesCache;
}

export const myFriendCode = async () => (await callApi<{ code: string }>('arkadasKodum', {})).code;
export const addFriend = async (by: { code?: string; uid?: string }) =>
  (await callApi<{ status: 'sent' | 'friends' }>('arkadasEkle', by)).status;
export const respondFriend = (from: string, accept: boolean) => callApi<unknown>('arkadasYanit', { from, accept });
export const removeFriend = (uid: string, block = false) => callApi<unknown>('arkadasSil', { uid, block });

export interface LeagueRow {
  uid: string;
  name: string;
  weekWins: number;
  weekPoints: number;
  me: boolean;
  place: number;
}

/** Arkadaş ligi: bu haftanın galibiyetleri, sonra puan (web rankLeague ile aynı). */
export function rankLeague(stats: DuelStats[], myUid: string, week = istanbulWeek(Date.now())): LeagueRow[] {
  const rows = stats.map((s) => ({
    uid: s.uid,
    name: s.name,
    weekWins: s.week === week ? s.weekWins : 0,
    weekPoints: s.week === week ? s.weekPoints : 0,
    me: s.uid === myUid,
    place: 0,
  }));
  rows.sort((a, b) => b.weekWins - a.weekWins || b.weekPoints - a.weekPoints || a.name.localeCompare(b.name, 'tr'));
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    r.place = prev && prev.weekWins === r.weekWins && prev.weekPoints === r.weekPoints ? prev.place : i + 1;
  });
  return rows;
}
