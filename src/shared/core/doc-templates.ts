// OTOMATIK KOPYA: OdivonSchool/src/app/core/doc-templates.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Evrak paketi: öğretmenin doldurduğu resmi evraklar (tutanak, plan, BEP).
 * Each template is a list of fields plus a renderer that writes a Word-openable
 * HTML document; the same HTML is shown as the print preview.
 */

export type FieldKind = 'text' | 'date' | 'time' | 'textarea' | 'lines' | 'table';

export interface DocField {
  key: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  /** kind 'table': column headers */
  columns?: string[];
  /** Shown half width in the form. */
  half?: boolean;
}

export type DocValue = string | string[] | string[][];
export type DocValues = Record<string, DocValue>;

/** What the page knows about the chosen class (all optional). */
export interface DocContext {
  school: string;
  teacher: string;
  year: string; // "2026-2027"
  className: string;
  grade: number | null;
  subject: string;
  students: string[];
  /** Short text about the class's results (ŞÖK). */
  successSummary: string;
  attendanceSummary: string;
}

export interface DocTemplate {
  id: string;
  emoji: string;
  title: string;
  description: string;
  fields: DocField[];
  defaults(ctx: DocContext): DocValues;
  render(v: DocValues, ctx: DocContext): string; // body HTML
  /** Sensitive (student data): never leaves the browser. */
  private?: boolean;
}

export const esc = (s: string) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nl = (s: string) => esc(s).replace(/\r?\n/g, '<br>');
const str = (v: DocValue | undefined) => (typeof v === 'string' ? v : '');
const lines = (v: DocValue | undefined): string[] =>
  Array.isArray(v) ? (v as string[]).filter((x) => typeof x === 'string' && x.trim()) : str(v).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const rows = (v: DocValue | undefined): string[][] =>
  Array.isArray(v) ? (v as unknown[]).filter(Array.isArray).map((r) => (r as string[]).map((c) => String(c ?? ''))) : [];
const trDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : iso || '…/…/20…');

export function currentYear(d = new Date()): string {
  const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; // school year starts in September
  return `${y}-${y + 1}`;
}

function metaTable(pairs: [string, string][]): string {
  return `<table class="meta">${pairs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${nl(v || '')}</td></tr>`).join('')}</table>`;
}

function tableHtml(cols: string[], data: string[][]): string {
  const body = data.length
    ? data.map((r) => `<tr>${cols.map((_, i) => `<td>${nl(r[i] ?? '')}</td>`).join('')}</tr>`).join('')
    : `<tr>${cols.map(() => '<td>&nbsp;</td>').join('')}</tr>`;
  return `<table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
}

/** Signature grid: "Ad Soyad - Görev" lines, three per row. */
function signatures(people: string[]): string {
  if (!people.length) return '';
  const cells = people.map((p) => {
    const [name, role] = p.split(/\s+[-–]\s+/);
    return `<td class="sig">${esc(name ?? '')}<br><small>${esc(role ?? '')}</small><br><br>İmza</td>`;
  });
  const out: string[] = [];
  for (let i = 0; i < cells.length; i += 3) out.push(`<tr>${cells.slice(i, i + 3).join('')}</tr>`);
  return `<table class="sigs">${out.join('')}</table>`;
}

function numbered(items: string[]): string {
  return items.length ? `<ol>${items.map((x) => `<li>${nl(x)}</li>`).join('')}</ol>` : '<p>…</p>';
}

function header(ctx: DocContext, title: string, v: DocValues): string {
  const school = ctx.school;
  const year = str(v['year']) || ctx.year;
  return `<h1>T.C.<br>${esc(school.toLocaleUpperCase('tr') || '………………………… OKULU')}<br>${esc(year)} EĞİTİM-ÖĞRETİM YILI<br>${esc(title)}</h1>`;
}

/** Agenda + discussion as numbered sections. */
function minutes(agenda: string[][]): string {
  const list = agenda.filter((r) => (r[0] ?? '').trim());
  return (
    `<h2>GÜNDEM</h2>${numbered(list.map((r) => r[0]))}` +
    `<h2>GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ</h2>` +
    list.map((r, i) => `<p><b>${i + 1}. ${esc(r[0])}</b><br>${nl(r[1] || '…')}</p>`).join('')
  );
}

