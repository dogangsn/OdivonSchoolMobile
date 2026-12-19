// OTOMATIK KOPYA: OdivonSchool/src/app/core/timetable.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { emptyTimetable, isoDay, makeBells, nowInfo, prunePlans, validBells, weeklyCounts } from './timetable';

describe('timetable', () => {
  it('makes bells with a lunch break', () => {
    const b = makeBells(4, '08:30', 40, 10, 2, 50);
    expect(b).toEqual([
      { start: '08:30', end: '09:10' },
      { start: '09:20', end: '10:00' },
      { start: '10:50', end: '11:30' },
      { start: '11:40', end: '12:20' },
    ]);
    expect(validBells(b)).toEqual([]);
    expect(validBells([{ start: '09:00', end: '08:00' }]).length).toBe(1);
  });

  it('knows the current and next lesson', () => {
    const t = { ...emptyTimetable(), bells: makeBells(3), week: { '3': { '0': { classId: 'c', label: '7-A', subject: 'Mat' }, '2': { classId: 'd', label: '8-B', subject: 'Mat' } } } };
    const wed = (h: number, m: number) => new Date(2026, 11, 2, h, m); // 2 Dec 2026 = Wednesday
    expect(isoDay(wed(9, 0))).toBe(3);
    const a = nowInfo(t, wed(8, 50));
    expect(a.state).toBe('ders');
    expect(a.lesson?.label).toBe('7-A');
    expect(a.minutesLeft).toBe(20);
    expect(a.next?.slot).toBe(2);
    const b = nowInfo(t, wed(9, 15));
    expect(b.state).toBe('teneffus');
    expect(b.slot).toBe(1);
    expect(nowInfo(t, wed(8, 0)).state).toBe('once');
    expect(nowInfo(t, wed(15, 0)).state).toBe('bitti');
    expect(nowInfo(t, new Date(2026, 11, 6, 10, 0)).state).toBe('tatil');
  });

  it('counts and prunes', () => {
    expect(weeklyCounts({ week: { '1': { '0': { classId: '', label: '7-A', subject: '' } }, '2': { '1': { classId: '', label: '7-A', subject: '' }, '2': { classId: '', label: '8-B', subject: '' } } } })).toEqual([
      { label: '7-A', count: 2 },
      { label: '8-B', count: 1 },
    ]);
    expect(prunePlans({ '2026-01-01_0': 'eski', '2026-12-01_1': 'yeni', '2026-12-02_0': ' ' }, '2026-12-02')).toEqual({ '2026-12-01_1': 'yeni' });
  });
});
