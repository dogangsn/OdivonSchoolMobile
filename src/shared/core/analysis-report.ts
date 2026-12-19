// OTOMATIK KOPYA: OdivonSchool/src/app/core/analysis-report.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Öğrenci Bireysel Analiz Formu (gelişim portfolyosu).
 *
 * Kurgu üç adımdır:
 *  1. Şablon (teacherAnalysisTemplates/{id}): bir değerlendirmenin biçimi. Üç tür var:
 *     - 'dy'     ders bazında Doğru/Yanlış (sınıf içi haftalık kazanım değerlendirmesi),
 *     - 'deneme' ders bazında D/Y + net, puan, derece ve yüzdelik dilim (yayınevi / okul geneli deneme),
 *     - 'puan'   madde başına puan (hikâye kitabı seti, performans ölçütleri).
 *  2. Kayıt (classes/{classId}/analysisRecords/{id}): şablonun o sınıfta bir kez uygulanması;
 *     şablonun biçimi kayda kopyalanır, öğretmen sonuçları ızgaraya elle girer.
 *  3. Rapor (classes/{classId}/analysisReports/{id}): hangi kayıtların hangi bölümde görüneceği,
 *     okul bilgisi, logo ve öğrenci başına öğretmen görüşü. Her öğrenci tek A4 sayfa.
 *
 * Bu dosyada yalnız saf fonksiyonlar var; Firestore erişimi core/services/analysis.ts'te.
 */

export type AnalysisKind = 'dy' | 'deneme' | 'puan';
export type NetRule = 'none' | '4y1d' | '3y1d';
export type AnalysisColor = 'yesil' | 'pembe' | 'amber' | 'mor' | 'turuncu' | 'mavi' | 'gri';
export type RankKey = 'sinif' | 'okul' | 'ilce' | 'il' | 'genel';
export type ItemStatus = 'okundu' | 'sirada';

export interface SubjectDef {
  key: string;
  name: string;
  questions: number;
}

export interface DY {
  d: number;
  y: number;
}

export interface AnalysisTemplate {
  id: string;
  ownerId: string;
  name: string;
  kind: AnalysisKind;
  /** dy / deneme: dersler ve soru sayıları. */
  subjects: SubjectDef[];
  /** deneme: yanlışın doğruyu götürmesi (ilkokulda 'none'). */
  netRule: NetRule;
  /** deneme: puan alanı var mı. */
  score: boolean;
  /** deneme: Sınıf / Okul / İlçe / İl / Genel derece ve yüzdelik dilim alanları var mı. */
  ranks: boolean;
  /** puan: madde adları (kitaplar ya da ölçütler). */
  items: string[];
  /** puan: madde başına en yüksek puan. */
  maxScore: number;
  /** puan: "12 test × 5 + 5 açık uçlu × 8" gibi açıklama. */
  scoringNote: string;
  color: AnalysisColor;
  createdAt: number;
  updatedAt: number;
}

/** Bir öğrencinin bir kayıttaki sonucu. Hangi alanların dolu olduğu kaydın türüne bağlı. */
export interface AnalysisEntry {
  dy?: Record<string, DY>;
  score?: number | null;
  ranks?: Partial<Record<RankKey, number>>;
  percentile?: number | null;
  items?: (number | null)[];
}

export interface RecordItem {
  title: string;
  status: ItemStatus;
}

