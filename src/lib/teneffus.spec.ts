/**
 * Teneffüs bağlantısı testleri: sahte WebSocket ile kimlik, durum, hamle,
 * kopma sonrası yeniden bağlanma, kalıcı hatalar ve hızlı eşleşme.
 */
jest.mock('@/lib/firebase', () => ({
  auth: { currentUser: { getIdToken: async () => 'tok', displayName: 'Ada' } },
  db: {},
}));
jest.mock('@/lib/config', () => ({ API_URL: 'https://x.test/api', WEB_URL: 'https://x.test' }));

import { nativeRouteFor } from './menu';
import { gradeBandFor, secondsLeft, splitStroke, TeneffusLobbyConnection, TeneffusRoomConnection } from './teneffus';

type Sent = { type: string; [k: string]: unknown };

class FakeSocket {
  static all: FakeSocket[] = [];
  static OPEN = 1;
  readyState = 0;
  sent: Sent[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onclose: ((ev: { code: number }) => void) | null = null;
  constructor(
    readonly url: string,
    _p?: unknown,
    readonly opts?: { headers: Record<string, string> }
  ) {
    FakeSocket.all.push(this);
  }
  send(m: string) {
    this.sent.push(JSON.parse(m));
  }
  close() {
    this.readyState = 3;
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  push(m: unknown) {
    this.onmessage?.({ data: JSON.stringify(m) });
  }
  drop(code = 1006) {
    this.readyState = 3;
    this.onclose?.({ code });
  }
  of(type: string) {
    return this.sent.filter((m) => m.type === type);
  }
}

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const last = () => FakeSocket.all[FakeSocket.all.length - 1];

function snapshot(phase = 'lobby', extra: Record<string, unknown> = {}) {
  return {
    code: 'K7M4PX',
    gameId: 'xox',
    phase,
    hostUid: 'a',
    config: { gameId: 'xox', gradeBand: 'genel', maxPlayers: 2, classroomMode: false, hostPlays: true, vsBot: false },
    players: [],
    gameView: null,
    result: null,
    rematchVotes: [],
    serverNow: Date.now(),
    deadlineAt: null,
    ...extra,
  };
}

const realWS = globalThis.WebSocket;
beforeAll(() => {
  (globalThis as any).WebSocket = FakeSocket;
});
afterAll(() => {
  (globalThis as any).WebSocket = realWS;
});
beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.all = [];
});
afterEach(() => {
  jest.useRealTimers();
});

describe('TeneffusRoomConnection', () => {
  it('web ile aynı adrese bağlanır, token ile kimlik gönderir ve durumu alır', async () => {
    const c = new TeneffusRoomConnection('K7M4PX');
    const ws = last();
    expect(ws.url).toBe('wss://x.test/api/teneffus/ws?code=K7M4PX');
    expect(ws.opts?.headers.Origin).toBe('https://x.test');
    ws.open();
    await flush();
    expect(ws.of('auth')[0]).toEqual({ type: 'auth', token: 'tok', name: 'Ada' });

    ws.push({ type: 'welcome', uid: 'a', isGuest: false, isHost: true, isBoard: false, serverNow: Date.now() });
    ws.push({ type: 'state', room: snapshot('playing') });
    expect(c.state.status).toBe('open');
    expect(c.state.isHost).toBe(true);
    expect(c.state.room?.phase).toBe('playing');

    expect(c.action({ kind: 'place', cell: 4 })).toBe(true);
    expect(ws.of('action')[0]).toEqual({ type: 'action', payload: { kind: 'place', cell: 4 } });
    c.close();
  });

  it('bağlantı koparsa yeniden bağlanır ve tekrar kimlik gönderir', async () => {
    const c = new TeneffusRoomConnection('K7M4PX');
    const first = last();
    first.open();
    await flush();
    first.push({ type: 'welcome', uid: 'a', isGuest: false, isHost: false, isBoard: false, serverNow: Date.now() });
    first.drop();
    expect(c.state.status).toBe('reconnecting');
    jest.advanceTimersByTime(1000);
    const second = last();
    expect(second).not.toBe(first);
    second.open();
    await flush();
    expect(second.of('auth')).toHaveLength(1);
    c.close();
  });

  it('oda bulunamayınca yeniden denemez', async () => {
    const c = new TeneffusRoomConnection('ZZZZZZ');
    const ws = last();
    ws.open();
    await flush();
    ws.push({ type: 'error', code: 'room_not_found', message: 'Oda bulunamadı veya kapandı.' });
    ws.drop(1000);
    jest.advanceTimersByTime(10_000);
    expect(FakeSocket.all).toHaveLength(1);
    expect(c.state.status).toBe('closed');
    expect(c.state.error?.message).toContain('bulunamadı');
  });

  it('odadan çıkarken sunucuya haber verir', async () => {
    const c = new TeneffusRoomConnection('K7M4PX');
    const ws = last();
    ws.open();
    await flush();
    c.leave();
    expect(ws.of('leave')).toHaveLength(1);
    expect(c.state.status).toBe('closed');
  });

  it('tepkiler kısa süre sonra kaybolur', async () => {
    const c = new TeneffusRoomConnection('K7M4PX');
    const ws = last();
    ws.open();
    await flush();
    ws.push({ type: 'react', uid: 'b', idx: 2 });
    expect(c.state.reactions).toHaveLength(1);
    jest.advanceTimersByTime(3000);
    expect(c.state.reactions).toHaveLength(0);
    c.close();
  });
});

