// OTOMATIK KOPYA: OdivonSchool/src/app/core/mock-exam.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { examIdFor, netOf, pickSection, planFor, scoreSections, seededShuffle, weekEndsAt } from './mock-exam';

describe('mock exam', () => {
  it('computes nets with the right penalty', () => {
    expect(netOf(15, 3, 8)).toBe(14);
    expect(netOf(15, 4, 10)).toBe(14);
    expect(netOf(15, 4, 5)).toBe(15);
    expect(netOf(10, 1, 8)).toBe(9.67);
  });

  it('plans LGS-weighted sections for 8. sınıf', () => {
    const plan = planFor(8, ['İngilizce', 'Türkçe', 'Matematik']);
    expect(plan[0].count).toBe(10);
    expect(plan.find((p) => p.subject === 'İngilizce')!.count).toBe(5);
    expect(planFor(3, ['A', 'B', 'C', 'D', 'E', 'F', 'G']).length).toBe(6);
  });

  it('is deterministic and spreads over konular', () => {
    expect(seededShuffle([1, 2, 3, 4, 5], 'x')).toEqual(seededShuffle([1, 2, 3, 4, 5], 'x'));
    const by = new Map([
      ['c1', ['a1', 'a2', 'a3', 'a4']],
      ['c2', ['b1', 'b2']],
    ]);
    const picked = pickSection(by, 4, 's');
    expect(picked.length).toBe(4);
    expect(picked.filter((p) => p.startsWith('b')).length).toBe(2);
    expect(pickSection(by, 4, 's')).toEqual(picked);
    expect(pickSection(by, 10, 's').length).toBe(6);
    expect(examIdFor(8, '2026-W48')).toBe('g8_2026-W48');
  });

  it('scores sections', () => {
    const r = scoreSections(
      [{ subject: 'Mat', questionIds: ['q1', 'q2', 'q3', 'q4'] }],
      { q1: 'a', q2: 'b', q3: null },
      () => 'a',
      8
    );
    expect(r.correct).toBe(1);
    expect(r.wrong).toBe(1);
    expect(r.empty).toBe(2);
    expect(r.net).toBe(0.67);
  });

  it('week ends next Monday', () => {
    const sun = new Date(2026, 10, 29, 15).getTime();
    expect(new Date(weekEndsAt(sun)).getDay()).toBe(1);
    expect(new Date(weekEndsAt(sun)).getDate()).toBe(30);
  });
});