export interface AnalysisRecord {
  id: string;
  templateId: string;
  templateName: string;
  kind: AnalysisKind;
  title: string;
  week: number | null;
  date: string; // yyyy-mm-dd ya da ''
  subjects: SubjectDef[];
  netRule: NetRule;
  score: boolean;
  ranks: boolean;
  items: RecordItem[];
  maxScore: number;
  scoringNote: string;
  color: AnalysisColor;
  /** deneme: sınava katılan sayısı (derecelerin paydası). */
  participation: Partial<Record<RankKey, number>>;
  /** uid → sonuç; null = sınava katılmadı / girmedi. Listede olmayan öğrenci de girmedi sayılır. */
  results: Record<string, AnalysisEntry | null>;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface ReportSection {
  id: string;
  title: string;
  kind: AnalysisKind;
  recordIds: string[];
}

export interface AnalysisReport {
  id: string;
  title: string;
  term: string; // "2026-2027-1" (report-comment.termId)
  schoolName: string;
  teacherName: string;
  /** Küçültülmüş okul logosu (data URL), en fazla ~120 KB. */
  logo: string;
  sections: ReportSection[];
  /** uid → öğretmen görüşü. */
  comments: Record<string, string>;
  /** uid → raporda ve görüşte kullanılacak hitap adı ("Deniz Miray"). */
  nicknames: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

export const KIND_LABEL: Record<AnalysisKind, string> = {
  dy: 'Doğru / yanlış değerlendirmesi',
  deneme: 'Deneme sınavı (net, puan, derece)',
  puan: 'Puanlı maddeler (kitap seti, ölçüt)',
};
export const KIND_SHORT: Record<AnalysisKind, string> = { dy: 'D/Y', deneme: 'Deneme', puan: 'Puan' };
export const KIND_ICON: Record<AnalysisKind, string> = { dy: '✅', deneme: '📝', puan: '📚' };

export const RANK_KEYS: RankKey[] = ['sinif', 'okul', 'ilce', 'il', 'genel'];
export const RANK_LABEL: Record<RankKey, string> = { sinif: 'Sınıf', okul: 'Okul', ilce: 'İlçe', il: 'İl', genel: 'Genel' };

export const NET_RULE_LABEL: Record<NetRule, string> = {
  none: 'Yanlış doğruyu götürmez',
  '4y1d': '4 yanlış 1 doğruyu götürür',
  '3y1d': '3 yanlış 1 doğruyu götürür',
};

export const COLORS: AnalysisColor[] = ['yesil', 'pembe', 'amber', 'mor', 'turuncu', 'mavi', 'gri'];
export const COLOR_LABEL: Record<AnalysisColor, string> = {
  yesil: 'Yeşil',
  pembe: 'Pembe',
  amber: 'Sarı',
  mor: 'Mor',
  turuncu: 'Turuncu',
  mavi: 'Mavi',
  gri: 'Gri',
};

export const MAX_SUBJECTS = 8;
export const MAX_ITEMS = 15;
export const MAX_QUESTIONS = 100;
export const ANALYSIS_COMMENT_MAX = 600;
export const LOGO_MAX_CHARS = 160_000;

/** Hazır şablonlar: öğretmen bunlardan kopyalayıp kendi şablonunu yapar. */
export const PRESETS: Omit<AnalysisTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Haftalık kazanım değerlendirmesi (32 soru)',
    kind: 'dy',
    subjects: [
      { key: 'tr', name: 'Türkçe', questions: 10 },
      { key: 'mat', name: 'Matematik', questions: 8 },
      { key: 'fen', name: 'Fen Bilimleri', questions: 8 },
      { key: 'hayat', name: 'Hayat Bilgisi', questions: 6 },
    ],
    netRule: 'none',
    score: false,
    ranks: false,
    items: [],
    maxScore: 100,
    scoringNote: '',
    color: 'yesil',
  },
  {
    name: 'Yayınevi denemesi (55 soru)',
    kind: 'deneme',
    subjects: [
      { key: 'tr', name: 'Türkçe', questions: 15 },
      { key: 'mat', name: 'Matematik', questions: 15 },
      { key: 'fen', name: 'Fen Bilimleri', questions: 10 },
      { key: 'hayat', name: 'Hayat Bilgisi', questions: 10 },
      { key: 'ing', name: 'İngilizce', questions: 5 },
    ],
    netRule: 'none',
    score: true,
    ranks: true,
    items: [],
    maxScore: 100,
    scoringNote: '',
    color: 'pembe',
  },
  {
    name: 'Hikâye kitabı seti (10 kitap)',
    kind: 'puan',
    subjects: [],
    netRule: 'none',
    score: false,
    ranks: false,
    items: Array.from({ length: 10 }, (_, i) => `${i + 1}. kitap`),
    maxScore: 100,
    scoringNote: '12 test × 5 + 5 açık uçlu × 8',
    color: 'mor',
  },
];

// ---------------------------------------------------------------------------
// Yardımcılar

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Türkçe harfleri sadeleştirip ders anahtarı üretir: "Fen Bilimleri" → "fen-bilimleri". */
export function subjectKey(name: string, taken: string[] = []): string {
  const base =
    name
      .toLocaleLowerCase('tr')
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20) || 'ders';
  let k = base;
  for (let i = 2; taken.includes(k); i++) k = `${base}-${i}`;
  return k;
}

/** Soyadı dışındaki adlar: "Deniz Miray Ciger" → "Deniz Miray"; tek kelimede kendisi. */
export function callName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Öğrencimiz';
  return parts.length === 1 ? parts[0] : parts.slice(0, -1).join(' ');
}

/** Sınıf listesi sırası: Türkçe alfabetik. */
export function byName<T extends { displayName: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.displayName.localeCompare(b.displayName, 'tr'));
}

