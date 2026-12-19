// OTOMATIK KOPYA: OdivonSchool/src/app/core/doc-templates.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { DOC_TEMPLATES, DocContext, attendanceText, currentYear, docHtml, successText } from './doc-templates';

const ctx: DocContext = {
  school: 'Atatürk Ortaokulu', teacher: 'Ayşe Yılmaz', year: '2026-2027', className: '7-A', grade: 7,
  subject: 'Matematik', students: ['A', 'B'], successSummary: 'S', attendanceSummary: 'D',
};

describe('doc templates', () => {
  it('renders every template with its defaults and escapes input', () => {
    for (const t of DOC_TEMPLATES) {
      const v = t.defaults(ctx);
      const html = docHtml(t, v, { ...ctx, school: '<script>x</script> Okulu' });
      expect(html).toContain('&lt;SCR');
      expect(html.toLowerCase()).not.toContain('<script');
      expect(html.toLocaleLowerCase('tr')).not.toContain('<scri');
      for (const f of t.fields) expect(f.key in v).withContext(`${t.id}.${f.key}`).toBeTrue();
    }
  });
  it('fills summaries', () => {
    expect(successText('7-A', 3, [90, 40, null, 70])).toContain('ortalaması 67');
    expect(attendanceText([{ name: 'Ali', yok: 4, days: 20 }, { name: 'Can', yok: 0, days: 20 }])).toContain('Ali (4 gün)');
    expect(currentYear(new Date(2026, 11, 2))).toBe('2026-2027');
    expect(currentYear(new Date(2027, 2, 2))).toBe('2026-2027');
  });
});
