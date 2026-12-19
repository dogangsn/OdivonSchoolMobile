// OTOMATIK KOPYA: OdivonSchool/src/app/core/xlsx-reader.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Minimal .xlsx / .csv reader for the okul toplu öğrenci yükleme (e-Okul Excel
 * listesi). No dependency: an .xlsx is a zip; we read its central directory,
 * inflate the two XML parts we need with DecompressionStream and take the
 * first worksheet as rows of strings.
 */

export async function readSpreadsheet(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx')) return readXlsx(new Uint8Array(await file.arrayBuffer()));
  if (name.endsWith('.xls')) throw new Error('Eski .xls biçimi okunamıyor. Excel\'de "Farklı kaydet → .xlsx" ya da CSV seçin.');
  return parseDelimited(await file.text());
}

/** CSV (comma or semicolon) or tab-separated text pasted from Excel. */
export function parseDelimited(text: string): string[][] {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const delim = firstLine.includes('\t') ? '\t' : (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) && firstLine.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

interface ZipEntry {
  name: string;
  method: number;
  compSize: number;
  offset: number;
}

function zipEntries(buf: Uint8Array): ZipEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Dosya okunamadı (geçerli bir .xlsx değil).');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out: ZipEntry[] = [];
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    out.push({ name, method, compSize, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function entryText(buf: Uint8Array, e: ZipEntry): Promise<string> {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const nameLen = dv.getUint16(e.offset + 26, true);
  const extraLen = dv.getUint16(e.offset + 28, true);
  const start = e.offset + 30 + nameLen + extraLen;
  const data = buf.slice(start, start + e.compSize);
  if (e.method === 0) return new TextDecoder().decode(data);
  if (e.method !== 8) throw new Error('Desteklenmeyen sıkıştırma.');
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

function colIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export async function readXlsx(buf: Uint8Array): Promise<string[][]> {
  const entries = zipEntries(buf);
  const find = (re: RegExp) => entries.find((e) => re.test(e.name));
  const sheet = find(/^xl\/worksheets\/sheet1\.xml$/) ?? find(/^xl\/worksheets\/[^/]+\.xml$/);
  if (!sheet) throw new Error('Çalışma sayfası bulunamadı.');
  const sharedEntry = find(/^xl\/sharedStrings\.xml$/);
  const parser = new DOMParser();
  const shared: string[] = [];
  if (sharedEntry) {
    const sx = parser.parseFromString(await entryText(buf, sharedEntry), 'application/xml');
    for (const si of Array.from(sx.getElementsByTagName('si'))) {
      shared.push(Array.from(si.getElementsByTagName('t')).map((t) => t.textContent ?? '').join(''));
    }
  }
  const doc = parser.parseFromString(await entryText(buf, sheet), 'application/xml');
  const rows: string[][] = [];
  for (const r of Array.from(doc.getElementsByTagName('row'))) {
    const row: string[] = [];
    for (const c of Array.from(r.getElementsByTagName('c'))) {
      const ref = c.getAttribute('r');
      const idx = ref ? colIndex(ref) : row.length;
      const t = c.getAttribute('t');
      let v = '';
      if (t === 'inlineStr') v = Array.from(c.getElementsByTagName('t')).map((x) => x.textContent ?? '').join('');
      else {
        const raw = c.getElementsByTagName('v')[0]?.textContent ?? '';
        v = t === 's' ? shared[Number(raw)] ?? '' : raw;
      }
      while (row.length < idx) row.push('');
      row[idx] = v.trim();
    }
    if (row.some((x) => x !== '')) rows.push(row);
  }
  return rows;
}
