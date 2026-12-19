// OTOMATIK KOPYA: OdivonSchool/src/app/core/central-exam.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Merkezî sınav simülasyonu: LGS (MEB), YKS (ÖSYM: TYT, AYT, YDT) ve KPSS GY-GK (ÖSYM).
 *
 * Telif: MEB ve ÖSYM soru kitapçıklarının telif hakkı kurumlarındadır. Soru
 * metinlerini kopyalamıyoruz; çıkmış sınavlar için yalnızca resmî kaynağa
 * bağlantı verir, optik formu ve puanlamayı biz sağlarız. Cevap anahtarı
 * (yalnızca harfler) yönetici tarafından resmî anahtardan girilir.
 * Kitapçıklı denemeler Odivon’un kendi yazdığı, sınav biçimine uygun sorulardır.
 */

export type ExamId = 'lgs' | 'tyt' | 'ayt' | 'ydt' | 'kpss';

export interface ExamPart {
  name: string;
  count: number;
}

export interface ExamTest {
  id: string;
  name: string;
  count: number;
  /** Test içindeki alt dersler, soru sırasıyla (TYT Sosyal: Tarih 1-5, Coğrafya 6-10…). */
  parts?: ExamPart[];
}

export interface ExamSession {
  id: string;
  name: string;
  minutes: number;
  tests: ExamTest[];
}

export interface ExamDef {
  id: ExamId;
  name: string;
  long: string;
  /** Şık harfleri. */
  letters: string;
  /** Kaç yanlış bir doğruyu götürür. */
  wrongPerCorrect: number;
  sessions: ExamSession[];
  /** Oturumlar arası ara (dk). */
  breakMin: number;
  /** Sınavın ilk bu kadar dakikasında salondan çıkılamaz. */
  noExitFirstMin: number;
  /** Son bu kadar dakikada salondan çıkılamaz; uyarı verilir. */
  noExitLastMin: number;
  rules: string[];
}

