// OTOMATIK KOPYA: OdivonSchool/src/app/core/school-roster.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { parseClassName, parseRoster } from './school-roster';
import { parseDelimited } from './xlsx-reader';

describe('school roster', () => {
  it('reads e-Okul style class names', () => {
    expect(parseClassName('3. Sınıf / A Şubesi').name).toBe('3-A');
    expect(parseClassName('3/A').name).toBe('3-A');
    expect(parseClassName('10-B').name).toBe('10-B');
    expect(parseClassName('5C').name).toBe('5-C');
    expect(parseClassName('7 D').grade).toBe(7);
  });

  it('finds the header after title lines and groups by class', () => {
    const rows = [
      ['ATATÜRK İLKOKULU'],
      ['Sınıf Listesi'],
      ['S.No', 'Öğrenci No', 'Adı', 'Soyadı', 'Sınıfı/Şubesi'],
      ['1', '101', 'AYŞE', 'YILMAZ', '3. Sınıf / A Şubesi'],
      ['2', '102', 'mehmet ali', 'kaya', '3. Sınıf / A Şubesi'],
      ['3', '205', 'Zeynep', 'Demir', '3. Sınıf / B Şubesi'],
      ['', '', '', '', ''],
      ['4', '101', 'Ayşe', 'Yılmaz', '3. Sınıf / A Şubesi'],
    ];
    const r = parseRoster(rows);
    expect(r.columns).toEqual({ no: true, name: 'split', className: true });
    expect(r.students.length).toBe(3);
    expect(r.students[1].name).toBe('Mehmet Ali Kaya');
    expect(r.classes.map((c) => c.className)).toEqual(['3-A', '3-B']);
    expect(r.classes[0].students.length).toBe(2);
    expect(r.skipped).toBe(1);
  });

  it('accepts a full-name column and a fallback class', () => {
    const r = parseRoster(parseDelimited('No;Adı Soyadı\n1;Ali Veli\n2;Can Ak\n'), '4-C');
    expect(r.columns.name).toBe('full');
    expect(r.classes[0].className).toBe('4-C');
    expect(r.classes[0].grade).toBe(4);
  });

  it('parses quoted CSV and tabs', () => {
    expect(parseDelimited('a,"b, c",d\n')).toEqual([['a', 'b, c', 'd']]);
    expect(parseDelimited('Adı\tSoyadı\nAli\tVeli')).toEqual([['Adı', 'Soyadı'], ['Ali', 'Veli']]);
  });
});
