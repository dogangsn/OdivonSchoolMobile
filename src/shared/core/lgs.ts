// OTOMATIK KOPYA: OdivonSchool/src/app/core/lgs.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * LGS (Liselere Geçiş Sistemi) merkezî sınav: biçim, çıkmış soru kitapçıkları
 * ve optik form puanlaması. Kitapçıklar MEB'in yayımladığı PDF'lerdir (telif
 * MEB'de; biz yalnızca bağlantı veririz). Cevap anahtarları yönetici tarafından
 * resmî anahtardan girilir ve lgsKeys/{year} belgesinde tutulur.
 */

export type LgsSession = 'sozel' | 'sayisal';
export type LgsSubjectId = 'turkce' | 'inkilap' | 'din' | 'ingilizce' | 'matematik' | 'fen';

export interface LgsSubject {
  id: LgsSubjectId;
  name: string;
  session: LgsSession;
  count: number;
  /** Ağırlıklı net katsayısı. */
  weight: number;
}

export const LGS_SUBJECTS: LgsSubject[] = [
  { id: 'turkce', name: 'Türkçe', session: 'sozel', count: 20, weight: 4 },
  { id: 'inkilap', name: 'T.C. İnkılap Tarihi ve Atatürkçülük', session: 'sozel', count: 10, weight: 1 },
  { id: 'din', name: 'Din Kültürü ve Ahlak Bilgisi', session: 'sozel', count: 10, weight: 1 },
  { id: 'ingilizce', name: 'Yabancı Dil', session: 'sozel', count: 10, weight: 1 },
  { id: 'matematik', name: 'Matematik', session: 'sayisal', count: 20, weight: 4 },
  { id: 'fen', name: 'Fen Bilimleri', session: 'sayisal', count: 20, weight: 4 },
];

export const LGS_SESSIONS: { id: LgsSession; name: string; minutes: number }[] = [
  { id: 'sozel', name: 'Sözel bölüm', minutes: 75 },
  { id: 'sayisal', name: 'Sayısal bölüm', minutes: 80 },
];

/** 3 yanlış 1 doğruyu götürür. */
export const WRONG_PER_CORRECT = 3;

export const MAX_WEIGHTED_NET = LGS_SUBJECTS.reduce((s, x) => s + x.count * x.weight, 0);

export interface LgsYear {
  year: number;
  /** MEB duyurusu (sınav sonrası kitapçıkların yayımlandığı haber). */
  announcement?: string;
  sozelPdf: string;
  sayisalPdf: string;
}

/** Resmî MEB / EBA bağlantıları (en yeni önce). */
export const LGS_YEARS: LgsYear[] = [
  {
    year: 2025,
    announcement: 'https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinav-tamamlandi-soru-kitapciklari-yayimlandi/haber/37522/tr',
    sozelPdf: 'https://cdn.eba.gov.tr/yardimcikaynaklar/2025/06/lgs/2025sozel.pdf',
    sayisalPdf: 'https://cdn.eba.gov.tr/yardimcikaynaklar/2025/06/lgss/2025sayisal.pdf',
  },
  {
    year: 2024,
    announcement: 'https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinav-tamamlandi-soru-kitapciklari-yayimlandi/haber/33944/tr',
    sozelPdf: 'https://cdn.eba.gov.tr/yardimcikaynaklar/2024/06/lgs/2024sozel.pdf',
    sayisalPdf: 'https://cdn.eba.gov.tr/yardimcikaynaklar/2024/06/lgs/2024sayisal.pdf',
  },
  {
    year: 2023,
    sozelPdf: 'https://msyo.meb.k12.tr/meb_iys_dosyalar/61/02/727852/dosyalar/2023_06/05095005_2023-LGS-SOZEL-KITAPCIGI.pdf',
    sayisalPdf: 'https://msyo.meb.k12.tr/meb_iys_dosyalar/61/02/727852/dosyalar/2023_06/05095020_2023-LGS-SAYISAL-KITAPCIGI.pdf',
  },
  {
    year: 2022,
    sozelPdf: 'https://cdn.eba.gov.tr/icerik/lgs/2022_sozel_bolum_a_kitapcigi_ve_cevap_anahtari.pdf',
    sayisalPdf: 'https://cdn.eba.gov.tr/icerik/lgs/2022_sayisal_bolum_a_kitapcigi_ve_cevap_anahtari.pdf',
  },
  {
    year: 2021,
    sozelPdf: 'https://cdn.eba.gov.tr/icerik/lgs/2021_SOZEL_BOLUM_A_.pdf',
    sayisalPdf: 'https://cdn.eba.gov.tr/icerik/lgs/2021_SAYISAL_BOLUM_A_.pdf',
  },
  {
    year: 2020,
    sozelPdf: 'https://www.meb.gov.tr/meb_iys_dosyalar/2020_06/21195531_2020_sozel_bolum_a.pdf',
    sayisalPdf: 'https://www.meb.gov.tr/meb_iys_dosyalar/2020_06/21195513_2020_sayisal_bolum_a.pdf',
  },
  {
    year: 2019,
    sozelPdf: 'https://www.meb.gov.tr/meb_iys_dosyalar/2019_06/02125953_2019_SOZEL_BOLUM.pdf',
    sayisalPdf: 'https://www.meb.gov.tr/meb_iys_dosyalar/2019_06/02130019_2019_SAYISAL_BOLUM.pdf',
  },
  {
    year: 2018,
    sozelPdf: 'https://odsgm.meb.gov.tr/meb_iys_dosyalar/2018_06/03153730_SYZEL_BYLYM_A_kitapYY.pdf',
    sayisalPdf: 'https://odsgm.meb.gov.tr/meb_iys_dosyalar/2018_06/03153730_SAYISAL_BYLYM_A_kitapYY.pdf',
  },
];

export function lgsYear(year: number): LgsYear | undefined {
  return LGS_YEARS.find((y) => y.year === year);
}

/** lgsKeys/{year}: A kitapçığı cevap anahtarı, ders başına "ABCD…" dizisi. */
export type LgsKey = Partial<Record<LgsSubjectId, string>>;

const LETTERS = 'ABCD';

/** "a b c d", "1-A 2-B", "ABCD" → "ABCD"; returns null when length is wrong or a letter is invalid. */
export function parseKey(raw: string, count: number): string | null {
  const cleaned = raw
    .toLocaleUpperCase('tr')
    .replace(/\d+\s*[-.)]?/g, '')
    .replace(/[^A-Z]/g, '');
  if (cleaned.length !== count) return null;
  if ([...cleaned].some((c) => !LETTERS.includes(c))) return null;
  return cleaned;
}

