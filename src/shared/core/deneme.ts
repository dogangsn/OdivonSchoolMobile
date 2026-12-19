// OTOMATIK KOPYA: OdivonSchool/src/app/core/deneme.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Deneme Merkezi: soru havuzundan otomatik kurulan, gerçek sınav gibi
 * çalışan kişisel deneme sınavları.
 *
 * - Şablon (DenemeTemplate): sınıfa göre oturumlar, testler (bölümler) ve her
 *   testin ders dağılımı. 8. sınıf LGS, lise TYT, 1-7 genel deneme düzeninde;
 *   ayrıca mini, yarım (sözel/sayısal) ve branş denemeleri.
 * - Kurulum (assemble): her testin sorularını konulara eşit dağıtır; konu
 *   içinde öğrencinin görmediği sorular önce gelir (soru rotasyonu). Bir ders
 *   havuzda yetersizse eksik, aynı testin diğer derslerinden tamamlanır.
 * - Puanlama (scoreDeneme): test netleri, konu ve kazanım analizi, LGS/TYT
 *   puan tahmini.
 *
 * Kayıt: users/{uid}/denemeler/{id} (DenemeDoc). Haftalık ortak deneme ayrı
 * (core/mock-exam.ts, /deneme/haftalik).
 */
import { SeenMap, rotationOrder } from './question-rotation';
import { kpssScores, lgsPercentile, lgsScore, tytScore, yksRank } from './central-exam';
import { KPSS_AREAS } from './kpss';

// ---------------------------------------------------------------------------
// Şablonlar
// ---------------------------------------------------------------------------

/** Bir testin içindeki ders payı; `subjects` havuzdaki ders adlarının eşdeğerleri. */
export interface PartSpec {
  label: string;
  subjects: string[];
  count: number;
  /** Varsa ders adı yerine bu konular (kategori kimliği) kullanılır; KPSS'de dersler tek "Genel Yetenek/Genel Kültür" adı altında. */
  categoryIds?: string[];
}

/** Optik formdaki bir test (Türkçe, Matematik, Sosyal Bilimler…). */
export interface SectionSpec {
  id: string;
  name: string;
  parts: PartSpec[];
}

export interface SessionSpec {
  id: string;
  name: string;
  minutes: number;
  sections: SectionSpec[];
}

export type ScoreKind = 'lgs' | 'tyt' | 'kpss' | null;
export type TemplateKind = 'tam' | 'yarim' | 'mini' | 'brans' | 'telafi';

export interface DenemeTemplate {
  id: string;
  kind: TemplateKind;
  title: string;
  desc: string;
  icon: string;
  /** 1-12; 0 = KPSS. */
  grade: number;
  /** Kaç yanlış bir doğruyu götürür (0 = götürmez). */
  wrongPerCorrect: number;
  scoreKind: ScoreKind;
  sessions: SessionSpec[];
}

const S = {
  turkce: ['Türkçe'],
  edebiyat: ['Türk Dili ve Edebiyatı', 'Edebiyat', 'Türkçe'],
  matematik: ['Matematik'],
  fen: ['Fen Bilimleri'],
  hayat: ['Hayat Bilgisi'],
  sosyal: ['Sosyal Bilgiler'],
  inkilap: ['T.C. İnkılap Tarihi ve Atatürkçülük', 'T.C. İnkılap Tarihi', 'İnkılap Tarihi'],
  din: ['Din Kültürü ve Ahlak Bilgisi', 'Din Kültürü'],
  ingilizce: ['İngilizce'],
  tarih: ['Tarih'],
  cografya: ['Coğrafya'],
  felsefe: ['Felsefe'],
  fizik: ['Fizik'],
  kimya: ['Kimya'],
  biyoloji: ['Biyoloji'],
  gy: ['Genel Yetenek'],
  gk: ['Genel Kültür'],
};

function sec(id: string, name: string, subjects: string[], count: number): SectionSpec {
  return { id, name, parts: [{ label: name, subjects, count }] };
}

/** Wrong answers that cancel one correct one for a grade (0 = no penalty). */
export function wrongPerCorrectFor(grade: number): number {
  if (grade === 0 || grade >= 9) return 4;
  if (grade >= 5) return 3;
  return 0;
}

function lgsSessions(): SessionSpec[] {
  return [
    {
      id: 'sozel',
      name: 'Sözel bölüm',
      minutes: 75,
      sections: [
        sec('turkce', 'Türkçe', S.turkce, 20),
        sec('inkilap', 'T.C. İnkılap Tarihi ve Atatürkçülük', S.inkilap, 10),
        sec('din', 'Din Kültürü ve Ahlak Bilgisi', S.din, 10),
        sec('ingilizce', 'Yabancı Dil (İngilizce)', S.ingilizce, 10),
      ],
    },
    {
      id: 'sayisal',
      name: 'Sayısal bölüm',
      minutes: 80,
      sections: [sec('matematik', 'Matematik', S.matematik, 20), sec('fen', 'Fen Bilimleri', S.fen, 20)],
    },
  ];
}