export const EXAMS: Record<ExamId, ExamDef> = {
  lgs: {
    id: 'lgs',
    name: 'LGS',
    long: 'Liselere Geçiş Sistemi Merkezî Sınavı',
    letters: 'ABCD',
    wrongPerCorrect: 3,
    breakMin: 45,
    noExitFirstMin: 30,
    noExitLastMin: 10,
    sessions: [
      {
        id: 'sozel',
        name: 'Sözel bölüm',
        minutes: 75,
        tests: [
          { id: 'turkce', name: 'Türkçe', count: 20 },
          { id: 'inkilap', name: 'T.C. İnkılap Tarihi ve Atatürkçülük', count: 10 },
          { id: 'din', name: 'Din Kültürü ve Ahlak Bilgisi', count: 10 },
          { id: 'ingilizce', name: 'Yabancı Dil (İngilizce)', count: 10 },
        ],
      },
      {
        id: 'sayisal',
        name: 'Sayısal bölüm',
        minutes: 80,
        tests: [
          { id: 'matematik', name: 'Matematik', count: 20 },
          { id: 'fen', name: 'Fen Bilimleri', count: 20 },
        ],
      },
    ],
    rules: [
      'Sınav iki oturumdur: Sözel bölüm 50 soru 75 dakika, Sayısal bölüm 40 soru 80 dakika.',
      'Her sorunun 4 seçeneği vardır; yalnızca biri doğrudur.',
      'Üç yanlış cevap bir doğru cevabı götürür. Boş bırakılan soru puanı etkilemez.',
      'Cevaplarını optik forma işaretlemen gerekir; yalnızca kitapçığa işaretlenen cevap sayılmaz.',
      'Oturumun ilk 30 ve son 10 dakikasında salondan çıkılamaz.',
      'Cep telefonu, saat, hesap makinesi gibi araçlar sınav salonuna alınmaz.',
    ],
  },
  tyt: {
    id: 'tyt',
    name: 'TYT',
    long: 'YKS 1. oturum · Temel Yeterlilik Testi',
    letters: 'ABCDE',
    wrongPerCorrect: 4,
    breakMin: 0,
    noExitFirstMin: 75,
    noExitLastMin: 15,
    sessions: [
      {
        id: 'tyt',
        name: 'Temel Yeterlilik Testi',
        minutes: 165,
        tests: [
          { id: 'turkce', name: 'Türkçe', count: 40 },
          {
            id: 'sosyal',
            name: 'Sosyal Bilimler',
            count: 20,
            parts: [
              { name: 'Tarih', count: 5 },
              { name: 'Coğrafya', count: 5 },
              { name: 'Felsefe', count: 5 },
              { name: 'Din Kültürü ve Ahlak Bilgisi', count: 5 },
            ],
          },
          { id: 'matematik', name: 'Temel Matematik', count: 40 },
          {
            id: 'fen',
            name: 'Fen Bilimleri',
            count: 20,
            parts: [
              { name: 'Fizik', count: 7 },
              { name: 'Kimya', count: 7 },
              { name: 'Biyoloji', count: 6 },
            ],
          },
        ],
      },
    ],
    rules: [
      'TYT tek oturumdur: 120 soru, 165 dakika.',
      'Her sorunun 5 seçeneği vardır; yalnızca biri doğrudur.',
      'Dört yanlış cevap bir doğru cevabı götürür.',
      'Testleri istediğin sırayla çözebilirsin; süre tüm testler için ortaktır.',
      'Sınavın ilk 75 ve son 15 dakikasında salondan çıkılamaz.',
      'Cevaplar yalnızca cevap kâğıdına işaretlendiğinde değerlendirilir.',
    ],
  },
  ayt: {
    id: 'ayt',
    name: 'AYT',
    long: 'YKS 2. oturum · Alan Yeterlilik Testleri',
    letters: 'ABCDE',
    wrongPerCorrect: 4,
    breakMin: 0,
    noExitFirstMin: 90,
    noExitLastMin: 15,
    sessions: [
      {
        id: 'ayt',
        name: 'Alan Yeterlilik Testleri',
        minutes: 180,
        tests: [
          {
            id: 'edsos1',
            name: 'Türk Dili ve Edebiyatı-Sosyal Bilimler-1',
            count: 40,
            parts: [
              { name: 'Türk Dili ve Edebiyatı', count: 24 },
              { name: 'Tarih-1', count: 10 },
              { name: 'Coğrafya-1', count: 6 },
            ],
          },
          {
            id: 'sos2',
            name: 'Sosyal Bilimler-2',
            count: 40,
            parts: [
              { name: 'Tarih-2', count: 11 },
              { name: 'Coğrafya-2', count: 11 },
              { name: 'Felsefe Grubu', count: 12 },
              { name: 'Din Kültürü ve Ahlak Bilgisi', count: 6 },
            ],
          },
          { id: 'matematik', name: 'Matematik', count: 40 },
          {
            id: 'fen',
            name: 'Fen Bilimleri',
            count: 40,
            parts: [
              { name: 'Fizik', count: 14 },
              { name: 'Kimya', count: 13 },
              { name: 'Biyoloji', count: 13 },
            ],
          },
        ],
      },
    ],
    rules: [
      'AYT tek oturumdur: 4 test, 160 soru, 180 dakika.',
      'Yalnızca puan türüne (SAY, EA, SÖZ) gereken testleri çözmen yeterlidir.',
      'Her sorunun 5 seçeneği vardır; dört yanlış bir doğruyu götürür.',
      'Sınavın ilk 90 ve son 15 dakikasında salondan çıkılamaz.',
    ],
  },
  ydt: {
    id: 'ydt',
    name: 'YDT',
    long: 'YKS 3. oturum · Yabancı Dil Testi',
    letters: 'ABCDE',
    wrongPerCorrect: 4,
    breakMin: 0,
    noExitFirstMin: 60,
    noExitLastMin: 15,
    sessions: [
      {
        id: 'ydt',
        name: 'Yabancı Dil Testi',
        minutes: 120,
        tests: [{ id: 'dil', name: 'Yabancı Dil Testi', count: 80 }],
      },
    ],
    rules: [
      'YDT tek oturumdur: 80 soru, 120 dakika.',
      'Her sorunun 5 seçeneği vardır; dört yanlış bir doğruyu götürür.',
      'Sınavın ilk 60 ve son 15 dakikasında salondan çıkılamaz.',
    ],
  },
  kpss: {
    id: 'kpss',
    name: 'KPSS',
    long: 'KPSS Lisans · Genel Yetenek-Genel Kültür oturumu',
    letters: 'ABCDE',
    wrongPerCorrect: 4,
    breakMin: 0,
    noExitFirstMin: 75,
    noExitLastMin: 15,
    sessions: [
      {
        id: 'gygk',
        name: 'Genel Yetenek-Genel Kültür',
        minutes: 130,
        tests: [
          {
            id: 'gy',
            name: 'Genel Yetenek',
            count: 60,
            parts: [
              { name: 'Türkçe', count: 30 },
              { name: 'Matematik', count: 30 },
            ],
          },
          {
            id: 'gk',
            name: 'Genel Kültür',
            count: 60,
            parts: [
              { name: 'Tarih', count: 27 },
              { name: 'Coğrafya', count: 18 },
              { name: 'Vatandaşlık', count: 9 },
              { name: 'Güncel Bilgiler', count: 6 },
            ],
          },
        ],
      },
    ],
    rules: [
      'Genel Yetenek-Genel Kültür tek oturumdur: 120 soru, 130 dakika.',
      'Genel Yetenek: Türkçe 30 + Matematik 30. Genel Kültür: Tarih 27, Coğrafya 18, Vatandaşlık 9, Güncel Bilgiler 6.',
      'Her sorunun 5 seçeneği vardır; dört yanlış bir doğruyu götürür.',
      'P3 (lisans), P93 (ön lisans) ve P94 (ortaöğretim) puanlarında Genel Yetenek ve Genel Kültür %50-%50 ağırlıklıdır.',
      'Sınavın ilk 75 ve son 15 dakikasında salondan çıkılamaz.',
      'Cevaplar yalnızca cevap kâğıdına işaretlendiğinde değerlendirilir.',
    ],
  },
};

