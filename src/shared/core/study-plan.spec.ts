// OTOMATIK KOPYA: OdivonSchool/src/app/core/study-plan.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { buildStudyPlan } from './study-plan';
import type { TestCategory } from '../models/test-category';

function cat(id: string, subject: string, order: number, outcomes: { code: string; text: string }[] = []): TestCategory {
  return { id, level: 'ilkokul', subject, topic: `Konu ${id}`, order, grades: [3], outcomes } as TestCategory;
}

describe('study plan', () => {
  const cats = [cat('m1', 'Matematik', 1, [{ code: 'MAT.3.1', text: 'Toplar' }]), cat('m2', 'Matematik', 2), cat('t1', 'Türkçe', 1), cat('f1', 'Fen', 1)];
  const start = new Date(2026, 10, 30); // Monday

  it('builds 7 days with weak kazanım first and alternating new konular', () => {
    const plan = buildStudyPlan(
      {
        grade: 3,
        categories: cats,
        stats: [{ code: 'MAT.3.1', categoryId: 'm1', correct: 1, total: 6, lastAt: 0 }],
        dueReview: 4,
        attempted: new Set(['m1']),
        noteSlugs: new Map([['t1', '3-sinif-turkce-x']]),
        start,
      },
      '2026-W49'
    );
    expect(plan.days.length).toBe(7);
    const day1 = plan.days[0].tasks;
    expect(day1[0].type).toBe('review');
    expect(day1[1].type).toBe('weak');
    expect(day1[1].detail).toContain('Toplar');
    const newOnes = plan.days.flatMap((d) => d.tasks.filter((t) => t.type === 'new').map((t) => t.categoryId));
    expect(newOnes.slice(0, 3)).toEqual(['m2', 't1', 'f1']);
    expect(plan.days.some((d) => d.tasks.some((t) => t.type === 'note'))).toBeTrue();
    expect(plan.days.some((d) => d.tasks.some((t) => t.type === 'reading'))).toBeTrue();
  });

  it('adds one weekend deneme for older students', () => {
    const plan = buildStudyPlan(
      { grade: 7, categories: cats, stats: [], dueReview: 0, attempted: new Set(), noteSlugs: new Map(), start },
      'w'
    );
    expect(plan.days.flatMap((d) => d.tasks).filter((t) => t.type === 'mock').length).toBe(1);
  });
});
