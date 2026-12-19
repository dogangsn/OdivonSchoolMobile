// OTOMATIK KOPYA: OdivonSchool/src/app/core/score-calculator.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * LGS, YKS (TYT / AYT + OBP) ve KPSS (P3 / P93 / P94) puan ve tahmini
 * yüzdelik dilim / sıralama hesaplayıcı.
 *
 * Katsayılar son yılların MEB / ÖSYM dağılımlarına göre kalibre edilmiştir;
 * gerçek sınavda standart sapmaya bağlı olarak birkaç puan fark oluşabilir.
 */

export interface SubjectInput {
  correct: number;
  wrong: number;
}

export interface SubjectSpec {
  id: string;
  label: string;
  max: number;
}

export function clampSubject(input: SubjectInput | undefined, max: number): SubjectInput {
  const c = Math.max(0, Math.min(max, Math.floor(Number(input?.correct) || 0)));
  const w = Math.max(0, Math.min(max - c, Math.floor(Number(input?.wrong) || 0)));
  return { correct: c, wrong: w };
}

export function calcNet(input: SubjectInput | undefined, max: number, wrongRatio: 3 | 4): number {
  const { correct, wrong } = clampSubject(input, max);
  return Math.round((correct - wrong / wrongRatio) * 100) / 100;
}

// =====================================================================
// LGS (8. Sınıf — 3 yanlış 1 doğruyu götürür, 100–500 puan)
// =====================================================================

export const LGS_SUBJECTS: readonly SubjectSpec[] = [
  { id: 'turkce', label: 'Türkçe', max: 20 },
  { id: 'matematik', label: 'Matematik', max: 20 },
  { id: 'fen', label: 'Fen Bilimleri', max: 20 },
  { id: 'inkilap', label: 'T.C. İnkılap Tarihi', max: 10 },
  { id: 'din', label: 'Din Kültürü', max: 10 },
  { id: 'ingilizce', label: 'Yabancı Dil (İngilizce)', max: 10 },
];

export interface LgsResult {
  nets: Record<string, number>;
  totalNet: number;
  score: number;
  percentile: string;
}

export function calculateLgs(inputs: Record<string, SubjectInput>): LgsResult {
  const nets: Record<string, number> = {};
  let totalNet = 0;
  for (const s of LGS_SUBJECTS) {
    const n = calcNet(inputs[s.id], s.max, 3);
    nets[s.id] = n;
    totalNet += n;
  }
  totalNet = Math.round(totalNet * 100) / 100;

  // Ağırlıklı ham puan: Türkçe/Mat/Fen x4 (max 240), İnkılap/Din/İng x1 (max 30) -> max 270
  const weighted =
    Math.max(0, nets['turkce']) * 4.35 +
    Math.max(0, nets['matematik']) * 4.25 +
    Math.max(0, nets['fen']) * 4.12 +
    Math.max(0, nets['inkilap']) * 1.66 +
    Math.max(0, nets['din']) * 1.89 +
    Math.max(0, nets['ingilizce']) * 1.51;
  // Max weighted = 20*(4.35+4.25+4.12) + 10*(1.66+1.89+1.51) = 254.4 + 50.6 = 305.0
  // 195 + weighted * (305 / 305) = 195..500; 0 net -> ~195 (MEB taban ~194)
  const raw = totalNet <= 0 ? 100 + Math.max(0, totalNet + 30) * 3 : 194.8 + (weighted / 305) * 305.2;
  const score = Math.round(Math.max(100, Math.min(500, raw)) * 1000) / 1000;

  return { nets, totalNet, score, percentile: estimateLgsPercentile(score) };
}

export function estimateLgsPercentile(score: number): string {
  if (score >= 490) return '%0,1 – %0,5';
  if (score >= 475) return '%0,5 – %1,5';
  if (score >= 455) return '%1,5 – %3,5';
  if (score >= 430) return '%3,5 – %6,5';
  if (score >= 400) return '%6,5 – %11';
  if (score >= 370) return '%11 – %17';
  if (score >= 335) return '%17 – %26';
  if (score >= 300) return '%26 – %38';
  if (score >= 260) return '%38 – %55';
  return '%55+';
}

