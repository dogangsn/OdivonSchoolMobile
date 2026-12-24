/** Bireysel Analiz Formu yazdırma: web print/analysis-report sayfasının HTML karşılığı (her öğrenci tek A4). */
import { esc } from '@/features/tools/kit';
import {
  RANK_KEYS,
  RANK_LABEL,
  callName,
  dySummary,
  dyTotal,
  entryComplete,
  level,
  net,
  puanSummary,
  readingLevel,
  sortRecords,
  type AnalysisKind,
  type AnalysisRecord,
  type AnalysisReport,
  type ReportSection,
} from '@/shared/core/analysis-report';

export interface ResolvedSection {
  s: ReportSection;
  records: AnalysisRecord[];
  subjects: string[];
  color: string;
}

export function resolveSections(report: AnalysisReport, records: AnalysisRecord[]): ResolvedSection[] {
  const byId = new Map(records.map((x) => [x.id, x]));
  return report.sections.map((s) => {
    const recs = sortRecords(
      s.recordIds.map((id) => byId.get(id)).filter((x): x is AnalysisRecord => !!x && x.kind === s.kind)
    );
    const subjects: string[] = [];
    for (const rec of recs) for (const sub of rec.subjects) if (!subjects.includes(sub.name)) subjects.push(sub.name);
    const fallback: Record<AnalysisKind, string> = { dy: 'yesil', deneme: 'pembe', puan: 'mor' };
    return { s, records: recs, subjects, color: recs[0]?.color ?? fallback[s.kind] };
  });
}

export const nickOf = (report: AnalysisReport, uid: string, full: string) =>
  (report.nicknames[uid] || '').trim() || callName(full);

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : String(Math.round(n * 100) / 100).replace('.', ',');