export const EXAM_IDS: ExamId[] = ['lgs', 'tyt', 'ayt', 'ydt', 'kpss'];

export function isExamId(v: string | null | undefined): v is ExamId {
  return !!v && (EXAM_IDS as string[]).includes(v);
}

export function allTests(def: ExamDef): ExamTest[] {
  return def.sessions.flatMap((s) => s.tests);
}

export function questionCount(def: ExamDef): number {
  return allTests(def).reduce((n, t) => n + t.count, 0);
}

/** Alt dersin test içindeki soru aralığı (0 tabanlı, bitiş hariç). */
export function partRanges(test: ExamTest): { name: string; from: number; to: number }[] {
  let at = 0;
  return (test.parts ?? []).map((p) => {
    const r = { name: p.name, from: at, to: at + p.count };
    at += p.count;
    return r;
  });
}

// ---------------------------------------------------------------------------
// Çıkmış sınavlar: resmî kaynak bağlantıları (en yeni önce)
// ---------------------------------------------------------------------------

export interface PastLink {
  label: string;
  url: string;
  /** Doğrudan PDF ise yan panelde gösterilebilir. */
  pdf?: boolean;
  session?: string;
}

export interface PastPaper {
  exam: ExamId;
  year: number;
  links: PastLink[];
}

const OSYM_YKS: Record<number, string> = {
  2026: 'https://osym.gov.tr/2026-yuksekogretim-kurumlari-sinavi-2026yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2025: 'https://osym.gov.tr/2025-yuksekogretim-kurumlari-sinavi-2025yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2024: 'https://osym.gov.tr/2024-yuksekogretim-kurumlari-sinavi-2024yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2023: 'https://osym.gov.tr/2023-yuksekogretim-kurumlari-sinavi-2023yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2022: 'https://osym.gov.tr/2022yuksekogretim-kurumlari-sinavi-2022yks-oturumlari-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
};

const OSYM_KPSS: Record<number, string> = {
  2026: 'https://osym.gov.tr/2026-kpss-lisans-sinavi-genel-yetenek-genel-kultur-oturumunun-temel-soru-kitapcigi-ve-cevap-anahtari-yayimlandi',
  2024: 'https://osym.gov.tr/2024kpss-lisans-genel-yetenekgenel-kulturegitim-bilimleri-oturumlarinin-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2022: 'https://osym.gov.tr/2022kpss-lisans-genel-yetenekgenel-kultur-ve-egitim-bilimleri-oturumlarinin-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2020: 'https://osym.gov.tr/2020kpss-lisans-genel-yetenekgenel-kultur-egitim-bilimleri-oturumlarinin-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi',
  2018: 'https://osym.gov.tr/2018-kpss-lisans-genel-yetenekgenel-kultur-ve-egitim-bilimleri-temel-soru-kitapciklarinin-ve-cevap-anahtarlarinin-yayimlanmasi',
};

