// OTOMATIK KOPYA: OdivonSchool/src/app/core/omr.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Optik form: one A4 layout used both for printing (SVG in mm) and for reading a
 * phone photo of it. Reading = grayscale → Otsu threshold → the four black corner
 * squares → perspective (homography) → darkness inside each bubble.
 */

export const PAGE_W = 210;
export const PAGE_H = 297;
export const MARK = 10; // corner square side, mm
export const BUBBLE_R = 2.4; // mm
export const OMR_MAX_QUESTIONS = 40;
export const OMR_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export interface Pt {
  x: number;
  y: number;
}

/** Centres of the corner squares: TL, TR, BL, BR. */
export const MARKERS: Pt[] = [
  { x: 8 + MARK / 2, y: 8 + MARK / 2 },
  { x: PAGE_W - 8 - MARK / 2, y: 8 + MARK / 2 },
  { x: 8 + MARK / 2, y: PAGE_H - 8 - MARK / 2 },
  { x: PAGE_W - 8 - MARK / 2, y: PAGE_H - 8 - MARK / 2 },
];

export interface FormLayout {
  questions: number;
  options: number;
  /** [tens column, ones column][digit 0-9] */
  studentNo: Pt[][];
  group: Pt[]; // A, B
  answers: Pt[][]; // [question][option]
  /** Where the question number is printed (left of its row). */
  labels: Pt[];
}

export function formLayout(questions: number, options: number): FormLayout {
  const q = Math.max(1, Math.min(OMR_MAX_QUESTIONS, Math.round(questions)));
  const o = Math.max(2, Math.min(5, Math.round(options)));
  const studentNo = [24, 32].map((x) => Array.from({ length: 10 }, (_, d) => ({ x, y: 66 + d * 7 })));
  const group = [
    { x: 24, y: 152 },
    { x: 32, y: 152 },
  ];
  const answers: Pt[][] = [];
  const labels: Pt[] = [];
  for (let i = 0; i < q; i++) {
    const col = i < 20 ? 0 : 1;
    const row = i % 20;
    const x0 = col === 0 ? 62 : 136;
    const y = 66 + row * 10.5;
    labels.push({ x: x0, y });
    answers.push(Array.from({ length: o }, (_, k) => ({ x: x0 + 11 + k * 9, y })));
  }
  return { questions: q, options: o, studentNo, group, answers, labels };
}

// ------------------------------------------------------------------ image

export interface Gray {
  w: number;
  h: number;
  data: Uint8Array;
}

export function toGray(rgba: Uint8ClampedArray | Uint8Array, w: number, h: number): Gray {
  const data = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) data[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  return { w, h, data };
}

/** Otsu's threshold: pixels at or below it count as ink. */
export function otsu(g: Gray): number {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < g.data.length; i++) hist[g.data[i]]++;
  const total = g.data.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0, wB = 0, best = 0, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      thr = t;
    }
  }
  return thr;
}

/** Largest solid, square-ish dark blob in a window; its centre. */
export function findMarker(g: Gray, thr: number, x0: number, y0: number, x1: number, y1: number): Pt | null {
  const w = x1 - x0, h = y1 - y0;
  const seen = new Uint8Array(w * h);
  const minArea = Math.pow(g.w * 0.012, 2);
  let best: { area: number; cx: number; cy: number } | null = null;
  const stack: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (seen[i] || g.data[(y + y0) * g.w + x + x0] > thr) continue;
      seen[i] = 1;
      stack.push(i);
      let area = 0, sx = 0, sy = 0, minX = x, maxX = x, minY = y, maxY = y;
      while (stack.length) {
        const p = stack.pop()!;
        const px = p % w, py = (p / w) | 0;
        area++;
        sx += px;
        sy += py;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
        const nb = [p - 1, p + 1, p - w, p + w];
        for (let k = 0; k < 4; k++) {
          const n = nb[k];
          if (n < 0 || n >= w * h) continue;
          if ((k === 0 && px === 0) || (k === 1 && px === w - 1)) continue;
          if (seen[n]) continue;
          if (g.data[(((n / w) | 0) + y0) * g.w + (n % w) + x0] > thr) continue;
          seen[n] = 1;
          stack.push(n);
        }
      }
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      const aspect = bw / bh;
      const fill = area / (bw * bh);
      if (area < minArea || aspect < 0.6 || aspect > 1.6 || fill < 0.7) continue;
      if (!best || area > best.area) best = { area, cx: sx / area + x0, cy: sy / area + y0 };
    }
  }
  return best ? { x: best.cx, y: best.cy } : null;
}

