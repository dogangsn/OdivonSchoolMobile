// OTOMATIK KOPYA: OdivonSchool/src/app/core/written.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { canEditAnswer, clampMarks, evenPoints, gradedSubmission, totalPoints, validatePrompts } from './written';

describe('written', () => {
  const prompts = [
    { prompt: 'Ana fikri yaz.', points: 40 },
    { prompt: 'Kahramanı anlat.', points: 60 },
  ];
  it('validates prompts and totals', () => {
    expect(validatePrompts(prompts)).toEqual([]);
    expect(validatePrompts([])).toContain('En az bir soru ekleyin.');
    expect(validatePrompts([{ prompt: 'kısa', points: 10 }]).length).toBe(1);
    expect(validatePrompts([{ prompt: 'Uzun bir soru', points: 70 }, { prompt: 'Uzun bir soru 2', points: 40 }])[0]).toContain('100');
    expect(totalPoints(prompts)).toBe(100);
  });
  it('spreads points evenly', () => {
    expect(evenPoints(3)).toEqual([34, 33, 33]);
    expect(evenPoints(4)).toEqual([25, 25, 25, 25]);
    expect(evenPoints(0)).toEqual([]);
  });
  it('clamps marks and builds the submission', () => {
    expect(clampMarks(prompts, [50, -3])).toEqual([40, 0]);
    const s = gradedSubmission(prompts, { uid: 'u', displayName: 'Ali', submittedAt: 5 }, [30, 45], null, 9);
    expect(s.correct).toBe(75);
    expect(s.total).toBe(100);
    expect(s.score).toBe(75);
    expect(s.stars).toBe(2);
    expect(s.firstCompletedAt).toBe(5);
    const again = gradedSubmission(prompts, { uid: 'u', displayName: 'Ali', submittedAt: 5 }, [10, 10], s, 10);
    expect(again.score).toBe(20);
    expect(again.bestScore).toBe(75);
  });
  it('locks graded answers', () => {
    expect(canEditAnswer(null)).toBeTrue();
    expect(canEditAnswer({ status: 'graded' } as any)).toBeFalse();
    expect(canEditAnswer({ status: 'returned' } as any)).toBeTrue();
  });
});
