// OTOMATIK KOPYA: OdivonSchool/src/app/core/answer-cards.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Kartla anlık cevap (Plickers tarzı). Her öğrencinin basılı kartında 7x7'lik
 * bir desen var: dış çerçeve hep siyah, içteki 5x5 hücre kartın numarasını
 * taşır. Öğrenci kartı istediği harf üste gelecek şekilde tutar; öğretmen
 * telefon kamerasıyla sınıfı tarar, numara ve yön okunur.
 */
import { Gray, Pt, homography, project } from './omr';

export const CARD_MAX = 60;
export const CARD_SIDES = ['A', 'B', 'C', 'D'] as const; // printed at top, right, bottom, left
export type CardAnswer = (typeof CARD_SIDES)[number];
const N = 5; // inner bits per side
const GRID = N + 2;
const MIN_DIST = 7;

/** 25-bit code as a row-major bit array (1 = black). */
export type Code = number[];

const bitsOf = (v: number): Code => Array.from({ length: N * N }, (_, i) => (v >>> i) & 1);
/** Clockwise quarter turn of a 5x5 code. */
export function rotate(c: Code): Code {
  const out = new Array(N * N);
  for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) out[k * N + (N - 1 - r)] = c[r * N + k];
  return out;
}
const dist = (a: Code, b: Code) => a.reduce((s, v, i) => s + (v !== b[i] ? 1 : 0), 0);

let book: Code[] | null = null;

/**
 * Card codes 1..CARD_MAX, fixed forever (seeded search): every rotation of
 * every code is at least MIN_DIST bits from every other, so a card is never
 * read as another card or another answer, and 2-3 misread cells are fixed.
 */
export function codebook(): Code[] {
  if (book) return book;
  let seed = 20261202;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed;
  };
  const used: Code[] = [bitsOf(0), bitsOf(0x1ffffff)];
  const out: Code[] = [];
  while (out.length < CARD_MAX) {
    const c = bitsOf(rnd() >>> 7);
    const ones = c.reduce((s, v) => s + v, 0);
    if (ones < 9 || ones > 16) continue; // keep cards visibly patterned
    const rots = [c, rotate(c), rotate(rotate(c)), rotate(rotate(rotate(c)))];
    if (dist(rots[0], rots[1]) < MIN_DIST || dist(rots[0], rots[2]) < MIN_DIST) continue;
    if (rots.some((r) => used.some((u) => dist(r, u) < MIN_DIST))) continue;
    used.push(...rots);
    out.push(c);
  }
  return (book = out);
}

/** Full 7x7 pattern for printing: border black, inner bits from the code. */
export function cardPattern(n: number): number[][] {
  const c = codebook()[n - 1];
  return Array.from({ length: GRID }, (_, r) =>
    Array.from({ length: GRID }, (_, k) =>
      r === 0 || k === 0 || r === GRID - 1 || k === GRID - 1 ? 1 : c[(r - 1) * N + (k - 1)]
    )
  );
}

/** Reads 25 bits (grid as seen, top row first) → card number and answer. */
export function decode(bits: Code): { card: number; answer: CardAnswer; errors: number } | null {
  let best: { card: number; turns: number; d: number } | null = null;
  let second = Infinity;
  codebook().forEach((c, i) => {
    let r = c;
    for (let t = 0; t < 4; t++) {
      const d = dist(bits, r);
      if (!best || d < best.d) {
        if (best) second = Math.min(second, best.d);
        best = { card: i + 1, turns: t, d };
      } else second = Math.min(second, d);
      r = rotate(r);
    }
  });
  const b = best as { card: number; turns: number; d: number } | null;
  if (!b || b.d > 2 || second - b.d < 3) return null;
  // Card turned `turns` quarter-turns clockwise: the side now on top was on the left before each turn.
  return { card: b.card, answer: CARD_SIDES[(4 - b.turns) % 4], errors: b.d };
}

// ---------------------------------------------------------------- detection