function tytSessions(): SessionSpec[] {
  return [
    {
      id: 'tyt',
      name: 'Temel Yeterlilik Testi',
      minutes: 165,
      sections: [
        sec('turkce', 'Türkçe', S.edebiyat, 40),
        {
          id: 'sosyal',
          name: 'Sosyal Bilimler',
          parts: [
            { label: 'Tarih', subjects: S.tarih, count: 5 },
            { label: 'Coğrafya', subjects: S.cografya, count: 5 },
            { label: 'Felsefe', subjects: S.felsefe, count: 5 },
            { label: 'Din Kültürü ve Ahlak Bilgisi', subjects: S.din, count: 5 },
          ],
        },
        sec('matematik', 'Temel Matematik', S.matematik, 40),
        {
          id: 'fen',
          name: 'Fen Bilimleri',
          parts: [
            { label: 'Fizik', subjects: S.fizik, count: 7 },
            { label: 'Kimya', subjects: S.kimya, count: 7 },
            { label: 'Biyoloji', subjects: S.biyoloji, count: 6 },
          ],
        },
      ],
    },
  ];
}

/** KPSS GY-GK: ÖSYM dağılımı (Türkçe 30, Matematik 30; Tarih 27, Coğrafya 18, Vatandaşlık 9, Güncel 6). */
function kpssSessions(): SessionSpec[] {
  const part = (area: keyof typeof KPSS_AREAS, subjects: string[]): PartSpec => ({
    label: KPSS_AREAS[area].label,
    subjects,
    count: KPSS_AREAS[area].count,
    categoryIds: KPSS_AREAS[area].categoryIds,
  });
  return [
    {
      id: 'kpss',
      name: 'Genel Yetenek - Genel Kültür',
      minutes: 130,
      sections: [
        { id: 'gy', name: 'Genel Yetenek', parts: [part('turkce', S.gy), part('matematik', S.gy)] },
        { id: 'gk', name: 'Genel Kültür', parts: [part('tarih', S.gk), part('cografya', S.gk), part('vatandaslik', S.gk), part('guncel', S.gk)] },
      ],
    },
  ];
}

/** 1-7. sınıf genel deneme: tek oturum, sınıfın ana dersleri. */
function genelSessions(grade: number): SessionSpec[] {
  let sections: SectionSpec[];
  let minutes: number;
  if (grade <= 2) {
    sections = [sec('turkce', 'Türkçe', S.turkce, 10), sec('matematik', 'Matematik', S.matematik, 10), sec('hayat', 'Hayat Bilgisi', S.hayat, 10)];
    minutes = 40;
  } else if (grade === 3) {
    sections = [
      sec('turkce', 'Türkçe', S.turkce, 10),
      sec('matematik', 'Matematik', S.matematik, 10),
      sec('hayat', 'Hayat Bilgisi', S.hayat, 5),
      sec('fen', 'Fen Bilimleri', S.fen, 5),
    ];
    minutes = 40;
  } else if (grade === 4) {
    sections = [
      sec('turkce', 'Türkçe', S.turkce, 10),
      sec('matematik', 'Matematik', S.matematik, 10),
      sec('fen', 'Fen Bilimleri', S.fen, 10),
      sec('sosyal', 'Sosyal Bilgiler', S.sosyal, 10),
    ];
    minutes = 50;
  } else {
    sections = [
      sec('turkce', 'Türkçe', S.turkce, 15),
      sec('matematik', 'Matematik', S.matematik, 15),
      sec('fen', 'Fen Bilimleri', S.fen, 15),
      sec('sosyal', 'Sosyal Bilgiler', S.sosyal, 10),
      sec('ingilizce', 'İngilizce', S.ingilizce, 10),
      sec('din', 'Din Kültürü ve Ahlak Bilgisi', S.din, 5),
    ];
    minutes = 90;
  }
  return [{ id: 'genel', name: 'Genel deneme', minutes, sections }];
}

