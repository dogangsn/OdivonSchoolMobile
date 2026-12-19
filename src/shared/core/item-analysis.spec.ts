// OTOMATIK KOPYA: OdivonSchool/src/app/core/item-analysis.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { analyze, difficultyLabel, mebBand, qualityLabel } from './item-analysis';

describe('item analysis', () => {
  const questions = [1, 2, 3, 4].map((i) => ({ label: String(i), outcome: i <= 2 ? 'M.1' : 'M.2', points: 25 }));
  const key = [0, 1, 2, 3];
  const sheets = [
    { name: 'A', answers: [0, 1, 2, 3] },
    { name: 'B', answers: [0, 1, 2, 0] },
    { name: 'C', answers: [0, 1, null, 0] },
    { name: 'D', answers: [0, 2, 1, -1] },
  ];
  const r = analyze({ title: 't', className: '5A', subject: 'Mat', options: 4, questions, key, sheets });

  it('scores students with MEB bands', () => {
    expect(r.students.map((s) => s.score)).toEqual([100, 75, 50, 25]);
    expect(r.students.map((s) => s.band)).toEqual([5, 4, 2, 1]);
    expect(r.mean).toBe(62.5);
    expect(r.median).toBe(62.5);
    expect(r.successRate).toBe(75);
    expect(r.bands).toEqual([1, 1, 0, 1, 1]);
  });

  it('computes difficulty, discrimination and distractors', () => {
    const [q1, q2, q3, q4] = r.questions;
    expect(q1.p).toBe(1);
    expect(q1.d).toBe(0); // everyone right: no discrimination
    expect(q3.p).toBe(0.5);
    expect(q3.d).toBe(1); // top student right, bottom wrong
    expect(q4.counts).toEqual([2, 0, 0, 1]);
    expect(q4.multi).toBe(1);
    expect(q3.blank).toBe(1);
    expect(q2.difficulty).toBe('kolay');
    expect(q1.difficulty).toBe('çok kolay');
  });

  it('groups outcomes weakest first and gives KR-20', () => {
    expect(r.outcomes[0]).toEqual({ outcome: 'M.2', questions: ['3', '4'], pct: 38 });
    expect(r.kr20).not.toBeNull();
  });

  it('labels', () => {
    expect(mebBand(84)).toBe(4);
    expect(difficultyLabel(0.1)).toBe('çok zor');
    expect(qualityLabel(0.35)).toBe('iyi');
    expect(qualityLabel(0.1)).toBe('çıkarılmalı');
  });
});