const LGS_PDFS: [number, string, string, string?][] = [
  [2026, 'https://cdn.eba.gov.tr/yardimcikaynaklar/2026/06/trlgs/a_2026_sozel.pdf', 'https://cdn.eba.gov.tr/yardimcikaynaklar/2026/06/trlgs/a_2026_sayisal.pdf', 'https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinavin-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi/haber/41055/tr'],
  [2025, 'https://cdn.eba.gov.tr/yardimcikaynaklar/2025/06/lgs/2025sozel.pdf', 'https://cdn.eba.gov.tr/yardimcikaynaklar/2025/06/lgss/2025sayisal.pdf', 'https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinav-tamamlandi-soru-kitapciklari-yayimlandi/haber/37522/tr'],
  [2024, 'https://cdn.eba.gov.tr/yardimcikaynaklar/2024/06/lgs/2024sozel.pdf', 'https://cdn.eba.gov.tr/yardimcikaynaklar/2024/06/lgs/2024sayisal.pdf', 'https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinav-tamamlandi-soru-kitapciklari-yayimlandi/haber/33944/tr'],
  [2023, 'https://msyo.meb.k12.tr/meb_iys_dosyalar/61/02/727852/dosyalar/2023_06/05095005_2023-LGS-SOZEL-KITAPCIGI.pdf', 'https://msyo.meb.k12.tr/meb_iys_dosyalar/61/02/727852/dosyalar/2023_06/05095020_2023-LGS-SAYISAL-KITAPCIGI.pdf'],
  [2022, 'https://cdn.eba.gov.tr/icerik/lgs/2022_sozel_bolum_a_kitapcigi_ve_cevap_anahtari.pdf', 'https://cdn.eba.gov.tr/icerik/lgs/2022_sayisal_bolum_a_kitapcigi_ve_cevap_anahtari.pdf'],
  [2021, 'https://cdn.eba.gov.tr/icerik/lgs/2021_SOZEL_BOLUM_A_.pdf', 'https://cdn.eba.gov.tr/icerik/lgs/2021_SAYISAL_BOLUM_A_.pdf'],
  [2020, 'https://www.meb.gov.tr/meb_iys_dosyalar/2020_06/21195531_2020_sozel_bolum_a.pdf', 'https://www.meb.gov.tr/meb_iys_dosyalar/2020_06/21195513_2020_sayisal_bolum_a.pdf'],
  [2019, 'https://www.meb.gov.tr/meb_iys_dosyalar/2019_06/02125953_2019_SOZEL_BOLUM.pdf', 'https://www.meb.gov.tr/meb_iys_dosyalar/2019_06/02130019_2019_SAYISAL_BOLUM.pdf'],
  [2018, 'https://odsgm.meb.gov.tr/meb_iys_dosyalar/2018_06/03153730_SYZEL_BYLYM_A_kitapYY.pdf', 'https://odsgm.meb.gov.tr/meb_iys_dosyalar/2018_06/03153730_SAYISAL_BYLYM_A_kitapYY.pdf'],
];

export const PAST_PAPERS: PastPaper[] = [
  ...LGS_PDFS.map(([year, sozel, sayisal, ann]) => ({
    exam: 'lgs' as const,
    year,
    links: [
      { label: 'Sözel kitapçık (A)', url: sozel, pdf: true, session: 'sozel' },
      { label: 'Sayısal kitapçık (A)', url: sayisal, pdf: true, session: 'sayisal' },
      ...(ann ? [{ label: 'MEB duyurusu', url: ann }] : []),
    ],
  })),
  ...(['tyt', 'ayt', 'ydt'] as const).flatMap((exam) =>
    Object.keys(OSYM_YKS)
      .map(Number)
      .sort((a, b) => b - a)
      .map((year) => ({
        exam,
        year,
        links: [
          ...(exam === 'ydt' && year === 2026
            ? [{ label: 'YDT İngilizce kitapçığı', url: 'https://cdn.osym.gov.tr/pdfdokuman/2026/YKS/TSK/ydt_ing_2026_kitapcik_Di55.pdf', pdf: true }]
            : []),
          { label: `ÖSYM ${year}-YKS kitapçıkları ve cevap anahtarları`, url: OSYM_YKS[year] },
        ],
      }))
  ),
  ...Object.keys(OSYM_KPSS)
    .map(Number)
    .sort((a, b) => b - a)
    .map((year) => ({
      exam: 'kpss' as const,
      year,
      links: [{ label: `ÖSYM ${year}-KPSS Lisans GY-GK kitapçığı ve cevap anahtarı`, url: OSYM_KPSS[year] }],
    })),
];

