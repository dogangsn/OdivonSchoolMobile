// OTOMATIK KOPYA: OdivonSchool/src/app/core/report-comment.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Karne görüşü: öğretmenin her öğrenci için yazdığı görüşün taslağı (not, devam, davranış). */

export interface CommentInput {
  name: string; // full name; the first name is used in the text
  average: number | null; // 0-100
  absences: number; // days
  skillCounts: Record<string, number>; // behaviour skill id → count (positive and negative)
}

export const COMMENT_MAX = 600;

/** Positive skill id → phrase that fits "… ile dikkat çekiyor". */
const STRENGTH: Record<string, string> = {
  katilim: 'derse etkin katılımı',
  yardim: 'arkadaşlarına yardım etmesi',
  odev: 'ödevlerini düzenli yapması',
  ozen: 'özenli çalışması',
  nezaket: 'nazik ve saygılı tavrı',
  takim: 'takım çalışmasındaki uyumu',
  azim: 'azmi ve çalışkanlığı',
};

/** Negative skill id → what to work on. */
const GROWTH: Record<string, string> = {
  'odev-eksik': 'ödevlerini zamanında tamamlaması',
  boldu: 'ders sırasında dikkatini derse vermesi',
  gec: 'derslere zamanında gelmesi',
  hazirliksiz: 'derse hazırlıklı gelmesi',
};

const pickVariant = (seed: string, list: string[]) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
};

export const firstName = (full: string) => (full.trim().split(/\s+/)[0] || 'Öğrencimiz');

/** Rule-based draft in 2-4 sentences; the teacher edits it before it goes on the report card. */
export function draftComment(c: CommentInput): string {
  const n = firstName(c.name);
  const parts: string[] = [];
  const a = c.average;
  if (a === null) {
    parts.push(pickVariant(n, [`${n} dönem boyunca derslere uyum sağlamaya çalıştı.`, `${n} bu dönem sınıf etkinliklerine katıldı.`]));
  } else if (a >= 85) {
    parts.push(pickVariant(n, [`${n} bu dönem derslerinde çok başarılıydı.`, `${n} öğrendiklerini başarıyla uygulayan, sorumluluk sahibi bir öğrencidir.`, `${n} dönemi yüksek bir başarıyla tamamladı.`]));
  } else if (a >= 70) {
    parts.push(pickVariant(n, [`${n} bu dönem derslerinde başarılıydı.`, `${n} derslerinde iyi bir gelişim gösterdi.`, `${n} öğrendiklerini büyük ölçüde kavradı.`]));
  } else if (a >= 50) {
    parts.push(pickVariant(n, [`${n} bu dönem derslerinde orta düzeyde bir başarı gösterdi.`, `${n} derslerinde gelişme gösteriyor; düzenli tekrarla başarısı artacaktır.`]));
  } else {
    parts.push(pickVariant(n, [`${n} bu dönem bazı derslerinde zorlandı.`, `${n} derslerde öğrendiklerini pekiştirmeye ihtiyaç duyuyor.`]));
  }

  const strengths = Object.entries(c.skillCounts)
    .filter(([id, k]) => STRENGTH[id] && k > 0)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 2)
    .map(([id]) => STRENGTH[id]);
  if (strengths.length) parts.push(`Özellikle ${strengths.join(' ve ')} ile dikkat çekiyor.`);

  const growth = Object.entries(c.skillCounts)
    .filter(([id, k]) => GROWTH[id] && k >= 2)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 1)
    .map(([id]) => GROWTH[id]);
  if (c.absences >= 10) parts.push('Devamsızlığının azalması başarısını olumlu etkileyecektir.');
  else if (growth.length) parts.push(`Önümüzdeki dönem ${growth[0]} konusunda daha özenli olmasını bekliyorum.`);
  else if (a !== null && a < 70) parts.push('Evde düzenli tekrar ve kitap okuma alışkanlığı ile başarısının artacağına inanıyorum.');

  parts.push(
    a !== null && a >= 85
      ? pickVariant(n + 'x', ['Başarılarının devamını dilerim.', 'Kendisini tebrik ediyorum.'])
      : pickVariant(n + 'x', ['Yeni dönemde başarılar dilerim.', 'Gelişimini destekleyerek sürdürmesini diliyorum.'])
  );
  return parts.join(' ').slice(0, COMMENT_MAX);
}

/** classes/{c}/reportComments/{term} */
export interface ReportComments {
  term: string; // "2026-2027-1"
  comments: Record<string, string>; // uid → text
  updatedAt: number;
}

export function termId(d = new Date()): string {
  const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  const second = d.getMonth() >= 1 && d.getMonth() <= 6; // Feb-Jul
  return `${y}-${y + 1}-${second ? 2 : 1}`;
}

export const termLabel = (id: string) => {
  const m = /^(\d{4})-(\d{4})-([12])$/.exec(id);
  return m ? `${m[1]}-${m[2]} ${m[3]}. dönem` : id;
};
