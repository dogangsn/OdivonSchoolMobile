/**
 * Mobilde .xlsx / .csv okuma (okul toplu öğrenci yükleme). Web xlsx-reader'ı DecompressionStream ve
 * DOMParser ister; Hermes'te ikisi de yok. Burada zip fflate ile açılır, XML düzenli ifadeyle okunur.
 */
import { strFromU8, unzipSync } from 'fflate';

import { parseDelimited } from '@/shared/core/xlsx-reader';

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

const texts = (xml: string) =>
  [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('');

function colIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function readXlsxBytes(buf: Uint8Array): string[][] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(buf, {
      filter: (f) => f.name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/[^/]+\.xml$/.test(f.name),
    });
  } catch {
    throw new Error('Dosya okunamadı (geçerli bir .xlsx değil).');
  }
  const sheetName =
    'xl/worksheets/sheet1.xml' in files
      ? 'xl/worksheets/sheet1.xml'
      : Object.keys(files).find((n) => n.includes('worksheets'));
  if (!sheetName) throw new Error('Çalışma sayfası bulunamadı.');
  const shared: string[] = [];
  if (files['xl/sharedStrings.xml']) {
    const sx = strFromU8(files['xl/sharedStrings.xml']);
    for (const m of sx.matchAll(/<si>([\s\S]*?)<\/si>/g)) shared.push(texts(m[1]));
  }
  const doc = strFromU8(files[sheetName]);
  const rows: string[][] = [];
  for (const r of doc.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const c of r[1].matchAll(/<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const body = c[2] ?? '';
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const t = /\bt="(\w+)"/.exec(attrs)?.[1];
      const idx = ref ? colIndex(ref) : row.length;
      let v = '';
      if (t === 'inlineStr') v = texts(body);
      else {
        const raw = unescapeXml(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? '');
        v = t === 's' ? (shared[Number(raw)] ?? '') : raw;
      }
      while (row.length < idx) row.push('');
      row[idx] = v.trim();
    }
    if (row.some((x) => x !== '')) rows.push(row);
  }
  return rows;
}

/** Dosya adına göre .xlsx ya da CSV/sekmeli metin. */
export function readSpreadsheetBytes(name: string, bytes: Uint8Array): string[][] {
  const n = name.toLowerCase();
  if (n.endsWith('.xlsx')) return readXlsxBytes(bytes);
  if (n.endsWith('.xls'))
    throw new Error('Eski .xls biçimi okunamıyor. Excel\'de "Farklı kaydet → .xlsx" ya da CSV seçin.');
  return parseDelimited(strFromU8(bytes));
}
