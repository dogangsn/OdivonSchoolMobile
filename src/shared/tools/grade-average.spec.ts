// OTOMATIK KOPYA: OdivonSchool/src/app/tools/grade-average.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { calculateGradeAverage, type CourseRow } from './grade-average';

describe('grade-average', () => {
  it('computes weighted average and awards Takdir >= 85', () => {
    const rows: CourseRow[] = [
      { id: '1', name: 'Türkçe', hours: 5, score: 90 },
      { id: '2', name: 'Matematik', hours: 5, score: 84 },
    ];
    const r = calculateGradeAverage(rows);
    expect(r.average).toBe(87);
    expect(r.certificate).toBe('takdir');
    expect(r.pointsToTakdir).toBe(0);
  });

  it('awards Teşekkür between 70 and 84.99 and computes gap to Takdir', () => {
    const rows: CourseRow[] = [
      { id: '1', name: 'Türkçe', hours: 4, score: 80 },
      { id: '2', name: 'Matematik', hours: 4, score: 75 },
    ];
    const r = calculateGradeAverage(rows);
    expect(r.average).toBe(77.5);
    expect(r.certificate).toBe('tesekkur');
    expect(r.pointsToTakdir).toBe(7.5);
  });

  it('blocks certificate if any course is below 50 even when average >= 70', () => {
    const rows: CourseRow[] = [
      { id: '1', name: 'Matematik', hours: 6, score: 95 },
      { id: '2', name: 'Fizik', hours: 2, score: 45 },
    ];
    const r = calculateGradeAverage(rows);
    expect(r.average).toBe(82.5);
    expect(r.certificate).toBe('blocked_fail');
    expect(r.failedCourses).toEqual(['Fizik']);
  });
});
