// OTOMATIK KOPYA: OdivonSchool/src/app/core/gradebook.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { buildGradebook, clampScore, columnCsv, gradebookCsv } from './gradebook';
import type { Assignment, ClassMember, Submission } from '../models/classroom';

const m = (uid: string, displayName: string) => ({ uid, displayName, grade: 3, joinCode: 'X', joinedAt: 0 }) as ClassMember;
const a = (id: string, createdAt: number, extra: Partial<Assignment> = {}) =>
  ({ id, classId: 'c', teacherId: 't', kind: 'pool-quiz', title: id, subject: 'Mat', dueAt: null, createdAt, ...extra }) as Assignment;
const s = (uid: string, correct: number, total: number) => ({ uid, correct, total }) as Submission;

describe('gradebook', () => {
  const input = {
    members: [m('z', 'Zeynep'), m('a', 'Ali')],
    assignments: [a('o1', 1), a('o2', 3, { kind: 'exam', dueAt: 10 })],
    submissions: { o1: [s('a', 8, 10), s('z', 5, 10)], o2: [s('a', 9, 10)] },
    manual: [{ id: 'y1', title: '1. Yazılı', kind: 'yazili' as const, scores: { a: 70, z: 90 }, createdAt: 2 }],
    now: 100,
  };

  it('orders columns by date, rows by name, and averages', () => {
    const g = buildGradebook(input);
    expect(g.columns.map((c) => c.key)).toEqual(['a:o1', 'm:y1', 'a:o2']);
    expect(g.rows.map((r) => r.name)).toEqual(['Ali', 'Zeynep']);
    expect(g.rows[0].average).toBe(80); // 80, 70, 90
    expect(g.rows[1].cells['a:o2']).toBeNull();
    expect(g.rows[1].average).toBe(70); // 50, 90
    expect(g.columnAverages['a:o1']).toBe(65);
  });

  it('can count overdue missing work as zero', () => {
    const g = buildGradebook({ ...input, missingAsZero: true });
    expect(g.rows[1].average).toBe(47); // 50, 90, 0
  });

  it('exports csv and clamps typed scores', () => {
    const g = buildGradebook(input);
    expect(gradebookCsv(g)).toContain('Adı Soyadı;o1;1. Yazılı;o2;Ortalama');
    expect(columnCsv(g, 'm:y1')).toContain('1;Ali;70');
    expect(clampScore('105')).toBe(100);
    expect(clampScore('85,6')).toBe(86);
    expect(clampScore('')).toBeNull();
    expect(clampScore('abc')).toBeNull();
  });
});