function dyBlock(rs: ResolvedSection, uid: string) {
  const rows = rs.records
    .map((rec) => {
      const e = rec.results[uid];
      const ok = entryComplete(rec, e);
      const t = ok ? dyTotal(rec, e) : null;
      if (!t)
        return `<tr><td class="t">${esc(rec.title)}</td><td colspan="${rs.subjects.length + 1}" class="none">— Sonuç girilmedi</td><td>—</td></tr>`;
      const cells = rs.subjects
        .map((name) => {
          const sub = rec.subjects.find((x) => x.name === name);
          const v = sub ? e!.dy![sub.key] : undefined;
          return `<td>${v ? `${v.d}D / ${v.y}Y` : '–'}</td>`;
        })
        .join('');
      return `<tr><td class="t">${esc(rec.title)}</td>${cells}<td class="tot">${t.d}D / ${t.y}Y</td><td><span class="bar" data-level="${level(
        t.pct
      )}"><i style="width:${t.pct}%"></i></span> <b data-level="${level(t.pct)}">%${t.pct}</b></td></tr>`;
    })
    .join('');
  const avg = dySummary(rs.records, uid).average;
  return `<section class="blk" data-color="${rs.color}"><div class="bh"><h3>${esc(rs.s.title)}</h3><span>Ortalama Başarı: <b>${
    avg === null ? '—' : '%' + avg
  }</b></span></div><table class="dy"><thead><tr><th class="t">Değerlendirme</th>${rs.subjects
    .map((n) => `<th>${esc(n)}</th>`)
    .join('')}<th>Toplam</th><th>Başarı</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function examCards(rs: ResolvedSection, uid: string) {
  const cards = rs.records
    .map((rec) => {
      const e = rec.results[uid];
      const t = dyTotal(rec, e);
      const head = `<div class="ch"><h4>${esc(rec.title)}</h4>${
        t && rec.score && e?.score !== null && e?.score !== undefined ? `<span>Puan <b>${fmt(e.score)}</b></span>` : ''
      }</div>`;
      if (!t)
        return `<div class="card2" data-color="${rec.color}">${head}<p class="none">Öğrenci bu sınava katılmamıştır.</p></div>`;
      const subj = rec.subjects
        .map((sub) => {
          const v = e!.dy![sub.key];
          return v
            ? `<tr><td>${esc(sub.name)}</td><td class="n"><b>${fmt(net(v.d, v.y, rec.netRule))}</b> net</td><td class="n">${v.d}D ${v.y}Y</td></tr>`
            : '';
        })
        .join('');
      const ranks = rec.ranks
        ? `<div class="ranks">${RANK_KEYS.map(
            (k) =>
              `<div><span>${RANK_LABEL[k]}</span><b>${e?.ranks?.[k] ?? '—'}</b>${
                rec.participation[k] ? `<small>/ ${rec.participation[k]}</small>` : ''
              }</div>`
          ).join('')}${
            e?.percentile !== null && e?.percentile !== undefined
              ? `<div><span>Dilim</span><b>%${fmt(e.percentile)}</b></div>`
              : ''
          }</div>`
        : '';
      return `<div class="card2" data-color="${rec.color}">${head}<div class="strip"><div><span>Doğru</span><b>${t.d}</b></div><div><span>Yanlış</span><b>${
        t.y
      }</b></div><div><span>Net</span><b>${fmt(t.net)}</b></div></div><table class="subj">${subj}</table>${ranks}</div>`;
    })
    .join('');
  return `<section class="wrap"><h3 class="wt">${esc(rs.s.title)}</h3><div class="cards">${cards}</div></section>`;
}

function setCards(rs: ResolvedSection, uid: string) {
  const cards = rs.records
    .map((rec) => {
      const vals = rec.results[uid]?.items ?? [];
      const boxes = rec.items
        .map((it, i) => {
          const v = vals[i];
          const val =
            it.status === 'sirada'
              ? '<em>Sırada</em>'
              : v === null || v === undefined
                ? '<em>Okunmadı</em>'
                : `<b data-level="${readingLevel(v, rec.maxScore)}">${fmt(v)}</b>`;
          return `<div class="book"><span>${i + 1}. ${esc(it.title)}</span>${val}</div>`;
        })
        .join('');
      const avg = puanSummary(rec, rec.results[uid]).average;
      return `<div class="card2" data-color="${rec.color}"><div class="ch"><h4>${esc(rec.title)}</h4><span>Ortalama <b>${
        avg === null ? '—' : avg
      }</b></span></div><div class="books">${boxes}</div></div>`;
    })
    .join('');
  return `<section class="wrap"><h3 class="wt">${esc(rs.s.title)}</h3><div class="cards">${cards}</div></section>`;
}

export function analysisSheetsHtml(
  report: AnalysisReport,
  className: string,
  sections: ResolvedSection[],
  students: { uid: string; displayName: string }[]
): string {
  const m = /^(\d{4})-(\d{4})/.exec(report.term ?? '');
  const year = m ? `${m[1]}-${m[2]}` : '';
  const termNo = (report.term ?? '').endsWith('-2') ? '2. Dönem' : '1. Dönem';
  return students
    .map((st) => {
      const body = sections
        .filter((rs) => rs.records.length)
        .map((rs) =>
          rs.s.kind === 'dy'
            ? dyBlock(rs, st.uid)
            : rs.s.kind === 'deneme'
              ? examCards(rs, st.uid)
              : setCards(rs, st.uid)
        )
        .join('');
      return `<article class="sheet"><header><div class="logo">${
        report.logo ? `<img src="${report.logo}"/>` : '<span>LOGO</span>'
      }</div><div><small>${year} Eğitim-Öğretim Yılı · ${termNo}</small><h2>${esc(report.title)}</h2></div></header>
<dl class="id"><div><dt>Öğrenci Adı Soyadı</dt><dd>${esc(st.displayName)}</dd></div><div><dt>Sınıf / Şube</dt><dd>${esc(
        className
      )}</dd></div><div><dt>Okul</dt><dd>${esc(report.schoolName || '—')}</dd></div><div><dt>Sınıf Öğretmeni</dt><dd>${esc(
        report.teacherName || '—'
      )}</dd></div></dl>${body}
<section class="blk op" data-color="mavi"><div><h3>Öğretmen Görüşü</h3><p>${esc(
        report.comments[st.uid] ?? ''
      )}</p></div><div class="sign"><span>Sınıf Öğretmeni</span><b>${esc(report.teacherName)}</b><i></i><small>İmza</small></div></section></article>`;
    })
    .join('');
}

export const ANALYSIS_CSS = `
@page{size:A4;margin:10mm}body{margin:0;font-size:11px}
.sheet{page-break-after:always;padding:4px 2px}.sheet:last-child{page-break-after:auto}
header{display:flex;gap:12px;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:6px;margin-bottom:8px}
header h2{margin:2px 0 0;font-size:16px}header small{color:#64748b;font-weight:700}
.logo{width:56px;height:56px;border:1px dashed #cbd5e1;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:10px;overflow:hidden}.logo img{max-width:100%;max-height:100%}
.id{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin:0 0 10px}.id div{display:flex;gap:6px}.id dt{color:#64748b;font-weight:700}.id dd{margin:0;font-weight:800}
[data-color=yesil]{--bg:#ecfdf5;--bd:#a7f3d0;--tx:#047857}[data-color=pembe]{--bg:#fdf2f8;--bd:#fbcfe8;--tx:#be185d}[data-color=amber]{--bg:#fffbeb;--bd:#fde68a;--tx:#b45309}[data-color=mor]{--bg:#f5f3ff;--bd:#ddd6fe;--tx:#6d28d9}[data-color=turuncu]{--bg:#fff7ed;--bd:#fed7aa;--tx:#c2410c}[data-color=mavi]{--bg:#f0f9ff;--bd:#bae6fd;--tx:#0369a1}[data-color=gri]{--bg:#f8fafc;--bd:#e2e8f0;--tx:#334155}
.blk{background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:8px 10px;margin-bottom:8px;break-inside:avoid}
.bh{display:flex;justify-content:space-between;align-items:center;color:var(--tx)}h3{margin:0 0 4px;font-size:12px;color:var(--tx,#0f172a)}
table{width:100%;border-collapse:collapse}th,td{padding:3px 4px;text-align:center;border-bottom:1px solid #e2e8f0}th{font-size:10px;color:#475569}.t{text-align:left}.tot{font-weight:800}.none{color:#94a3b8;font-style:italic;text-align:left}
.bar{display:inline-block;vertical-align:middle;width:50px;height:6px;border-radius:9px;background:#e2e8f0;overflow:hidden}.bar i{display:block;height:100%;background:var(--lv)}
[data-level=turkuaz]{--lv:#06b6d4;color:#0e7490}[data-level=yesil]{--lv:#10b981;color:#047857}[data-level=sari]{--lv:#f59e0b;color:#b45309}[data-level=kirmizi]{--lv:#ef4444;color:#b91c1c}
.wrap{break-inside:avoid;margin-bottom:8px}.wt{color:#0f172a}.cards{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.card2{background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:8px}.ch{display:flex;justify-content:space-between;color:var(--tx)}.ch h4{margin:0 0 4px;font-size:12px}
.strip{display:flex;gap:6px;margin:4px 0}.strip div{flex:1;background:#fff;border-radius:8px;padding:3px;text-align:center}.strip span,.ranks span{display:block;font-size:9px;color:#64748b}
.subj td{text-align:left}.subj .n{text-align:right}.ranks{display:flex;gap:4px;margin-top:4px}.ranks div{flex:1;background:#fff;border-radius:8px;padding:2px;text-align:center}.ranks small{color:#94a3b8;font-size:9px}
.books{display:grid;grid-template-columns:1fr 1fr;gap:4px}.book{display:flex;justify-content:space-between;background:#fff;border-radius:8px;padding:3px 6px}.book span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:70%}.book em{color:#94a3b8;font-size:10px}
.op{display:flex;gap:12px}.op>div:first-child{flex:1}.op p{margin:0;line-height:1.45;white-space:pre-wrap;min-height:48px}
.sign{width:120px;text-align:center;display:flex;flex-direction:column;gap:2px;font-size:10px;color:#475569}.sign i{display:block;height:30px;border-bottom:1px solid #94a3b8}
`;
