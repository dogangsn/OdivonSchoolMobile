// OTOMATIK KOPYA: OdivonSchool/src/app/core/rubric.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Dereceli puanlama anahtarı (rubrik): ölçütler × düzeyler. */

export interface RubricLevel {
  label: string; // "Çok iyi"
  points: number; // 4
}

export interface RubricCriterion {
  name: string;
  /** Optional descriptor per level (same order as `levels`). */
  cells?: string[];
}

export interface Rubric {
  title: string;
  criteria: RubricCriterion[];
  levels: RubricLevel[]; // best first
}

/** teacherRubrics/{id} */
export interface SavedRubric extends Rubric {
  id: string;
  ownerId: string;
  updatedAt: number;
}

export const RUBRIC_MAX_CRITERIA = 12;
export const RUBRIC_MAX_LEVELS = 5;
export const PRINT_RUBRIC_KEY = 'odv-rubric-print-v1';

const L4: RubricLevel[] = [
  { label: 'Çok iyi', points: 4 },
  { label: 'İyi', points: 3 },
  { label: 'Orta', points: 2 },
  { label: 'Geliştirilmeli', points: 1 },
];

const c = (name: string, cells?: string[]): RubricCriterion => (cells ? { name, cells } : { name });

export const RUBRIC_PRESETS: Rubric[] = [
  {
    title: 'Performans görevi değerlendirme ölçeği',
    levels: L4,
    criteria: [
      c('Görevi zamanında teslim etme'),
      c('Konuyu doğru ve eksiksiz ele alma'),
      c('Bilgileri farklı kaynaklardan toplama'),
      c('Düzenli ve özenli sunum'),
      c('Türkçeyi doğru ve etkili kullanma'),
    ],
  },
  {
    title: 'Proje değerlendirme ölçeği',
    levels: L4,
    criteria: [
      c('Planlama: amaç ve iş-zaman çizelgesi', ['Amaç net, plan ayrıntılı', 'Amaç net, plan kısmen var', 'Amaç belirsiz', 'Plan yok']),
      c('Araştırma ve veri toplama'),
      c('Özgünlük ve yaratıcılık'),
      c('Ürün ve sonuç'),
      c('Raporlama'),
      c('Sunum ve soruları yanıtlama'),
    ],
  },
  {
    title: 'Sözlü sunum değerlendirme ölçeği',
    levels: L4,
    criteria: [
      c('Konuya hâkimiyet'),
      c('Sesini etkili kullanma (tonlama, vurgu)'),
      c('Göz teması ve beden dili'),
      c('Sunumun akışı ve süreyi kullanma'),
      c('Görsel/materyal kullanımı'),
    ],
  },
  {
    title: 'Yazılı anlatım (kompozisyon) ölçeği',
    levels: L4,
    criteria: [
      c('Başlık ve konuya uygunluk'),
      c('Giriş-gelişme-sonuç düzeni'),
      c('Paragraf ve düşünce akışı'),
      c('Kelime seçimi ve anlatım'),
      c('Yazım ve noktalama'),
    ],
  },
  {
    title: 'Grup çalışması değerlendirme ölçeği',
    levels: L4,
    criteria: [
      c('Görev paylaşımına katılma'),
      c('Arkadaşlarını dinleme ve saygı'),
      c('Fikir üretme'),
      c('Sorumluluğunu yerine getirme'),
    ],
  },
];

export const rubricMax = (r: Rubric) => r.criteria.length * Math.max(0, ...r.levels.map((l) => l.points));

/** `marks[i]` = chosen level index for criterion i (−1 or missing = not marked). */
export function rubricScore(r: Rubric, marks: number[]): { raw: number; max: number; pct: number | null; done: boolean } {
  const max = rubricMax(r);
  let raw = 0, marked = 0;
  r.criteria.forEach((_, i) => {
    const l = r.levels[marks[i] ?? -1];
    if (l) {
      raw += l.points;
      marked++;
    }
  });
  const done = marked === r.criteria.length && r.criteria.length > 0;
  return { raw, max, pct: marked && max ? Math.round((raw / max) * 100) : null, done };
}

export function validateRubric(r: Rubric): string[] {
  const e: string[] = [];
  if (!r.title.trim()) e.push('Ölçeğe bir ad verin.');
  if (!r.criteria.length) e.push('En az bir ölçüt ekleyin.');
  if (r.criteria.length > RUBRIC_MAX_CRITERIA) e.push(`En fazla ${RUBRIC_MAX_CRITERIA} ölçüt olabilir.`);
  if (r.levels.length < 2 || r.levels.length > RUBRIC_MAX_LEVELS) e.push(`2-${RUBRIC_MAX_LEVELS} düzey olmalı.`);
  r.criteria.forEach((x, i) => !x.name.trim() && e.push(`${i + 1}. ölçüt boş.`));
  r.levels.forEach((l, i) => {
    if (!l.label.trim()) e.push(`${i + 1}. düzeyin adı boş.`);
    if (!Number.isFinite(l.points) || l.points < 0 || l.points > 100) e.push(`${i + 1}. düzeyin puanı 0-100 arası olmalı.`);
  });
  if (!e.length && rubricMax(r) <= 0) e.push('En yüksek düzeyin puanı 0’dan büyük olmalı.');
  return e;
}

/** Trimmed copy that is safe to store (empty descriptors dropped). */
export function cleanRubric(r: Rubric): Rubric {
  return {
    title: r.title.trim().slice(0, 100),
    levels: r.levels.slice(0, RUBRIC_MAX_LEVELS).map((l) => ({ label: l.label.trim().slice(0, 30), points: Math.round(Number(l.points) * 10) / 10 })),
    criteria: r.criteria.slice(0, RUBRIC_MAX_CRITERIA).map((x) => {
      const cells = (x.cells ?? []).slice(0, r.levels.length).map((t) => (t ?? '').trim().slice(0, 200));
      return cells.some((t) => t) ? { name: x.name.trim().slice(0, 120), cells } : { name: x.name.trim().slice(0, 120) };
    }),
  };
}

export function blankRubric(): Rubric {
  return { title: '', levels: L4.map((l) => ({ ...l })), criteria: [c(''), c(''), c('')] };
}

/** Handoff for the print page. */
export interface RubricPrint {
  rubric: Rubric;
  className: string;
  columnTitle: string;
  students: { name: string; marks: number[] }[]; // empty marks = blank form
}
