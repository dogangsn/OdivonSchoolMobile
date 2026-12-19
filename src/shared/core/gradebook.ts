// OTOMATIK KOPYA: OdivonSchool/src/app/core/gradebook.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { Assignment, ClassMember, Submission } from '../models/classroom';
import { csvCell } from './tracking';
import { isForStudent } from './remedial';

/** classes/{classId}/grades/{id}: a column the teacher fills in by hand (kağıt yazılı, performans, proje). */
export type ManualKind = 'yazili' | 'performans' | 'proje' | 'diger';
export interface ManualColumn {
  id: string;
  title: string;
  kind: ManualKind;
  scores: Record<string, number>; // uid → 0-100
  createdAt: number;
  /** Optional dereceli puanlama anahtarı; the score is then computed from rubricMarks. */
  rubric?: import('./rubric').Rubric;
  rubricMarks?: Record<string, number[]>; // uid → level index per criterion
}

export const MANUAL_KIND_LABEL: Record<ManualKind, string> = {
  yazili: 'Yazılı',
  performans: 'Performans',
  proje: 'Proje',
  diger: 'Diğer',
};

export interface GradeColumn {
  key: string; // 'a:<assignmentId>' | 'm:<columnId>'
  title: string;
  kind: 'odev' | 'sinav' | ManualKind;
  manual: boolean;
  createdAt: number;
}

export interface GradeRow {
  uid: string;
  name: string;
  cells: Record<string, number | null>; // null = yapmadı / girilmedi
  average: number | null;
}

export interface Gradebook {
  columns: GradeColumn[];
  rows: GradeRow[];
  columnAverages: Record<string, number | null>;
}

export function submissionPct(s: Pick<Submission, 'correct' | 'total'> | undefined): number | null {
  if (!s || !(s.total > 0)) return null;
  return Math.round((s.correct / s.total) * 100);
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export function buildGradebook(input: {
  members: ClassMember[];
  assignments: Assignment[];
  submissions: Record<string, Submission[]>;
  manual: ManualColumn[];
  /** Count a missing ödev as 0 once its due date passed (else it is left out). */
  missingAsZero?: boolean;
  now?: number;
}): Gradebook {
  const now = input.now ?? Date.now();
  const columns: GradeColumn[] = [
    ...input.assignments.map((a) => ({
      key: `a:${a.id}`,
      title: a.title,
      kind: (a.kind === 'exam' ? 'sinav' : 'odev') as GradeColumn['kind'],
      manual: false,
      createdAt: a.createdAt,
    })),
    ...input.manual.map((m) => ({ key: `m:${m.id}`, title: m.title, kind: m.kind, manual: true, createdAt: m.createdAt })),
  ].sort((a, b) => a.createdAt - b.createdAt);

  const subBy = new Map<string, Map<string, Submission>>();
  for (const [aid, list] of Object.entries(input.submissions)) subBy.set(aid, new Map(list.map((s) => [s.uid, s])));
  const manualBy = new Map(input.manual.map((m) => [m.id, m]));
  const dueOf = new Map(input.assignments.map((a) => [a.id, a.dueAt]));
  const forStudent = new Map(input.assignments.map((a) => [a.id, (uid: string) => isForStudent(a, uid)]));

  const rows: GradeRow[] = [...input.members]
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'tr'))
    .map((m) => {
      const cells: Record<string, number | null> = {};
      const counted: number[] = [];
      for (const c of columns) {
        let v: number | null;
        if (c.manual) {
          const s = manualBy.get(c.key.slice(2))?.scores[m.uid];
          v = typeof s === 'number' ? s : null;
        } else {
          const aid = c.key.slice(2);
          v = submissionPct(subBy.get(aid)?.get(m.uid));
          if (v === null && !forStudent.get(aid)!(m.uid)) {
            cells[c.key] = null;
            continue;
          }
          const due = dueOf.get(aid);
          if (v === null && input.missingAsZero && due && due < now) {
            cells[c.key] = null;
            counted.push(0);
            continue;
          }
        }
        cells[c.key] = v;
        if (v !== null) counted.push(v);
      }
      return { uid: m.uid, name: m.displayName || 'Öğrenci', cells, average: avg(counted) };
    });

  const columnAverages: Record<string, number | null> = {};
  for (const c of columns) columnAverages[c.key] = avg(rows.map((r) => r.cells[c.key]).filter((v): v is number => v !== null));
  return { columns, rows, columnAverages };
}

/** Whole gradebook as CSV for Excel (Turkish Excel: ';' and BOM). */
export function gradebookCsv(g: Gradebook): string {
  const header = ['Sıra', 'Adı Soyadı', ...g.columns.map((c) => c.title), 'Ortalama'];
  const lines = g.rows.map((r, i) => [i + 1, r.name, ...g.columns.map((c) => r.cells[c.key]), r.average]);
  const foot = ['', 'Sınıf ortalaması', ...g.columns.map((c) => g.columnAverages[c.key]), null];
  return '﻿' + [header, ...lines, foot].map((cells) => cells.map(csvCell).join(';')).join('\r\n');
}

/** One column as "Adı Soyadı;Puan", ordered like the e-Okul class list (by name), for typing into e-Okul. */
export function columnCsv(g: Gradebook, key: string): string {
  const col = g.columns.find((c) => c.key === key);
  const lines = g.rows.map((r, i) => [i + 1, r.name, r.cells[key]]);
  return '﻿' + [['Sıra', 'Adı Soyadı', col?.title ?? 'Puan'], ...lines].map((cells) => cells.map(csvCell).join(';')).join('\r\n');
}

export function clampScore(raw: string): number | null {
  const t = raw.trim().replace(',', '.');
  if (t === '') return null;
  const n = Math.round(Number(t));
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}