export function pastPapers(exam: ExamId): PastPaper[] {
  return PAST_PAPERS.filter((p) => p.exam === exam);
}

export function pastPaper(exam: ExamId, year: number): PastPaper | undefined {
  return PAST_PAPERS.find((p) => p.exam === exam && p.year === year);
}

// ---------------------------------------------------------------------------
// Puanlama
// ---------------------------------------------------------------------------

/** Ders başına cevap anahtarı: "ABCD…" dizisi. */
export type ExamKey = Record<string, string>;
/** Ders başına öğrencinin işaretleri ('' = boş). */
export type ExamAnswers = Record<string, string[]>;

/** "a b c", "1-A 2-B", "ABC" → "ABC"; uzunluk ya da harf yanlışsa null. */
export function parseExamKey(raw: string, count: number, letters: string): string | null {
  const cleaned = (raw ?? '')
    .toLocaleUpperCase('tr')
    .replace(/\d+\s*[-.)]?/g, '')
    .replace(/[^A-Z]/g, '');
  if (cleaned.length !== count) return null;
  if ([...cleaned].some((c) => !letters.includes(c))) return null;
  return cleaned;
}

export function roundNet(n: number): number {
  return Math.round(n * 100) / 100;
}

export function netOf(correct: number, wrong: number, wrongPerCorrect: number): number {
  return roundNet(correct - wrong / wrongPerCorrect);
}

export interface PartResult {
  name: string;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
}

export interface TestResult extends PartResult {
  id: string;
  count: number;
  parts: PartResult[];
  /** 1 tabanlı soru numaraları: yanlış ya da boş olanlar. */
  mistakes: { n: number; given: string; right: string }[];
}

function tally(key: string, marks: string[] | undefined, from: number, to: number, wpc: number, name: string): PartResult {
  let correct = 0,
    wrong = 0,
    blank = 0;
  for (let i = from; i < to; i++) {
    const m = (marks?.[i] ?? '').toUpperCase();
    if (!m) blank++;
    else if (m === key[i]) correct++;
    else wrong++;
  }
  return { name, correct, wrong, blank, net: netOf(correct, wrong, wpc) };
}

export function scoreTest(def: ExamDef, test: ExamTest, key: string, marks: string[] | undefined): TestResult {
  const whole = tally(key, marks, 0, test.count, def.wrongPerCorrect, test.name);
  const parts = partRanges(test).map((r) => tally(key, marks, r.from, r.to, def.wrongPerCorrect, r.name));
  const mistakes: TestResult['mistakes'] = [];
  for (let i = 0; i < test.count; i++) {
    const m = (marks?.[i] ?? '').toUpperCase();
    if (m && m !== key[i]) mistakes.push({ n: i + 1, given: m, right: key[i] });
  }
  return { id: test.id, count: test.count, ...whole, parts, mistakes };
}

/** Anahtarı geçerli olan testleri puanlar. */
export function scoreExam(def: ExamDef, key: ExamKey | null | undefined, answers: ExamAnswers): TestResult[] {
  if (!key) return [];
  return allTests(def)
    .map((t) => {
      const k = parseExamKey(key[t.id] ?? '', t.count, def.letters);
      return k ? scoreTest(def, t, k, answers[t.id]) : null;
    })
    .filter((r): r is TestResult => !!r);
}

export function keyedTests(def: ExamDef, key: ExamKey | null | undefined): string[] {
  if (!key) return [];
  return allTests(def)
    .filter((t) => parseExamKey(key[t.id] ?? '', t.count, def.letters) !== null)
    .map((t) => t.id);
}

// ---------------------------------------------------------------------------
// Puan ve sıralama tahmini
// ---------------------------------------------------------------------------
// MEB ve ÖSYM puanı, o yılki adayların ortalamasına ve standart sapmasına göre
// hesaplar; bu yüzden kesin puan sınavdan sonra bilinir. Aşağıdaki katsayılar
// son yılların sonuçlarından türetilmiş, yaygın kullanılan yaklaşık değerlerdir.

/** LGS: 100-500 arası yaklaşık puan. */
const LGS_COEF: Record<string, number> = {
  turkce: 3.671,
  matematik: 4.953,
  fen: 4.072,
  inkilap: 1.685,
  din: 1.899,
  ingilizce: 1.5373,
};
const LGS_BASE = 194.752;

