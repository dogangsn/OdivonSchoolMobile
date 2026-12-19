// OTOMATIK KOPYA: OdivonSchool/src/app/core/student-accounts.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Accounts a teacher opens for young students: a short kullanıcı adı and an
 * easy password, no real e-mail. Firebase Auth still needs an e-mail, so the
 * username maps to an address on a domain nobody receives mail for.
 */
export const STUDENT_EMAIL_DOMAIN = 'ogrenci.odivonschool.firebaseapp.com';
export const MAX_ACCOUNTS_PER_BATCH = 40;

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
/** No 0/o, 1/l/i: children copy these from paper. */
const SUFFIX_ALPHABET = 'abcdefghjkmnprstuvyz23456789';
const PASSWORD_WORDS = [
  'elma', 'armut', 'kedi', 'kopek', 'balik', 'kumru', 'aslan', 'kaplan', 'zebra', 'panda',
  'bulut', 'gunes', 'deniz', 'nehir', 'orman', 'cicek', 'yildiz', 'roket', 'kalem', 'kitap',
  'balon', 'ucurtma', 'limon', 'kiraz', 'cilek', 'portakal', 'tavsan', 'sincap', 'kartal', 'yunus',
];

type Rng = () => number;

function pick<T>(list: ArrayLike<T>, rng: Rng): T {
  return list[Math.floor(rng() * list.length)];
}

/** "Ayşe Nur Yılmaz" → "ayse": first name, Turkish letters folded, letters only. */
export function usernameBase(fullName: string): string {
  const first = fullName.trim().toLocaleLowerCase('tr').split(/\s+/)[0] ?? '';
  const folded = [...first].map((ch) => TR_MAP[ch] ?? ch).join('');
  const base = folded.replace(/[^a-z]/g, '').slice(0, 12);
  return base || 'ogrenci';
}

export function makeUsername(fullName: string, rng: Rng = Math.random): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += pick(SUFFIX_ALPHABET, rng);
  return `${usernameBase(fullName)}.${suffix}`;
}

/** Easy to type, at least 6 characters (Firebase minimum): "kedi47". */
export function makePassword(rng: Rng = Math.random): string {
  const n = 10 + Math.floor(rng() * 90);
  return `${pick(PASSWORD_WORDS, rng)}${n}`;
}

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${STUDENT_EMAIL_DOMAIN}`;
}

/** The login box accepts an e-mail or a teacher-given kullanıcı adı. */
export function loginIdToEmail(id: string): string {
  const clean = id.trim();
  return clean.includes('@') ? clean : usernameToEmail(clean);
}

export function isStudentAccountEmail(email: string | undefined | null): boolean {
  return !!email && email.toLowerCase().endsWith(`@${STUDENT_EMAIL_DOMAIN}`);
}

/** One name per line; blank lines and duplicates dropped, names tidied. */
export function parseNameList(text: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const name = raw.replace(/\s+/g, ' ').trim().slice(0, 60);
    const key = name.toLocaleLowerCase('tr');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

/** Extra details a teacher may keep for an account they opened (teacher-only, never on the student's own doc). */
export type StudentGender = 'kiz' | 'erkek' | '';
export interface StudentDetails {
  firstName?: string;
  lastName?: string;
  studentNo?: string;
  gender?: StudentGender;
  birthDate?: string; // yyyy-mm-dd
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
}

export interface StudentInput {
  name: string;
  details?: StudentDetails;
}

const clip = (s: string | undefined | null, n: number) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** "ayşe nur" → "Ayşe Nur" (Turkish casing). */
export function titleCaseTr(s: string): string {
  return clip(s, 60)
    .split(' ')
    .map((w) => (w ? w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr') : w))
    .join(' ');
}

export function parseGender(raw: string | undefined | null): StudentGender {
  const v = clip(raw, 20).toLocaleLowerCase('tr');
  if (!v) return '';
  if (v === 'k' || v.startsWith('kız') || v.startsWith('kiz') || v === 'f' || v.startsWith('female')) return 'kiz';
  if (v === 'e' || v.startsWith('erk') || v === 'm' || v.startsWith('male')) return 'erkek';
  return '';
}

/** "05.09.2016", "5/9/2016", "2016-09-05" → "2016-09-05"; anything else → "". */
export function parseBirthDate(raw: string | undefined | null): string {
  const v = clip(raw, 20);
  let y: number, m: number, d: number;
  let match = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) [y, m, d] = [+match[1], +match[2], +match[3]];
  else if ((match = v.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/))) [d, m, y] = [+match[1], +match[2], +match[3]];
  else return '';
  const nowY = new Date().getFullYear();
  if (y < nowY - 70 || y > nowY || m < 1 || m > 12 || d < 1 || d > 31) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Keeps digits; Turkish mobiles shown as "0532 123 45 67". */
export function formatPhone(raw: string | undefined | null): string {
  let digits = (raw ?? '').replace(/\D/g, '').slice(0, 13);
  if (digits.startsWith('90') && digits.length === 12) digits = '0' + digits.slice(2);
  if (digits.length === 10 && digits.startsWith('5')) digits = '0' + digits;
  if (digits.length === 11 && digits.startsWith('0')) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9)}`;
  }
  return digits;
}

