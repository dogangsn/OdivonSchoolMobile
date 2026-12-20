// OTOMATIK KOPYA: OdivonSchool/src/app/tools/graph-math.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  asFraction,
  classify,
  evaluate,
  formatNumber,
  intersections,
  niceStep,
  resolveAll,
  specialPoints,
} from './graph-math';

describe('grafik hesap makinesi: çözümleyici', () => {
  const ev = (s: string) => evaluate(s);

  it('computes arithmetic with precedence', () => {
    expect(ev('2+3*4')).toBe(14);
    expect(ev('(2+3)*4')).toBe(20);
    expect(ev('2^3^2')).toBe(512);
    expect(ev('-2^2')).toBe(-4);
    expect(ev('10/4')).toBe(2.5);
    expect(ev('5!')).toBe(120);
    expect(ev('|-3|+|2|')).toBe(5);
  });

  it('handles implicit multiplication and unicode symbols', () => {
    expect(ev('2(3+1)')).toBe(8);
    expect(ev('(1+1)(2+2)')).toBe(8);
    expect(ev('2π')).toBeCloseTo(2 * Math.PI);
    expect(ev('√16')).toBe(4);
    expect(ev('3²')).toBe(9);
    expect(ev('6÷3×2')).toBe(4);
  });

  it('knows functions with and without parentheses', () => {
    expect(ev('sin(pi/2)')).toBeCloseTo(1);
    expect(ev('sin pi')).toBeCloseTo(0);
    expect(ev('cos^2(1)+sin^2(1)')).toBeCloseTo(1);
    expect(ev('ln(e)')).toBeCloseTo(1);
    expect(ev('log(1000)')).toBeCloseTo(3);
    expect(ev('log_2(8)')).toBeCloseTo(3);
    expect(ev('sqrt(2)^2')).toBeCloseTo(2);
    expect(ev('max(3, 7, 5)')).toBe(7);
    expect(ev('mod(-1, 3)')).toBe(2);
    expect(ev('ncr(5, 2)')).toBe(10);
    expect(ev('(-8)^(1/3)')).toBeCloseTo(-2);
  });

  it('formats results', () => {
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(1 / 3)).toBe('0.3333333333');
    expect(asFraction(0.75)).toBe('3/4');
    expect(asFraction(Math.PI)).toBeNull();
    expect(formatNumber(NaN)).toBe('tanımsız');
    expect(niceStep(0.37)).toBe(0.5);
    expect(niceStep(23)).toBe(20);
  });
});

describe('grafik hesap makinesi: satır türleri', () => {
  it('classifies lines', () => {
    expect(classify('y = 2x + 1').kind).toBe('yfx');
    expect(classify('x^2').kind).toBe('yfx');
    expect(classify('x = y^2').kind).toBe('xfy');
    expect(classify('x^2 + y^2 = 9').kind).toBe('implicit');
    expect(classify('y > x^2').kind).toBe('yfx');
    expect(classify('a = 3').kind).toBe('slider');
    expect(classify('a = -0.5').kind).toBe('slider');
    expect(classify('b = 2a').kind).toBe('const');
    expect(classify('f(x) = x^2').kind).toBe('func');
    expect(classify('(1, 2)').kind).toBe('points');
    expect(classify('(1, 2), (3, 4)').kind).toBe('points');
    expect(classify('(cos t, sin t)').kind).toBe('param');
    expect(classify('r = 2sin(3θ)').kind).toBe('polar');
    expect(classify('2+2').kind).toBe('value');
    expect(classify('').kind).toBe('empty');
    expect(classify('2+*').kind).toBe('error');
  });

  it('resolves sliders, constants and user functions together', () => {
    const { lines } = resolveAll(['a = 2', 'b = 3a', 'f(x) = a x^2', "f'(1)", 'f(b)', 'y = f(x) + b']);
    expect(lines[1].value).toBe(6);
    expect(lines[3].value).toBeCloseTo(4, 4);
    expect(lines[4].value).toBe(72);
    expect(lines[5].f!({ x: 2 })).toBe(14);
  });

  it('reports undefined names so the UI can offer sliders', () => {
    const { lines } = resolveAll(['y = m x + n']);
    expect(lines[0].missing).toEqual(['m', 'n']);
    expect(lines[0].error).toContain('Tanımsız');
  });

  it('flags duplicate and circular definitions', () => {
    expect(resolveAll(['a = 1', 'a = 2']).lines[1].error).toContain('daha önce');
    expect(resolveAll(['a = b + 1', 'b = a + 1']).lines[0].error).toBeTruthy();
  });

  it('uses degrees when asked', () => {
    const { lines } = resolveAll(['sin(30)'], true);
    expect(lines[0].value).toBeCloseTo(0.5);
    expect(evaluate('sin(30°)')).toBeCloseTo(0.5);
    expect(resolveAll(['cos(60°)'], true).lines[0].value).toBeCloseTo(0.5);
  });

  it('computes parametric and point lines', () => {
    const { lines } = resolveAll(['(1, 2), (3, -4)', '(cos t, sin t)']);
    expect(lines[0].points).toEqual([[1, 2], [3, -4]]);
    expect(lines[1].fx!({ t: 0 })).toBe(1);
  });
});

describe('grafik hesap makinesi: önemli noktalar', () => {
  it('finds roots, extrema and the y-intercept', () => {
    const f = (x: number) => x * x - 2 * x - 3;
    const pts = specialPoints(f, -5, 5.3);
    const roots = pts.filter((p) => p.label === 'Kök').map((p) => p.x).sort((a, b) => a - b);
    expect(roots.length).toBe(2);
    expect(roots[0]).toBeCloseTo(-1, 6);
    expect(roots[1]).toBeCloseTo(3, 6);
    const min = pts.find((p) => p.label === 'Yerel en küçük')!;
    expect(min.x).toBeCloseTo(1, 4);
    expect(min.y).toBeCloseTo(-4, 6);
    expect(pts.find((p) => p.label.startsWith('y eksen'))?.y).toBe(-3);
  });

  it('does not call a pole a root', () => {
    const pts = specialPoints((x) => 1 / x, -3, 3.1);
    expect(pts.filter((p) => p.label === 'Kök').length).toBe(0);
  });

  it('finds intersections of two curves', () => {
    const pts = intersections((x) => x * x, (x) => x + 2, -5, 5);
    const xs = pts.map((p) => p.x).sort((a, b) => a - b);
    expect(xs[0]).toBeCloseTo(-1, 6);
    expect(xs[1]).toBeCloseTo(2, 6);
  });
});
