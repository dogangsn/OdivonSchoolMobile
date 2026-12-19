// OTOMATIK KOPYA: OdivonSchool/src/app/core/yazili.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  YaziliItem,
  YaziliPoolCategory,
  YaziliQuestion,
  autoMarks,
  autoMatch,
  buildYazili,
  gradeBand,
  isKlasikCandidate,
  markPoints,
  normalizeAnswer,
  pendingMarks,
  remainingSec,
  scoreYazili,
  weightedPoints,
} from './yazili';

const q = (id: string, cat: string, prompt: string, correct: string, others = ['x', 'y', 'z']): YaziliQuestion => ({
  id,
  categoryId: cat,
  prompt,
  options: [{ id: 'a', text: correct }, ...others.map((t, i) => ({ id: String.fromCharCode(98 + i), text: t }))],
  correctOptionId: 'a',
  explanation: 'açıklama',
});

describe('yazili', () => {
  it('keeps option-bound questions out of the klasik part', () => {
    expect(isKlasikCandidate(q('1', 'c', 'Tüm kenarları ve açıları eşit olan çokgene ne ad verilir?', 'Düzgün çokgen'))).toBeTrue();
    expect(isKlasikCandidate(q('2', 'c', 'Aşağıdakilerden hangisi bir memelidir?', 'Yunus'))).toBeFalse();
    expect(isKlasikCandidate(q('3', 'c', 'Hangi cümlede benzetme yapılmıştır?', 'Sesi bülbül gibi.'))).toBeFalse();
    expect(isKlasikCandidate(q('4', 'c', 'Verilen ifadelerden doğru olanlar nelerdir?', 'I ve II'))).toBeFalse();
    expect(isKlasikCandidate(q('5', 'c', 'Bir kafeste 20 baş ve 56 ayak var. Kaç tavşan vardır?', 'Yalnız 8'))).toBeFalse();
  });

  it('splits 100 points with klasik worth twice a test question', () => {
    const p = weightedPoints(10, 5);
    expect(p.test.every((x) => x === 5)).toBeTrue();
    expect(p.klasik.every((x) => x === 10)).toBeTrue();
    const odd = weightedPoints(7, 3);
    expect([...odd.test, ...odd.klasik].reduce((a, b) => a + b, 0)).toBe(100);
    expect(weightedPoints(0, 0)).toEqual({ test: [], klasik: [] });
  });

  it('builds a paper across the chosen units and moves missing klasik to test', () => {
    const pool: YaziliPoolCategory[] = [
      { id: 'u1', name: 'Ünite 1', order: 1, questions: [q('a1', 'u1', 'Türkiye’nin başkenti neresidir?', 'Ankara'), q('a2', 'u1', 'Aşağıdakilerden hangisi doğrudur?', 'x1'), q('a3', 'u1', 'Hangisi yanlıştır?', 'x2')] },
      { id: 'u2', name: 'Ünite 2', order: 2, questions: [q('b1', 'u2', 'Hangisi doğrudur?', 'y1'), q('b2', 'u2', 'Hangisi bir sayıdır?', 'y2')] },
    ];
    const d = buildYazili(pool, 2, 2, () => 0.3);
    const klasik = d.items.filter((i) => i.type === 'klasik');
    expect(klasik.map((i) => i.id)).toEqual(['a1']);
    expect(d.items.filter((i) => i.type === 'test').length).toBe(3);
    expect(d.movedToTest).toBe(1);
    expect(new Set(d.items.map((i) => i.id)).size).toBe(d.items.length);
    expect(d.items.reduce((n, i) => n + i.points, 0)).toBe(100);
    expect(d.units.map((u) => u.id)).toEqual(['u1', 'u2']);
  });

  it('matches open answers only when clearly equal', () => {
    expect(normalizeAnswer('  Düzgün   Çokgen! ')).toBe('düzgün çokgen');
    expect(autoMatch('düzgün çokgen', 'Düzgün çokgen')).toBeTrue();
    expect(autoMatch('8 tavşan vardır', '8')).toBeTrue();
    expect(autoMatch('0,8', '4/5')).toBeTrue();
    expect(autoMatch('18', '8')).toBeFalse();
    expect(autoMatch('Başkentimiz Ankara’dır', 'Ankara')).toBeTrue(); // kesme işaretiyle ayrılan ek
    expect(autoMatch('Başkent Ankara', 'Ankara')).toBeTrue();
    expect(autoMatch('Belgelere daha hızlı erişim', 'Belgelere daha hızlı ve geniş erişim sağlar.')).toBeFalse();
  });

  it('scores test automatically and klasik from the marks', () => {
    const items: YaziliItem[] = [
      { id: 't1', type: 'test', points: 25, categoryId: 'u1' },
      { id: 't2', type: 'test', points: 25, categoryId: 'u2' },
      { id: 'k1', type: 'klasik', points: 25, categoryId: 'u1' },
      { id: 'k2', type: 'klasik', points: 25, categoryId: 'u2' },
    ];
    const qs = new Map<string, YaziliQuestion>([
      ['t1', q('t1', 'u1', 'Soru bir nedir?', 'A1')],
      ['t2', q('t2', 'u2', 'Soru iki nedir?', 'A2')],
      ['k1', q('k1', 'u1', 'Başkent neresidir?', 'Ankara')],
      ['k2', q('k2', 'u2', 'Neden önemlidir, açıklayınız?', 'Uzun bir açıklama cevabı')],
    ]);
    const answers = { t1: 'a', t2: 'b', k1: 'ankara', k2: 'bir şeyler' };
    const auto = autoMarks(items, answers, qs);
    expect(auto).toEqual({ k1: 'tam' });
    expect(pendingMarks(items, auto)).toEqual(['k2']);
    expect(markPoints(25, 'yarim')).toBe(13);
    const r = scoreYazili({ items, units: [{ id: 'u1', name: 'Bir' }, { id: 'u2', name: 'İki' }], startedAt: 0, minutes: 40 }, answers, { ...auto, k2: 'yarim' }, qs, 600);
    expect(r.testCorrect).toBe(1);
    expect(r.testWrong).toBe(1);
    expect(r.score).toBe(25 + 25 + 13);
    expect(r.topics.find((t) => t.id === 'u1')).toEqual({ id: 'u1', name: 'Bir', earned: 50, max: 50 });
    expect(autoMarks(items, { k1: '  ' }, qs)['k1']).toBe('yok');
  });

  it('uses the MEB bands from 5. sınıf on and counts time', () => {
    expect(gradeBand(90, 3)).toBeNull();
    expect(gradeBand(85, 6)?.note).toBe(5);
    expect(gradeBand(69.5, 7)?.label).toBe('Orta');
    expect(gradeBand(40, 10)?.label).toBe('Başarısız');
    expect(remainingSec({ minutes: 40, startedAt: null }, 0)).toBe(2400);
    expect(remainingSec({ minutes: 1, startedAt: 0 }, 90_000)).toBe(0);
  });
});