describe('TeneffusLobbyConnection', () => {
  it('kuyruğu sunucu karşılamasından (welcome) sonra gönderir ve eşleşmeyi bildirir', async () => {
    const l = new TeneffusLobbyConnection();
    l.joinQueue('sos', 'ortaokul');
    const ws = last();
    expect(ws.url).toBe('wss://x.test/api/teneffus/lobby');
    ws.open();
    await flush();
    expect(ws.of('auth').length).toBe(1);
    expect(ws.of('queue_join').length).toBe(0);
    ws.push({ type: 'welcome', uid: 'a', isGuest: false, stats: { online: 1 } });
    expect(ws.of('queue_join')[0]).toEqual({ type: 'queue_join', gameId: 'sos', gradeBand: 'ortaokul' });
    ws.push({ type: 'match_found', code: 'ABC234', gameId: 'sos' });
    expect(l.state.match).toEqual({ code: 'ABC234', gameId: 'sos' });
    expect(l.state.queuedGame).toBeNull();
    l.close();
  });
});

describe('yardımcılar', () => {
  it('kademe sınıftan çıkar', () => {
    expect(gradeBandFor(3)).toBe('ilkokul');
    expect(gradeBandFor(7)).toBe('ortaokul');
    expect(gradeBandFor(11)).toBe('lise');
    expect(gradeBandFor(null)).toBe('genel');
  });

  it('kalan süre saniye olarak yukarı yuvarlanır', () => {
    expect(secondsLeft(10_500, 9_000)).toBe(2);
    expect(secondsLeft(5_000, 9_000)).toBe(0);
    expect(secondsLeft(null, 9_000)).toBeNull();
  });

  it('uzun çizgi sunucunun 120 nokta sınırına göre bağlı parçalara bölünür', () => {
    const points = Array.from({ length: 300 }, (_, i) => [i / 300, 0.5] as [number, number]);
    const parts = splitStroke({ color: '#000', width: 5, points });
    expect(parts.every((p) => p.points.length <= 120)).toBe(true);
    expect(parts[1].points[0]).toEqual(parts[0].points[119]);
    expect(parts[parts.length - 1].points.at(-1)).toEqual(points.at(-1));
    expect(splitStroke({ color: '#000', width: 5, points: [[0.1, 0.1]] })).toHaveLength(1);
  });

  it('web davet bağlantısı uygulamadaki odaya açılır', () => {
    expect(nativeRouteFor('/teneffus/oda/k7m4px')).toBe('/teneffus/oda/K7M4PX');
    expect(nativeRouteFor('/teneffus')).toBe('/teneffus');
  });
});