/** The grade's full-size deneme. */
export function fullTemplate(grade: number): DenemeTemplate {
  const wpc = wrongPerCorrectFor(grade);
  if (grade === 0) {
    return { id: 'kpss', kind: 'tam', title: 'KPSS GY-GK Denemesi', desc: '120 soru · 130 dakika · 4 yanlış 1 doğruyu götürür', icon: '🏛️', grade, wrongPerCorrect: wpc, scoreKind: 'kpss', sessions: kpssSessions() };
  }
  if (grade === 8) {
    return { id: 'lgs', kind: 'tam', title: 'LGS Deneme Sınavı', desc: 'Gerçek LGS düzeni: 90 soru, sözel 75 dk + sayısal 80 dk, 3 yanlış 1 doğruyu götürür', icon: '🎯', grade, wrongPerCorrect: wpc, scoreKind: 'lgs', sessions: lgsSessions() };
  }
  if (grade >= 9) {
    return { id: 'tyt', kind: 'tam', title: 'TYT Deneme Sınavı', desc: 'Gerçek TYT düzeni: 120 soru, 165 dakika, 4 yanlış 1 doğruyu götürür', icon: '🎓', grade, wrongPerCorrect: wpc, scoreKind: 'tyt', sessions: tytSessions() };
  }
  const total = genelSessions(grade)[0].sections.reduce((n, s) => n + s.parts[0].count, 0);
  const min = genelSessions(grade)[0].minutes;
  return {
    id: 'genel',
    kind: 'tam',
    title: `${grade}. Sınıf Genel Deneme`,
    desc: `${total} soru · ${min} dakika · ${wpc ? `${wpc} yanlış 1 doğruyu götürür` : 'yanlışlar doğruyu götürmez'}`,
    icon: '📝',
    grade,
    wrongPerCorrect: wpc,
    scoreKind: null,
    sessions: genelSessions(grade),
  };
}

export function questionTotal(sessions: SessionSpec[]): number {
  return sessions.reduce((n, s) => n + s.sections.reduce((m, x) => m + x.parts.reduce((k, p) => k + p.count, 0), 0), 0);
}

/**
 * Shrinks a template to `total` questions keeping its ders dağılımı (largest
 * remainder, every part at least 1 while there is room) and its pace.
 */
export function scaleSessions(sessions: SessionSpec[], total: number): SessionSpec[] {
  const full = questionTotal(sessions);
  if (total >= full) return sessions;
  const parts = sessions.flatMap((s, si) => s.sections.flatMap((x, xi) => x.parts.map((p, pi) => ({ si, xi, pi, count: p.count }))));
  const raw = parts.map((p) => (p.count * total) / full);
  const counts = raw.map((r) => Math.floor(r));
  let left = total - counts.reduce((a, b) => a + b, 0);
  // Give zeros a seat first, then the largest remainders.
  const order = parts
    .map((_, i) => i)
    .sort((a, b) => (counts[a] === 0 ? 0 : 1) - (counts[b] === 0 ? 0 : 1) || raw[b] - Math.floor(raw[b]) - (raw[a] - Math.floor(raw[a])) || a - b);
  for (const i of order) {
    if (left <= 0) break;
    counts[i]++;
    left--;
  }
  const out: SessionSpec[] = sessions.map((s, si) => {
    const sections = s.sections
      .map((x, xi) => ({
        ...x,
        parts: x.parts
          .map((p, pi) => ({ ...p, count: counts[parts.findIndex((q) => q.si === si && q.xi === xi && q.pi === pi)] }))
          .filter((p) => p.count > 0),
      }))
      .filter((x) => x.parts.length > 0);
    const n = sections.reduce((m, x) => m + x.parts.reduce((k, p) => k + p.count, 0), 0);
    const perQ = s.minutes / Math.max(1, s.sections.reduce((m, x) => m + x.parts.reduce((k, p) => k + p.count, 0), 0));
    return { ...s, minutes: Math.max(10, Math.round((n * perQ) / 5) * 5), sections };
  });
  return out.filter((s) => s.sections.length > 0);
}

/** All one-section bölümler of the grade's full template, for branş denemeleri. */
function bransSections(grade: number): SectionSpec[] {
  const out: SectionSpec[] = [];
  for (const s of fullTemplate(grade).sessions) {
    for (const x of s.sections) {
      for (const p of x.parts) {
        if (!out.some((o) => o.name === p.label)) out.push(sec(slug(p.label), p.label, p.subjects, 20));
      }
    }
  }
  return out;
}