/** Drops empty fields and trims; returns undefined when nothing is left. */
export function cleanDetails(d: StudentDetails | undefined): StudentDetails | undefined {
  if (!d) return undefined;
  const out: StudentDetails = {};
  const firstName = clip(d.firstName, 40);
  const lastName = clip(d.lastName, 40);
  const studentNo = clip(d.studentNo, 12).replace(/[^0-9A-Za-z-]/g, '');
  const gender = d.gender === 'kiz' || d.gender === 'erkek' ? d.gender : '';
  const birthDate = parseBirthDate(d.birthDate);
  const parentName = clip(d.parentName, 60);
  const parentPhone = formatPhone(d.parentPhone);
  const parentEmail = clip(d.parentEmail, 120).toLowerCase();
  if (firstName) out.firstName = firstName;
  if (lastName) out.lastName = lastName;
  if (studentNo) out.studentNo = studentNo;
  if (gender) out.gender = gender;
  if (birthDate) out.birthDate = birthDate;
  if (parentName) out.parentName = parentName;
  if (parentPhone) out.parentPhone = parentPhone;
  if (/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(parentEmail)) out.parentEmail = parentEmail;
  return Object.keys(out).length ? out : undefined;
}

/**
 * Rows pasted from Excel / e-Okul: one student per line, columns split by tab,
 * ";" or "," in the order Ad Soyad · Okul no · Cinsiyet · Doğum tarihi · Veli adı · Veli telefonu · Veli e-postası.
 * A plain list of names still works. A header row is skipped; duplicates are dropped.
 */
const HEADER_NAMES = new Set(['ad', 'adı', 'ad soyad', 'adı soyadı', 'ad-soyad', 'öğrenci', 'öğrenci adı', 'öğrenci adı soyadı', 'isim', 'isim soyisim', 'name']);

export function parseStudentTable(text: string): StudentInput[] {
  const seen = new Set<string>();
  const out: StudentInput[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const sep = raw.includes('\t') ? '\t' : raw.includes(';') ? ';' : raw.includes(',') ? ',' : null;
    const cols = (sep ? raw.split(sep) : [raw]).map((c) => c.trim());
    // "No  Ad Soyad ..." order (e-Okul): number first, then name.
    if (cols.length > 1 && /^\d+$/.test(cols[0]) && !/^\d+$/.test(cols[1])) [cols[0], cols[1]] = [cols[1], cols[0]];
    const name = titleCaseTr(cols[0] ?? '');
    const key = name.toLocaleLowerCase('tr');
    // Same name twice is allowed (two "Ayşe Yılmaz" in one class); only an identical row is a duplicate.
    const rowKey = cols.join('|').toLocaleLowerCase('tr').replace(/\s+/g, ' ');
    if (!name || HEADER_NAMES.has(key) || seen.has(rowKey)) continue;
    seen.add(rowKey);
    const parts = name.split(' ');
    const details = cleanDetails({
      firstName: parts.length > 1 ? parts.slice(0, -1).join(' ') : name,
      lastName: parts.length > 1 ? parts[parts.length - 1] : '',
      studentNo: cols[1],
      gender: parseGender(cols[2]),
      birthDate: cols[3],
      parentName: titleCaseTr(cols[4] ?? ''),
      parentPhone: cols[5],
      parentEmail: cols[6],
    });
    out.push({ name, details });
  }
  return out;
}

/** "0532 123 45 67" → "905321234567" for wa.me links; "" when not a Turkish mobile. */
export function whatsappNumber(phone: string | undefined | null): string {
  const d = (phone ?? '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('05')) return '9' + d;
  if (d.length === 10 && d.startsWith('5')) return '90' + d;
  if (d.length === 12 && d.startsWith('905')) return d;
  return '';
}

/** The message a teacher sends to a parent (WhatsApp / e-posta). */
export function credentialsMessage(o: {
  site: string;
  studentName: string;
  username: string;
  password?: string | null;
  parentName?: string;
  teacherName?: string;
}): string {
  const lines = [
    o.parentName ? `Sayın ${o.parentName},` : 'Sayın Veli,',
    `${o.studentName} için Odivon öğrenci hesabı bilgileri:`,
    '',
    `🌐 Giriş: ${o.site}`,
    `👤 Kullanıcı adı: ${o.username}`,
    o.password ? `🔑 Şifre: ${o.password}` : '🔑 Şifre: size verilen kartta',
    '',
    'Lütfen bu bilgileri kimseyle paylaşmayın.',
  ];
  if (o.teacherName) lines.push(o.teacherName);
  return lines.join('\n');
}
