// OTOMATIK KOPYA: OdivonSchool/src/app/core/attendance.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { ClassMember } from '../models/classroom';
import { csvCell } from './tracking';

export type Mark = 'var' | 'yok' | 'gec' | 'izinli';
export const MARKS: { mark: Mark; label: string; short: string }[] = [
  { mark: 'var', label: 'Var', short: '✓' },
  { mark: 'yok', label: 'Yok', short: '✕' },
  { mark: 'gec', label: 'Geç', short: 'G' },
  { mark: 'izinli', label: 'İzinli', short: 'İ' },
];

/** classes/{classId}/attendance/{date} */
export interface AttendanceDay {
  date: string; // yyyy-mm-dd
  marks: Record<string, Mark>;
  updatedAt: number;
}

/** classes/{classId}/seating/plan */
export interface SeatingPlan {
  rows: number;
  cols: number;
  /** "r-c" → uid */
  seats: Record<string, string>;
  updatedAt: number;
}

export const SEAT_MAX = 10;

export function dateKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export interface AttendanceRow {
  uid: string;
  name: string;
  days: number;
  yok: number;
  gec: number;
  izinli: number;
  /** Present (var or geç) / marked days, 0-100. */
  rate: number | null;
}

export function attendanceSummary(members: ClassMember[], days: AttendanceDay[]): AttendanceRow[] {
  return [...members]
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'tr'))
    .map((m) => {
      let n = 0, yok = 0, gec = 0, izinli = 0;
      for (const d of days) {
        const v = d.marks[m.uid];
        if (!v) continue;
        n++;
        if (v === 'yok') yok++;
        else if (v === 'gec') gec++;
        else if (v === 'izinli') izinli++;
      }
      return { uid: m.uid, name: m.displayName || 'Öğrenci', days: n, yok, gec, izinli, rate: n ? Math.round(((n - yok - izinli) / n) * 100) : null };
    });
}

/** Rows = students, columns = dates, cells = Var/Yok/Geç/İzinli; Turkish Excel (';' + BOM). */
export function attendanceCsv(members: ClassMember[], days: AttendanceDay[]): string {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const label = Object.fromEntries(MARKS.map((m) => [m.mark, m.label]));
  const rows = attendanceSummary(members, sorted);
  const header = ['Adı Soyadı', ...sorted.map((d) => d.date.split('-').reverse().join('.')), 'Devamsız', 'Geç', 'İzinli'];
  const lines = rows.map((r) => [r.name, ...sorted.map((d) => label[d.marks[r.uid]] ?? ''), r.yok, r.gec, r.izinli]);
  return '﻿' + [header, ...lines].map((c) => c.map(csvCell).join(';')).join('\r\n');
}

export const seatKey = (r: number, c: number) => `${r}-${c}`;

/** Fills seats row by row (front row first) in the given order. */
export function fillSeats(uids: string[], rows: number, cols: number): Record<string, string> {
  const seats: Record<string, string> = {};
  let i = 0;
  for (let r = 0; r < rows && i < uids.length; r++) for (let c = 0; c < cols && i < uids.length; c++) seats[seatKey(r, c)] = uids[i++];
  return seats;
}

export function shuffled<T>(xs: T[], rand: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Drops seats outside the grid or of students who left; one seat per student. */
export function normalizeSeats(plan: Pick<SeatingPlan, 'rows' | 'cols' | 'seats'>, memberIds: Set<string>): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set<string>();
  for (const [k, uid] of Object.entries(plan.seats)) {
    const [r, c] = k.split('-').map(Number);
    if (!(r < plan.rows && c < plan.cols) || !memberIds.has(uid) || used.has(uid)) continue;
    used.add(uid);
    out[k] = uid;
  }
  return out;
}
