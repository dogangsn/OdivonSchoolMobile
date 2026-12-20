// OTOMATIK KOPYA: OdivonSchool/src/app/tools/grade-average.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * MEB Ağırlıklı Yıl Sonu / Dönem Ortalaması ve Takdir–Teşekkür hesaplama motoru.
 */

export interface CourseRow {
  id: string;
  name: string;
  hours: number;
  score: number | null;
}

export type GradePresetId = 'ortaokul' | 'lise9' | 'lise11say' | 'lise11ea';

export const GRADE_PRESETS: Record<GradePresetId, { label: string; courses: Omit<CourseRow, 'id' | 'score'>[] }> = {
  ortaokul: {
    label: 'Ortaokul (5–8. Sınıf)',
    courses: [
      { name: 'Türkçe', hours: 5 },
      { name: 'Matematik', hours: 5 },
      { name: 'Fen Bilimleri', hours: 4 },
      { name: 'Sosyal Bilgiler / İnkılap', hours: 3 },
      { name: 'İngilizce', hours: 4 },
      { name: 'Din Kültürü ve Ahlak Bilgisi', hours: 2 },
      { name: 'Beden Eğitimi ve Spor', hours: 2 },
      { name: 'Görsel Sanatlar', hours: 1 },
      { name: 'Müzik', hours: 1 },
      { name: 'Bilişim / Teknoloji Tasarım', hours: 2 },
      { name: 'Seçmeli Ders', hours: 4 },
    ],
  },
  lise9: {
    label: 'Lise (9–10. Sınıf)',
    courses: [
      { name: 'Türk Dili ve Edebiyatı', hours: 5 },
      { name: 'Matematik', hours: 6 },
      { name: 'Fizik', hours: 2 },
      { name: 'Kimya', hours: 2 },
      { name: 'Biyoloji', hours: 2 },
      { name: 'Tarih', hours: 2 },
      { name: 'Coğrafya', hours: 2 },
      { name: 'İngilizce', hours: 4 },
      { name: 'İkinci Yabancı Dil', hours: 2 },
      { name: 'Din Kültürü ve Ahlak Bilgisi', hours: 2 },
      { name: 'Beden Eğitimi', hours: 2 },
      { name: 'Görsel Sanatlar / Müzik', hours: 2 },
    ],
  },
  lise11say: {
    label: 'Lise 11–12 (Sayısal)',
    courses: [
      { name: 'Türk Dili ve Edebiyatı', hours: 5 },
      { name: 'İleri Matematik', hours: 6 },
      { name: 'Seçmeli Fizik', hours: 4 },
      { name: 'Seçmeli Kimya', hours: 4 },
      { name: 'Seçmeli Biyoloji', hours: 4 },
      { name: 'Tarih / İnkılap', hours: 2 },
      { name: 'İngilizce', hours: 4 },
      { name: 'Din Kültürü', hours: 2 },
      { name: 'Felsefe', hours: 2 },
      { name: 'Beden Eğitimi', hours: 2 },
    ],
  },
  lise11ea: {
    label: 'Lise 11–12 (Eşit Ağırlık)',
    courses: [
      { name: 'Türk Dili ve Edebiyatı', hours: 5 },
      { name: 'İleri Matematik', hours: 6 },
      { name: 'Seçmeli Türk Dili ve Edebiyatı', hours: 3 },
      { name: 'Seçmeli Tarih', hours: 4 },
      { name: 'Seçmeli Coğrafya', hours: 4 },
      { name: 'İngilizce', hours: 4 },
      { name: 'Din Kültürü', hours: 2 },
      { name: 'Felsefe', hours: 2 },
      { name: 'Beden Eğitimi', hours: 2 },
    ],
  },
};

export type CertificateKind = 'takdir' | 'tesekkur' | 'none' | 'blocked_fail';

export interface GradeAverageResult {
  average: number;
  totalHours: number;
  filledCount: number;
  failedCourses: string[];
  certificate: CertificateKind;
  pointsToTesekkur: number;
  pointsToTakdir: number;
}

export function calculateGradeAverage(courses: readonly CourseRow[]): GradeAverageResult {
  let weightedSum = 0;
  let totalHours = 0;
  let filledCount = 0;
  const failedCourses: string[] = [];

  for (const c of courses) {
    const h = Math.max(0, Number(c.hours) || 0);
    if (h <= 0 || c.score === null || c.score === undefined || String(c.score) === '') continue;
    const s = Math.max(0, Math.min(100, Number(c.score) || 0));
    weightedSum += s * h;
    totalHours += h;
    filledCount++;
    if (s < 50) failedCourses.push(c.name || 'Ders');
  }

  const average = totalHours > 0 ? Math.round((weightedSum / totalHours) * 100) / 100 : 0;
  const pointsToTesekkur = totalHours > 0 ? Math.max(0, Math.round((70 - average) * 100) / 100) : 70;
  const pointsToTakdir = totalHours > 0 ? Math.max(0, Math.round((85 - average) * 100) / 100) : 85;

  let certificate: CertificateKind = 'none';
  if (filledCount > 0) {
    if (failedCourses.length > 0 && average >= 70) {
      certificate = 'blocked_fail';
    } else if (average >= 85) {
      certificate = 'takdir';
    } else if (average >= 70) {
      certificate = 'tesekkur';
    }
  }

  return {
    average,
    totalHours,
    filledCount,
    failedCourses,
    certificate,
    pointsToTesekkur,
    pointsToTakdir,
  };
}