/** Dark mask with a local mean threshold (copes with uneven classroom light). */
export function adaptiveMask(g: Gray, win = 0, c = 12): Uint8Array {
  const { w, h, data } = g;
  const r = win || Math.max(8, Math.round(Math.min(w, h) / 24));
  const ii = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += data[y * w + x];
      ii[(y + 1) * (w + 1) + x + 1] = ii[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const sum = ii[y1 * (w + 1) + x1] - ii[y0 * (w + 1) + x1] - ii[y1 * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
      const mean = sum / ((x1 - x0) * (y1 - y0));
      out[y * w + x] = data[y * w + x] < mean - c ? 1 : 0;
    }
  }
  return out;
}

interface Blob {
  n: number;
  minX: number; maxX: number; minY: number; maxY: number;
  sx: number; sy: number;
  pts: number[]; // sampled pixel indices for corner search
}

/** 4-connected components of the mask (two-pass union–find). */
function blobs(mask: Uint8Array, w: number, h: number, minArea: number): Blob[] {
  const label = new Int32Array(w * h).fill(-1);
  const parent: number[] = [];
  const find = (a: number): number => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      const up = y ? label[i - w] : -1;
      const left = x ? label[i - 1] : -1;
      if (up < 0 && left < 0) {
        label[i] = parent.length;
        parent.push(parent.length);
      } else if (up >= 0 && left >= 0) {
        const a = find(up), b = find(left);
        label[i] = Math.min(a, b);
        if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
      } else label[i] = up >= 0 ? up : left;
    }
  }
  const map = new Map<number, Blob>();
  for (let i = 0; i < label.length; i++) {
    if (label[i] < 0) continue;
    const r = find(label[i]);
    const x = i % w, y = (i / w) | 0;
    let b = map.get(r);
    if (!b) map.set(r, (b = { n: 0, minX: x, maxX: x, minY: y, maxY: y, sx: 0, sy: 0, pts: [] }));
    b.n++;
    b.sx += x;
    b.sy += y;
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    b.pts.push(i);
  }
  return [...map.values()].filter((b) => b.n >= minArea);
}

/** Four corners of a roughly square blob, clockwise starting top-left. */
function corners(b: Blob, w: number): Pt[] {
  const cx = b.sx / b.n, cy = b.sy / b.n;
  const P = (i: number): Pt => ({ x: i % w, y: (i / w) | 0 });
  const far = (from: Pt) => {
    let best = b.pts[0], bd = -1;
    for (const i of b.pts) {
      const x = i % w, y = (i / w) | 0;
      const d = (x - from.x) ** 2 + (y - from.y) ** 2;
      if (d > bd) (bd = d), (best = i);
    }
    return P(best);
  };
  const c1 = far({ x: cx, y: cy });
  const c3 = far(c1);
  // farthest from the c1–c3 diagonal on each side
  let p2 = c1, p4 = c1, d2 = 0, d4 = 0;
  const dx = c3.x - c1.x, dy = c3.y - c1.y;
  for (const i of b.pts) {
    const x = i % w, y = (i / w) | 0;
    const s = dx * (y - c1.y) - dy * (x - c1.x);
    if (s > d2) (d2 = s), (p2 = { x, y });
    if (-s > d4) (d4 = -s), (p4 = { x, y });
  }
  const quad = [c1, p2, c3, p4];
  quad.sort((a, b2) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b2.y - cy, b2.x - cx)); // clockwise (y down)
  // start at the corner pointing most to the top-left (angle nearest −135°)
  let start = 0, bestA = Infinity;
  quad.forEach((p, i) => {
    let a = Math.atan2(p.y - cy, p.x - cx) + (3 * Math.PI) / 4;
    a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (a < bestA) (bestA = a), (start = i);
  });
  return [...quad.slice(start), ...quad.slice(0, start)];
}

export interface CardRead {
  card: number;
  answer: CardAnswer;
  center: Pt;
  corners: Pt[];
}

