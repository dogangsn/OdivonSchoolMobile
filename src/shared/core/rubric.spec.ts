// OTOMATIK KOPYA: OdivonSchool/src/app/core/rubric.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { RUBRIC_PRESETS, blankRubric, cleanRubric, rubricMax, rubricScore, validateRubric } from './rubric';

describe('rubric', () => {
  const r = RUBRIC_PRESETS[0];
  it('scores marked levels out of 100', () => {
    expect(rubricMax(r)).toBe(20);
    expect(rubricScore(r, [0, 0, 1, 2, 3])).toEqual({ raw: 14, max: 20, pct: 70, done: true });
    expect(rubricScore(r, [0, -1]).done).toBeFalse();
    expect(rubricScore(r, [0, -1]).pct).toBe(20);
    expect(rubricScore(r, []).pct).toBeNull();
  });
  it('validates and cleans', () => {
    expect(RUBRIC_PRESETS.every((p) => validateRubric(p).length === 0)).toBeTrue();
    const b = blankRubric();
    expect(validateRubric(b).length).toBeGreaterThan(0);
    const cl = cleanRubric({ ...b, title: ' X ', criteria: [{ name: ' a ', cells: ['', ' ', '', ''] }, { name: 'b', cells: ['ok'] }] });
    expect(cl.title).toBe('X');
    expect(cl.criteria[0]).toEqual({ name: 'a' });
    expect(cl.criteria[1].cells).toEqual(['ok']);
  });
});
