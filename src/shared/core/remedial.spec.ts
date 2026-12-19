// OTOMATIK KOPYA: OdivonSchool/src/app/core/remedial.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { isForStudent, pickRemedialItems, weakAreas } from './remedial';
import type { Question } from '../models/question';
import type { ExamQuestion } from '../models/teacher-question';

const eq = (outcomeCode: string | null, categoryId: string | null, poolId: string | null = null): ExamQuestion => ({
  prompt: 'p',
  options: ['a', 'b', 'c', 'd'],
  subject: 'Matematik',
  categoryId,
  topic: 'Kesirler',
  outcomeCode,
  poolId,
});
const pq = (id: string, outcomeCode?: string): Question =>
  ({
    id,
    categoryId: 'cat',
    level: 'ilkokul',
    subject: 'Matematik',
    prompt: `Soru ${id}`,
    options: [
      { id: 'a', text: '1' },
      { id: 'b', text: '2' },
    ],
    correctOptionId: 'b',
    explanation: 'çünkü',
    difficulty: 2,
    outcomeCode,
    source: 'manual',
    reviewStatus: 'approved',
    createdAt: 1,
    usageCount: 0,
    correctCount: 0,
  }) as Question;

describe('remedial', () => {
  const questions = [eq('M.1', 'cat', 'x1'), eq('M.1', 'cat'), eq('M.2', 'cat'), eq(null, 'cat2'), eq(null, null)];
  const results = [
    { uid: 'ali', marks: [true, true, true, false, true] },
    { uid: 'ayse', marks: [false, false, true, false, null] },
  ];

  it('finds weak kazanımlar and the students who struggled', () => {
    const w = weakAreas(questions, results);
    expect(w.map((a) => a.key)).toEqual(['c:cat2', 'o:M.1']); // M.2 is 100%
    expect(w[0].pct).toBe(0);
    expect(w[0].strugglers).toEqual(['ali', 'ayse']);
    expect(w[1].pct).toBe(50);
    expect(w[1].strugglers).toEqual(['ayse']);
    expect(w[1].label).toBe('M.1 · Kesirler');
    expect(weakAreas(questions, [])).toEqual([]);
  });

  it('picks same-kazanım pool questions first and skips exam questions', () => {
    const area = weakAreas(questions, results).find((a) => a.key === 'o:M.1')!;
    const pool = [pq('x1', 'M.1'), pq('y1', 'M.1'), pq('y2'), pq('y3', 'M.1')];
    const items = pickRemedialItems([area], { cat: pool }, ['x1'], 2, () => 0.5);
    expect(items.length).toBe(2);
    expect(items.map((i) => i.prompt).sort()).toEqual(['Soru y1', 'Soru y3']);
    expect(items[0].correctIndex).toBe(1);
    expect(items[0].options).toEqual(['1', '2']);
  });

  it('audience filter', () => {
    expect(isForStudent({}, 'a')).toBeTrue();
    expect(isForStudent({ audience: [] }, 'a')).toBeTrue();
    expect(isForStudent({ audience: ['b'] }, 'a')).toBeFalse();
    expect(isForStudent({ audience: ['a'] }, 'a')).toBeTrue();
  });
});
