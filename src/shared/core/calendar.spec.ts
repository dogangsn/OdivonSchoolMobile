// OTOMATIK KOPYA: OdivonSchool/src/app/core/calendar.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { calItems, monthGrid, toIcs, upcoming, validEvent } from './calendar';

describe('class calendar', () => {
  it('builds Monday-first month grids', () => {
    const g = monthGrid(2026, 11); // December 2026 starts on Tuesday
    expect(g[0][0]).toEqual({ date: '2026-11-30', day: 30, inMonth: false });
    expect(g[0][1].date).toBe('2026-12-01');
    expect(g.flat().filter((d) => d.inMonth).length).toBe(31);
    expect(g.every((w) => w.length === 7)).toBeTrue();
  });
  it('merges assignment due days and filters upcoming', () => {
    const items = calItems(
      [{ id: 'e1', title: 'Matematik yazılısı', date: '2026-12-10', time: '09:00', kind: 'sinav', note: '', createdAt: 1 }],
      [{ id: 'a1', title: 'Kesirler', dueAt: new Date(2026, 11, 5, 23, 59).getTime() }, { id: 'a2', title: 'x', dueAt: null }],
      'c1'
    );
    expect(items.map((i) => i.id)).toEqual(['odev-a1', 'e1']);
    expect(upcoming(items, '2026-12-06').map((i) => i.id)).toEqual(['e1']);
  });
  it('writes iCalendar', () => {
    const ics = toIcs([{ id: 'e1', date: '2026-12-10', time: '09:00', title: 'Yazılı; 1', kind: 'sinav', note: 'a,b' }], '7-A');
    expect(ics).toContain('DTSTART;TZID=Europe/Istanbul:20261210T090000');
    expect(ics).toContain('SUMMARY:📝 Yazılı\\; 1');
    expect(ics).toContain('DESCRIPTION:a\\,b');
    expect(validEvent({ title: '', date: '2026-12-10', time: '' })).toBeTruthy();
    expect(validEvent({ title: 'x', date: '2026-12-10', time: '' })).toBeNull();
  });
});
