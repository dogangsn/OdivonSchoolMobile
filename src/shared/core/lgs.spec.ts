// OTOMATIK KOPYA: OdivonSchool/src/app/core/lgs.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { LGS_SUBJECTS, MAX_WEIGHTED_NET, keyedSubjects, net, parseKey, scoreLgs } from './lgs';

describe('lgs', () => {
  it('ders dağılımı 90 soru, ağırlıklı en yüksek net 270', () => {
    expect(LGS_SUBJECTS.reduce((s, x) => s + x.count, 0)).toBe(90);
    expect(MAX_WEIGHTED_NET).toBe(270);
  });

  it('cevap anahtarını farklı yazımlardan okur', () => {
    expect(parseKey('a b c d a b c d a b', 10)).toBe('ABCDABCDAB');
    expect(parseKey('1-A 2-B 3-C 4-D 5-A 6-B 7-C 8-D 9-A 10-B', 10)).toBe('ABCDABCDAB');
    expect(parseKey('ABCDABCDA', 10)).toBeNull();
    expect(parseKey('ABCDABCDAE', 10)).toBeNull();
  });

  it('3 yanlış 1 doğruyu götürür', () => {
    expect(net(12, 3)).toBe(11);
    expect(net(10, 4)).toBe(8.67);
  });

  it('yalnızca anahtarı girilmiş dersleri puanlar', () => {
    const key = { inkilap: 'ABCDABCDAB', din: 'eksik' };
    expect(keyedSubjects(key)).toEqual(['inkilap']);
    const r = scoreLgs(key, { inkilap: ['A', 'B', 'C', 'A', '', '', 'C', 'D', 'A', 'C'] });
    expect(r.subjects.length).toBe(1);
    const s = r.subjects[0];
    expect([s.correct, s.wrong, s.blank]).toEqual([6, 2, 2]);
    expect(s.net).toBe(5.33);
    expect(s.mistakes).toEqual([
      { n: 4, given: 'A', right: 'D' },
      { n: 10, given: 'C', right: 'B' },
    ]);
    expect(r.maxWeighted).toBe(10);
  });

  it('ağırlıklı net Türkçe/Mat/Fen için 4 kat', () => {
    const key = { turkce: 'A'.repeat(20) };
    const r = scoreLgs(key, { turkce: Array(20).fill('A') });
    expect(r.weightedNet).toBe(80);
    expect(r.totalNet).toBe(20);
  });
});
