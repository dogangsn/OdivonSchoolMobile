// OTOMATIK KOPYA: OdivonSchool/src/app/tools/unit-converter.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { convertUnit } from './unit-converter';

describe('unit-converter', () => {
  it('converts length, area, speed, and data accurately', () => {
    expect(convertUnit('length', 2.5, 'km', 'm').value).toBe(2500);
    expect(convertUnit('area', 1, 'hektar', 'dekar').value).toBe(10);
    expect(convertUnit('speed', 72, 'kms', 'ms').value).toBe(20);
    expect(convertUnit('data', 2, 'GB', 'MB').value).toBe(2048);
  });

  it('converts temperatures between C, F, and K', () => {
    expect(convertUnit('temp', 100, 'C', 'F').value).toBe(212);
    expect(convertUnit('temp', 0, 'C', 'K').value).toBe(273.15);
    expect(convertUnit('temp', 32, 'F', 'C').value).toBe(0);
  });
});
