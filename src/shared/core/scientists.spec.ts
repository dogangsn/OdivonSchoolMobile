// OTOMATIK KOPYA: OdivonSchool/src/app/core/scientists.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  ALL_SCIENTIST_WORKS,
  compareScientists,
  filterScientists,
  filterWorks,
  getContemporaries,
  getEraById,
  getFieldById,
  getScientistBySlug,
  normalizeTr,
  SCIENCE_ERAS,
  SCIENCE_FIELDS,
  SCIENTISTS,
} from './scientists';

describe('scientists dataset and helpers', () => {
  it('contains 130+ scientists in strict chronological order with unique slugs', () => {
    expect(SCIENTISTS.length).toBeGreaterThanOrEqual(135);
    const slugs = new Set<string>();
    SCIENTISTS.forEach((s, idx) => {
      expect(s.order).toBe(idx + 1);
      if (idx > 0) {
        expect(s.birthYear).toBeGreaterThanOrEqual(SCIENTISTS[idx - 1].birthYear);
      }
      expect(slugs.has(s.slug)).toBeFalse();
      slugs.add(s.slug);
      expect(s.biography.length).toBeGreaterThan(40);
      expect(s.works.length).toBeGreaterThan(0);
      expect(s.fields.includes(s.field)).toBeTrue();
    });
  });

  it('covers all 6 eras and 8 scientific fields', () => {
    expect(SCIENCE_ERAS.length).toBe(6);
    expect(SCIENCE_FIELDS.length).toBe(8);
    for (const era of SCIENCE_ERAS) {
      expect(SCIENTISTS.some((s) => s.eraId === era.id)).toBeTrue();
    }
    for (const field of SCIENCE_FIELDS) {
      expect(SCIENTISTS.some((s) => s.fields.includes(field.id))).toBeTrue();
    }
  });

  it('finds scientists by Turkish-normalized name, invention, or work', () => {
    expect(normalizeTr('İbn-i Sînâ')).toBe('ibn i sina');
    const sina = filterScientists('all', 'all', false, 'ibn i sina');
    expect(sina.some((s) => s.slug === 'ibni-sina')).toBeTrue();

    const penicillin = filterScientists('all', 'all', false, 'penisilin');
    expect(penicillin.some((s) => s.slug === 'alexander-fleming')).toBeTrue();

    const dna = filterScientists('all', 'all', false, 'dna');
    expect(dna.some((s) => s.slug === 'aziz-sancar')).toBeTrue();
    expect(dna.some((s) => s.slug === 'rosalind-franklin')).toBeTrue();

    const turkishOnly = filterScientists('all', 'all', true, '');
    expect(turkishOnly.length).toBeGreaterThanOrEqual(20);
    expect(turkishOnly.every((s) => s.isTurkishIslamic)).toBeTrue();
  });

  it('filters flattened works by type, field, and search query', () => {
    expect(ALL_SCIENTIST_WORKS.length).toBeGreaterThan(150);
    const inventions = filterWorks('bulus', 'all', false, 'teleskop');
    expect(inventions.some((w) => w.scientistSlug === 'galileo-galilei')).toBeTrue();
  });

  it('compares two scientists accurately for contemporaneity and shared fields', () => {
    const tesla = getScientistBySlug('nikola-tesla')!;
    const edison = getScientistBySlug('thomas-edison')!;
    const cmp = compareScientists(tesla, edison);
    expect(cmp.contemporary).toBeTrue();
    expect(cmp.overlapYears).toBeGreaterThan(60);
    expect(cmp.commonFields.some((f) => f.id === 'muhendislik')).toBeTrue();

    const thales = getScientistBySlug('thales')!;
    const sancar = getScientistBySlug('aziz-sancar')!;
    const far = compareScientists(thales, sancar);
    expect(far.contemporary).toBeFalse();
    expect(far.yearGap).toBeGreaterThan(2500);
    expect(getEraById(thales.eraId).id).toBe('antik');
    expect(getFieldById(sancar.field).id).toBe('kimya');
  });

  it('finds contemporaries who lived in overlapping periods', () => {
    const newton = getScientistBySlug('isaac-newton')!;
    const contemps = getContemporaries(newton, 6);
    expect(contemps.length).toBeGreaterThan(0);
    expect(contemps.some((c) => c.slug === 'gottfried-wilhelm-leibniz' || c.slug === 'robert-hooke')).toBeTrue();
  });
});
