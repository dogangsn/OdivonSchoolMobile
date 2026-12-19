// OTOMATIK KOPYA: OdivonSchool/src/app/core/omr.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { BUBBLE_R, Gray, MARK, MARKERS, formLayout, homography, parseKey, pick, project, readSheet, scoreSheet } from './omr';

/** Renders a filled-in form through a perspective transform, like a phone photo. */
function render(layout: ReturnType<typeof formLayout>, marks: { no: number; group: 0 | 1; answers: (number | null)[] }, w = 900, h = 1250): Gray {
  const data = new Uint8Array(w * h).fill(235);
  // where the page corners (marker centres) land in the photo: slightly skewed and inset
  const dst = [
    { x: 70, y: 60 },
    { x: 830, y: 85 },
    { x: 55, y: 1180 },
    { x: 850, y: 1160 },
  ];
  const inv = homography(dst, MARKERS); // photo px → page mm
  const filled: { x: number; y: number }[] = [];
  const tens = Math.floor(marks.no / 10), ones = marks.no % 10;
  filled.push(layout.studentNo[0][tens], layout.studentNo[1][ones], layout.group[marks.group]);
  marks.answers.forEach((a, i) => {
    if (a !== null) filled.push(layout.answers[i][a]);
  });
  const half = MARK / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = project(inv, { x, y });
      let ink = false;
      for (const m of MARKERS) if (Math.abs(p.x - m.x) <= half && Math.abs(p.y - m.y) <= half) ink = true;
      if (!ink) for (const f of filled) if ((p.x - f.x) ** 2 + (p.y - f.y) ** 2 <= (BUBBLE_R * 0.9) ** 2) { ink = true; break; }
      // light printed bubble outlines everywhere (should not count as ink)
      if (!ink) data[y * w + x] = 235;
      else data[y * w + x] = 40;
    }
  return { w, h, data };
}

describe('omr', () => {
  it('maps points with a homography', () => {
    const src = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }];
    const dst = [{ x: 5, y: 5 }, { x: 25, y: 5 }, { x: 5, y: 25 }, { x: 25, y: 25 }];
    const p = project(homography(src, dst), { x: 5, y: 5 });
    expect(p.x).toBeCloseTo(15, 5);
    expect(p.y).toBeCloseTo(15, 5);
  });

  it('reads a skewed photo of a filled form', () => {
    const layout = formLayout(25, 4);
    const answers = Array.from({ length: 25 }, (_, i) => (i === 3 ? null : i % 4));
    const g = render(layout, { no: 17, group: 1, answers });
    const r = readSheet(g, layout);
    expect(r.ok).toBeTrue();
    expect(r.studentNo).toBe(17);
    expect(r.group).toBe('B');
    expect(r.answers).toEqual(answers);
  });

  it('fails clearly without corner marks', () => {
    const g = { w: 200, h: 280, data: new Uint8Array(200 * 280).fill(240) };
    expect(readSheet(g, formLayout(10, 4)).ok).toBeFalse();
  });

  it('picks, scores and parses keys', () => {
    expect(pick([0.1, 0.8, 0.05])).toBe(1);
    expect(pick([0.1, 0.2])).toBeNull();
    expect(pick([0.8, 0.75])).toBe(-1);
    expect(scoreSheet([0, 1, null, -1], [0, 2, 1, 3])).toEqual({ correct: 1, wrong: 2, blank: 1, total: 4, points: 25 });
    expect(parseKey('1-A 2-c 3-D')).toEqual([0, 2, 3]);
    expect(parseKey('ABE', 4)).toEqual([0, 1, -1]);
  });
});