const common = (ctx: DocContext): DocValues => ({ year: ctx.year });
const commonFields: DocField[] = [{ key: 'year', label: 'Eğitim-öğretim yılı', kind: 'text', half: true }];

const today = () => new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------------ templates

const zumre: DocTemplate = {
  id: 'zumre',
  emoji: '👥',
  title: 'Zümre öğretmenler toplantı tutanağı',
  description: 'Dönem başı / sonu zümre toplantısı: gündem, görüşmeler, kararlar ve imza listesi.',
  fields: [
    ...commonFields,
    { key: 'subject', label: 'Ders / zümre', kind: 'text', half: true },
    { key: 'term', label: 'Toplantı', kind: 'text', half: true, hint: 'Örn. 2. dönem başı' },
    { key: 'date', label: 'Tarih', kind: 'date', half: true },
    { key: 'time', label: 'Saat', kind: 'time', half: true },
    { key: 'place', label: 'Yer', kind: 'text', half: true },
    { key: 'chair', label: 'Zümre başkanı', kind: 'text', half: true },
    { key: 'people', label: 'Katılanlar', kind: 'lines', hint: 'Her satıra "Ad Soyad - Branş"' },
    { key: 'agenda', label: 'Gündem ve görüşmeler', kind: 'table', columns: ['Gündem maddesi', 'Görüşme'] },
    { key: 'decisions', label: 'Alınan kararlar', kind: 'lines', hint: 'Her satıra bir karar' },
  ],
  defaults: (ctx) => ({
    ...common(ctx),
    subject: ctx.subject,
    term: 'Dönem başı',
    date: today(),
    time: '15:00',
    place: 'Öğretmenler odası',
    chair: ctx.teacher,
    people: ctx.teacher ? [`${ctx.teacher} - ${ctx.subject || 'Öğretmen'}`] : [],
    agenda: [
      ['Açılış ve yoklama', 'Toplantı zümre başkanı tarafından açıldı, katılımcılar belirlendi.'],
      ['Bir önceki toplantı kararlarının gözden geçirilmesi', ''],
      ['Öğretim programının incelenmesi ve yıllık planların hazırlanması', 'Türkiye Yüzyılı Maarif Modeli öğretim programı incelendi; temalar ve ders saatleri üzerinde görüş birliğine varıldı.'],
      ['Ölçme ve değerlendirme (ortak sınav, performans görevi, proje)', ''],
      ['Öğrenci başarısının değerlendirilmesi ve başarıyı artırma önlemleri', ''],
      ['Kullanılacak ders araç-gereçleri ve kaynaklar', ''],
      ['Dilek ve temenniler', ''],
    ],
    decisions: [
      'Yıllık planların öğretim programına uygun hazırlanmasına,',
      'Ortak sınavların zümrece birlikte hazırlanmasına,',
      'Performans görevlerinin dereceli puanlama anahtarı ile değerlendirilmesine karar verilmiştir.',
    ],
  }),
  render: (v, ctx) =>
    header(ctx, `${(str(v['subject']) || 'ZÜMRE').toLocaleUpperCase('tr')} ZÜMRE ÖĞRETMENLERİ TOPLANTI TUTANAĞI`, v) +
    metaTable([
      ['Toplantı', str(v['term'])],
      ['Tarih / Saat', `${trDate(str(v['date']))} ${str(v['time'])}`],
      ['Yer', str(v['place'])],
      ['Zümre başkanı', str(v['chair'])],
      ['Katılanlar', lines(v['people']).join(', ')],
    ]) +
    minutes(rows(v['agenda'])) +
    `<h2>ALINAN KARARLAR</h2>${numbered(lines(v['decisions']))}` +
    signatures(lines(v['people'])) +
    `<p class="approve">UYGUNDUR<br>${trDate(str(v['date']))}<br><br>……………………<br>Okul Müdürü</p>`,
};