function slug(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Every deneme a grade (0 = KPSS) can start. */
export function templatesFor(grade: number): DenemeTemplate[] {
  const full = fullTemplate(grade);
  const wpc = full.wrongPerCorrect;
  const penalty = wpc ? `${wpc} yanlış 1 doğruyu götürür` : 'yanlışlar doğruyu götürmez';
  const list: DenemeTemplate[] = [full];
  if (grade === 8) {
    const [sozel, sayisal] = lgsSessions();
    list.push(
      { id: 'lgs-sozel', kind: 'yarim', title: 'LGS Sözel Bölüm', desc: '50 soru · 75 dakika · Türkçe, İnkılap, Din, İngilizce', icon: '📖', grade, wrongPerCorrect: wpc, scoreKind: null, sessions: [sozel] },
      { id: 'lgs-sayisal', kind: 'yarim', title: 'LGS Sayısal Bölüm', desc: '40 soru · 80 dakika · Matematik, Fen Bilimleri', icon: '🧮', grade, wrongPerCorrect: wpc, scoreKind: null, sessions: [sayisal] }
    );
  }
  if (grade >= 9 || grade === 0) {
    const half = scaleSessions(full.sessions, 60);
    list.push({
      id: `${full.id}-yarim`,
      kind: 'yarim',
      title: grade === 0 ? 'KPSS Yarım Deneme' : 'TYT Yarım Deneme',
      desc: `60 soru · ${half[0].minutes} dakika · aynı ders dağılımı`,
      icon: '⏱️',
      grade,
      wrongPerCorrect: wpc,
      scoreKind: null,
      sessions: half,
    });
  }
  const mini = scaleSessions(full.sessions, 20).map((s) => ({ ...s, id: 'mini', name: 'Mini deneme', minutes: 25 }));
  // A mini deneme is one oturum even when the full one has two.
  const merged: SessionSpec = { id: 'mini', name: 'Mini deneme', minutes: 25, sections: mini.flatMap((s) => s.sections) };
  list.push({ id: 'mini', kind: 'mini', title: 'Mini Deneme', desc: `20 soru · 25 dakika · bütün derslerden · ${penalty}`, icon: '⚡', grade, wrongPerCorrect: wpc, scoreKind: null, sessions: [merged] });
  if (grade !== 0) {
    for (const b of bransSections(grade)) {
      list.push({
        id: `brans-${b.id}`,
        kind: 'brans',
        title: `${b.name} Branş Denemesi`,
        desc: `20 soru · 30 dakika · ${penalty}`,
        icon: '📚',
        grade,
        wrongPerCorrect: wpc,
        scoreKind: null,
        sessions: [{ id: 'brans', name: b.name, minutes: 30, sections: [b] }],
      });
    }
  }
  return list;
}

export function templateById(grade: number, id: string): DenemeTemplate | undefined {
  return templatesFor(grade).find((t) => t.id === id);
}

// ---------------------------------------------------------------------------
// Kurulum
// ---------------------------------------------------------------------------

export interface PoolCategory {
  id: string;
  subject: string;
  topic: string;
  order: number;
  questions: { id: string }[];
  /** Öğrencinin bu konuda gördüğü sorular (yoksa boş). */
  seen?: SeenMap;
}

export interface DenemeSection {
  id: string;
  name: string;
  questionIds: string[];
  /** Şablondaki soru sayısı; havuz yetmezse questionIds daha kısadır. */
  expected: number;
}

export interface DenemeSession {
  id: string;
  name: string;
  minutes: number;
  sections: DenemeSection[];
}

export interface Assembled {
  sessions: DenemeSession[];
  /** Soru gelen konuların adı (konu analizi için). */
  topicNames: Record<string, string>;
  total: number;
  expected: number;
  /** Ne kadar yeni (öğrencinin görmediği) soru geldi. */
  fresh: number;
}

export function normSubject(s: string): string {
  return (s ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
}

export function matchesSubjects(subject: string, subjects: string[]): boolean {
  const n = normSubject(subject);
  return subjects.some((s) => normSubject(s) === n);
}

/** Round-robin over the konular so no konu fills the part alone. */
function takeBalanced(queues: string[][], count: number, used: Set<string>): string[] {
  const out: string[] = [];
  let progress = true;
  while (out.length < count && progress) {
    progress = false;
    for (const q of queues) {
      while (q.length && used.has(q[0])) q.shift();
      const next = q.shift();
      if (next) {
        out.push(next);
        used.add(next);
        progress = true;
        if (out.length >= count) break;
      }
    }
  }
  return out;
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Fills the template from the pool. Questions in a test follow the konu order, like a printed deneme. */
export function assemble(sessions: SessionSpec[], pool: PoolCategory[], rng: () => number = Math.random): Assembled {
  const used = new Set<string>();
  const catOf = new Map<string, PoolCategory>();
  const queues = new Map<string, string[]>();
  for (const c of pool) {
    queues.set(c.id, rotationOrder(c.questions, c.seen ?? {}, rng).map((q) => q.id));
    for (const q of c.questions) catOf.set(q.id, c);
  }
  const topicNames: Record<string, string> = {};
  let expected = 0;
  let fresh = 0;
  const outSessions: DenemeSession[] = [];
  for (const s of sessions) {
    const outSections: DenemeSection[] = [];
    for (const x of s.sections) {
      const partQueues = x.parts.map((p) =>
        shuffle(
          pool.filter((c) => (p.categoryIds ? p.categoryIds.includes(c.id) : matchesSubjects(c.subject, p.subjects))),
          rng
        ).map((c) => queues.get(c.id)!)
      );
      const picked: string[] = [];
      let missing = 0;
      x.parts.forEach((p, i) => {
        const got = takeBalanced(partQueues[i], p.count, used);
        picked.push(...got);
        missing += p.count - got.length;
      });
      // A part the pool cannot fill borrows from the test's other dersler.
      if (missing > 0) picked.push(...takeBalanced(partQueues.flat(), missing, used));
      const want = x.parts.reduce((n, p) => n + p.count, 0);
      expected += want;
      if (!picked.length) continue;
      picked.sort((a, b) => {
        const ca = catOf.get(a)!;
        const cb = catOf.get(b)!;
        return ca.order - cb.order || ca.id.localeCompare(cb.id);
      });
      for (const id of picked) {
        const c = catOf.get(id)!;
        topicNames[c.id] = c.topic;
        if (!c.seen?.[id]) fresh++;
      }
      outSections.push({ id: x.id, name: x.name, questionIds: picked, expected: want });
    }
    if (outSections.length) outSessions.push({ id: s.id, name: s.name, minutes: s.minutes, sections: outSections });
  }
  const total = outSessions.reduce((n, s) => n + s.sections.reduce((m, x) => m + x.questionIds.length, 0), 0);
  return { sessions: outSessions, topicNames, total, expected, fresh };
}

/** Below this share of the template's questions the deneme is not worth starting. */
export const MIN_FILL = 0.5;

// ---------------------------------------------------------------------------
// Kayıt ve oturum
// ---------------------------------------------------------------------------

export type DenemeStatus = 'ready' | 'active' | 'break' | 'done';

/** users/{uid}/denemeler/{id} */
export interface DenemeDoc {
  templateId: string;
  kind: TemplateKind;
  title: string;
  icon: string;
  grade: number;
  wrongPerCorrect: number;
  scoreKind: ScoreKind;
  sessions: DenemeSession[];
  topicNames: Record<string, string>;
  status: DenemeStatus;
  /** Index of the oturum being solved (or next one during a break). */
  current: number;
  /** When the current oturum started (ms), null before. */
  startedAt: number | null;
  /** Seconds spent in each finished oturum. */
  usedSec: number[];
  answers: Record<string, string>;
  flags: string[];
  /** Seconds spent on each question (counted while it is on screen). */
  times?: Record<string, number>;
  createdAt: number;
  finishedAt: number | null;
  result: DenemeResult | null;
}

export function newDenemeDoc(t: DenemeTemplate, a: Assembled, now: number): DenemeDoc {
  return {
    templateId: t.id,
    kind: t.kind,
    title: t.title,
    icon: t.icon,
    grade: t.grade,
    wrongPerCorrect: t.wrongPerCorrect,
    scoreKind: t.scoreKind,
    sessions: a.sessions,
    topicNames: a.topicNames,
    status: 'ready',
    current: 0,
    startedAt: null,
    usedSec: [],
    answers: {},
    flags: [],
    times: {},
    createdAt: now,
    finishedAt: null,
    result: null,
  };
}

export function sessionQuestionIds(s: DenemeSession): string[] {
  return s.sections.flatMap((x) => x.questionIds);
}

export function denemeQuestionIds(d: Pick<DenemeDoc, 'sessions'>): string[] {
  return d.sessions.flatMap(sessionQuestionIds);
}

/** Seconds left in the running oturum (the clock keeps running while the page is closed, as in a real sınav). */
export function remainingSec(d: Pick<DenemeDoc, 'sessions' | 'current' | 'startedAt'>, now: number): number {
  const s = d.sessions[d.current];
  if (!s || d.startedAt == null) return s ? s.minutes * 60 : 0;
  return Math.max(0, Math.round(s.minutes * 60 - (now - d.startedAt) / 1000));
}

// ---------------------------------------------------------------------------
// Puanlama
// ---------------------------------------------------------------------------

export interface ScoredQuestion {
  correctOptionId: string;
  categoryId: string;
  outcomeCode?: string | null;
}

export interface Tally {
  correct: number;
  wrong: number;
  empty: number;
  total: number;
  net: number;
}

export interface SectionResult extends Tally {
  id: string;
  name: string;
  expected: number;
  /** Average seconds per question in this test (0 when not measured). */
  avgSec?: number;
  /** Seconds per question the oturum allows (süre / soru). */
  paceSec?: number;
}

export type AnswerState = 'c' | 'w' | 'e';

export interface TimedQuestion {
  id: string;
  sec: number;
  state: AnswerState;
  section: string;
  no: number;
}

/** Soru başına süre analizi. */
export interface Timing {
  measured: boolean;
  avgSec: number;
  /** En uzun süre harcanan sorular. */
  slowest: TimedQuestion[];
  /** Çok kısa sürede (RUSH_SEC altı) cevaplanıp yanlış yapılan sorular. */
  rushed: TimedQuestion[];
  /** Uzun düşünülüp (oturum temposunun 2 katı) yine de boş/yanlış kalan sorular. */
  stuck: TimedQuestion[];
}

/** Bu kadar saniyeden kısa sürede verilen yanlış cevap "acele" sayılır. */
export const RUSH_SEC = 20;

export interface TopicResult extends Tally {
  categoryId: string;
  topic: string;
  section: string;
}

export interface OutcomeResult {
  code: string;
  correct: number;
  total: number;
}

export interface DenemeResult extends Tally {
  sections: SectionResult[];
  topics: TopicResult[];
  outcomes: OutcomeResult[];
  /** LGS (100-500), TYT ham puanı ya da KPSS P3 (40-100) tahmini. */
  score: number | null;
  /** LGS: yüzdelik dilim; TYT: başarı sırası. */
  percentile: number | null;
  rank: number | null;
  /** Havuz yetmediği için eksik testler varsa puan, netler tam teste ölçeklenerek tahmin edildi. */
  scaled: boolean;
  durationSec: number;
  timing?: Timing;
}

export function roundNet(n: number): number {
  return Math.round(n * 100) / 100;
}

export function denemeNet(correct: number, wrong: number, wrongPerCorrect: number): number {
  return roundNet(wrongPerCorrect ? correct - wrong / wrongPerCorrect : correct);
}

function tally(wpc: number, c: number, w: number, e: number): Tally {
  return { correct: c, wrong: w, empty: e, total: c + w + e, net: denemeNet(c, w, wpc) };
}

export function scoreDeneme(
  d: Pick<DenemeDoc, 'sessions' | 'wrongPerCorrect' | 'scoreKind' | 'topicNames' | 'usedSec'>,
  answers: Record<string, string | null | undefined>,
  questions: Map<string, ScoredQuestion>,
  times: Record<string, number> = {}
): DenemeResult {
  const timed: (TimedQuestion & { pace: number })[] = [];
  const wpc = d.wrongPerCorrect;
  const sections: SectionResult[] = [];
  const topics = new Map<string, { c: number; w: number; e: number; section: string }>();
  const outcomes = new Map<string, { c: number; t: number }>();
  for (const s of d.sessions) {
    const sessionCount = s.sections.reduce((n, x) => n + x.questionIds.length, 0);
    const pace = sessionCount ? Math.round((s.minutes * 60) / sessionCount) : 0;
    for (const x of s.sections) {
      let c = 0;
      let w = 0;
      let e = 0;
      let secSum = 0;
      x.questionIds.forEach((id, i) => {
        const q = questions.get(id);
        const a = answers[id];
        const state: AnswerState = !a ? 'e' : q && a === q.correctOptionId ? 'c' : 'w';
        const sec = Math.max(0, Math.round(times[id] ?? 0));
        secSum += sec;
        if (sec > 0) timed.push({ id, sec, state, section: x.name, no: i + 1, pace });
        if (state === 'c') c++;
        else if (state === 'w') w++;
        else e++;
        if (!q) return;
        const t = topics.get(q.categoryId) ?? { c: 0, w: 0, e: 0, section: x.name };
        t[state]++;
        topics.set(q.categoryId, t);
        const code = q.outcomeCode?.trim();
        if (code) {
          const o = outcomes.get(code) ?? { c: 0, t: 0 };
          o.t++;
          if (state === 'c') o.c++;
          outcomes.set(code, o);
        }
      });
      const avgSec = x.questionIds.length ? Math.round(secSum / x.questionIds.length) : 0;
      sections.push({ id: x.id, name: x.name, expected: x.expected, ...tally(wpc, c, w, e), avgSec, paceSec: pace });
    }
  }
  const c = sections.reduce((n, s) => n + s.correct, 0);
  const w = sections.reduce((n, s) => n + s.wrong, 0);
  const e = sections.reduce((n, s) => n + s.empty, 0);
  const topicList: TopicResult[] = [...topics].map(([categoryId, t]) => ({
    categoryId,
    topic: d.topicNames[categoryId] ?? categoryId,
    section: t.section,
    ...tally(wpc, t.c, t.w, t.e),
  }));
  topicList.sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total);
  const outcomeList = [...outcomes].map(([code, o]) => ({ code, correct: o.c, total: o.t }));
  outcomeList.sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total);

  const est = estimateScore(d.scoreKind, sections);
  return {
    ...tally(wpc, c, w, e),
    sections,
    topics: topicList,
    outcomes: outcomeList,
    ...est,
    durationSec: (d.usedSec ?? []).reduce((a, b) => a + b, 0),
    timing: timingOf(timed, c + w + e),
  };
}

function timingOf(timed: (TimedQuestion & { pace: number })[], total: number): Timing {
  const strip = ({ pace: _p, ...t }: TimedQuestion & { pace: number }): TimedQuestion => t;
  const sum = timed.reduce((n, t) => n + t.sec, 0);
  return {
    measured: timed.length > 0,
    avgSec: total ? Math.round(sum / total) : 0,
    slowest: [...timed].sort((a, b) => b.sec - a.sec).slice(0, 5).map(strip),
    rushed: timed.filter((t) => t.state === 'w' && t.sec < RUSH_SEC).map(strip),
    stuck: timed.filter((t) => t.state !== 'c' && t.pace > 0 && t.sec >= t.pace * 2).map(strip),
  };
}

/** "45 sn" / "2 dk 10 sn" */
export function secLabel(sec: number): string {
  if (sec < 60) return `${sec} sn`;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return r ? `${m} dk ${r} sn` : `${m} dk`;
}

// ---------------------------------------------------------------------------
// Denemeden sonra: telafi denemesi ve çalışma programı
// ---------------------------------------------------------------------------

/** Zayıf konular (en düşük başarı önce, en az bir yanlış/boş). */
export function weakTopicsOf(r: Pick<DenemeResult, 'topics'>, n = 5): TopicResult[] {
  return r.topics.filter((t) => t.correct < t.total).slice(0, n);
}

/**
 * Telafi denemesi: denemedeki en zayıf (en fazla 5) konudan 10-15 soruluk
 * kısa deneme. Soru rotasyonu sayesinde öğrenci aynı soruları değil, o
 * konuların görmediği sorularını çözer.
 */
export function telafiTemplate(d: Pick<DenemeDoc, 'title' | 'grade' | 'wrongPerCorrect'>, r: Pick<DenemeResult, 'topics'>): DenemeTemplate | null {
  const weak = weakTopicsOf(r, 5);
  if (!weak.length) return null;
  const per = weak.length >= 5 ? 2 : weak.length >= 3 ? 4 : 5;
  const bySection = new Map<string, TopicResult[]>();
  for (const t of weak) bySection.set(t.section, [...(bySection.get(t.section) ?? []), t]);
  const sections: SectionSpec[] = [...bySection].map(([name, list], i) => ({
    id: `t${i}`,
    name,
    parts: list.map((t) => ({ label: t.topic, subjects: [], categoryIds: [t.categoryId], count: per })),
  }));
  const total = weak.length * per;
  return {
    id: 'telafi',
    kind: 'telafi',
    title: 'Telafi Denemesi',
    desc: `${d.title} sonrası zayıf ${weak.length} konudan ${total} soru`,
    icon: '🩹',
    grade: d.grade,
    wrongPerCorrect: d.wrongPerCorrect,
    scoreKind: null,
    sessions: [{ id: 'telafi', name: 'Telafi', minutes: Math.max(10, Math.round((total * 1.5) / 5) * 5), sections }],
  };
}

/** Çalışma programına eklenecek görev: zayıf konu için konu testi (testi bitirince program kendiliğinden işaretler). */
export interface DenemePlanTask {
  id: string;
  type: 'weak';
  title: string;
  detail: string;
  link: string;
  categoryId: string;
  minutes: number;
}

export function denemePlanTasks(denemeId: string, d: Pick<DenemeDoc, 'title'>, r: Pick<DenemeResult, 'topics'>, n = 5): DenemePlanTask[] {
  return weakTopicsOf(r, n).map((t) => ({
    id: `dn-${denemeId}-${t.categoryId}`.slice(0, 120),
    type: 'weak',
    title: `${t.topic} konu testi`,
    detail: `${d.title}: ${t.correct}/${t.total} doğru (${t.section})`,
    link: `/test/${t.categoryId}`,
    categoryId: t.categoryId,
    minutes: 15,
  }));
}

/**
 * Puts the tasks into the plan days from `today` on, `perDay` a day per
 * round, skipping tasks the plan already has. Returns how many were added.
 */
export function addTasksToPlan<T extends { id: string }>(
  days: { date: string; tasks: T[] }[],
  tasks: T[],
  today: string,
  perDay = 1
): number {
  const have = new Set(days.flatMap((d) => d.tasks.map((t) => t.id)));
  const queue = tasks.filter((t) => !have.has(t.id));
  const open = days.filter((d) => d.date >= today);
  let added = 0;
  for (let round = 0; queue.length && open.length && round < 4; round++) {
    for (const day of open) {
      for (let k = 0; k < perDay && queue.length; k++) {
        day.tasks.push(queue.shift()!);
        added++;
      }
    }
  }
  return added;
}

// ---------------------------------------------------------------------------
// Sıralama (sınıf, okul, ilçe, il, Odivon geneli)
// ---------------------------------------------------------------------------

export type RankScopeId = 'all' | 'city' | 'district' | 'school' | 'class';

export interface RankScope {
  id: RankScopeId;
  label: string;
  /** Field on the score doc and its value; null for Odivon geneli. */
  field: 'city' | 'district' | 'schoolId' | 'classId' | null;
  value: string | null;
}

/** Where the student stands; stored on every score doc. */
export interface RankPlace {
  city: string | null;
  /** "İl/İlçe" so the same ilçe name in two iller does not mix. */
  district: string | null;
  schoolId: string | null;
  classId: string | null;
}

export function rankPlaceOf(u: {
  city?: string | null;
  district?: string | null;
  schoolLicense?: { schoolId: string } | null;
  classIds?: string[] | null;
}): RankPlace {
  const city = u.city?.trim() || null;
  const district = city && u.district?.trim() ? `${city}/${u.district.trim()}` : null;
  return { city, district, schoolId: u.schoolLicense?.schoolId ?? null, classId: u.classIds?.[0] ?? null };
}

export function rankScopes(p: RankPlace): RankScope[] {
  const out: RankScope[] = [];
  if (p.classId) out.push({ id: 'class', label: 'Sınıfında', field: 'classId', value: p.classId });
  if (p.schoolId) out.push({ id: 'school', label: 'Okulunda', field: 'schoolId', value: p.schoolId });
  if (p.district) out.push({ id: 'district', label: `${p.district.split('/')[1]} ilçesinde`, field: 'district', value: p.district });
  if (p.city) out.push({ id: 'city', label: `${p.city} ilinde`, field: 'city', value: p.city });
  out.push({ id: 'all', label: 'Odivon genelinde', field: null, value: null });
  return out;
}

/** Deneme türleri sıralamaya girer (aynı biçim: tam deneme). */
export function isRanked(d: Pick<DenemeDoc, 'kind'>): boolean {
  return d.kind === 'tam';
}

/** denemeScores/{templateId}_{uid}: öğrencinin o deneme türündeki son sonucu. */
export interface DenemeScore extends RankPlace {
  uid: string;
  templateId: string;
  grade: number;
  net: number;
  score: number | null;
  total: number;
  createdAt: number;
}

export interface RankRow {
  scope: RankScope;
  rank: number;
  of: number;
}

/** LGS/TYT puan tahmini; eksik testlerin neti tam teste ölçeklenir. */
export function estimateScore(
  kind: ScoreKind,
  sections: SectionResult[]
): { score: number | null; percentile: number | null; rank: number | null; scaled: boolean } {
  if (!kind) return { score: null, percentile: null, rank: null, scaled: false };
  let scaled = false;
  const nets: Record<string, number> = {};
  for (const s of sections) {
    const factor = s.total > 0 && s.total < s.expected ? s.expected / s.total : 1;
    if (factor !== 1) scaled = true;
    nets[s.id] = s.net * factor;
  }
  if (kind === 'kpss') {
    return { score: kpssScores(nets['gy'] ?? 0, nets['gk'] ?? 0).P3, percentile: null, rank: null, scaled };
  }
  if (kind === 'lgs') {
    const score = lgsScore(nets);
    return { score, percentile: lgsPercentile(score), rank: null, scaled };
  }
  const score = tytScore(nets);
  return { score, percentile: null, rank: yksRank('TYT', score), scaled };
}

/** Success share 0-100 for a tally (empty counts as not correct). */
export function successPct(t: { correct: number; total: number }): number {
  return t.total ? Math.round((t.correct / t.total) * 100) : 0;
}

// ---------------------------------------------------------------------------
// Veli paneli özeti
// ---------------------------------------------------------------------------

export interface DenemeSummaryRow {
  id: string;
  title: string;
  icon: string;
  finishedAt: number;
  net: number;
  total: number;
  correct: number;
  wrong: number;
  empty: number;
  score: number | null;
  scoreKind: ScoreKind;
  /** Net change from the previous deneme of the same type (null when first). */
  delta: number | null;
  weak: string[];
  rushed: number;
  /** Finished in the last 3 days. */
  isNew: boolean;
}

/** Finished denemeler, newest first, with the net change against the previous one of the same type. */
export function denemeSummaries(list: (DenemeDoc & { id: string })[], now: number, max = 6): DenemeSummaryRow[] {
  const done = list
    .filter((d) => d.status === 'done' && d.result)
    .sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt));
  return done.slice(0, max).map((d, i) => {
    const r = d.result!;
    const prev = done.slice(i + 1).find((p) => p.templateId === d.templateId && p.grade === d.grade);
    const at = d.finishedAt ?? d.createdAt;
    return {
      id: d.id,
      title: d.title,
      icon: d.icon,
      finishedAt: at,
      net: r.net,
      total: r.total,
      correct: r.correct,
      wrong: r.wrong,
      empty: r.empty,
      score: r.score,
      scoreKind: d.scoreKind,
      delta: prev?.result ? roundNet(r.net - prev.result.net) : null,
      weak: weakTopicsOf(r, 3).map((t) => t.topic),
      rushed: r.timing?.rushed.length ?? 0,
      isNew: now - at < 3 * 24 * 60 * 60 * 1000,
    };
  });
}
