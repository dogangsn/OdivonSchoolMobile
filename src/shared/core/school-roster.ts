// OTOMATIK KOPYA: OdivonSchool/src/app/core/school-roster.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Okul toplu öğrenci yükleme: turns rows from an e-Okul (or any) Excel list
 * into students grouped by class. Finds the header row on its own, because
 * e-Okul exports start with a few lines of school name and title.
 */

export interface RosterStudent {
  no: string;
  name: string;
  className: string; // "3-A"; '' when the file has no class column
  grade: number | null;
}

export interface RosterClass {
  className: string;
  grade: number | null;
  students: RosterStudent[];
}

export interface Roster {
  students: RosterStudent[];
  classes: RosterClass[];
  skipped: number;
  /** Which columns were understood, for the preview. */
  columns: { no: boolean; name: 'full' | 'split' | 'guess'; className: boolean };
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/[ıi̇]/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9/]+/g, ' ')
    .trim();

/** "3. Sınıf / A Şubesi" | "3/A" | "3-A" | "3A" | "5 B" → { grade: 3, name: '3-A' } */
export function parseClassName(raw: string): { grade: number | null; name: string } {
  const s = raw.trim();
  if (!s) return { grade: null, name: '' };
  const n = norm(s);
  const gm = n.match(/(^|\D)(1[0-2]|[1-9])(?!\d)/);
  const grade = gm ? Number(gm[2]) : null;
  let section: string | null = null;
  const sub = s.match(/([A-ZÇĞİÖŞÜ])\s*(şubesi|subesi|şube|sube)/i) ?? s.match(/(?:\/|-|\s|\.)\s*([A-ZÇĞİÖŞÜ])\b/i) ?? s.match(/\d([A-ZÇĞİÖŞÜ])\b/i);
  if (sub) section = sub[1].toLocaleUpperCase('tr');
  if (grade !== null && section) return { grade, name: `${grade}-${section}` };
  return { grade, name: s.slice(0, 40) };
}

function titleCase(name: string): string {
  return name
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w ? w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr') : w))
    .join(' ');
}

function findHeader(rows: string[][]): number {
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const cells = rows[i].map(norm);
    if (cells.some((c) => /^(adi|ad|adi soyadi|ad soyad|ogrenci adi|isim|ad soyadi|adi ve soyadi)$/.test(c))) return i;
  }
  return -1;
}

export function parseRoster(rows: string[][], fallbackClass = ''): Roster {
  const header = findHeader(rows);
  let noCol = -1,
    fullCol = -1,
    firstCol = -1,
    lastCol = -1,
    classCol = -1;
  if (header >= 0) {
    rows[header].map(norm).forEach((c, i) => {
      if (/^(ogrenci no|okul no|ogrenci numarasi|okul numarasi|numara|numarasi)$/.test(c)) noCol = i;
      else if (noCol < 0 && c === 'no') noCol = i;
      else if (fullCol < 0 && /^(adi soyadi|ad soyad|ad soyadi|adi ve soyadi|ogrenci adi soyadi|isim soyisim)$/.test(c)) fullCol = i;
      else if (firstCol < 0 && /^(adi|ad|isim|ogrenci adi)$/.test(c)) firstCol = i;
      else if (lastCol < 0 && /^(soyadi|soyad|soyisim)$/.test(c)) lastCol = i;
      else if (classCol < 0 && /(sinif|sube)/.test(c)) classCol = i;
    });
  }
  const body = header >= 0 ? rows.slice(header + 1) : rows;
  const mode: Roster['columns']['name'] = fullCol >= 0 ? 'full' : firstCol >= 0 ? 'split' : 'guess';
  const students: RosterStudent[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const r of body) {
    let name = '';
    if (mode === 'full') name = r[fullCol] ?? '';
    else if (mode === 'split') name = `${r[firstCol] ?? ''} ${lastCol >= 0 ? r[lastCol] ?? '' : ''}`;
    else name = r.find((c) => /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}/.test(c) && !/\d/.test(c)) ?? '';
    name = titleCase(name).slice(0, 60);
    if (!name || name.length < 2) {
      if (r.some((c) => c)) skipped++;
      continue;
    }
    const cls = parseClassName(classCol >= 0 ? r[classCol] ?? '' : fallbackClass);
    const no = (noCol >= 0 ? r[noCol] ?? '' : '').replace(/\.0$/, '').slice(0, 12);
    const key = `${cls.name}|${no || name.toLocaleLowerCase('tr')}`;
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    students.push({ no, name, className: cls.name, grade: cls.grade });
  }
  const byClass = new Map<string, RosterClass>();
  for (const s of students) {
    const c = byClass.get(s.className) ?? { className: s.className, grade: s.grade, students: [] };
    c.students.push(s);
    byClass.set(s.className, c);
  }
  const classes = [...byClass.values()].sort((a, b) => a.className.localeCompare(b.className, 'tr', { numeric: true }));
  return { students, classes, skipped, columns: { no: noCol >= 0, name: mode, className: classCol >= 0 } };
}
