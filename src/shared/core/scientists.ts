// OTOMATIK KOPYA: OdivonSchool/src/app/core/scientists.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { SCIENTISTS_ANCIENT_AND_ISLAMIC } from './scientists-data-ancient';
import { SCIENTISTS_CONTEMPORARY } from './scientists-data-contemporary';
import { SCIENTISTS_EXPANDED } from './scientists-data-expanded';
import { SCIENTISTS_REVOLUTION_AND_19TH } from './scientists-data-modern';
import {
  SCIENCE_ERAS,
  SCIENCE_FIELDS,
  ScienceEra,
  ScienceEraId,
  ScienceField,
  ScienceFieldId,
  Scientist,
  ScientistWork,
  WORK_TYPE_LABELS,
  WorkType,
} from './scientists-types';

export {
  SCIENCE_ERAS,
  SCIENCE_FIELDS,
  WORK_TYPE_LABELS,
  type ScienceEra,
  type ScienceEraId,
  type ScienceField,
  type ScienceFieldId,
  type Scientist,
  type ScientistWork,
  type WorkType,
};

export const SCIENTISTS: readonly Scientist[] = [
  ...SCIENTISTS_ANCIENT_AND_ISLAMIC,
  ...SCIENTISTS_REVOLUTION_AND_19TH,
  ...SCIENTISTS_CONTEMPORARY,
  ...SCIENTISTS_EXPANDED,
]
  .sort((a, b) => a.birthYear - b.birthYear || a.name.localeCompare(b.name, 'tr'))
  .map((s, idx) => ({ ...s, order: idx + 1 }));

export interface FlattenedWork extends ScientistWork {
  id: string;
  scientistSlug: string;
  scientistName: string;
  scientistOrder: number;
  eraId: ScienceEraId;
  field: ScienceFieldId;
  fields: ScienceFieldId[];
  isTurkishIslamic: boolean;
}

export const ALL_SCIENTIST_WORKS: readonly FlattenedWork[] = SCIENTISTS.flatMap((s) =>
  s.works.map((w, idx) => ({
    ...w,
    id: `${s.slug}-${idx}`,
    scientistSlug: s.slug,
    scientistName: s.name,
    scientistOrder: s.order,
    eraId: s.eraId,
    field: s.field,
    fields: s.fields,
    isTurkishIslamic: !!s.isTurkishIslamic,
  })),
);

const TR_DIACRITICS: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  i: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
  é: 'e',
  ó: 'o',
  ń: 'n',
  å: 'a',
};

