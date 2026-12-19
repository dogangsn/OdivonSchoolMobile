// OTOMATIK KOPYA: OdivonSchool/src/app/core/question-rotation.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { pickRotating, rotationNote, seenUpdates, SeenMap } from './question-rotation';

const pool = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `q${i + 1}` }));
const rng = () => 0.42;

describe('question-rotation', () => {
  it('gives only unseen questions while the pool has enough', () => {
    const seen: SeenMap = { q1: { t: 1, c: true }, q2: { t: 2, c: false } };
    const p = pickRotating(pool(15), seen, 10, rng);
    expect(p.questions.length).toBe(10);
    expect(p.fresh).toBe(10);
    expect(p.repeated).toBe(0);
    expect(p.questions.some((q) => q.id === 'q1' || q.id === 'q2')).toBeFalse();
    expect(rotationNote(p)).toBeNull();
  });

  it('fills the rest with wrong answers first, then the oldest seen', () => {
    const seen: SeenMap = {};
    for (let i = 1; i <= 12; i++) seen[`q${i}`] = { t: 100 + i, c: true };
    seen['q9'] = { t: 500, c: false };
    seen['q2'] = { t: 50, c: true };
    const p = pickRotating(pool(15), seen, 10, rng);
    expect(p.fresh).toBe(3);
    expect(p.repeated).toBe(7);
    const ids = p.questions.map((q) => q.id);
    for (const id of ['q13', 'q14', 'q15', 'q9', 'q2', 'q1', 'q3']) expect(ids).toContain(id);
    expect(ids).not.toContain('q12');
    expect(new Set(ids).size).toBe(10);
    expect(rotationNote(p)).toContain('3 yeni soru');
  });

  it('rotates through a fully seen pool, oldest first', () => {
    const seen: SeenMap = {};
    for (let i = 1; i <= 15; i++) seen[`q${i}`] = { t: i, c: true };
    const p = pickRotating(pool(15), seen, 10, rng);
    expect(p.fresh).toBe(0);
    expect(p.questions.map((q) => q.id).sort()).toEqual(
      ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'].sort()
    );
    expect(rotationNote(p)).toContain('hepsini çözdün');
  });

  it('never asks more than the pool holds', () => {
    const p = pickRotating(pool(5), {}, 10, rng);
    expect(p.questions.length).toBe(5);
    expect(p.repeated).toBe(0);
  });

  it('groups answers per category', () => {
    const m = seenUpdates(
      [
        { questionId: 'a', categoryId: 'c1', correct: true },
        { questionId: 'b', categoryId: 'c2', correct: false },
        { questionId: 'c', categoryId: 'c1', correct: false },
      ],
      7
    );
    expect(m.get('c1')).toEqual({ a: { t: 7, c: true }, c: { t: 7, c: false } });
    expect(m.get('c2')).toEqual({ b: { t: 7, c: false } });
  });
});