/** Kayıt sırası: hafta numarası, sonra tarih, sonra oluşturulma (yanlış yazılmış tarih sırayı bozmasın). */
export function sortRecords(list: AnalysisRecord[]): AnalysisRecord[] {
  return [...list].sort((a, b) => {
    if (a.week !== null && b.week !== null && a.week !== b.week) return a.week - b.week;
    if (a.week !== null && b.week === null) return -1;
    if (a.week === null && b.week !== null) return 1;
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.createdAt - b.createdAt;
  });
}

/** Şablondan yeni kayıt; şablonun biçimi kayda kopyalanır (şablon sonradan değişse de kayıt bozulmaz). */
export function recordFromTemplate(
  t: Pick<AnalysisTemplate, 'id' | 'name' | 'kind' | 'subjects' | 'netRule' | 'score' | 'ranks' | 'items' | 'maxScore' | 'scoringNote' | 'color'>,
  id: string,
  title: string,
  now = Date.now()
): AnalysisRecord {
  return {
    id,
    templateId: t.id,
    templateName: t.name,
    kind: t.kind,
    title: title.trim().slice(0, 80) || t.name,
    week: null,
    date: '',
    subjects: t.kind === 'puan' ? [] : t.subjects.map((s) => ({ ...s })),
    netRule: t.netRule,
    score: t.kind === 'deneme' && t.score,
    ranks: t.kind === 'deneme' && t.ranks,
    items: t.kind === 'puan' ? t.items.map((title) => ({ title, status: 'okundu' as ItemStatus })) : [],
    maxScore: t.maxScore,
    scoringNote: t.scoringNote,
    color: t.color,
    participation: {},
    results: {},
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

/** Şablon formunun hata listesi (boşsa kaydedilebilir). */
export function templateErrors(t: Pick<AnalysisTemplate, 'name' | 'kind' | 'subjects' | 'items' | 'maxScore'>): string[] {
  const e: string[] = [];
  if (!t.name.trim()) e.push('Şablona bir ad verin.');
  if (t.kind === 'puan') {
    if (!t.items.length) e.push('En az bir madde (kitap / ölçüt) ekleyin.');
    if (t.items.length > MAX_ITEMS) e.push(`En fazla ${MAX_ITEMS} madde olabilir.`);
    if (t.items.some((i) => !i.trim())) e.push('Madde adları boş olamaz.');
    if (!(t.maxScore >= 1 && t.maxScore <= 1000)) e.push('En yüksek puan 1 ile 1000 arasında olmalı.');
  } else {
    if (!t.subjects.length) e.push('En az bir ders ekleyin.');
    if (t.subjects.length > MAX_SUBJECTS) e.push(`En fazla ${MAX_SUBJECTS} ders olabilir.`);
    if (t.subjects.some((s) => !s.name.trim())) e.push('Ders adları boş olamaz.');
    if (t.subjects.some((s) => !Number.isInteger(s.questions) || s.questions < 1 || s.questions > MAX_QUESTIONS))
      e.push(`Soru sayıları 1 ile ${MAX_QUESTIONS} arasında tam sayı olmalı.`);
    if (new Set(t.subjects.map((s) => s.key)).size !== t.subjects.length) e.push('Aynı ders iki kez eklenmiş.');
  }
  return e;
}

// ---------------------------------------------------------------------------
// Hücre doğrulama ve okuma

/** D/Y hücresi hatası; null = geçerli. */
export function validateDY(dy: DY | undefined, questions: number): string | null {
  if (!dy) return null;
  if (!Number.isInteger(dy.d) || !Number.isInteger(dy.y)) return 'Tam sayı girin';
  if (dy.d < 0 || dy.y < 0) return 'Negatif olamaz';
  if (dy.d + dy.y > questions) return `D + Y en fazla ${questions}`;
  return null;
}

/** Puan hücresi metni: boş / x / - / → / "okumadı" = okumadı (null); sayı = puan; aksi halde undefined (hatalı). */
export function parseScoreCell(raw: string, max: number): number | null | undefined {
  const s = raw.trim().toLocaleLowerCase('tr');
  if (!s || ['x', '-', '–', '—', '→', 'yok', 'okumadı', 'okumadi'].includes(s)) return null;
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > max) return undefined;
  return round1(n);
}

/** Kayıttaki bir öğrencinin girdisi tam ve geçerli mi (rapora sayılır mı). */
export function entryComplete(rec: AnalysisRecord, entry: AnalysisEntry | null | undefined): boolean {
  if (!entry) return false;
  if (rec.kind === 'puan') return (entry.items ?? []).some((v) => v !== null && v !== undefined);
  return rec.subjects.every((s) => {
    const dy = entry.dy?.[s.key];
    return !!dy && validateDY(dy, s.questions) === null;
  });
}

/** Girdideki hatalar (ızgarada kırmızı gösterilir, kayıt engellenir). */
export function entryErrors(rec: AnalysisRecord, entry: AnalysisEntry | null | undefined): string[] {
  if (!entry) return [];
  const e: string[] = [];
  if (rec.kind !== 'puan') {
    for (const s of rec.subjects) {
      const err = validateDY(entry.dy?.[s.key], s.questions);
      if (err) e.push(`${s.name}: ${err}`);
    }
  } else {
    (entry.items ?? []).forEach((v, i) => {
      if (v !== null && v !== undefined && (v < 0 || v > rec.maxScore)) e.push(`${i + 1}. madde: 0-${rec.maxScore}`);
    });
  }
  if (entry.percentile !== undefined && entry.percentile !== null && (entry.percentile < 0 || entry.percentile > 100))
    e.push('Yüzdelik dilim 0-100');
  for (const k of RANK_KEYS) {
    const r = entry.ranks?.[k];
    const of = rec.participation[k];
    if (r !== undefined && (r < 1 || (of && r > of))) e.push(`${RANK_LABEL[k]} derecesi 1-${of ?? '…'}`);
  }
  return e;
}

// ---------------------------------------------------------------------------
// Hesaplar

export function net(d: number, y: number, rule: NetRule): number {
  if (rule === '4y1d') return round2(d - y / 4);
  if (rule === '3y1d') return round2(d - y / 3);
  return d;
}

export interface DyTotal {
  d: number;
  y: number;
  empty: number;
  questions: number;
  net: number;
  pct: number; // Σd / Σsoru × 100
}

/** Bir girdinin toplamı (yalnız tam ve geçerli girdide; aksi halde null). */
export function dyTotal(rec: AnalysisRecord, entry: AnalysisEntry | null | undefined): DyTotal | null {
  if (rec.kind === 'puan' || !entryComplete(rec, entry)) return null;
  let d = 0;
  let y = 0;
  let q = 0;
  for (const s of rec.subjects) {
    const v = entry!.dy![s.key];
    d += v.d;
    y += v.y;
    q += s.questions;
  }
  return { d, y, empty: q - d - y, questions: q, net: net(d, y, rec.netRule), pct: q ? Math.round((d / q) * 100) : 0 };
}

export interface PuanSummary {
  average: number | null;
  read: number;
  missing: number; // dağıtılmış ama okunmamış
  pending: number; // 'sirada' (henüz dağıtılmadı)
}

/** Kitap seti: yalnız okunan kitapların ortalaması; dağıtılmamış kitap eksik sayılmaz. */
export function puanSummary(rec: AnalysisRecord, entry: AnalysisEntry | null | undefined): PuanSummary {
  const vals = entry?.items ?? [];
  let sum = 0;
  let read = 0;
  let missing = 0;
  let pending = 0;
  rec.items.forEach((it, i) => {
    if (it.status === 'sirada') {
      pending++;
      return;
    }
    const v = vals[i];
    if (v === null || v === undefined) missing++;
    else {
      sum += v;
      read++;
    }
  });
  const pct = read ? (sum / read / (rec.maxScore || 100)) * 100 : null;
  return { average: pct === null ? null : Math.round(pct), read, missing, pending };
}

export type Level = 'turkuaz' | 'yesil' | 'sari' | 'kirmizi' | 'yok';

/** Renk bandı: ≥90 turkuaz, ≥75 yeşil, ≥60 sarı, altı kırmızı. */
export function level(pct: number | null | undefined): Level {
  if (pct === null || pct === undefined) return 'yok';
  if (pct >= 90) return 'turkuaz';
  if (pct >= 75) return 'yesil';
  if (pct >= 60) return 'sari';
  return 'kirmizi';
}

/** Kitap puanı vurgusu: ≥85 yeşil, <50 kırmızı. */
export function readingLevel(score: number | null | undefined, max = 100): Level {
  if (score === null || score === undefined) return 'yok';
  const p = (score / (max || 100)) * 100;
  if (p >= 85) return 'yesil';
  if (p < 50) return 'kirmizi';
  return 'sari';
}

export interface DyStudentSummary {
  /** Sonucu olan kayıtların ortalama yüzdesi; hiç yoksa null. */
  average: number | null;
  counted: number;
  /** Ders adı → yüzde (aynı ada sahip dersler kayıtlar arası birleştirilir). */
  subjects: { name: string; pct: number }[];
  best: string | null;
  weakest: string | null;
  /** İlk ve son geçerli kayıt arası fark (puan); ikiden az kayıtta null. */
  trend: number | null;
}

/** Bir öğrencinin D/Y kayıtları üzerinden özeti. Girmediği kayıt ortalamaya girmez. */
export function dySummary(records: AnalysisRecord[], uid: string): DyStudentSummary {
  const totals: number[] = [];
  const subj = new Map<string, { d: number; q: number }>();
  for (const rec of sortRecords(records)) {
    const entry = rec.results[uid];
    const t = dyTotal(rec, entry);
    if (!t) continue;
    totals.push(t.pct);
    for (const s of rec.subjects) {
      const cur = subj.get(s.name) ?? { d: 0, q: 0 };
      cur.d += entry!.dy![s.key].d;
      cur.q += s.questions;
      subj.set(s.name, cur);
    }
  }
  const subjects = [...subj.entries()].map(([name, v]) => ({ name, pct: v.q ? Math.round((v.d / v.q) * 100) : 0 }));
  const sorted = [...subjects].sort((a, b) => b.pct - a.pct);
  const average = totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : null;
  return {
    average,
    counted: totals.length,
    subjects,
    best: sorted[0]?.name ?? null,
    weakest: sorted.length > 1 && sorted[sorted.length - 1].pct < sorted[0].pct ? sorted[sorted.length - 1].name : null,
    trend: totals.length >= 2 ? totals[totals.length - 1] - totals[0] : null,
  };
}

// ---------------------------------------------------------------------------
// Öğretmen görüşü taslağı

export interface AnalysisCommentInput {
  name: string; // hitap adı
  dy: DyStudentSummary | null;
  /** Deneme kayıtları (sırayla): yalnız katıldıkları. */
  exams: { net: number; percentile: number | null }[];
  /** Puan kayıtları: ortalama yüzde ve okunmayan sayısı. */
  reading: { average: number | null; missing: number }[];
}

const pick = (seed: string, list: string[]) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
};

