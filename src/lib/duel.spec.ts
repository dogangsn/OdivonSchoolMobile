/**
 * Düello bağlantısı senkron testleri: sahte WebSocket ile iki oyunculu oda,
 * çift dokunma, onaylanmayan cevap, ölü bağlantı bekçisi ve saat farkı.
 */
jest.mock('@/lib/firebase', () => ({
  auth: { currentUser: { getIdToken: async () => 'tok' } },
  db: {},
}));
jest.mock('@/lib/config', () => ({ API_URL: 'https://x.test/api', WEB_URL: 'https://x.test' }));

import { ANSWER_TIMEOUT_MS, ClockSync, DuelConnection, SILENCE_MS } from './duel';

type Sent = { t: string; [k: string]: unknown };

class FakeSocket {
  static all: FakeSocket[] = [];
  static OPEN = 1;
  readyState = 0;
  sent: Sent[] = [];
  closedWith: number | null = null;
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
  close(code = 1000) {
    this.closedWith = code;
    this.readyState = 3;
  }
  // ---- test yardımcıları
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
  of(t: string) {
    return this.sent.filter((m) => m.t === t);
  }
}

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function room(phase: string, qIndex = 0, extra: Record<string, unknown> = {}) {
  return {
    code: 'K7M4PX',
    matchId: 'm1',
    phase,
    hostUid: 'a',
    config: { mode: 'kapis', secPerQ: 20, maxPlayers: 2 },
    players: [],
    total: 3,
    qIndex,
    showAt: 0,
    endsAt: 0,
    revealUntil: 0,
    question: null,
    reveal: null,
    ranking: null,
    forfeit: false,
    badges: null,
    message: null,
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

async function joined(): Promise<{ c: DuelConnection; ws: FakeSocket }> {
  const c = new DuelConnection('K7M4PX');
  const ws = FakeSocket.all.at(-1)!;
  ws.open();
  await flush();
  ws.push({ t: 'welcome', uid: 'a', now: Date.now() });
  ws.push({ t: 'state', room: room('question'), now: Date.now(), mine: null });
  return { c, ws };
}

describe('DuelConnection', () => {
  it('Odivon kökeniyle bağlanır, hello ve kısa ping serisi yollar', async () => {
    const { c, ws } = await joined();
    expect(ws.url).toBe('wss://x.test/api/duel/ws?code=K7M4PX');
    expect(ws.opts?.headers.Origin).toBe('https://x.test');
    expect(ws.of('hello')[0]).toEqual({ t: 'hello', token: 'tok' });
    jest.advanceTimersByTime(700);
    expect(ws.of('ping').length).toBe(3);
    expect(c.state.status).toBe('open');
    c.close();
  });

  it('çift dokunuşta tek cevap gider; onay gelince bekleyen temizlenir', async () => {
    const { c, ws } = await joined();
    expect(c.answer(0, 2)).toBe(true);
    expect(c.answer(0, 1)).toBe(false);
    expect(ws.of('answer')).toEqual([{ t: 'answer', q: 0, choice: 2 }]);
    expect(c.state.pending).toEqual({ q: 0, choice: 2 });
    ws.push({ t: 'state', room: room('question'), now: Date.now(), mine: { choice: 2, correct: true } });
    expect(c.state.pending).toBeNull();
    expect(c.state.mine).toEqual({ choice: 2, correct: true });
    jest.advanceTimersByTime(ANSWER_TIMEOUT_MS + 100);
    expect(c.state.error).toBeNull();
    c.close();
  });

  it('onaylanmayan cevap (erken basış/kopukluk) kısa süre sonra yeniden denenebilir', async () => {
    const { c, ws } = await joined();
    c.answer(0, 1);
    jest.advanceTimersByTime(ANSWER_TIMEOUT_MS + 10);
    expect(c.state.pending).toBeNull();
    expect(c.state.error?.message).toMatch(/tekrar dokun/);
    expect(c.answer(0, 1)).toBe(true);
    expect(ws.of('answer').length).toBe(2);
    c.close();
  });

  it('soru değişince bekleyen cevap düşer', async () => {
    const { c, ws } = await joined();
    c.answer(0, 1);
    ws.push({ t: 'state', room: room('reveal'), now: Date.now(), mine: null });
    expect(c.state.pending).toBeNull();
    c.close();
  });

  it('bağlantı yokken cevap gönderilmez, kullanıcıya söylenir', async () => {
    const { c, ws } = await joined();
    ws.drop();
    expect(c.state.status).toBe('reconnecting');
    expect(c.answer(0, 1)).toBe(false);
    expect(c.state.error?.message).toMatch(/Bağlantı yok/);
    c.close();
  });

  it('sessizce ölen bağlantıyı bekçi yakalar ve yeniden bağlanır', async () => {
    const { c, ws } = await joined();
    // Hiç pong gelmiyor: ağ değişti, soket açık görünüyor ama ölü.
    jest.advanceTimersByTime(SILENCE_MS + 2100);
    expect(ws.closedWith).toBe(4900);
    expect(c.state.status).toBe('reconnecting');
    jest.advanceTimersByTime(1100);
    const ws2 = FakeSocket.all.at(-1)!;
    expect(ws2).not.toBe(ws);
    ws2.open();
    await flush();
    expect(ws2.of('hello').length).toBe(1);
    ws2.push({ t: 'welcome', uid: 'a', now: Date.now() });
    expect(c.state.status).toBe('open');
    // Eski soketin geç gelen kapanışı yeni bağlantıyı bozmaz.
    ws.drop();
    expect(c.state.status).toBe('open');
    c.close();
  });

  it('pong geldikçe bekçi bağlantıyı kesmez', async () => {
    const { c, ws } = await joined();
    for (let i = 0; i < 10; i++) {
      jest.advanceTimersByTime(2000);
      ws.push({ t: 'pong', c: Date.now() - 40, s: Date.now() });
    }
    expect(ws.closedWith).toBeNull();
    expect(FakeSocket.all.length).toBe(1);
    c.close();
  });

  it('oda bulunamadı (4004) kalıcıdır, yeniden denenmez', async () => {
    const { c, ws } = await joined();
    ws.drop(4004);
    expect(c.state.status).toBe('closed');
    jest.advanceTimersByTime(20_000);
    expect(FakeSocket.all.length).toBe(1);
    c.close();
  });

  it('kopmada bekleme en çok 5 sn', async () => {
    const { c, ws } = await joined();
    ws.drop();
    for (let i = 0; i < 6; i++) {
      jest.advanceTimersByTime(5000);
      FakeSocket.all.at(-1)!.drop();
    }
    expect(FakeSocket.all.length).toBe(7);
    c.close();
  });
});

describe('ClockSync', () => {
  it('en düşük gecikmeli örneği kullanır', () => {
    const k = new ClockSync();
    expect(k.offset).toBe(0);
    k.rough(10_500, 10_000);
    expect(k.offset).toBe(500);
    k.add(1000, 1600, 1400); // rtt 400, offset 400
    k.add(2000, 2350, 2100); // rtt 100, offset 300
    k.add(3000, 3900, 3600); // rtt 600, offset 600
    expect(k.offset).toBe(300);
    expect(k.rtt).toBe(600);
  });
});