/** 3x3 homography mapping src[i] → dst[i] (4 points), as a 9-array with h[8] = 1. */
export function homography(src: Pt[], dst: Pt[]): number[] {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  // Gaussian elimination on the 8x9 augmented matrix.
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    const d = A[c][c] || 1e-12;
    for (let k = c; k < 9; k++) A[c][k] /= d;
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c];
      if (!f) continue;
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  return [...A.map((row) => row[8]), 1];
}

export function project(h: number[], p: Pt): Pt {
  const z = h[6] * p.x + h[7] * p.y + h[8];
  return { x: (h[0] * p.x + h[1] * p.y + h[2]) / z, y: (h[3] * p.x + h[4] * p.y + h[5]) / z };
}

/** Share of ink pixels in a small disc around a projected bubble centre. */
export function inkAt(g: Gray, thr: number, c: Pt, r: number): number {
  let ink = 0, n = 0;
  const rr = r * r;
  const x0 = Math.max(0, Math.floor(c.x - r)), x1 = Math.min(g.w - 1, Math.ceil(c.x + r));
  const y0 = Math.max(0, Math.floor(c.y - r)), y1 = Math.min(g.h - 1, Math.ceil(c.y + r));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const dx = x - c.x, dy = y - c.y;
      if (dx * dx + dy * dy > rr) continue;
      n++;
      if (g.data[y * g.w + x] <= thr) ink++;
    }
  return n ? ink / n : 0;
}

export const FILLED = 0.4;

/** Index of the marked bubble, null = empty, -1 = more than one marked. */
export function pick(fills: number[]): number | null {
  let best = -1, bestV = 0;
  fills.forEach((v, i) => {
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  });
  if (bestV < FILLED) return null;
  const others = fills.filter((v, i) => i !== best && v >= FILLED && v >= bestV * 0.7);
  return others.length ? -1 : best;
}

export interface OmrRead {
  ok: boolean;
  error?: string;
  /** 1-based number bubbled by the student (sıra no), null if unreadable. */
  studentNo: number | null;
  group: 'A' | 'B' | null;
  /** per question: option index, null blank, -1 several marked */
  answers: (number | null)[];
}

export function readSheet(g: Gray, layout: FormLayout): OmrRead {
  const thr = otsu(g);
  const cw = Math.round(g.w * 0.3), ch = Math.round(g.h * 0.25);
  const found = [
    findMarker(g, thr, 0, 0, cw, ch),
    findMarker(g, thr, g.w - cw, 0, g.w, ch),
    findMarker(g, thr, 0, g.h - ch, cw, g.h),
    findMarker(g, thr, g.w - cw, g.h - ch, g.w, g.h),
  ];
  if (found.some((p) => !p)) {
    return { ok: false, error: 'Köşelerdeki dört siyah kare bulunamadı. Formun tamamı görünecek şekilde, düz ve aydınlık çekin.', studentNo: null, group: null, answers: [] };
  }
  const H = homography(MARKERS, found as Pt[]);
  const pxPerMm = Math.hypot(found[1]!.x - found[0]!.x, found[1]!.y - found[0]!.y) / (MARKERS[1].x - MARKERS[0].x);
  const r = BUBBLE_R * pxPerMm * 0.6;
  const read = (pts: Pt[]) => pick(pts.map((p) => inkAt(g, thr, project(H, p), r)));
  const tens = read(layout.studentNo[0]);
  const ones = read(layout.studentNo[1]);
  const no = tens !== null && tens >= 0 && ones !== null && ones >= 0 ? tens * 10 + ones : null;
  const grp = read(layout.group);
  return {
    ok: true,
    studentNo: no && no > 0 ? no : null,
    group: grp === 0 ? 'A' : grp === 1 ? 'B' : null,
    answers: layout.answers.map((row) => read(row)),
  };
}

export interface OmrScore {
  correct: number;
  wrong: number;
  blank: number;
  total: number;
  points: number; // 0-100
}

/** key[i] = correct option index. Multi-marked counts as wrong. */
export function scoreSheet(answers: (number | null)[], key: number[]): OmrScore {
  let correct = 0, wrong = 0, blank = 0;
  key.forEach((k, i) => {
    const a = answers[i];
    if (a === null || a === undefined) blank++;
    else if (a === k) correct++;
    else wrong++;
  });
  const total = key.length;
  return { correct, wrong, blank, total, points: total ? Math.round((correct / total) * 100) : 0 };
}

/** "ABDC…" or "1-A 2-B" → indexes; unknown letters become -1. */
export function parseKey(text: string, options = 5): number[] {
  const letters = text
    .toUpperCase()
    .replace(/\d+\s*[-.)]\s*/g, '')
    .replace(/[^A-E?]/g, '');
  return [...letters].map((ch) => {
    const i = OMR_LETTERS.indexOf(ch);
    return i >= 0 && i < options ? i : -1;
  });
}

export const keyText = (key: number[]) => key.map((k) => OMR_LETTERS[k] ?? '?').join('');