export function nets(results: TestResult[]): Record<string, number> {
  return Object.fromEntries(results.map((r) => [r.id, r.net]));
}

function partNet(results: TestResult[], testId: string, partName: string): number {
  return results.find((r) => r.id === testId)?.parts.find((p) => p.name === partName)?.net ?? 0;
}

function clampScore(p: number, min = 100, max = 500): number {
  return Math.round(Math.min(max, Math.max(min, p)) * 100) / 100;
}

export function lgsScore(n: Record<string, number>): number {
  let p = LGS_BASE;
  for (const [id, c] of Object.entries(LGS_COEF)) p += Math.max(0, n[id] ?? 0) * c;
  return clampScore(p);
}

/** TYT’nin yerleştirme puanlarına katkısı (en çok 160). */
function tytShare(n: Record<string, number>): number {
  return Math.max(0, n['turkce'] ?? 0) * 1.32 + Math.max(0, n['sosyal'] ?? 0) * 1.36 + Math.max(0, n['matematik'] ?? 0) * 1.32 + Math.max(0, n['fen'] ?? 0) * 1.36;
}

/** TYT ham puanı (100-500). */
export function tytScore(n: Record<string, number>): number {
  const p = 100 + Math.max(0, n['turkce'] ?? 0) * 3.3 + Math.max(0, n['sosyal'] ?? 0) * 3.4 + Math.max(0, n['matematik'] ?? 0) * 3.3 + Math.max(0, n['fen'] ?? 0) * 3.4;
  return clampScore(p);
}

export interface AytNets {
  matematik: number;
  fizik: number;
  kimya: number;
  biyoloji: number;
  edebiyat: number;
  tarih1: number;
  cografya1: number;
  tarih2: number;
  cografya2: number;
  felsefe: number;
  din: number;
}

export function aytNets(results: TestResult[]): AytNets {
  return {
    matematik: Math.max(0, results.find((r) => r.id === 'matematik')?.net ?? 0),
    fizik: Math.max(0, partNet(results, 'fen', 'Fizik')),
    kimya: Math.max(0, partNet(results, 'fen', 'Kimya')),
    biyoloji: Math.max(0, partNet(results, 'fen', 'Biyoloji')),
    edebiyat: Math.max(0, partNet(results, 'edsos1', 'Türk Dili ve Edebiyatı')),
    tarih1: Math.max(0, partNet(results, 'edsos1', 'Tarih-1')),
    cografya1: Math.max(0, partNet(results, 'edsos1', 'Coğrafya-1')),
    tarih2: Math.max(0, partNet(results, 'sos2', 'Tarih-2')),
    cografya2: Math.max(0, partNet(results, 'sos2', 'Coğrafya-2')),
    felsefe: Math.max(0, partNet(results, 'sos2', 'Felsefe Grubu')),
    din: Math.max(0, partNet(results, 'sos2', 'Din Kültürü ve Ahlak Bilgisi')),
  };
}

export type ScoreType = 'TYT' | 'SAY' | 'EA' | 'SÖZ' | 'DİL';

/**
 * Yerleştirme puanları (OBP hariç ham puan). tyt: TYT netleri; ayt: AYT netleri; ydt: YDT neti.
 * TYT’den en az 150 alınmadan diğer puan türleri hesaplanmaz.
 */
export function yksScores(tyt: Record<string, number>, ayt: AytNets | null, ydt: number | null): Partial<Record<ScoreType, number>> {
  const out: Partial<Record<ScoreType, number>> = { TYT: tytScore(tyt) };
  if (out.TYT! < 150) return out;
  const base = 100 + tytShare(tyt);
  if (ayt) {
    out.SAY = clampScore(base + ayt.matematik * 3 + ayt.fizik * 2.85 + ayt.kimya * 3.07 + ayt.biyoloji * 3.07);
    out.EA = clampScore(base + ayt.matematik * 3 + ayt.edebiyat * 3 + ayt.tarih1 * 2.8 + ayt.cografya1 * 3.33);
    out['SÖZ'] = clampScore(
      base + ayt.edebiyat * 3 + ayt.tarih1 * 2.8 + ayt.cografya1 * 3.33 + ayt.tarih2 * 2.91 + ayt.cografya2 * 2.91 + ayt.felsefe * 3 + ayt.din * 3.33
    );
  }
  if (ydt !== null) out['DİL'] = clampScore(base + Math.max(0, ydt) * 3);
  return out;
}