const fmtNet = (n: number) => String(n).replace('.', ',');

/** 3-5 cümlelik olumlu ve yapıcı taslak. İsme ek getirilmez ("{Ad}, …" ile başlar). */
export function draftAnalysisComment(c: AnalysisCommentInput): string {
  const n = c.name.trim() || 'Öğrencimiz';
  const parts: string[] = [];
  const dy = c.dy;

  if (dy && dy.average !== null) {
    const a = dy.average;
    const lv =
      a >= 90
        ? 'çok yüksek ve istikrarlı bir başarı gösteriyor'
        : a >= 75
          ? 'yüksek bir başarı gösteriyor'
          : a >= 60
            ? 'iyi düzeyde bir başarı gösteriyor'
            : a >= 45
              ? 'orta düzeyde bir başarı gösteriyor ve gelişmeye devam ediyor'
              : 'desteklenmesi gereken bir düzeyde; düzenli tekrarla başarısı artacaktır';
    parts.push(`${n}, sınıf içi kazanım değerlendirmelerinde %${a} ortalama ile ${lv}.`);
    if (dy.trend !== null && dy.trend >= 8) parts.push(pick(n, ['Son haftalarda belirgin bir yükseliş var; bu gidişini tebrik ediyorum.', 'Son değerlendirmelerde başarısını belirgin şekilde artırdı.']));
    else if (dy.trend !== null && dy.trend <= -8) parts.push('Son haftalarda bir düşüş görülüyor; birlikte yakından takip edeceğiz.');
    const allHigh = dy.subjects.length > 1 && dy.subjects.every((s) => s.pct >= 90);
    const weak = dy.subjects.filter((s) => s.pct < 80).sort((x, y) => x.pct - y.pct)[0];
    if (allHigh) parts.push('Tüm derslerde dengeli bir başarı gösteriyor.');
    else if (dy.best && weak && weak.name !== dy.best) parts.push(`Özellikle ${dy.best} dersinde güçlü; ${weak.name} dersinde konu tekrarı yapması faydalı olacaktır.`);
    else if (dy.best && dy.subjects.length > 1) parts.push(`Özellikle ${dy.best} dersinde güçlü.`);
  }

  const exams = c.exams;
  if (exams.length) {
    const last = exams[exams.length - 1];
    let s: string;
    if (exams.length >= 2) {
      const first = exams[0];
      s =
        last.net > first.net
          ? `Okul geneli denemelerde netini ${fmtNet(first.net)}'den ${fmtNet(last.net)}'e yükseltti`
          : last.net === first.net
            ? `Okul geneli denemelerde ${fmtNet(last.net)} netle istikrarını korudu`
            : `Okul geneli denemelerde son sınavda ${fmtNet(last.net)} net yaptı`;
    } else s = `Okul geneli denemede ${fmtNet(last.net)} net yaptı`;
    const p = last.percentile;
    if (p !== null && p !== undefined) {
      if (p <= 25) {
        const pr = String(Math.max(1, Math.round(p)));
        s += ` ve genel sıralamada ilk %${pr}'${numberSuffix(pr, 'lik')} dilimde yer aldı.`;
      }
      else if (p <= 50) s += ' ve genel sıralamada ilk yarıda yer aldı.';
      else s += '; potansiyelini sınavlara daha da yansıtabileceğine inanıyorum.';
    } else s += '.';
    // Sayı eklerini okunuşa göre düzelt: 47'den 49'a, 40'tan 50'ye.
    parts.push(fixNumberSuffixes(s));
  }

  const reads = c.reading.filter((r) => r.average !== null);
  if (reads.length) {
    const avg = Math.round(reads.reduce((a, r) => a + (r.average ?? 0), 0) / reads.length);
    if (avg >= 85) parts.push(`Hikâye kitabı değerlendirmelerinde %${avg} ortalamayla okuduğunu anlamada güçlü.`);
    else if (avg >= 70) parts.push(`Hikâye kitabı değerlendirmelerinde %${avg} ortalamayla iyi bir okuma performansı gösteriyor.`);
    else parts.push(`Okuduğunu anlama çalışmalarına düzenli devam etmesi önerilir (kitap ortalaması %${avg}).`);
  }
  const missing = c.reading.reduce((a, r) => a + r.missing, 0);
  if (missing > 0) parts.push(`Okumadığı ${missing} kitabı tamamlaması önerilir.`);

  if (!parts.length) parts.push(`${n}, dönem boyunca sınıf etkinliklerine katıldı.`);
  if (parts.length < 4) parts.push(pick(n + 'x', ['Gayretli çalışmalarının devamını diliyorum.', 'Başarılarının artarak devam edeceğine inanıyorum.', 'Emeği için kendisini kutluyorum.']));

  let text = parts.join(' ');
  while (text.length > ANALYSIS_COMMENT_MAX && parts.length > 1) {
    parts.splice(parts.length - 2, 1);
    text = parts.join(' ');
  }
  return text.slice(0, ANALYSIS_COMMENT_MAX);
}