// =====================================================================
// YKS (TYT + AYT + OBP — 4 yanlış 1 doğruyu götürür)
// =====================================================================

export const TYT_SUBJECTS: readonly SubjectSpec[] = [
  { id: 'tyt_turkce', label: 'TYT Türkçe', max: 40 },
  { id: 'tyt_sosyal', label: 'TYT Sosyal Bilimler', max: 20 },
  { id: 'tyt_mat', label: 'TYT Temel Matematik', max: 40 },
  { id: 'tyt_fen', label: 'TYT Fen Bilimleri', max: 20 },
];

export const AYT_SUBJECTS: readonly SubjectSpec[] = [
  { id: 'ayt_mat', label: 'AYT Matematik', max: 40 },
  { id: 'ayt_fizik', label: 'AYT Fizik', max: 14 },
  { id: 'ayt_kimya', label: 'AYT Kimya', max: 13 },
  { id: 'ayt_biyo', label: 'AYT Biyoloji', max: 13 },
  { id: 'ayt_edebiyat', label: 'AYT Türk Dili ve Edebiyatı', max: 24 },
  { id: 'ayt_tar1', label: 'AYT Tarih-1', max: 10 },
  { id: 'ayt_cog1', label: 'AYT Coğrafya-1', max: 6 },
  { id: 'ayt_tar2', label: 'AYT Tarih-2', max: 11 },
  { id: 'ayt_cog2', label: 'AYT Coğrafya-2', max: 11 },
  { id: 'ayt_felsefe', label: 'AYT Felsefe Grubu', max: 12 },
  { id: 'ayt_din', label: 'AYT Din Kültürü', max: 6 },
];

export interface YksScoreBand {
  ham: number;
  yerlestirme: number;
  rankEstimate: string;
}

export interface YksResult {
  nets: Record<string, number>;
  tytTotalNet: number;
  aytSayNet: number;
  aytEaNet: number;
  aytSozNet: number;
  obpBonus: number;
  tyt: YksScoreBand;
  say: YksScoreBand;
  ea: YksScoreBand;
  soz: YksScoreBand;
}

function clampScore(v: number, max = 500): number {
  return Math.round(Math.max(100, Math.min(max, v)) * 1000) / 1000;
}

export function estimateYksRank(yerlestirme: number): string {
  if (yerlestirme >= 530) return 'İlk 1.000';
  if (yerlestirme >= 505) return '1.000 – 5.000';
  if (yerlestirme >= 480) return '5.000 – 15.000';
  if (yerlestirme >= 450) return '15.000 – 35.000';
  if (yerlestirme >= 415) return '35.000 – 75.000';
  if (yerlestirme >= 380) return '75.000 – 140.000';
  if (yerlestirme >= 340) return '140.000 – 260.000';
  if (yerlestirme >= 300) return '260.000 – 450.000';
  if (yerlestirme >= 260) return '450.000 – 800.000';
  return '800.000+';
}