const veli: DocTemplate = {
  id: 'veli-toplantisi',
  emoji: '👨‍👩‍👧',
  title: 'Veli toplantısı tutanağı',
  description: 'Sınıf veli toplantısı: katılım, gündem, görüşülenler, kararlar.',
  fields: [
    ...commonFields,
    { key: 'className', label: 'Sınıf / şube', kind: 'text', half: true },
    { key: 'teacher', label: 'Sınıf öğretmeni', kind: 'text', half: true },
    { key: 'date', label: 'Tarih', kind: 'date', half: true },
    { key: 'time', label: 'Saat', kind: 'time', half: true },
    { key: 'place', label: 'Yer', kind: 'text', half: true },
    { key: 'attendance', label: 'Katılan veli / toplam', kind: 'text', half: true, hint: 'Örn. 18 / 24' },
    { key: 'agenda', label: 'Gündem ve görüşmeler', kind: 'table', columns: ['Gündem maddesi', 'Görüşme'] },
    { key: 'decisions', label: 'Alınan kararlar', kind: 'lines' },
    { key: 'people', label: 'İmza (veli temsilcisi vb.)', kind: 'lines', hint: 'Her satıra "Ad Soyad - Görev"' },
  ],
  defaults: (ctx) => ({
    ...common(ctx),
    className: ctx.className,
    teacher: ctx.teacher,
    date: today(),
    time: '14:00',
    place: `${ctx.className || ''} sınıfı`.trim(),
    attendance: ctx.students.length ? `… / ${ctx.students.length}` : '',
    agenda: [
      ['Açılış ve tanışma', ''],
      ['Sınıfın genel başarı ve devam durumu', ctx.successSummary || ''],
      ['Okul kuralları, kılık kıyafet ve okula geliş-gidiş', ''],
      ['Evde ders çalışma ve ödevler; ekran süresi', ''],
      ['Okul aile birliği ve sınıf veli temsilcisinin seçimi', ''],
      ['Dilek ve temenniler', ''],
    ],
    decisions: ['Velilerin öğrencilerin ödev takibini düzenli yapmasına,', 'Veli temsilcisi olarak ……………………’nın seçilmesine karar verilmiştir.'],
    people: [ctx.teacher ? `${ctx.teacher} - Sınıf Öğretmeni` : 'Sınıf Öğretmeni - Sınıf Öğretmeni', '…………………… - Veli Temsilcisi'],
  }),
  render: (v, ctx) =>
    header(ctx, `${(str(v['className']) || '').toLocaleUpperCase('tr')} SINIFI VELİ TOPLANTISI TUTANAĞI`, v) +
    metaTable([
      ['Tarih / Saat', `${trDate(str(v['date']))} ${str(v['time'])}`],
      ['Yer', str(v['place'])],
      ['Sınıf öğretmeni', str(v['teacher'])],
      ['Katılan veli', str(v['attendance'])],
    ]) +
    minutes(rows(v['agenda'])) +
    `<h2>ALINAN KARARLAR</h2>${numbered(lines(v['decisions']))}` +
    signatures(lines(v['people'])),
};

