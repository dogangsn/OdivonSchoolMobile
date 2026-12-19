// OTOMATIK KOPYA: OdivonSchool/src/app/core/report-comment.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { draftComment, termId, termLabel } from './report-comment';

describe('karne görüşü', () => {
  it('writes a draft from grades, behaviour and attendance', () => {
    const a = draftComment({ name: 'Ayşe Yılmaz', average: 92, absences: 1, skillCounts: { katilim: 5, yardim: 2, gec: 1 } });
    expect(a).toContain('Ayşe');
    expect(a).toContain('derse etkin katılımı');
    expect(a).not.toContain('zamanında gelmesi');
    const b = draftComment({ name: 'Can', average: 45, absences: 12, skillCounts: { 'odev-eksik': 3 } });
    expect(b).toContain('Devamsızlığının');
    const c = draftComment({ name: 'Ece', average: 60, absences: 0, skillCounts: { 'odev-eksik': 3 } });
    expect(c).toContain('ödevlerini zamanında tamamlaması');
    expect(draftComment({ name: 'Ece', average: 60, absences: 0, skillCounts: {} })).toBe(draftComment({ name: 'Ece', average: 60, absences: 0, skillCounts: {} }));
  });
  it('names terms', () => {
    expect(termId(new Date(2026, 11, 2))).toBe('2026-2027-1');
    expect(termId(new Date(2027, 3, 2))).toBe('2026-2027-2');
    expect(termLabel('2026-2027-2')).toBe('2026-2027 2. dönem');
  });
});
