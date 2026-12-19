// OTOMATIK KOPYA: OdivonSchool/src/app/core/grade-promotion.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { AppUser } from '../models/user';
import { EducationLevel, levelForGrade } from '../models/test-category';

/**
 * Yıl sonu sınıf atlatma. A student's `grade` belongs to a ders yılı
 * (`gradeYear`, the year it starts in). Karneler Haziran sonunda verildiği için
 * yeni ders yılı 1 Temmuz'da başlar: from then on a student whose grade is from
 * the previous year is asked once which sınıf they are in now (one up by default;
 * sınıf tekrarı and late answers are allowed).
 */
export const PROMOTION_MONTH = 6; // Temmuz (0-based)

/** Ders yılı that `date` falls in: 2026-07-01 … 2027-06-30 → 2026. */
export function schoolYearOf(date: number | Date): number {
  const d = typeof date === 'number' ? new Date(date) : date;
  return d.getMonth() >= PROMOTION_MONTH ? d.getFullYear() : d.getFullYear() - 1;
}

/** "2026-2027" */
export function schoolYearLabel(year: number): string {
  return `${year}-${year + 1}`;
}

type PromotionUser = Pick<AppUser, 'role' | 'grade' | 'gradeLevel' | 'createdAt'> & { gradeYear?: number; preschoolAge?: 4 | 5 | null };

/** The ders yılı the stored grade was chosen for (old accounts: the year they signed up). */
export function gradeYearOf(user: PromotionUser): number | null {
  if (typeof user.gradeYear === 'number') return user.gradeYear;
  if (typeof user.createdAt === 'number' && user.createdAt > 0) return schoolYearOf(user.createdAt);
  return null;
}

/** True when a student should be asked about the new ders yılı. */
export function needsPromotion(user: PromotionUser | null | undefined, now = Date.now()): boolean {
  if (!user || !(user.role === 'student' || user.role === 'user')) return false;
  if (user.gradeLevel === 'okuloncesi') {
    if (!user.preschoolAge) return false;
  } else if (!user.grade || user.grade < 1 || user.grade > 12) return false;
  const year = gradeYearOf(user);
  return year !== null && year < schoolYearOf(now);
}

export interface PromotionChoice {
  label: string;
  grade: number | null; // null = mezun (KPSS / üniversite hazırlık) or Minik
  gradeLevel: EducationLevel;
  /** Minik yaş grubu after the choice (null when leaving okul öncesi). */
  preschoolAge?: 4 | 5 | null;
  primary?: boolean;
}

/**
 * Options for the dialog. Usually: the next grade (primary) and "aynı sınıftayım".
 * Several years may have passed for an account that was idle, so the grade can
 * move up by more than one.
 */
export function promotionChoices(user: PromotionUser, now = Date.now()): PromotionChoice[] {
  if (user.gradeLevel === 'okuloncesi') {
    const toSchool: PromotionChoice = { label: '1. sınıfa başladım', grade: 1, gradeLevel: 'ilkokul', preschoolAge: null };
    const stay5: PromotionChoice = { label: 'Ana sınıfındayım (5-6 yaş)', grade: null, gradeLevel: 'okuloncesi', preschoolAge: 5 };
    if (user.preschoolAge === 4) {
      return [{ ...stay5, primary: true }, toSchool, { label: 'Hâlâ 4-5 yaş grubundayım', grade: null, gradeLevel: 'okuloncesi', preschoolAge: 4 }];
    }
    return [{ ...toSchool, primary: true }, stay5];
  }
  const grade = user.grade ?? 0;
  const years = Math.max(1, schoolYearOf(now) - (gradeYearOf(user) ?? schoolYearOf(now) - 1));
  const choices: PromotionChoice[] = [];
  const target = grade + years;
  if (grade >= 12 || target > 12) {
    choices.push({ label: 'Liseden mezun oldum (KPSS / üniversite hazırlık)', grade: null, gradeLevel: 'kpss', primary: true });
  }
  for (let g = Math.min(target, 12); g > grade; g--) {
    choices.push({ label: `${g}. sınıfa geçtim`, grade: g, gradeLevel: levelForGrade(g), primary: choices.length === 0 });
  }
  choices.push({ label: `Hâlâ ${grade}. sınıftayım`, grade, gradeLevel: levelForGrade(grade) });
  return choices.slice(0, 4);
}

/** Fields written to users/{uid} when the student answers. */
export function promotionUpdate(choice: PromotionChoice, now = Date.now()) {
  const u: { grade: number | null; gradeLevel: EducationLevel; gradeYear: number; preschoolAge?: 4 | 5 | null } = {
    grade: choice.grade,
    gradeLevel: choice.gradeLevel,
    gradeYear: schoolYearOf(now),
  };
  if (choice.preschoolAge !== undefined) u.preschoolAge = choice.preschoolAge;
  return u;
}

/** Kademe change worth celebrating ("Ortaokula hoş geldin!"). */
export function levelChangeMessage(from: number, to: number | null): string | null {
  if (from === 0 && to === 1) return 'İlkokula hoş geldin! 1. sınıf oyunları, okuma ve testler seni bekliyor.';
  if (to === null) return 'Tebrikler, mezun oldun! KPSS ve üniversite hazırlık içerikleri açıldı.';
  if (from <= 4 && to >= 5 && to <= 8) return 'Ortaokula hoş geldin! Yeni derslerin ve deneme sınavların hazır.';
  if (from <= 8 && to >= 9) return 'Liseye hoş geldin! Lise testleri ve konu notları açıldı.';
  if (to === 8) return '8. sınıfa hoş geldin! LGS sayfası ve çıkmış sorular seni bekliyor.';
  return null;
}

/** Teacher side: "5-A" → "6-A", "5. Sınıf B" → "6. Sınıf B"; other names stay. */
export function promotedClassName(name: string, from: number, to: number): string {
  const re = new RegExp(`^(\\s*)${from}(?!\\d)`);
  return re.test(name) ? name.replace(re, `$1${to}`) : name;
}
