// OTOMATIK KOPYA: OdivonSchool/src/app/tools/periodic-table.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { ELEMENTS, electronShells } from './periodic-table';

describe('periodic-table', () => {
  it('contains all 118 elements with unique atomic numbers 1..118', () => {
    expect(ELEMENTS.length).toBe(118);
    expect(ELEMENTS[0].symbol).toBe('H');
    expect(ELEMENTS[117].symbol).toBe('Og');
    const uniqueZ = new Set(ELEMENTS.map((e) => e.z));
    expect(uniqueZ.size).toBe(118);
  });

  it('computes Bohr electron shells for first 20 elements accurately', () => {
    expect(electronShells(1)).toEqual([1]);
    expect(electronShells(6)).toEqual([2, 4]);
    expect(electronShells(11)).toEqual([2, 8, 1]);
    expect(electronShells(20)).toEqual([2, 8, 8, 2]);
  });
});