export function calculateYks(
  inputs: Record<string, SubjectInput>,
  diplomaGrade: number,
  brokenObp = false
): YksResult {
  const nets: Record<string, number> = {};
  for (const s of [...TYT_SUBJECTS, ...AYT_SUBJECTS]) {
    nets[s.id] = calcNet(inputs[s.id], s.max, 4);
  }
  const n = (id: string) => Math.max(0, nets[id] ?? 0);

  const tytTotalNet = Math.round((nets['tyt_turkce'] + nets['tyt_sosyal'] + nets['tyt_mat'] + nets['tyt_fen']) * 100) / 100;
  const aytSayNet = Math.round((nets['ayt_mat'] + nets['ayt_fizik'] + nets['ayt_kimya'] + nets['ayt_biyo']) * 100) / 100;
  const aytEaNet = Math.round((nets['ayt_mat'] + nets['ayt_edebiyat'] + nets['ayt_tar1'] + nets['ayt_cog1']) * 100) / 100;
  const aytSozNet = Math.round(
    (nets['ayt_edebiyat'] + nets['ayt_tar1'] + nets['ayt_cog1'] + nets['ayt_tar2'] + nets['ayt_cog2'] + nets['ayt_felsefe'] + nets['ayt_din']) * 100
  ) / 100;

  const clampedDiploma = Math.max(50, Math.min(100, Number(diplomaGrade) || 50));
  const obpBonus = Math.round(clampedDiploma * (brokenObp ? 0.3 : 0.6) * 1000) / 1000;

  // TYT ham: 100 + 40*3.3 + 20*3.4 + 40*3.3 + 20*3.4 = 100 + 400 = 500
  const tytHam = clampScore(100 + n('tyt_turkce') * 3.3 + n('tyt_sosyal') * 3.4 + n('tyt_mat') * 3.3 + n('tyt_fen') * 3.4);
  const tytContrib = (tytHam - 100) * 0.4; // %40 TYT

  // AYT (%60): max 240 puan katkısı (100 + 160 + 240 = 500)
  const sayHam = clampScore(
    100 + tytContrib + n('ayt_mat') * 3.0 + n('ayt_fizik') * 2.85 + n('ayt_kimya') * 3.07 + n('ayt_biyo') * 3.07
  );
  const eaHam = clampScore(
    100 + tytContrib + n('ayt_mat') * 3.0 + n('ayt_edebiyat') * 3.0 + n('ayt_tar1') * 2.8 + n('ayt_cog1') * 3.33
  );
  const sozHam = clampScore(
    100 +
      tytContrib +
      n('ayt_edebiyat') * 3.0 +
      n('ayt_tar1') * 2.8 +
      n('ayt_cog1') * 3.33 +
      n('ayt_tar2') * 2.91 +
      n('ayt_cog2') * 2.91 +
      n('ayt_felsefe') * 3.0 +
      n('ayt_din') * 3.33
  );

  const band = (ham: number): YksScoreBand => {
    const yerlestirme = clampScore(ham + obpBonus, 560);
    return { ham, yerlestirme, rankEstimate: estimateYksRank(yerlestirme) };
  };

  return {
    nets,
    tytTotalNet,
    aytSayNet,
    aytEaNet,
    aytSozNet,
    obpBonus,
    tyt: band(tytHam),
    say: band(sayHam),
    ea: band(eaHam),
    soz: band(sozHam),
  };
}

// =====================================================================
// KPSS (GY 60 + GK 60 — 4 yanlış 1 doğruyu götürür, P3 / P93 / P94)
// =====================================================================

export const KPSS_SUBJECTS: readonly SubjectSpec[] = [
  { id: 'kpss_gy', label: 'Genel Yetenek', max: 60 },
  { id: 'kpss_gk', label: 'Genel Kültür', max: 60 },
];

export interface KpssResult {
  gyNet: number;
  gkNet: number;
  totalNet: number;
  p3: number;  // Lisans
  p93: number; // Ön Lisans
  p94: number; // Ortaöğretim
}

export function calculateKpss(inputs: Record<string, SubjectInput>): KpssResult {
  const gyNet = calcNet(inputs['kpss_gy'], 60, 4);
  const gkNet = calcNet(inputs['kpss_gk'], 60, 4);
  const totalNet = Math.round((gyNet + gkNet) * 100) / 100;
  const gyp = Math.max(0, gyNet);
  const gkp = Math.max(0, gkNet);

  const clamp100 = (v: number) => Math.round(Math.max(40, Math.min(100, v)) * 1000) / 1000;
  const p3 = clamp100(47.2 + gyp * 0.455 + gkp * 0.425);
  const p93 = clamp100(48.0 + gyp * 0.445 + gkp * 0.422);
  const p94 = clamp100(48.8 + gyp * 0.438 + gkp * 0.415);

  return { gyNet, gkNet, totalNet, p3, p93, p94 };
}
