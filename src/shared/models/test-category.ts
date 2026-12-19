// OTOMATIK KOPYA: OdivonSchool/src/app/models/test-category.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** 'okuloncesi' = Minik (4-6 yaş): no sınıf, see models/user.ts preschoolAge and core/minik.ts. */
export type EducationLevel = 'okuloncesi' | 'ilkokul' | 'ortaokul' | 'lise' | 'kpss';

/** A single MEB learning outcome (öğrenme çıktısı), e.g. MAT.3.2.6. */
export interface LearningOutcome {
  code: string;
  text: string;
}

export interface TestCategory {
  id: string;
  level: EducationLevel;
  subject: string;      // e.g. "Matematik", "Türkçe", "Genel Yetenek"
  topic: string;        // e.g. "Kesirler", "Paragraf" or a MEB tema name
  description?: string;
  order: number;
  /** Grades (1-12) this category is taught in. Missing = all grades of the level (and KPSS). */
  grades?: number[];
  /** Learning outcomes from the MEB Türkiye Yüzyılı Maarif Modeli program, when known. */
  outcomes?: LearningOutcome[];
  /** Link to the official MEB program page the category was built from. */
  sourceUrl?: string;
}

/** Grades shown for each level in the category picker. */
export const LEVEL_GRADES: Record<EducationLevel, number[]> = {
  okuloncesi: [],
  ilkokul: [1, 2, 3, 4],
  ortaokul: [5, 6, 7, 8],
  lise: [9, 10, 11, 12],
  kpss: [],
};

export function levelForGrade(grade: number): EducationLevel {
  if (grade <= 4) return 'ilkokul';
  if (grade <= 8) return 'ortaokul';
  return 'lise';
}

/**
 * Sınıf choices on the sign-up form; 0 stands for KPSS (no sınıf), negative
 * values for Minik age groups (-4 = 4-5 yaş, -5 = 5-6 yaş / ana sınıfı).
 */
export const SIGNUP_GRADES: { value: number; label: string; level: EducationLevel }[] = [
  { value: -4, label: '4-5 yaş', level: 'okuloncesi' },
  { value: -5, label: '5-6 yaş (ana sınıfı)', level: 'okuloncesi' },
  ...[1, 2, 3, 4].map((g) => ({ value: g, label: `${g}. Sınıf`, level: 'ilkokul' as const })),
  ...[5, 6, 7, 8].map((g) => ({ value: g, label: `${g}. Sınıf`, level: 'ortaokul' as const })),
  ...[9, 10, 11, 12].map((g) => ({ value: g, label: `${g}. Sınıf`, level: 'lise' as const })),
  { value: 0, label: 'KPSS', level: 'kpss' },
];