const sok: DocTemplate = {
  id: 'sok',
  emoji: '🏫',
  title: 'Şube öğretmenler kurulu (ŞÖK) tutanağı',
  description: 'Şube öğretmenleri toplantısı; sınıfın başarı ve devam durumu sınıf verilerinden doldurulur.',
  fields: [
    ...commonFields,
    { key: 'className', label: 'Sınıf / şube', kind: 'text', half: true },
    { key: 'chair', label: 'Sınıf rehber öğretmeni', kind: 'text', half: true },
    { key: 'date', label: 'Tarih', kind: 'date', half: true },
    { key: 'time', label: 'Saat', kind: 'time', half: true },
    { key: 'people', label: 'Katılan öğretmenler', kind: 'lines', hint: 'Her satıra "Ad Soyad - Ders"' },
    { key: 'agenda', label: 'Gündem ve görüşmeler', kind: 'table', columns: ['Gündem maddesi', 'Görüşme'] },
    { key: 'students', label: 'Özel olarak ele alınan öğrenciler', kind: 'table', columns: ['Öğrenci', 'Durum', 'Alınacak önlem'] },
    { key: 'decisions', label: 'Alınan kararlar', kind: 'lines' },
  ],
  defaults: (ctx) => ({
    ...common(ctx),
    className: ctx.className,
    chair: ctx.teacher,
    date: today(),
    time: '15:00',
    people: ctx.teacher ? [`${ctx.teacher} - Sınıf Rehber Öğretmeni`] : [],
    agenda: [
      ['Açılış ve yoklama', ''],
      ['Şubenin genel başarı durumunun değerlendirilmesi', ctx.successSummary || ''],
      ['Devam-devamsızlık durumu', ctx.attendanceSummary || ''],
      ['Başarısı düşük öğrenciler için alınacak önlemler', ''],
      ['Davranış ve uyum sorunları; rehberlik servisine yönlendirme', ''],
      ['Dilek ve temenniler', ''],
    ],
    students: [],
    decisions: ['Başarısı düşük öğrencilere ders içi destek ve telafi çalışması yapılmasına,', 'Devamsızlığı fazla olan öğrencilerin velileriyle görüşülmesine karar verilmiştir.'],
  }),
  render: (v, ctx) =>
    header(ctx, `${(str(v['className']) || '').toLocaleUpperCase('tr')} ŞUBESİ ŞUBE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI`, v) +
    metaTable([
      ['Tarih / Saat', `${trDate(str(v['date']))} ${str(v['time'])}`],
      ['Sınıf rehber öğretmeni', str(v['chair'])],
      ['Katılanlar', lines(v['people']).join(', ')],
    ]) +
    minutes(rows(v['agenda'])) +
    (rows(v['students']).length ? `<h2>ÖZEL OLARAK ELE ALINAN ÖĞRENCİLER</h2>${tableHtml(['Öğrenci', 'Durum', 'Alınacak önlem'], rows(v['students']))}` : '') +
    `<h2>ALINAN KARARLAR</h2>${numbered(lines(v['decisions']))}` +
    signatures(lines(v['people'])),
};

const MONTHS = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'];
function guidanceRows(grade: number | null): string[][] {
  const g = grade ?? 5;
  const lvl = g <= 4 ? 'ilk' : g <= 8 ? 'orta' : 'lise';
  const plan: Record<string, string[]> = {
    ilk: [
      'Okula uyum ve tanışma etkinlikleri; sınıf kurallarının birlikte belirlenmesi',
      'Duygularımı tanıyorum; arkadaşlık ilişkileri',
      'Kişisel güvenlik ve beden mahremiyeti',
      'Zamanı planlama ve ödev alışkanlığı',
      'Dönem değerlendirmesi; karne ve başarı',
      'Farklılıklara saygı; paylaşma ve yardımlaşma',
      'Çevremdeki meslekler',
      'Akran zorbalığı ile baş etme',
      'Sağlıklı yaşam ve ekran süresi',
      'Yıl sonu değerlendirmesi; tatil önerileri',
    ],
    orta: [
      'Okula ve sınıfa uyum; tanışma, sınıf kuralları',
      'Verimli ders çalışma teknikleri',
      'Ergenlik dönemi ve duygu yönetimi',
      'Akran zorbalığı ve güvenli internet kullanımı',
      'Dönem değerlendirmesi; hedef belirleme',
      'İletişim becerileri ve çatışma çözme',
      'Meslekleri tanıma; ilgi ve yetenekler',
      'Sınav kaygısı ile baş etme; LGS ve tercih (8. sınıf)',
      'Bağımlılıkla mücadele; sağlıklı yaşam',
      'Yıl sonu değerlendirmesi; yaz tatili planı',
    ],
    lise: [
      'Okula uyum; yönetmelik, devam ve sınıf geçme bilgilendirmesi',
      'Etkili ders çalışma ve zaman yönetimi',
      'Kariyer planlama: ilgi, yetenek ve değerler',
      'Güvenli internet ve dijital ayak izi',
      'Dönem değerlendirmesi; hedef belirleme',
      'Alan / ders seçimi ve meslekler',
      'Üniversite ve meslek tanıtımı; YKS hazırlığı',
      'Stres ve sınav kaygısı ile baş etme',
      'Bağımlılıkla mücadele; sağlıklı yaşam',
      'Yıl sonu değerlendirmesi',
    ],
  };
  return MONTHS.map((m, i) => [m, plan[lvl][i], 'Sınıf rehber öğretmeni', '']);
}