/** Finds every answer card in a grayscale frame. */
export function detectCards(g: Gray): CardRead[] {
  const { w, h } = g;
  const mask = adaptiveMask(g);
  const minSide = Math.max(14, Math.round(Math.min(w, h) / 60));
  const found = new Map<number, CardRead>();
  for (const b of blobs(mask, w, h, minSide * 3)) {
    const bw = b.maxX - b.minX + 1, bh = b.maxY - b.minY + 1;
    if (bw < minSide || bh < minSide || bw > bh * 2.2 || bh > bw * 2.2) continue;
    if (b.n > bw * bh * 0.95) continue; // a solid black patch, not a card
    const q = corners(b, w);
    const side = (a: Pt, c: Pt) => Math.hypot(a.x - c.x, a.y - c.y);
    const sides = [side(q[0], q[1]), side(q[1], q[2]), side(q[2], q[3]), side(q[3], q[0])];
    if (Math.min(...sides) < minSide * 0.8 || Math.max(...sides) > Math.min(...sides) * 2.2) continue;
    const H = homography(
      [{ x: 0, y: 0 }, { x: GRID, y: 0 }, { x: GRID, y: GRID }, { x: 0, y: GRID }],
      q
    );
    const cell = (r: number, k: number) => {
      // average a 3x3 sample around the cell centre
      let s = 0, n = 0;
      for (const dy of [-0.2, 0, 0.2])
        for (const dx of [-0.2, 0, 0.2]) {
          const p = project(H, { x: k + 0.5 + dx, y: r + 0.5 + dy });
          const x = Math.round(p.x), y = Math.round(p.y);
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          s += mask[y * w + x];
          n++;
        }
      return n ? s / n : 0;
    };
    let borderMiss = 0;
    for (let i = 0; i < GRID; i++) {
      for (const [r, k] of [[0, i], [GRID - 1, i], [i, 0], [i, GRID - 1]]) if (cell(r, k) < 0.5) borderMiss++;
    }
    if (borderMiss > 3) continue;
    const bits: Code = [];
    for (let r = 1; r <= N; r++) for (let k = 1; k <= N; k++) bits.push(cell(r, k) >= 0.5 ? 1 : 0);
    const d = decode(bits);
    if (!d) continue;
    const center = project(H, { x: GRID / 2, y: GRID / 2 });
    if (!found.has(d.card)) found.set(d.card, { card: d.card, answer: d.answer, center, corners: q });
  }
  return [...found.values()].sort((a, b) => a.card - b.card);
}

// ---------------------------------------------------------------- rounds

/** Card number per student: keeps old numbers, gives newcomers the lowest free ones. */
export function assignCards(current: Record<string, number>, uids: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const taken = new Set<number>();
  for (const u of uids) {
    const n = current[u];
    if (n >= 1 && n <= CARD_MAX && !taken.has(n)) {
      out[u] = n;
      taken.add(n);
    }
  }
  let next = 1;
  for (const u of uids) {
    if (out[u]) continue;
    while (taken.has(next)) next++;
    if (next > CARD_MAX) break;
    out[u] = next;
    taken.add(next);
  }
  return out;
}

export function tally(answers: Record<string, CardAnswer>): Record<CardAnswer, number> {
  const t = { A: 0, B: 0, C: 0, D: 0 } as Record<CardAnswer, number>;
  for (const a of Object.values(answers)) if (a in t) t[a]++;
  return t;
}

/** Rounds as a Turkish-Excel CSV: one row per student, one column per question. */
export function roundsCsv(
  members: { uid: string; displayName: string }[],
  rounds: { question: string; correct: string; answers: Record<string, string>; createdAt: number }[]
): string {
  const cell = (v: string | number) => {
    let t = String(v);
    if (/^[=+\-@]/.test(t)) t = `'${t}`;
    return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const list = [...rounds].sort((a, b) => a.createdAt - b.createdAt);
  const head = ['Öğrenci', ...list.map((r, i) => `${i + 1}. ${r.question || 'Soru'}${r.correct ? ` (${r.correct})` : ''}`), 'Doğru'];
  const rows = members.map((m) => {
    let ok = 0;
    const cols = list.map((r) => {
      const a = r.answers[m.uid] ?? '';
      if (a && a === r.correct) ok++;
      return a;
    });
    return [m.displayName, ...cols, list.some((r) => r.correct) ? ok : ''];
  });
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
}