/** Ortaöğretim başarı puanı katkısı: diploma notu (50-100) × 5 × 0,12. */
export function obpBonus(diploma: number | null | undefined): number {
  if (!diploma || diploma < 50) return 0;
  return Math.round(Math.min(100, diploma) * 5 * 0.12 * 100) / 100;
}

function interpolate(points: [number, number][], x: number): number {
  if (x >= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    if (x >= x2) return y1 + ((x - x1) * (y2 - y1)) / (x2 - x1);
  }
  return points[points.length - 1][1];
}

/** LGS yaklaşık yüzdelik dilim (son yıllardan kaba tablo). */
const LGS_PERCENTILE: [number, number][] = [
  [500, 0.01],
  [490, 0.4],
  [480, 1],
  [460, 3],
  [440, 6],
  [420, 10],
  [400, 15],
  [370, 25],
  [340, 35],
  [300, 50],
  [250, 70],
  [200, 88],
  [150, 99],
  [100, 100],
];

// ---------------------------------------------------------------------------
// KPSS puan tahmini
// ---------------------------------------------------------------------------
// ÖSYM, GY ve GK netlerini o yılın ortalama ve standart sapmasıyla standart
// puana çevirip %50-%50 toplar; formül yayımlanmaz. Aşağıdaki doğrusal yaklaşım
// son sınavlarda dolaşan net-puan karşılıklarına göre kurulmuş kaba bir tahmindir
// (örn. lisansta 80 net ≈ 83 P3). Ön lisans ve ortaöğretim adayları arasında
// ortalama daha düşük olduğundan aynı net daha yüksek puan getirir.

export type KpssScoreType = 'P3' | 'P93' | 'P94';

export const KPSS_SCORE_LABELS: Record<KpssScoreType, string> = {
  P3: 'P3 · Lisans',
  P93: 'P93 · Ön lisans',
  P94: 'P94 · Ortaöğretim',
};

const KPSS_LINEAR: Record<KpssScoreType, [number, number]> = {
  P3: [51.5, 0.4],
  P93: [57, 0.38],
  P94: [60, 0.36],
};

/** GY ve GK netlerinden (0-60) yaklaşık KPSS puanları (40-100). */
export function kpssScores(gyNet: number, gkNet: number): Record<KpssScoreType, number> {
  const gy = Math.min(60, Math.max(0, gyNet || 0));
  const gk = Math.min(60, Math.max(0, gkNet || 0));
  const out = {} as Record<KpssScoreType, number>;
  for (const t of Object.keys(KPSS_LINEAR) as KpssScoreType[]) {
    const [base, k] = KPSS_LINEAR[t];
    out[t] = clampScore(base + k * (gy + gk), 40, 100);
  }
  return out;
}

export function lgsPercentile(score: number): number {
  return Math.round(interpolate(LGS_PERCENTILE, score) * 100) / 100;
}

/** YKS yaklaşık başarı sırası (son yıllardan kaba tablo). */
const YKS_RANK: Record<ScoreType, [number, number][]> = {
  TYT: [[500, 1], [480, 700], [450, 6_000], [420, 25_000], [400, 55_000], [370, 120_000], [350, 190_000], [320, 330_000], [300, 470_000], [270, 720_000], [250, 920_000], [220, 1_300_000], [200, 1_600_000], [170, 2_050_000], [150, 2_300_000], [100, 2_600_000]],
  SAY: [[500, 1], [480, 1_500], [460, 6_000], [440, 15_000], [420, 30_000], [400, 50_000], [370, 90_000], [350, 125_000], [320, 190_000], [300, 245_000], [270, 340_000], [250, 420_000], [220, 540_000], [200, 620_000], [150, 760_000]],
  EA: [[500, 1], [480, 600], [460, 3_000], [440, 8_000], [420, 17_000], [400, 30_000], [370, 60_000], [350, 95_000], [320, 160_000], [300, 220_000], [270, 330_000], [250, 420_000], [220, 560_000], [200, 650_000], [150, 800_000]],
  'SÖZ': [[500, 1], [480, 300], [460, 1_500], [440, 4_000], [420, 9_000], [400, 16_000], [370, 35_000], [350, 55_000], [320, 100_000], [300, 145_000], [270, 230_000], [250, 300_000], [220, 420_000], [200, 500_000], [150, 650_000]],
  'DİL': [[500, 1], [480, 600], [460, 2_500], [440, 6_000], [420, 11_000], [400, 18_000], [370, 30_000], [350, 40_000], [320, 58_000], [300, 72_000], [270, 92_000], [250, 105_000], [220, 120_000], [200, 128_000], [150, 140_000]],
};

