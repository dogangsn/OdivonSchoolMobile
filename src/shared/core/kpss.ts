// OTOMATIK KOPYA: OdivonSchool/src/app/core/kpss.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * KPSS GY-GK konu ağacı: ÖSYM'nin Genel Yetenek (Türkçe 30, Matematik 30) ve
 * Genel Kültür (Tarih 27, Coğrafya 18, Vatandaşlık 9, Güncel Bilgiler 6)
 * dağılımı ve her alana düşen konu kategorileri (scripts/categories.js ile aynı).
 */
export interface KpssArea {
  label: string;
  /** Oturumdaki soru sayısı. */
  count: number;
  categoryIds: string[];
}

export const KPSS_AREAS = {
  turkce: {
    label: 'Türkçe',
    count: 30,
    categoryIds: [
      'kpss-genel-yetenek-sozcuk-cumle-anlam',
      'kpss-genel-yetenek-paragraf',
      'kpss-genel-yetenek-dil-bilgisi',
      'kpss-genel-yetenek-sozel-mantik',
    ],
  },
  matematik: {
    label: 'Matematik',
    count: 30,
    categoryIds: [
      'kpss-genel-yetenek-temel-matematik',
      'kpss-genel-yetenek-problemler',
      'kpss-genel-yetenek-sayisal-mantik',
      'kpss-genel-yetenek-geometri',
    ],
  },
  tarih: {
    label: 'Tarih',
    count: 27,
    categoryIds: [
      'kpss-genel-kultur-ilk-turk-devletleri',
      'kpss-genel-kultur-osmanli-tarihi',
      'kpss-genel-kultur-inkilap-tarihi',
      'kpss-genel-kultur-ataturk-ilkeleri',
      'kpss-genel-kultur-cagdas-tarih',
    ],
  },
  cografya: {
    label: 'Coğrafya',
    count: 18,
    categoryIds: ['kpss-genel-kultur-turkiye-fiziki-cografyasi', 'kpss-genel-kultur-turkiye-beseri-cografyasi', 'kpss-genel-kultur-cografya'],
  },
  vatandaslik: {
    label: 'Vatandaşlık',
    count: 9,
    categoryIds: [
      'kpss-genel-kultur-temel-hukuk',
      'kpss-genel-kultur-anayasa-hukuku',
      'kpss-genel-kultur-temel-haklar',
      'kpss-genel-kultur-idare-hukuku',
      'kpss-genel-kultur-vatandaslik',
    ],
  },
  guncel: { label: 'Güncel Bilgiler', count: 6, categoryIds: ['kpss-genel-kultur-guncel-olaylar'] },
} satisfies Record<string, KpssArea>;

export type KpssAreaId = keyof typeof KPSS_AREAS;

/** Bir KPSS kategorisinin alanı (Türkçe, Tarih…); KPSS dışıysa null. */
export function kpssAreaOf(categoryId: string): KpssAreaId | null {
  for (const [id, a] of Object.entries(KPSS_AREAS) as [KpssAreaId, KpssArea][]) {
    if (a.categoryIds.includes(categoryId)) return id;
  }
  return null;
}

/** Konu adları (kategori belgeleriyle aynı); /kpss sayfası Firestore'a gitmeden listeler. */
export const KPSS_TOPIC_NAMES: Record<string, string> = {
  'kpss-genel-yetenek-sozcuk-cumle-anlam': 'Sözcükte ve Cümlede Anlam',
  'kpss-genel-yetenek-paragraf': 'Paragrafta Anlam ve Anlatım',
  'kpss-genel-yetenek-dil-bilgisi': 'Dil Bilgisi ve Yazım Kuralları',
  'kpss-genel-yetenek-sozel-mantik': 'Sözel Mantık',
  'kpss-genel-yetenek-temel-matematik': 'Temel Matematik',
  'kpss-genel-yetenek-problemler': 'Problemler',
  'kpss-genel-yetenek-sayisal-mantik': 'Sayısal Mantık',
  'kpss-genel-yetenek-geometri': 'Geometri',
  'kpss-genel-kultur-ilk-turk-devletleri': 'İslamiyet Öncesi Türk Tarihi ve Selçuklular',
  'kpss-genel-kultur-osmanli-tarihi': 'Osmanlı Tarihi',
  'kpss-genel-kultur-inkilap-tarihi': 'Milli Mücadele ve Cumhuriyet',
  'kpss-genel-kultur-ataturk-ilkeleri': 'Atatürk İlkeleri ve İnkılapları',
  'kpss-genel-kultur-cagdas-tarih': 'Çağdaş Türk ve Dünya Tarihi',
  'kpss-genel-kultur-turkiye-fiziki-cografyasi': 'Fiziki Coğrafya ve İklim',
  'kpss-genel-kultur-turkiye-beseri-cografyasi': 'Beşeri ve Ekonomik Coğrafya',
  'kpss-genel-kultur-cografya': 'Türkiye Coğrafyası',
  'kpss-genel-kultur-temel-hukuk': 'Temel Hukuk Kavramları',
  'kpss-genel-kultur-anayasa-hukuku': '1982 Anayasası: Yasama, Yürütme, Yargı',
  'kpss-genel-kultur-temel-haklar': 'Temel Hak ve Ödevler',
  'kpss-genel-kultur-idare-hukuku': 'İdare Hukuku',
  'kpss-genel-kultur-vatandaslik': 'Vatandaşlık',
  'kpss-genel-kultur-guncel-olaylar': 'Güncel Bilgiler',
};

/** Konu listesinde gösterilmeyen eski mükerrer konular (soruları denemede kullanılır). */
export const KPSS_HIDDEN = new Set(['kpss-genel-kultur-cografya', 'kpss-genel-kultur-vatandaslik']);