const rehberlik: DocTemplate = {
  id: 'rehberlik',
  emoji: '🧭',
  title: 'Sınıf rehberlik yıllık çalışma planı',
  description: 'Aylara göre rehberlik etkinlikleri; sınıf düzeyine göre hazır öneriyle gelir.',
  fields: [
    ...commonFields,
    { key: 'className', label: 'Sınıf / şube', kind: 'text', half: true },
    { key: 'teacher', label: 'Sınıf rehber öğretmeni', kind: 'text', half: true },
    { key: 'plan', label: 'Plan', kind: 'table', columns: ['Ay', 'Etkinlik / konu', 'Uygulayan', 'Açıklama'] },
  ],
  defaults: (ctx) => ({ ...common(ctx), className: ctx.className, teacher: ctx.teacher, plan: guidanceRows(ctx.grade) }),
  render: (v, ctx) =>
    header(ctx, `${(str(v['className']) || '').toLocaleUpperCase('tr')} SINIFI REHBERLİK YILLIK ÇALIŞMA PLANI`, v) +
    tableHtml(['Ay', 'Etkinlik / konu', 'Uygulayan', 'Açıklama'], rows(v['plan'])) +
    `<table class="sigs"><tr><td class="sig">${esc(str(v['teacher']))}<br><small>Sınıf Rehber Öğretmeni</small><br><br>İmza</td><td class="sig">……………………<br><small>Okul Rehber Öğretmeni</small><br><br>İmza</td><td class="sig">……………………<br><small>Okul Müdürü</small><br><br>Uygundur</td></tr></table>`,
};

const bep: DocTemplate = {
  id: 'bep',
  emoji: '🧩',
  title: 'Bireyselleştirilmiş eğitim programı (BEP)',
  description: 'Kaynaştırma öğrencisi için BEP: performans, uzun ve kısa dönemli amaçlar. Bilgiler yalnızca bu cihazda tutulur.',
  private: true,
  fields: [
    ...commonFields,
    { key: 'student', label: 'Öğrenci adı soyadı', kind: 'text', half: true },
    { key: 'className', label: 'Sınıf', kind: 'text', half: true },
    { key: 'birth', label: 'Doğum tarihi', kind: 'date', half: true },
    { key: 'diagnosis', label: 'Eğitsel tanı', kind: 'text', half: true },
    { key: 'period', label: 'BEP süresi', kind: 'text', half: true, hint: 'Örn. 2026-2027 1. dönem' },
    { key: 'subject', label: 'Ders', kind: 'text', half: true },
    { key: 'team', label: 'BEP geliştirme birimi', kind: 'lines', hint: 'Her satıra "Ad Soyad - Görev"' },
    { key: 'performance', label: 'Mevcut performans düzeyi', kind: 'textarea', hint: 'Öğrencinin yapabildikleri ve desteklenmesi gerekenler' },
    { key: 'goals', label: 'Uzun ve kısa dönemli amaçlar', kind: 'table', columns: ['Uzun dönemli amaç', 'Kısa dönemli amaç', 'Yöntem / materyal', 'Başlama – bitiş', 'Değerlendirme'] },
    { key: 'family', label: 'Aile ile işbirliği', kind: 'textarea' },
    { key: 'evaluation', label: 'Değerlendirme ve sonuç', kind: 'textarea' },
  ],
  defaults: (ctx) => ({
    ...common(ctx),
    student: '',
    className: ctx.className,
    birth: '',
    diagnosis: '',
    period: `${ctx.year} 1. dönem`,
    subject: ctx.subject,
    team: [
      '…………………… - Okul Müdürü / Müdür Yardımcısı',
      `${ctx.teacher || '……………………'} - Sınıf / Ders Öğretmeni`,
      '…………………… - Rehber Öğretmen',
      '…………………… - Veli',
    ],
    performance: '',
    goals: [['', '', 'Doğrudan öğretim, somut materyal', '', 'Gözlem, kontrol listesi']],
    family: 'Evde yapılacak destek çalışmaları veliyle paylaşılacak, ayda bir görüşme yapılacaktır.',
    evaluation: '',
  }),
  render: (v, ctx) =>
    header(ctx, 'BİREYSELLEŞTİRİLMİŞ EĞİTİM PROGRAMI (BEP)', v) +
    metaTable([
      ['Öğrenci', str(v['student'])],
      ['Sınıf', str(v['className'])],
      ['Doğum tarihi', trDate(str(v['birth']))],
      ['Eğitsel tanı', str(v['diagnosis'])],
      ['BEP süresi', str(v['period'])],
      ['Ders', str(v['subject'])],
    ]) +
    `<h2>MEVCUT PERFORMANS DÜZEYİ</h2><p>${nl(str(v['performance']) || '…')}</p>` +
    `<h2>AMAÇLAR</h2>${tableHtml(['Uzun dönemli amaç', 'Kısa dönemli amaç', 'Yöntem / materyal', 'Başlama – bitiş', 'Değerlendirme'], rows(v['goals']))}` +
    `<h2>AİLE İLE İŞBİRLİĞİ</h2><p>${nl(str(v['family']) || '…')}</p>` +
    `<h2>DEĞERLENDİRME</h2><p>${nl(str(v['evaluation']) || '…')}</p>` +
    `<h2>BEP GELİŞTİRME BİRİMİ</h2>${signatures(lines(v['team']))}`,
};