/** Türkçe karakter duyarsız arama normalizasyonu ("ibni sina" -> "İbn-i Sina" eşleşir). */
export function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr')
    .replace(/[çğıiöşüâîûéóńå]/g, (ch) => TR_DIACRITICS[ch] ?? ch)
    .replace(/['’`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getEraById(id: ScienceEraId): ScienceEra {
  return SCIENCE_ERAS.find((e) => e.id === id) ?? SCIENCE_ERAS[0];
}

export function getFieldById(id: ScienceFieldId): ScienceField {
  return SCIENCE_FIELDS.find((f) => f.id === id) ?? SCIENCE_FIELDS[0];
}

export function getScientistBySlug(slug: string): Scientist | null {
  return SCIENTISTS.find((s) => s.slug === slug) ?? null;
}

export function scientistInitials(name: string): string {
  const clean = name.replace(/\(.*?\)/g, '').replace(/&.*/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr');
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase('tr');
}

export function scientistLifespanYears(s: Scientist, currentYear = 2026): number {
  const end = s.deathYear ?? currentYear;
  return Math.max(1, end - s.birthYear);
}

export function formatYearTr(year: number): string {
  return year < 0 ? `MÖ ${Math.abs(year)}` : `${year}`;
}

/** Aynı zaman diliminde yaşamış çağdaş bilim insanlarını döndürür (ortak alan öncelikli). */
export function getContemporaries(target: Scientist, limit = 6, currentYear = 2026): Scientist[] {
  const tEnd = target.deathYear ?? currentYear;
  return SCIENTISTS.filter((other) => {
    if (other.slug === target.slug) return false;
    const oEnd = other.deathYear ?? currentYear;
    const overlap = Math.min(tEnd, oEnd) - Math.max(target.birthYear, other.birthYear);
    return overlap >= 10;
  })
    .sort((a, b) => {
      const aShared = a.fields.some((f) => target.fields.includes(f)) ? 1 : 0;
      const bShared = b.fields.some((f) => target.fields.includes(f)) ? 1 : 0;
      if (aShared !== bShared) return bShared - aShared;
      return Math.abs(a.birthYear - target.birthYear) - Math.abs(b.birthYear - target.birthYear);
    })
    .slice(0, limit);
}

export function filterScientists(
  era: ScienceEraId | 'all',
  field: ScienceFieldId | 'all',
  onlyTurkish: boolean,
  search: string,
): Scientist[] {
  const q = normalizeTr(search);
  return SCIENTISTS.filter((s) => {
    if (era !== 'all' && s.eraId !== era) return false;
    if (field !== 'all' && !s.fields.includes(field)) return false;
    if (onlyTurkish && !s.isTurkishIslamic) return false;
    if (!q) return true;
    const worksText = s.works.map((w) => `${w.year} ${w.title} ${w.detail}`).join(' ');
    const eraName = getEraById(s.eraId).name;
    const fieldLabels = s.fields.map((f) => getFieldById(f).label).join(' ');
    const haystack = normalizeTr(
      `${s.name} ${s.title} ${s.nationality} ${s.birthPlace} ${s.lifespanLabel} ${s.nobelYear ?? ''} ${eraName} ${fieldLabels} ${s.summary} ${s.biography} ${s.impact} ${s.examTip} ${worksText}`,
    );
    return haystack.includes(q);
  });
}

export function filterWorks(
  workType: WorkType | 'all',
  field: ScienceFieldId | 'all',
  onlyTurkish: boolean,
  search: string,
): FlattenedWork[] {
  const q = normalizeTr(search);
  return ALL_SCIENTIST_WORKS.filter((w) => {
    if (workType !== 'all' && w.type !== workType) return false;
    if (field !== 'all' && !w.fields.includes(field)) return false;
    if (onlyTurkish && !w.isTurkishIslamic) return false;
    if (!q) return true;
    const haystack = normalizeTr(
      `${w.year} ${w.title} ${w.detail} ${w.scientistName} ${WORK_TYPE_LABELS[w.type].label} ${getFieldById(w.field).label}`,
    );
    return haystack.includes(q);
  });
}

export interface ScientistComparisonInsights {
  yearGap: number;
  contemporary: boolean;
  overlapYears: number;
  timeNote: string;
  eraNote: string;
  commonFields: ScienceField[];
  fieldsNote: string;
  leftLifespan: number;
  rightLifespan: number;
  lifespanNote: string;
  worksNote: string;
  leftTimelinePct: number;
  rightTimelinePct: number;
}

const TIMELINE_MIN = -650;
const TIMELINE_MAX = 2026;

export function timelinePercent(year: number): number {
  const clamped = Math.max(TIMELINE_MIN, Math.min(TIMELINE_MAX, year));
  return Math.round(((clamped - TIMELINE_MIN) / (TIMELINE_MAX - TIMELINE_MIN)) * 100);
}

export function compareScientists(a: Scientist, b: Scientist): ScientistComparisonInsights {
  const aEnd = a.deathYear ?? TIMELINE_MAX;
  const bEnd = b.deathYear ?? TIMELINE_MAX;
  const overlapStart = Math.max(a.birthYear, b.birthYear);
  const overlapEnd = Math.min(aEnd, bEnd);
  const overlapYears = Math.max(0, overlapEnd - overlapStart);
  const contemporary = overlapYears > 0 && a.slug !== b.slug;
  const yearGap = Math.abs(a.birthYear - b.birthYear);

  const timeNote =
    a.slug === b.slug
      ? 'Aynı bilim insanı seçili'
      : contemporary
        ? `Çağdaştılar (${overlapYears} yıl aynı dönemde yaşadılar)`
        : `Doğumları arasında ${yearGap} yıl fark var`;

  const eraA = getEraById(a.eraId);
  const eraB = getEraById(b.eraId);
  const eraNote =
    a.eraId === b.eraId
      ? `İkisi de ${eraA.shortName} bilim insanı`
      : `${eraA.shortName} ↔ ${eraB.shortName}`;

  const commonFieldIds = a.fields.filter((f) => b.fields.includes(f));
  const commonFields = commonFieldIds.map((f) => getFieldById(f));
  const fieldsNote =
    commonFields.length > 0
      ? `Ortak alan: ${commonFields.map((f) => f.label).join(', ')}`
      : `${getFieldById(a.field).label} ↔ ${getFieldById(b.field).label}`;

  const leftLifespan = scientistLifespanYears(a);
  const rightLifespan = scientistLifespanYears(b);
  const lifeDiff = Math.abs(leftLifespan - rightLifespan);
  const lifespanNote =
    lifeDiff === 0
      ? `Eşit yaşam süresi (${leftLifespan} yıl)`
      : leftLifespan > rightLifespan
        ? `${a.name} (+${lifeDiff} yıl daha uzun)`
        : `${b.name} (+${lifeDiff} yıl daha uzun)`;

  const worksNote =
    a.works.length === b.works.length
      ? `İkisinde de ${a.works.length} öne çıkan eser/buluş`
      : `${a.name}: ${a.works.length} · ${b.name}: ${b.works.length} eser/buluş`;

  return {
    yearGap,
    contemporary,
    overlapYears,
    timeNote,
    eraNote,
    commonFields,
    fieldsNote,
    leftLifespan,
    rightLifespan,
    lifespanNote,
    worksNote,
    leftTimelinePct: timelinePercent(a.birthYear),
    rightTimelinePct: timelinePercent(b.birthYear),
  };
}
