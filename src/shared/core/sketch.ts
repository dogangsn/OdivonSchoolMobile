// OTOMATIK KOPYA: OdivonSchool/src/app/core/sketch.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Çizim slaytı: a student's drawing stored as a short vector string inside the
 * Firestore response (no file storage needed). Coordinates are 0..1 on a 4:3
 * board, quantised to 0..1295 and written as two base-36 digits each.
 */

export const SKETCH_COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#9333ea'];
export const SKETCH_SIZES = [3, 7, 14]; // px on a 800-wide board
export const SKETCH_MAX = 60000; // characters
export const SKETCH_RATIO = 4 / 3;
const Q = 1295;

export interface SketchStroke {
  color: number; // index into SKETCH_COLORS
  size: number; // index into SKETCH_SIZES
  pts: number[]; // x, y pairs in 0..1
}

const enc = (v: number) => Math.max(0, Math.min(Q, Math.round(v * Q))).toString(36).padStart(2, '0');

/** Drops points closer than `minDist` (in board units) so long scribbles stay small. */
export function simplify(pts: number[], minDist = 0.004): number[] {
  if (pts.length <= 4) return pts.slice();
  const out = [pts[0], pts[1]];
  for (let i = 2; i < pts.length - 2; i += 2) {
    const dx = pts[i] - out[out.length - 2], dy = pts[i + 1] - out[out.length - 1];
    if (dx * dx + dy * dy >= minDist * minDist) out.push(pts[i], pts[i + 1]);
  }
  out.push(pts[pts.length - 2], pts[pts.length - 1]);
  return out;
}

export function encodeSketch(strokes: SketchStroke[]): string {
  return strokes
    .filter((s) => s.pts.length >= 2)
    .map((s) => `${s.color % SKETCH_COLORS.length}${s.size % SKETCH_SIZES.length}` + simplify(s.pts).map(enc).join(''))
    .join('|');
}

export function decodeSketch(data: string | null | undefined): SketchStroke[] {
  if (!data) return [];
  const out: SketchStroke[] = [];
  for (const part of data.split('|')) {
    if (part.length < 6 || !/^[0-9][0-9][0-9a-z]+$/.test(part)) continue;
    const pts: number[] = [];
    for (let i = 2; i + 1 < part.length; i += 2) pts.push(parseInt(part.slice(i, i + 2), 36) / Q);
    if (pts.length % 2) pts.pop();
    out.push({ color: Number(part[0]) % SKETCH_COLORS.length, size: Number(part[1]) % SKETCH_SIZES.length, pts });
  }
  return out;
}

/** Draws strokes onto a canvas of any size (keeps the 0..1 coordinates). */
export function paintSketch(ctx: CanvasRenderingContext2D, strokes: SketchStroke[], w: number, h: number) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    ctx.strokeStyle = SKETCH_COLORS[s.color];
    ctx.fillStyle = SKETCH_COLORS[s.color];
    ctx.lineWidth = Math.max(1, (SKETCH_SIZES[s.size] * w) / 800);
    const p = s.pts;
    ctx.beginPath();
    if (p.length === 2) {
      ctx.arc(p[0] * w, p[1] * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo(p[0] * w, p[1] * h);
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = ((p[i] + p[i + 2]) / 2) * w, my = ((p[i + 1] + p[i + 3]) / 2) * h;
      ctx.quadraticCurveTo(p[i] * w, p[i + 1] * h, mx, my);
    }
    ctx.lineTo(p[p.length - 2] * w, p[p.length - 1] * h);
    ctx.stroke();
  }
}