export const DOC_TEMPLATES: DocTemplate[] = [zumre, veli, sok, rehberlik, bep];

const STYLE =
  'body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#111}h1{font-size:13pt;text-align:center;line-height:1.35}h2{font-size:11.5pt;margin:14pt 0 4pt}' +
  'table{border-collapse:collapse;width:100%;margin:6pt 0}td,th{border:1px solid #444;padding:4pt 6pt;vertical-align:top;text-align:left}th{background:#eef2f7}' +
  'table.meta th{width:30%}table.sigs td{border:none;text-align:center;padding-top:18pt}.sig small{color:#444}.approve{text-align:center;margin-top:24pt}ol{margin:4pt 0 4pt 18pt}p{margin:4pt 0}';

export function docHtml(t: DocTemplate, v: DocValues, ctx: DocContext): string {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>${STYLE}</style></head><body>${t.render(v, ctx)}</body></html>`;
}

/** Class numbers → one sentence for the ŞÖK / veli toplantısı minutes. */
export function successText(className: string, studentCount: number, averages: (number | null)[]): string {
  const vals = averages.filter((x): x is number => x !== null);
  if (!vals.length) return '';
  const mean = Math.round(vals.reduce((s, x) => s + x, 0) / vals.length);
  const low = vals.filter((x) => x < 50).length;
  const high = vals.filter((x) => x >= 85).length;
  return `${className || 'Şube'} ${studentCount} öğrenciden oluşmaktadır. Sınıfın not ortalaması ${mean}’dir; ${high} öğrenci 85 ve üzeri, ${low} öğrenci 50’nin altında ortalamaya sahiptir.`;
}

export function attendanceText(rows: { name: string; yok: number; days: number }[]): string {
  const withDays = rows.filter((r) => r.days > 0);
  if (!withDays.length) return '';
  const total = withDays.reduce((s, r) => s + r.yok, 0);
  const top = [...withDays].filter((r) => r.yok >= 3).sort((a, b) => b.yok - a.yok).slice(0, 5);
  return `Yoklama kayıtlarına göre toplam ${total} gün devamsızlık vardır.` + (top.length ? ` Devamsızlığı fazla olan öğrenciler: ${top.map((r) => `${r.name} (${r.yok} gün)`).join(', ')}.` : ' Devamsızlığı dikkat çeken öğrenci yoktur.');
}
