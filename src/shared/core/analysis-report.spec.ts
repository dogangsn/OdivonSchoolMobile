// OTOMATIK KOPYA: OdivonSchool/src/app/core/analysis-report.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  AnalysisRecord,
  AnalysisTemplate,
  PRESETS,
  callName,
  commentInputFor,
  draftAnalysisComment,
  dySummary,
  dyTotal,
  entryComplete,
  entryErrors,
  estimateHeight,
  fixNumberSuffixes,
  level,
  net,
  numberSuffix,
  parseScoreCell,
  puanSummary,
  readingLevel,
  recordFromTemplate,
  sortRecords,
  subjectKey,
  templateErrors,
  validateDY,
  gridColumns,
  entryFromCells,
  cellsFromEntry,
  cellError,
  parsePasteBlock,
  ANALYSIS_COMMENT_MAX,
} from './analysis-report';

// Takma isimler: gerçek öğrenci adı kullanılmaz.
const tpl = (i: number): AnalysisTemplate => ({ ...PRESETS[i], id: 't' + i, ownerId: 'o', createdAt: 1, updatedAt: 1 });

function weekly(id: string, week: number | null, results: AnalysisRecord['results'], createdAt = 1): AnalysisRecord {
  const r = recordFromTemplate(tpl(0), id, `${week}. hafta`, createdAt);
  r.week = week;
  r.results = results;
  return r;
}
const dy = (tr: [number, number], mat: [number, number], fen: [number, number], hayat: [number, number]) => ({
  dy: { tr: { d: tr[0], y: tr[1] }, mat: { d: mat[0], y: mat[1] }, fen: { d: fen[0], y: fen[1] }, hayat: { d: hayat[0], y: hayat[1] } },
});

