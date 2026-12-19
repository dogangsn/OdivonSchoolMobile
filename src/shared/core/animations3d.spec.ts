// OTOMATIK KOPYA: OdivonSchool/src/app/core/animations3d.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { ANIMATIONS_3D, DNA_BASES, EARTH_LAYERS, MOLECULES_3D, NEUTRONS, PLANETS, SOLIDS, ELEMENTS, circuitMetrics, dnaComplement, eulerValue, fibonacciSpiralPoint, keyDate, moonPhaseName, northSeason, orbitAngle, periodAndGroup, sceneDistance, shells, surfaceHeight, waveHeight } from './animations3d';

describe('animations3d', () => {
  it('her sahnenin benzersiz adı ve görevleri var', () => {
    const slugs = ANIMATIONS_3D.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    ANIMATIONS_3D.forEach((a) => expect(a.tasks.length).toBeGreaterThan(0));
  });

  it('gezegenler Güneş’ten uzaklığa göre sıralı, sahnede de sıra korunuyor', () => {
    for (let i = 1; i < PLANETS.length; i++) {
      expect(PLANETS[i].au).toBeGreaterThan(PLANETS[i - 1].au);
      expect(sceneDistance(PLANETS[i].au)).toBeGreaterThan(sceneDistance(PLANETS[i - 1].au));
    }
    expect(orbitAngle(365.25, 365.25)).toBeCloseTo(0, 5);
  });

  it('eğiklik yoksa mevsim yok; 21 Haziran’da kuzeyde yaz', () => {
    expect(northSeason(0, 23.5)).toBe('Yaz');
    expect(northSeason(Math.PI, 23.5)).toBe('Kış');
    expect(northSeason(Math.PI / 2, 23.5)).toBe('Sonbahar');
    expect(northSeason((3 * Math.PI) / 2, 23.5)).toBe('İlkbahar');
    expect(northSeason(1, 0)).toBe('Mevsim yok');
    expect(keyDate(0)).toContain('21 Haziran');
    expect(keyDate(1)).toBeNull();
  });

  it('çokyüzlülerde Euler bağıntısı 2', () => {
    SOLIDS.filter((s) => s.polyhedron).forEach((s) => expect(eulerValue(s)).toBe(2));
  });

  it('elektron dizilimi 2-8-8-2', () => {
    expect(shells(1)).toEqual([1]);
    expect(shells(6)).toEqual([2, 4]);
    expect(shells(11)).toEqual([2, 8, 1]);
    expect(shells(18)).toEqual([2, 8, 8]);
    expect(shells(20)).toEqual([2, 8, 8, 2]);
    expect(ELEMENTS.length).toBe(20);
    expect(NEUTRONS.length).toBe(20);
    expect(periodAndGroup(17)).toEqual({ period: 3, group: 7 });
    expect(periodAndGroup(2)).toEqual({ period: 1, group: 8 });
  });

  it('DNA baz eşleşmesi ve hidrojen bağ sayıları doğru', () => {
    expect(dnaComplement(['A', 'T', 'G', 'C'])).toEqual(['T', 'A', 'C', 'G']);
    expect(DNA_BASES.A.bonds).toBe(2);
    expect(DNA_BASES.G.bonds).toBe(3);
  });

  it('3B dalga ve matematik yüzeyi hesapları sonlu değer üretir', () => {
    expect(Number.isFinite(waveHeight(1, 2, 0.5, 1.6, 1.1, 'interference'))).toBeTrue();
    expect(Number.isFinite(waveHeight(0, 0, 1, 2, 1, 'standing'))).toBeTrue();
    expect(surfaceHeight('sinc', 0, 0, 1)).toBe(3);
    expect(surfaceHeight('saddle', 2, 2, 1)).toBe(0);
  });

  it('moleküller, Dünya katmanları ve Fibonacci spirali verileri geçerli', () => {
    expect(MOLECULES_3D.length).toBe(5);
    expect(EARTH_LAYERS.length).toBe(4);
    const p = fibonacciSpiralPoint(10);
    expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBeTrue();
  });

  it('elektrik devresi Ohm kanunu ve Ay evreleri doğru', () => {
    const ser = circuitMetrics(12, 4, 'series');
    const par = circuitMetrics(12, 4, 'parallel');
    expect(ser.totalR).toBe(8);
    expect(par.totalR).toBe(2);
    expect(par.bulbPower).toBeGreaterThan(ser.bulbPower);
    expect(moonPhaseName(0)).toContain('Yeni Ay');
    expect(moonPhaseName(180)).toContain('Dolunay');
  });
});
