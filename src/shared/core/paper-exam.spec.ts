// OTOMATIK KOPYA: OdivonSchool/src/app/core/paper-exam.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { answerKey, buildGroup, distributePoints, schoolYear } from './paper-exam';

const items = Array.from({ length: 6 }, (_, i) => ({ prompt: `Soru ${i + 1}`, options: ['a', 'b', 'c', 'd'], correct: i % 4 }));

describe('paper exam', () => {
  it('splits 100 points', () => {
    expect(distributePoints(3)).toEqual([34, 33, 33]);
    expect(distributePoints(20).reduce((a, b) => a + b, 0)).toBe(100);
    expect(distributePoints(0)).toEqual([]);
  });

  it('group B has the same questions with answers kept right', () => {
    const a = buildGroup(items, 'A', 's');
    const b = buildGroup(items, 'B', 's');
    expect(a.map((q) => q.prompt)).toEqual(items.map((q) => q.prompt));
    expect(b.map((q) => q.prompt).sort()).toEqual(a.map((q) => q.prompt).sort());
    for (const q of b) {
      const orig = items.find((x) => x.prompt === q.prompt)!;
      expect(q.options[q.correct]).toBe(orig.options[orig.correct]);
    }
    expect(buildGroup(items, 'B', 's')).toEqual(b); // stable for reprints
  });

  it('writes the key and the school year', () => {
    expect(answerKey(buildGroup(items, 'A', 's')).slice(0, 2)).toEqual(['1-A', '2-B']);
    expect(schoolYear(new Date(2026, 11, 1))).toBe('2026-2027');
    expect(schoolYear(new Date(2027, 2, 1))).toBe('2026-2027');
  });
});