describe('analysis-report', () => {
  it('subjectKey sadeleştirir ve çakışmayı numaralar', () => {
    expect(subjectKey('Fen Bilimleri')).toBe('fen-bilimleri');
    expect(subjectKey('Türkçe')).toBe('turkce');
    expect(subjectKey('Türkçe', ['turkce'])).toBe('turkce-2');
    expect(subjectKey('  ')).toBe('ders');
  });

  it('callName soyadını atar', () => {
    expect(callName('Ayla Deniz Kaya')).toBe('Ayla Deniz');
    expect(callName('Bora')).toBe('Bora');
    expect(callName('')).toBe('Öğrencimiz');
  });

  it('recordFromTemplate biçimi kopyalar', () => {
    const r = recordFromTemplate(tpl(2), 'r1', '1. Hikâye Seti', 5);
    expect(r.kind).toBe('puan');
    expect(r.items.length).toBe(10);
    expect(r.items[0].status).toBe('okundu');
    expect(r.subjects).toEqual([]);
    const d = recordFromTemplate(tpl(1), 'r2', '', 5);
    expect(d.title).toBe(PRESETS[1].name);
    expect(d.ranks).toBeTrue();
    expect(d.subjects).not.toBe(PRESETS[1].subjects);
  });

  it('templateErrors eksikleri bulur', () => {
    expect(templateErrors(tpl(0))).toEqual([]);
    expect(templateErrors({ ...tpl(0), name: ' ' }).length).toBe(1);
    expect(templateErrors({ ...tpl(0), subjects: [{ key: 'a', name: 'A', questions: 0 }] }).length).toBe(1);
    expect(templateErrors({ ...tpl(2), items: [] }).length).toBe(1);
  });

  it('validateDY', () => {
    expect(validateDY({ d: 8, y: 2 }, 10)).toBeNull();
    expect(validateDY({ d: 9, y: 2 }, 10)).toContain('10');
    expect(validateDY({ d: -1, y: 0 }, 10)).toBe('Negatif olamaz');
    expect(validateDY(undefined, 10)).toBeNull();
  });

  it('parseScoreCell okumadı işaretlerini null yapar', () => {
    expect(parseScoreCell('x', 100)).toBeNull();
    expect(parseScoreCell('-', 100)).toBeNull();
    expect(parseScoreCell('→', 100)).toBeNull();
    expect(parseScoreCell('', 100)).toBeNull();
    expect(parseScoreCell('92', 100)).toBe(92);
    expect(parseScoreCell('87,5', 100)).toBe(87.5);
    expect(parseScoreCell('120', 100)).toBeUndefined();
    expect(parseScoreCell('abc', 100)).toBeUndefined();
  });

  it('net kuralları', () => {
    expect(net(40, 8, 'none')).toBe(40);
    expect(net(40, 8, '4y1d')).toBe(38);
    expect(net(40, 9, '3y1d')).toBe(37);
  });

  it('dyTotal yalnız tam girdide hesaplar', () => {
    const r = weekly('w', 3, { a: dy([8, 2], [7, 1], [8, 0], [5, 1]), b: { dy: { tr: { d: 8, y: 2 } } }, c: null });
    const t = dyTotal(r, r.results['a'])!;
    expect(t.d).toBe(28);
    expect(t.y).toBe(4);
    expect(t.empty).toBe(0);
    expect(t.pct).toBe(88);
    expect(dyTotal(r, r.results['b'])).toBeNull();
    expect(dyTotal(r, r.results['c'])).toBeNull();
    expect(entryComplete(r, r.results['b'])).toBeFalse();
  });

  it('entryErrors aşan hücreyi ve dereceyi yakalar', () => {
    const r = recordFromTemplate(tpl(1), 'e', 'D1');
    r.participation = { sinif: 17 };
    const e = entryErrors(r, { dy: { tr: { d: 14, y: 3 } }, ranks: { sinif: 18 }, percentile: 120 });
    expect(e.some((x) => x.startsWith('Türkçe'))).toBeTrue();
    expect(e.some((x) => x.includes('Sınıf'))).toBeTrue();
    expect(e.some((x) => x.includes('Yüzdelik'))).toBeTrue();
  });

  it('puanSummary okunanların ortalaması, sıradakiler eksik sayılmaz', () => {
    const r = recordFromTemplate(tpl(2), 'k', 'Set');
    r.items.forEach((it, i) => (it.status = i < 5 ? 'okundu' : 'sirada'));
    const s = puanSummary(r, { items: [90, 80, null, 100, null, null, null] });
    expect(s.read).toBe(3);
    expect(s.missing).toBe(2);
    expect(s.pending).toBe(5);
    expect(s.average).toBe(90);
    expect(puanSummary(r, null).average).toBeNull();
  });

  it('level ve readingLevel bantları', () => {
    expect(level(95)).toBe('turkuaz');
    expect(level(80)).toBe('yesil');
    expect(level(60)).toBe('sari');
    expect(level(59)).toBe('kirmizi');
    expect(level(null)).toBe('yok');
    expect(readingLevel(90)).toBe('yesil');
    expect(readingLevel(40)).toBe('kirmizi');
    expect(readingLevel(70)).toBe('sari');
  });

  it('sortRecords hafta numarasına göre, tarih yanlış olsa da', () => {
    const a = weekly('a', 8, {});
    a.date = '2026-10-01';
    const b = weekly('b', 7, {});
    b.date = '2026-10-20';
    const c = weekly('c', null, {}, 0);
    expect(sortRecords([c, a, b]).map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('dySummary girmediği haftayı ortalamaya katmaz, trendi ve dersleri bulur', () => {
    const recs = [
      weekly('w3', 3, { u: dy([6, 4], [6, 2], [6, 2], [4, 2]) }),
      weekly('w4', 4, { u: null }),
      weekly('w7', 7, { u: dy([10, 0], [8, 0], [7, 1], [6, 0]) }),
    ];
    const s = dySummary(recs, 'u');
    expect(s.counted).toBe(2);
    expect(s.average).toBe(Math.round((69 + 97) / 2));
    expect(s.trend).toBe(97 - 69);
    expect(s.best).toBe('Matematik');
    expect(s.weakest).toBe('Türkçe');
    expect(dySummary(recs, 'yok').average).toBeNull();
  });

  it('numberSuffix ve fixNumberSuffixes', () => {
    expect(numberSuffix('47', 'den')).toBe('den');
    expect(numberSuffix('40', 'den')).toBe('tan');
    expect(numberSuffix('49', 'e')).toBe('a');
    expect(numberSuffix('47', 'e')).toBe('ye');
    expect(numberSuffix('50', 'e')).toBe('ye');
    expect(numberSuffix('100', 'den')).toBe('den');
    expect(numberSuffix('43', 'e')).toBe('e');
    expect(numberSuffix('16', 'lik')).toBe('lık');
    expect(numberSuffix('20', 'lik')).toBe('lik');
    expect(numberSuffix('10', 'lik')).toBe('luk');
    expect(numberSuffix('3', 'lik')).toBe('lük');
    expect(fixNumberSuffixes("netini 40'den 49'e yükseltti")).toBe("netini 40'tan 49'a yükseltti");
  });

  it('draftAnalysisComment ad ile başlar, olumlu ve sınırlı', () => {
    const recs = [weekly('w3', 3, { u: dy([6, 4], [6, 2], [6, 2], [4, 2]) }), weekly('w7', 7, { u: dy([10, 0], [8, 0], [7, 1], [6, 0]) })];
    const e1 = recordFromTemplate(tpl(1), 'd1', 'D1', 1);
    e1.results = { u: { dy: { tr: { d: 12, y: 3 }, mat: { d: 12, y: 3 }, fen: { d: 9, y: 1 }, hayat: { d: 9, y: 1 }, ing: { d: 5, y: 0 } }, percentile: 30 } };
    const e2 = recordFromTemplate(tpl(1), 'd2', 'D2', 2);
    e2.results = { u: { dy: { tr: { d: 13, y: 2 }, mat: { d: 13, y: 2 }, fen: { d: 9, y: 1 }, hayat: { d: 9, y: 1 }, ing: { d: 5, y: 0 } }, percentile: 20 } };
    const k = recordFromTemplate(tpl(2), 'k', 'Set', 1);
    k.results = { u: { items: [90, 95, null, 85, 100, 90, 80, 95, 90, 100] } };
    const input = commentInputFor('u', 'Ayla Deniz', [
      { kind: 'dy', records: recs },
      { kind: 'deneme', records: [e2, e1] },
      { kind: 'puan', records: [k] },
    ]);
    expect(input.exams.map((x) => x.net)).toEqual([47, 49]);
    const text = draftAnalysisComment(input);
    expect(text.startsWith('Ayla Deniz, ')).toBeTrue();
    expect(text).toContain("47'den 49'a");
    expect(text).toContain("ilk %20'lik");
    expect(text).toContain('belirgin');
    expect(text).toContain('1 kitabı');
    expect(text.length).toBeLessThanOrEqual(ANALYSIS_COMMENT_MAX);
  });

  it('draftAnalysisComment verisiz öğrencide de nazik bir cümle yazar', () => {
    const t = draftAnalysisComment({ name: 'Bora', dy: null, exams: [], reading: [] });
    expect(t.startsWith('Bora, ')).toBeTrue();
  });

  it('estimateHeight tipik rapor bütçeye sığar', () => {
    const h = estimateHeight([
      { kind: 'dy', count: 4, subjects: 4, items: 0 },
      { kind: 'deneme', count: 2, subjects: 5, items: 0 },
      { kind: 'puan', count: 2, subjects: 0, items: 10 },
    ]);
    expect(h).toBeLessThanOrEqual(1030);
    expect(estimateHeight([{ kind: 'dy', count: 12, subjects: 4, items: 0 }, { kind: 'deneme', count: 4, subjects: 5, items: 0 }])).toBeGreaterThan(1030);
  });
});

describe('analysis-report ızgara', () => {
  it('gridColumns türüne göre sütun üretir', () => {
    expect(gridColumns(recordFromTemplate(tpl(0), 'a', 'x')).length).toBe(8);
    const d = recordFromTemplate(tpl(1), 'b', 'x');
    expect(gridColumns(d).map((c) => c.key)).toContain('r.genel');
    expect(gridColumns(d).length).toBe(10 + 1 + 5 + 1);
    const k = recordFromTemplate(tpl(2), 'c', 'x');
    k.items[9].status = 'sirada';
    expect(gridColumns(k)[9].disabled).toBeTrue();
  });

  it('entryFromCells / cellsFromEntry gidiş-dönüş', () => {
    const r = recordFromTemplate(tpl(1), 'b', 'x');
    const cells = { 'tr.d': '12', 'tr.y': '3', 'mat.d': '10', 'fen.d': '9', 'fen.y': '1', 'hayat.d': '8', 'hayat.y': '2', 'ing.d': '5', score: '464,5', 'r.sinif': '2', 'r.genel': '1500', pct: '25' };
    const e = entryFromCells(r, cells)!;
    expect(e.dy!['mat']).toEqual({ d: 10, y: 0 });
    expect(e.score).toBe(464.5);
    expect(e.ranks).toEqual({ sinif: 2, genel: 1500 });
    expect(e.percentile).toBe(25);
    expect(entryComplete(r, e)).toBeTrue();
    const back = cellsFromEntry(r, e);
    expect(back['mat.y']).toBe('0');
    expect(back['score']).toBe('464,5');
    expect(entryFromCells(r, {})).toBeUndefined();
    expect(entryFromCells(r, { 'tr.d': ' ' })).toBeUndefined();
  });

  it('puan satırı: x okumadı', () => {
    const k = recordFromTemplate(tpl(2), 'c', 'x');
    const e = entryFromCells(k, { i0: '95', i1: 'x', i2: '-' })!;
    expect(e.items!.slice(0, 3)).toEqual([95, null, null]);
  });

  it('cellError', () => {
    const r = recordFromTemplate(tpl(0), 'a', 'x');
    const cols = gridColumns(r);
    expect(cellError(r, cols[0], { 'tr.d': '8', 'tr.y': '3' })).toContain('10');
    expect(cellError(r, cols[0], { 'tr.d': '8', 'tr.y': '2' })).toBeNull();
    expect(cellError(r, cols[0], { 'tr.d': '8,5' })).toBe('Tam sayı');
    expect(cellError(r, cols[0], { 'tr.d': '11' })).toBe('En fazla 10');
    const k = recordFromTemplate(tpl(2), 'c', 'x');
    expect(cellError(k, gridColumns(k)[0], { i0: '120' })).not.toBeNull();
    expect(cellError(k, gridColumns(k)[0], { i0: 'x' })).toBeNull();
  });

  it('parsePasteBlock', () => {
    expect(parsePasteBlock('8\t2\n7\t1\r\n')).toEqual([['8', '2'], ['7', '1']]);
  });
});