/** Subjects whose key is present and well-formed. */
export function keyedSubjects(key: LgsKey | null | undefined): LgsSubjectId[] {
  if (!key) return [];
  return LGS_SUBJECTS.filter((s) => typeof key[s.id] === 'string' && parseKey(key[s.id]!, s.count) !== null).map((s) => s.id);
}

/** Student's marks: one letter or '' (boş) per question. */
export type LgsAnswers = Partial<Record<LgsSubjectId, string[]>>;

export interface SubjectResult {
  id: LgsSubjectId;
  name: string;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
  weighted: number;
  /** Question numbers (1-based) answered wrong, with the right letter. */
  mistakes: { n: number; given: string; right: string }[];
}

export function net(correct: number, wrong: number): number {
  return Math.round((correct - wrong / WRONG_PER_CORRECT) * 100) / 100;
}

export function scoreSubject(subject: LgsSubject, key: string, marks: string[] | undefined): SubjectResult {
  let correct = 0,
    wrong = 0,
    blank = 0;
  const mistakes: SubjectResult['mistakes'] = [];
  for (let i = 0; i < subject.count; i++) {
    const m = (marks?.[i] ?? '').toUpperCase();
    const k = key[i];
    if (!m) blank++;
    else if (m === k) correct++;
    else {
      wrong++;
      mistakes.push({ n: i + 1, given: m, right: k });
    }
  }
  const n = net(correct, wrong);
  return { id: subject.id, name: subject.name, correct, wrong, blank, net: n, weighted: Math.round(n * subject.weight * 100) / 100, mistakes };
}

export interface LgsResult {
  subjects: SubjectResult[];
  totalNet: number;
  weightedNet: number;
  maxWeighted: number;
}

/** Scores only the subjects that have a key (a half-entered key still gives partial results). */
export function scoreLgs(key: LgsKey, answers: LgsAnswers, session?: LgsSession): LgsResult {
  const subjects = LGS_SUBJECTS.filter((s) => (!session || s.session === session) && keyedSubjects(key).includes(s.id)).map((s) =>
    scoreSubject(s, parseKey(key[s.id]!, s.count)!, answers[s.id])
  );
  const sum = (f: (r: SubjectResult) => number) => Math.round(subjects.reduce((a, r) => a + f(r), 0) * 100) / 100;
  const maxWeighted = LGS_SUBJECTS.filter((s) => subjects.some((r) => r.id === s.id)).reduce((a, s) => a + s.count * s.weight, 0);
  return { subjects, totalNet: sum((r) => r.net), weightedNet: sum((r) => r.weighted), maxWeighted };
}

/** Next LGS date if MEB announced it (set by hand; null = not announced yet). */
export const NEXT_LGS_DATE: string | null = null;

export function daysUntil(iso: string, now = Date.now()): number {
  const d = new Date(iso + 'T09:30:00').getTime();
  return Math.max(0, Math.ceil((d - now) / 86_400_000));
}