/** "47'den" / "49'e" gibi taslak eklerini sayının okunuşuna göre düzeltir (ünlü uyumu, sert ünsüz). */
export function fixNumberSuffixes(s: string): string {
  return s.replace(/(\d+(?:,\d+)?)'(den|e)\b/g, (_m, num: string, suf: string) => `${num}'${numberSuffix(num, suf as 'den' | 'e')}`);
}

/** Bir sayının son okunuşuna göre ayrılma (-den/-dan/-ten/-tan), yönelme (-e/-a/-ye/-ya) ya da -lik/-lık/-luk/-lük eki. */
export function numberSuffix(num: string, kind: 'den' | 'e' | 'lik'): string {
  const last = lastSpoken(num);
  const vowels = last.match(/[aeıioöuü]/g) ?? ['e'];
  const v = vowels[vowels.length - 1];
  const back = 'aıou'.includes(v);
  const endsVowel = /[aeıioöuü]$/.test(last);
  const hard = /[çfhkpsşt]$/.test(last);
  if (kind === 'lik') return `l${({ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' } as Record<string, string>)[v] ?? 'i'}k`;
  if (kind === 'den') return `${hard ? 't' : 'd'}${back ? 'a' : 'e'}n`;
  return endsVowel ? `y${back ? 'a' : 'e'}` : back ? 'a' : 'e';
}

const ONES = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

/** Sayının okunuşunun son kelimesi: 47 → "yedi", 40 → "kırk", 100 → "yüz", 12,5 → "beş". */
function lastSpoken(num: string): string {
  const digits = num.split(',').pop()!.replace(/^0+(?=\d)/, '');
  const n = parseInt(digits, 10);
  if (!Number.isFinite(n)) return 'e';
  if (n === 0) return 'sıfır';
  if (n % 10) return ONES[n % 10];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return 'yüz';
  if (n % 1_000_000) return 'bin';
  return 'milyon';
}

// ---------------------------------------------------------------------------
// Rapor

/** Bir öğrencinin raporu için gereken her şey (rapor sayfası ve görüş taslağı ortak kullanır). */
export function commentInputFor(uid: string, name: string, sections: { kind: AnalysisKind; records: AnalysisRecord[] }[]): AnalysisCommentInput {
  const dyRecs = sections.filter((s) => s.kind === 'dy').flatMap((s) => s.records);
  const examRecs = sortRecords(sections.filter((s) => s.kind === 'deneme').flatMap((s) => s.records));
  const puanRecs = sections.filter((s) => s.kind === 'puan').flatMap((s) => s.records);
  return {
    name,
    dy: dyRecs.length ? dySummary(dyRecs, uid) : null,
    exams: examRecs
      .map((r) => ({ t: dyTotal(r, r.results[uid]), p: r.results[uid]?.percentile ?? null }))
      .filter((x) => x.t)
      .map((x) => ({ net: x.t!.net, percentile: x.p })),
    reading: puanRecs.map((r) => {
      const s = puanSummary(r, r.results[uid]);
      return { average: s.average, missing: s.missing };
    }),
  };
}

/**
 * Bir A4 sayfanın kabaca yükseklik tahmini (piksel, ~756 px genişlikte).
 * Sayfa bütçesi ~1030 px; aşan raporda öğretmene uyarı gösterilir.
 */
export function estimateHeight(sections: { kind: AnalysisKind; count: number; subjects: number; items: number }[]): number {
  let h = 150 + 150; // başlık + görüş/imza
  for (const s of sections) {
    if (!s.count) continue;
    if (s.kind === 'dy') h += 64 + s.count * 34;
    else if (s.kind === 'deneme') h += 40 + Math.ceil(s.count / 2) * (150 + Math.min(s.subjects, 6) * 18);
    else h += 40 + Math.ceil(s.count / 2) * (60 + Math.ceil(Math.max(s.items, 1) / 5) * 52);
    h += 14;
  }
  return h;
}

export const PAGE_BUDGET = 1030;

/** Hazır şablonlar, seçim listelerinde kullanılmak üzere tam şablon biçiminde (id: "hazir-N"). */
export function presetTemplates(): AnalysisTemplate[] {
  return PRESETS.map((p, i) => ({
    ...p,
    subjects: p.subjects.map((s) => ({ ...s })),
    items: [...p.items],
    id: `hazir-${i}`,
    ownerId: '',
    createdAt: 0,
    updatedAt: 0,
  }));
}

/** Şablonun kısa özeti: "Türkçe 10 · Matematik 8 … (32 soru)" ya da "10 madde · 100 puan". */
export function templateSummary(t: Pick<AnalysisTemplate, 'kind' | 'subjects' | 'items' | 'maxScore'>): string {
  if (t.kind === 'puan') return `${t.items.length} madde · her biri ${t.maxScore} puan`;
  const q = t.subjects.reduce((a, s) => a + s.questions, 0);
  return `${t.subjects.map((s) => `${s.name} ${s.questions}`).join(' · ')} (${q} soru)`;
}

// ---------------------------------------------------------------------------
// Veri giriş ızgarası: hücreler metin olarak tutulur, kayıtta girdiye çevrilir.

export interface GridColumn {
  key: string; // "tr.d", "tr.y", "score", "r.sinif", "pct", "i0"
  label: string;
  group: string; // üst başlık: ders adı, "Derece", madde adı
  max: number; // otomatik ilerleme ve doğrulama için üst sınır
  type: 'int' | 'num' | 'item';
  disabled?: boolean; // 'sirada' madde
}

export function gridColumns(rec: AnalysisRecord): GridColumn[] {
  if (rec.kind === 'puan')
    return rec.items.map((it, i) => ({
      key: `i${i}`,
      label: String(i + 1),
      group: it.title,
      max: rec.maxScore,
      type: 'item' as const,
      disabled: it.status === 'sirada',
    }));
  const cols: GridColumn[] = [];
  for (const s of rec.subjects) {
    cols.push({ key: `${s.key}.d`, label: 'D', group: s.name, max: s.questions, type: 'int' });
    cols.push({ key: `${s.key}.y`, label: 'Y', group: s.name, max: s.questions, type: 'int' });
  }
  if (rec.kind === 'deneme' && rec.score) cols.push({ key: 'score', label: 'Puan', group: 'Puan', max: 1000, type: 'num' });
  if (rec.kind === 'deneme' && rec.ranks) {
    for (const k of RANK_KEYS) cols.push({ key: `r.${k}`, label: RANK_LABEL[k], group: 'Derece', max: rec.participation[k] || 999999, type: 'int' });
    cols.push({ key: 'pct', label: '%', group: 'Dilim', max: 100, type: 'num' });
  }
  return cols;
}

const parseNum = (s: string, int: boolean): number | null | undefined => {
  const t = s.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return undefined;
  if (int && !Number.isInteger(n)) return undefined;
  return n;
};

/** Hücre hatası (kırmızı); null = geçerli ya da boş. */
export function cellError(rec: AnalysisRecord, col: GridColumn, cells: Record<string, string>): string | null {
  const raw = cells[col.key] ?? '';
  if (!raw.trim()) return null;
  if (col.type === 'item') return parseScoreCell(raw, col.max) === undefined ? `0-${col.max} ya da x` : null;
  const v = parseNum(raw, col.type === 'int');
  if (v === undefined) return col.type === 'int' ? 'Tam sayı' : 'Sayı';
  if (v !== null && v > col.max) return `En fazla ${col.max}`;
  if (col.key.startsWith('r.') && v === 0) return 'En az 1';
  const m = /^(.+)\.(d|y)$/.exec(col.key);
  if (m) {
    const s = rec.subjects.find((x) => x.key === m[1]);
    const d = parseNum(cells[`${m[1]}.d`] ?? '', true) ?? 0;
    const y = parseNum(cells[`${m[1]}.y`] ?? '', true) ?? 0;
    if (s && typeof d === 'number' && typeof y === 'number' && d + y > s.questions) return `D + Y en fazla ${s.questions}`;
  }
  return null;
}

/** Kayıttaki girdiyi ızgara hücrelerine çevirir. */
export function cellsFromEntry(rec: AnalysisRecord, entry: AnalysisEntry | null | undefined): Record<string, string> {
  const c: Record<string, string> = {};
  if (!entry) return c;
  if (rec.kind === 'puan') {
    rec.items.forEach((_, i) => {
      const v = entry.items?.[i];
      c[`i${i}`] = v === null || v === undefined ? '' : String(v).replace('.', ',');
    });
    // Okumadı işareti: dağıtılmış kitapta boş bırakılmış hücre zaten "okumadı" sayılır.
    return c;
  }
  for (const s of rec.subjects) {
    const v = entry.dy?.[s.key];
    if (v) {
      c[`${s.key}.d`] = String(v.d);
      c[`${s.key}.y`] = String(v.y);
    }
  }
  if (entry.score !== undefined && entry.score !== null) c['score'] = String(entry.score).replace('.', ',');
  for (const k of RANK_KEYS) if (entry.ranks?.[k]) c[`r.${k}`] = String(entry.ranks[k]);
  if (entry.percentile !== undefined && entry.percentile !== null) c['pct'] = String(entry.percentile).replace('.', ',');
  return c;
}

/**
 * Izgara satırını girdiye çevirir. undefined = satır boş (kayda yazılmaz).
 * Bir derste yalnız D yazılmışsa Y = 0 sayılır ("10D" gibi). Hatalı hücreler yok sayılmaz:
 * çağıran önce cellError ile kontrol eder.
 */
export function entryFromCells(rec: AnalysisRecord, cells: Record<string, string>): AnalysisEntry | undefined {
  const has = (k: string) => (cells[k] ?? '').trim() !== '';
  if (!Object.keys(cells).some(has)) return undefined;
  if (rec.kind === 'puan') {
    const items = rec.items.map((_, i) => {
      const v = parseScoreCell(cells[`i${i}`] ?? '', rec.maxScore);
      return v === undefined ? null : v;
    });
    return { items };
  }
  const e: AnalysisEntry = { dy: {} };
  for (const s of rec.subjects) {
    if (!has(`${s.key}.d`) && !has(`${s.key}.y`)) continue;
    e.dy![s.key] = { d: parseNum(cells[`${s.key}.d`] ?? '', true) ?? 0, y: parseNum(cells[`${s.key}.y`] ?? '', true) ?? 0 };
  }
  if (rec.kind === 'deneme') {
    if (rec.score && has('score')) e.score = parseNum(cells['score'], false) ?? null;
    if (rec.ranks) {
      const ranks: Partial<Record<RankKey, number>> = {};
      for (const k of RANK_KEYS) {
        const v = parseNum(cells[`r.${k}`] ?? '', true);
        if (typeof v === 'number' && v > 0) ranks[k] = v;
      }
      if (Object.keys(ranks).length) e.ranks = ranks;
      if (has('pct')) e.percentile = parseNum(cells['pct'], false) ?? null;
    }
  }
  return e;
}

/** Excel'den yapıştırılan blok: satırlar \n, hücreler sekme ile ayrılır. */
export function parsePasteBlock(text: string): string[][] {
  return text
    .replace(/\r/g, '')
    .replace(/\n+$/, '')
    .split('\n')
    .map((l) => l.split('\t').map((c) => c.trim()));
}
