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
} from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { API_URL, WEB_URL } from "@/lib/config";
import { auth, db } from "@/lib/firebase";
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
} from "@/shared/models/duel-live";

// ---------------------------------------------------------------- callable

/** Worker callable'ı (Firebase callable protokolü: {data} → {result} | {error}). */
export async function callApi<O>(name: string, data: unknown): Promise<O> {
  const user = auth.currentUser;
  if (!user) throw new Error("Önce giriş yapmalısın.");
  const token = await user.getIdToken();
  const res = await fetch(`${API_URL}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ data }),
  });
  const json = (await res.json().catch(() => null)) as {
    result?: O;
    error?: { message?: string };
  } | null;
  if (!res.ok || json?.error)
    throw new Error(
      json?.error?.message || "Bir sorun oldu, biraz sonra tekrar dene.",
    );
  return json?.result as O;
}

export function duelErrorText(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? "";
  if (
    msg &&
    !/^(internal|INTERNAL)$/.test(msg) &&
    !msg.startsWith("Firebase") &&
    !msg.includes("Network request failed")
  )
    return msg;
  return "Bir sorun oldu. İnternet bağlantını kontrol edip tekrar dene.";
}

export const createDuel = (config: DuelRoomConfig) =>
  callApi<{ code: string; count: number }>("duelCreate", config);
export const inviteToDuel = (code: string, to: string) =>
  callApi<{ ok: true }>("duelInvite", { code, to });
export const duelShareUrl = (code: string) => `${WEB_URL}/duello/${code}`;

// ---------------------------------------------------------------- canlı bağlantı

export type LinkStatus = "connecting" | "open" | "reconnecting" | "closed";

/** Saat farkı: en düşük gecikmeli örnek en güvenilir olanıdır. */
export class ClockSync {
  private samples: { rtt: number; offset: number }[] = [];
  add(sent: number, serverAt: number, got: number): void {
    const rtt = Math.max(0, got - sent);
    this.samples.push({ rtt, offset: serverAt - (sent + rtt / 2) });
    if (this.samples.length > 10) this.samples.shift();
  }
  get offset(): number {
    return this.samples.length
      ? [...this.samples].sort((a, b) => a.rtt - b.rtt)[0].offset
      : 0;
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
}

const INITIAL: DuelState = {
  status: "connecting",
  room: null,
  mine: null,
  uid: null,
  error: null,
  rtt: 0,
  reactions: [],
};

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
  private appSub: { remove: () => void };

  constructor(readonly code: string) {
    this.connect();
    this.appSub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        if (!this.ws && !this.closedByUs && this.state.status !== "closed")
          this.connect();
      } else if (this.state.room?.phase === "question") this.raw({ t: "away" });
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
    this.set({ status: this.attempts === 0 ? "connecting" : "reconnecting" });
    let ws: WebSocket;
    try {
      const url =
        `${API_URL}/duel/ws?code=${encodeURIComponent(this.code)}`.replace(
          /^http/,
          "ws",
        );
      // Worker yalnız Odivon kökenine izin verir; RN de aynı kökeni yollar.
      ws = new (WebSocket as unknown as new (
        u: string,
        p?: string[],
        o?: { headers: Record<string, string> },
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
            code: "auth",
            message: "Düelloya katılmak için giriş yapmalısın.",
          },
        });
        this.close();
        return;
      }
      this.raw({ t: "hello", token });
      this.ping();
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.ping(), 2000);
    };
    ws.onmessage = (ev) => this.onMessage(String(ev.data));
    ws.onclose = (ev) => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      if (this.ws === ws) this.ws = null;
      const final =
        this.closedByUs ||
        ev.code === 4004 ||
        ev.code === 4001 ||
        this.state.room?.phase === "closed";
      if (final) this.set({ status: "closed" });
      else this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (this.closedByUs) return;
    this.set({ status: "reconnecting" });
    this.attempts++;
    const wait = Math.min(15_000, 500 * 2 ** Math.min(this.attempts, 5));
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
      case "welcome":
        this.attempts = 0;
        this.set({ uid: msg.uid, error: null, status: "open" });
        break;
      case "state":
        this.set({ room: msg.room, mine: msg.mine });
        break;
      case "pong":
        this.clock.add(msg.c, msg.s, Date.now());
        this.set({ rtt: this.clock.rtt });
        break;
      case "react": {
        const id = ++this.reactionId;
        this.set({
          reactions: [
            ...this.state.reactions.slice(-11),
            { id, uid: msg.uid, e: msg.e },
          ],
        });
        setTimeout(
          () =>
            this.set({
              reactions: this.state.reactions.filter((x) => x.id !== id),
            }),
          2600,
        );
        break;
      }
      case "error":
        this.set({ error: { code: msg.code, message: msg.message } });
        break;
    }
  }

  private ping(): void {
    this.raw({ t: "ping", c: Date.now(), rtt: this.clock.rtt });
  }

  private raw(msg: ClientMsg): void {
    if (this.ws?.readyState === WebSocket.OPEN)
      this.ws.send(JSON.stringify(msg));
  }

  send(msg: Exclude<ClientMsg, { t: "hello" } | { t: "ping" }>): void {
    this.set({ error: null });
    this.raw(msg);
  }

  close(): void {
    this.closedByUs = true;
    this.appSub.remove();
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    try {
      this.ws?.close(1000);
    } catch {
      /* */
    }
    this.ws = null;
    this.set({ status: "closed" });
  }
}

/** Ekran açıkken odaya bağlı kalır; ekran kapanınca bağlantıyı kapatır. */
export function useDuelRoom(code: string): {
  conn: DuelConnection | null;
  state: DuelState;
} {
  const ref = useRef<DuelConnection | null>(null);
  const [state, setState] = useState<DuelState>(INITIAL);
  useEffect(() => {
    if (!code) return;
    const c = new DuelConnection(code);
    ref.current = c;
    const off = c.subscribe(setState);
    return () => {
      off();
      c.close();
      ref.current = null;
    };
  }, [code]);
  return { conn: ref.current, state };
}

// ---------------------------------------------------------------- arkadaşlar, davetler, geçmiş

function watch<T>(
  q: Parameters<typeof onSnapshot>[0],
  map: (id: string, d: Record<string, unknown>) => T,
  next: (l: T[]) => void,
): () => void {
  return onSnapshot(
    q as never,
    (snap: { docs: { id: string; data: () => Record<string, unknown> }[] }) =>
      next(snap.docs.map((d) => map(d.id, d.data()))),
    () => next([]),
  );
}

export function watchFriends(uid: string, next: (l: FriendEntry[]) => void) {
  return watch(
    collection(db, `users/${uid}/friends`),
    (id, d) => ({ ...(d as unknown as FriendEntry), uid: id }),
    (l) => next([...l].sort((a, b) => a.name.localeCompare(b.name, "tr"))),
  );
}

export function watchIncoming(uid: string, next: (l: FriendRequest[]) => void) {
  const q = query(
    collection(db, "friendRequests"),
    where("to", "==", uid),
    where("status", "==", "pending"),
  );
  return watch(
    q,
    (id, d) => ({ ...(d as unknown as FriendRequest), id }),
    next,
  );
}

export function watchOutgoing(uid: string, next: (l: FriendRequest[]) => void) {
  const q = query(
    collection(db, "friendRequests"),
    where("from", "==", uid),
    where("status", "==", "pending"),
  );
  return watch(
    q,
    (id, d) => ({ ...(d as unknown as FriendRequest), id }),
    next,
  );
}

export function watchInvites(uid: string, next: (l: DuelInvite[]) => void) {
  const q = query(
    collection(db, `users/${uid}/duelInvites`),
    where("expiresAt", ">", Date.now()),
  );
  return watch(q, (id, d) => ({ ...(d as unknown as DuelInvite), id }), next);
}

export async function dismissInvite(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, `users/${uid}/duelInvites/${id}`)).catch(
    () => undefined,
  );
}

export function watchHistory(
  uid: string,
  n: number,
  next: (l: DuelHistoryEntry[]) => void,
) {
  const q = query(
    collection(db, `users/${uid}/duelHistory`),
    orderBy("at", "desc"),
    limit(n),
  );
  return watch(q, (_id, d) => d as unknown as DuelHistoryEntry, next);
}

export async function duelStats(uids: string[]): Promise<DuelStats[]> {
  const out: DuelStats[] = [];
  const unique = [...new Set(uids)].slice(0, 120);
  for (let i = 0; i < unique.length; i += 30) {
    const part = unique.slice(i, i + 30);
    const snap = await getDocs(
      query(collection(db, "duelStats"), where(documentId(), "in", part)),
    ).catch(() => null);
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
  classmatesCache ??= callApi<{ classmates: Classmate[] }>(
    "sinifArkadaslari",
    {},
  )
    .then((r) => r.classmates ?? [])
    .catch(() => {
      classmatesCache = null;
      return [];
    });
  return classmatesCache;
}

export const myFriendCode = async () =>
  (await callApi<{ code: string }>("arkadasKodum", {})).code;
export const addFriend = async (by: { code?: string; uid?: string }) =>
  (await callApi<{ status: "sent" | "friends" }>("arkadasEkle", by)).status;
export const respondFriend = (from: string, accept: boolean) =>
  callApi<unknown>("arkadasYanit", { from, accept });
export const removeFriend = (uid: string, block = false) =>
  callApi<unknown>("arkadasSil", { uid, block });

export interface LeagueRow {
  uid: string;
  name: string;
  weekWins: number;
  weekPoints: number;
  me: boolean;
  place: number;
}

/** Arkadaş ligi: bu haftanın galibiyetleri, sonra puan (web rankLeague ile aynı). */
export function rankLeague(
  stats: DuelStats[],
  myUid: string,
  week = istanbulWeek(Date.now()),
): LeagueRow[] {
  const rows = stats.map((s) => ({
    uid: s.uid,
    name: s.name,
    weekWins: s.week === week ? s.weekWins : 0,
    weekPoints: s.week === week ? s.weekPoints : 0,
    me: s.uid === myUid,
    place: 0,
  }));
  rows.sort(
    (a, b) =>
      b.weekWins - a.weekWins ||
      b.weekPoints - a.weekPoints ||
      a.name.localeCompare(b.name, "tr"),
  );
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    r.place =
      prev && prev.weekWins === r.weekWins && prev.weekPoints === r.weekPoints
        ? prev.place
        : i + 1;
  });
  return rows;
}
