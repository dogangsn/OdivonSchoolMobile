// OTOMATIK KOPYA: OdivonSchool/src/app/core/sketch.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { SKETCH_MAX, decodeSketch, encodeSketch, simplify } from './sketch';

describe('sketch codec', () => {
  it('round-trips strokes within quantisation error', () => {
    const s = [{ color: 1, size: 2, pts: [0, 0, 0.5, 0.25, 1, 1] }, { color: 0, size: 0, pts: [0.3, 0.3] }];
    const d = decodeSketch(encodeSketch(s));
    expect(d.length).toBe(2);
    expect(d[0].color).toBe(1);
    expect(d[0].size).toBe(2);
    d[0].pts.forEach((v, i) => expect(Math.abs(v - s[0].pts[i])).toBeLessThan(0.001));
    expect(d[1].pts.length).toBe(2);
    expect(decodeSketch('bad|<x>')).toEqual([]);
  });
  it('keeps a long scribble small', () => {
    const pts: number[] = [];
    for (let i = 0; i < 20000; i++) pts.push(0.5 + 0.4 * Math.cos(i / 300), 0.5 + 0.4 * Math.sin(i / 300));
    expect(simplify(pts).length).toBeLessThan(pts.length / 3);
    expect(encodeSketch([{ color: 0, size: 1, pts }]).length).toBeLessThan(SKETCH_MAX);
  });
});