export function yksRank(type: ScoreType, score: number): number {
  const r = interpolate(YKS_RANK[type], score);
  if (r < 1000) return Math.max(1, Math.round(r / 10) * 10);
  return Math.round(r / 1000) * 1000;
}

// ---------------------------------------------------------------------------
// Odivon’un kendi denemeleri (kitapçıklı)
// ---------------------------------------------------------------------------

export interface PaperQuestion {
  /** Soru kökü. Ayrı bir metin/öncül varsa `text` içinde verilir. */
  q: string;
  /** Okuma metni, tablo ya da öncüller (soru kökünden önce gösterilir). */
  text?: string;
  /** Şıklar: İLK şık doğru cevaptır (a verilmediyse); gösterilirken sabit bir sırayla karıştırılır. */
  o: string[];
  /** Çözüm / açıklama. */
  ex?: string;
  /**
   * Şıklar sıralı olmalıysa (I, II, III… ya da sayılar küçükten büyüğe) doğru şıkkın
   * sırası; şıklar karıştırılmadan bu sırayla gösterilir.
   */
  a?: number;
}

export interface OriginalPaper {
  id: string;
  exam: ExamId;
  title: string;
  tests: Record<string, PaperQuestion[]>;
}

/** Sabit tohumlu karıştırma: aynı soru herkeste aynı şık sırasıyla görünür. */
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ShownQuestion {
  q: string;
  text?: string;
  options: string[];
  /** Doğru şıkkın harfi. */
  answer: string;
  ex?: string;
}

/**
 * Test sorularını gösterime hazırlar. Doğru cevapların harfleri test içinde
 * dengeli dağılsın diye önce bir harf sırası kurulur, sonra her soruda doğru
 * şık o harfe yerleştirilir; diğer şıklar karışık sırayla dizilir.
 */
export function prepareTest(paperId: string, testId: string, letters: string, qs: PaperQuestion[]): ShownQuestion[] {
  const n = letters.length;
  const r = rng(hashSeed(`${paperId}:${testId}`));
  const slots: number[] = [];
  for (let i = 0; i < qs.length; i++) slots.push(i % n);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return qs.map((x, i) => {
    if (x.a !== undefined) return { q: x.q, text: x.text, options: [...x.o], answer: letters[x.a], ex: x.ex };
    const wrong = x.o.slice(1);
    for (let k = wrong.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [wrong[k], wrong[j]] = [wrong[j], wrong[k]];
    }
    const at = slots[i];
    const options = [...wrong.slice(0, at), x.o[0], ...wrong.slice(at)];
    return { q: x.q, text: x.text, options, answer: letters[at], ex: x.ex };
  });
}

export function keyOfPaper(paper: OriginalPaper): ExamKey {
  const def = EXAMS[paper.exam];
  return Object.fromEntries(
    allTests(def).map((t) => [t.id, prepareTest(paper.id, t.id, def.letters, paper.tests[t.id] ?? []).map((q) => q.answer).join('')])
  );
}

/** Kitapçıklı denemelerin listesi; içerikler ayrı dosyalarda, ihtiyaç olunca yüklenir. */
export interface PaperMeta {
  exam: ExamId;
  id: string;
  title: string;
  note: string;
}

export const ORIGINAL_PAPERS: PaperMeta[] = [
  { exam: 'lgs', id: 'odivon-1', title: 'Odivon LGS Denemesi 1', note: '90 özgün soru · Sözel + Sayısal' },
  { exam: 'tyt', id: 'odivon-1', title: 'Odivon TYT Denemesi 1', note: '120 özgün soru · 165 dakika' },
];

export async function loadPaper(exam: ExamId, id: string): Promise<OriginalPaper | null> {
  if (exam === 'lgs' && id === 'odivon-1') return (await import('./exams/odivon-lgs-1')).ODIVON_LGS_1;
  if (exam === 'tyt' && id === 'odivon-1') return (await import('./exams/odivon-tyt-1')).ODIVON_TYT_1;
  return null;
}

// ---------------------------------------------------------------------------
// Süre
// ---------------------------------------------------------------------------

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}
