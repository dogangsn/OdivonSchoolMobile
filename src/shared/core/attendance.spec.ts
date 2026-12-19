// OTOMATIK KOPYA: OdivonSchool/src/app/core/attendance.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { attendanceCsv, attendanceSummary, dateKey, fillSeats, normalizeSeats, shuffled } from './attendance';

const m = (uid: string, displayName: string) => ({ uid, displayName, grade: 5, joinCode: 'x', joinedAt: 1 });

describe('attendance', () => {
  const members = [m('z', 'Zeynep'), m('a', 'Ali')];
  const days = [
    { date: '2026-12-02', marks: { a: 'yok' as const, z: 'var' as const }, updatedAt: 1 },
    { date: '2026-12-01', marks: { a: 'gec' as const, z: 'izinli' as const }, updatedAt: 1 },
  ];
  it('summarises per student', () => {
    const s = attendanceSummary(members, days);
    expect(s.map((r) => r.name)).toEqual(['Ali', 'Zeynep']);
    expect(s[0]).toEqual(jasmine.objectContaining({ days: 2, yok: 1, gec: 1, rate: 50 }));
    expect(s[1]).toEqual(jasmine.objectContaining({ days: 2, izinli: 1, rate: 50 }));
  });
  it('exports csv with dates in order', () => {
    const csv = attendanceCsv(members, days).replace('﻿', '').split('\r\n');
    expect(csv[0]).toBe('Adı Soyadı;01.12.2026;02.12.2026;Devamsız;Geç;İzinli');
    expect(csv[1]).toBe('Ali;Geç;Yok;1;1;0');
  });
  it('seats and normalises', () => {
    expect(fillSeats(['a', 'b', 'c'], 2, 2)).toEqual({ '0-0': 'a', '0-1': 'b', '1-0': 'c' });
    expect(normalizeSeats({ rows: 1, cols: 2, seats: { '0-0': 'a', '0-1': 'a', '1-0': 'b', '0-5': 'c' } }, new Set(['a', 'b']))).toEqual({ '0-0': 'a' });
    expect(shuffled([1, 2, 3], () => 0).length).toBe(3);
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
