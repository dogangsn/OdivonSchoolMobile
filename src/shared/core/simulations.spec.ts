// OTOMATIK KOPYA: OdivonSchool/src/app/core/simulations.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  angleKind,
  circuitState,
  density,
  displayAngles,
  floatState,
  moonIllumination,
  moonLitPath,
  moonPhaseName,
  rectArea,
  rectPerimeter,
  triangleAngles,
  triangleByAngles,
  triangleBySides,
} from './simulations';

describe('simulations', () => {
  it('names angles', () => {
    expect(angleKind(45)).toBe('dar');
    expect(angleKind(90)).toBe('dik');
    expect(angleKind(120)).toBe('geniş');
    expect(angleKind(180)).toBe('doğru');
    expect(angleKind(270)).toBe('yansıma');
  });

  it('triangle angles add up to 180', () => {
    const a = { x: 0, y: 0 }, b = { x: 4, y: 0 }, c = { x: 0, y: 3 };
    const t = triangleAngles(a, b, c);
    expect(t[0]).toBeCloseTo(90, 1);
    expect(t[0] + t[1] + t[2]).toBeCloseTo(180, 5);
    expect(triangleByAngles(t)).toBe('dik açılı');
    const d = displayAngles([59.6, 60.2, 60.2]);
    expect(d[0] + d[1] + d[2]).toBe(180);
    expect(triangleBySides({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: Math.sqrt(3) })).toBe('eşkenar');
    expect(triangleBySides(a, b, c)).toBe('çeşitkenar');
  });

  it('rectangle area and perimeter', () => {
    expect(rectArea(3, 4)).toBe(12);
    expect(rectPerimeter(3, 4)).toBe(14);
  });

  it('moon phases', () => {
    expect(moonIllumination(0)).toBe(0);
    expect(moonIllumination(180)).toBe(1);
    expect(moonIllumination(90)).toBeCloseTo(0.5, 3);
    expect(moonPhaseName(90)).toBe('İlk Dördün');
    expect(moonPhaseName(180)).toBe('Dolunay');
    expect(moonPhaseName(300)).toBe('Hilal (küçülen)');
    expect(moonLitPath(0, 50, 50, 40)).toBe('');
    expect(moonLitPath(90, 50, 50, 40)).toContain('A');
  });

  it('circuits: series dims, parallel keeps brightness, batteries brighten', () => {
    expect(circuitState({ batteries: 1, bulbs: 1, parallel: false, closed: true }).brightness).toBe(1);
    expect(circuitState({ batteries: 1, bulbs: 2, parallel: false, closed: true }).brightness).toBe(0.25);
    expect(circuitState({ batteries: 1, bulbs: 2, parallel: true, closed: true }).brightness).toBe(1);
    expect(circuitState({ batteries: 2, bulbs: 1, parallel: false, closed: true }).brightness).toBe(4);
    expect(circuitState({ batteries: 2, bulbs: 1, parallel: false, closed: false }).brightness).toBe(0);
  });

  it('density and floating', () => {
    expect(density(50, 100)).toBe(0.5);
    expect(floatState(0.5, 1)).toEqual({ state: 'yüzer', submerged: 0.5 });
    expect(floatState(2.7, 1).state).toBe('batar');
    expect(floatState(1, 1).state).toBe('askıda');
  });
});
