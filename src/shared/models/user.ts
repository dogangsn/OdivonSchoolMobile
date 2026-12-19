// OTOMATIK KOPYA: OdivonSchool/src/app/models/user.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { EducationLevel } from './test-category';
import type { BillingPeriod, PlanId, SubscriptionSource } from './subscription';

/** 'user' is the legacy student role (accounts created before roles existed). */
export type UserRole = 'student' | 'teacher' | 'parent' | 'admin' | 'user';

/** Roles a person may pick for themselves at sign-up. */
export type SignupRole = 'student' | 'teacher' | 'parent';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  gradeLevel?: EducationLevel;
  grade?: number | null; // sınıf 1-12 (null/missing for KPSS)
  /** Ders yılı (başladığı yıl) the grade was chosen for; see core/grade-promotion.ts. */
  gradeYear?: number;
  /** Minik (okul öncesi): 4 = 4-5 yaş grubu, 5 = 5-6 yaş (ana sınıfı). Only with gradeLevel 'okuloncesi'. */
  preschoolAge?: 4 | 5 | null;
  createdAt: number; // epoch ms
  subscriptionId?: string;
  subscriptionStatus: 'active' | 'trial' | 'expired' | 'none';
  subscriptionExpiresAt?: number;
  // Written only by admins (or later a payment webhook); see models/subscription.ts
  subscriptionPlan?: PlanId;
  subscriptionPeriod?: BillingPeriod;
  subscriptionStartedAt?: number;
  subscriptionSource?: SubscriptionSource;

  /** Okul lisansı: the school this teacher works at (see models/school.ts). */
  schoolId?: string;
  /** Not stored on the user doc: merged in by AuthService from schoolSeats/{uid}. */
  schoolLicense?: { schoolId: string; schoolName: string; expiresAt: number } | null;

  /** Admin-suspended account: the app shows a notice instead of the panel. */
  suspended?: boolean;
  suspendedReason?: string;

  /** Last time the app was opened (epoch ms, written at most every few hours). */
  lastSeenAt?: number;

  /** İl ve ilçe: deneme sıralamaları (il/ilçe) için, öğrenci Deneme Merkezi'nden seçer. */
  city?: string | null;
  district?: string | null;

  // Teacher profile
  school?: string;
  branch?: string;
  teacherVerified?: boolean; // set by admins only
  /** Admin marked the e-mail as confirmed in the admin panel: no verification link needed. */
  emailConfirmed?: boolean;
  /** Mirrors Firebase Auth emailVerified (written by the user once the link is clicked). */
  emailVerified?: boolean;

  // Notifications: pool updates newer than this are shown as unread.
  lastNotifSeenAt?: number;

  // Gamification
  xp?: number;
  streakDays?: number;
  lastPlayedDate?: string; // YYYY-MM-DD (local)
  badges?: string[];
  /** Kahraman Evi eşyaları (games/hero-home.ts). */
  homeItems?: string[];
  /** Günlük hedef (soru) ve bugünkü ilerleme; see core/daily-goal.ts. */
  dailyGoal?: number;
  goalDay?: string; // YYYY-MM-DD (local)
  goalDone?: number;
  /** Avatar seçimi (core/avatar.ts). */
  avatar?: { a: string; bg: string; f: string };
  /** Seri koruma hakları (0-3). */
  streakFreezes?: number;

  // Öğretmen sınıfları the student joined (membership docs are the source of truth)
  classIds?: string[];

  // Notification preferences (missing = on)
  notifyPush?: boolean;
  notifyEmail?: boolean;

  // Arkadaşını davet et (core/referral.ts). referral* / referred* alanlarını yalnızca sunucu yazar.
  /** Kayıtta davet linkinden gelen kod; e-posta doğrulanınca ödül alınır. */
  pendingInvite?: string | null;
  referralCode?: string;
  referralCount?: number;
  referralXp?: number;
  referralProDays?: number;
  referredBy?: string;
  referredCode?: string;
  lastReferralAt?: number;

  /** Set when a teacher created this account (kullanıcı adı + şifre, no real e-mail). */
  createdByTeacher?: string;
  username?: string;
}

/** Profile chosen on the sign-up form. */
export interface SignupProfile {
  role: SignupRole;
  gradeLevel: EducationLevel;
  grade: number | null;
  preschoolAge?: 4 | 5;
  school?: string;
  branch?: string;
}

export function isStudent(user: Pick<AppUser, 'role'> | null | undefined): boolean {
  return !!user && (user.role === 'student' || user.role === 'user');
}

/** Games (and düellolar) are for ilkokul: sınıf 1-4. */
export const GAMES_MAX_GRADE = 8;

/** Guests, teachers and ilkokul students see the games; older students don't. */
export function canPlayGames(user: Pick<AppUser, 'role' | 'grade' | 'gradeLevel'> | null | undefined): boolean {
  if (!user || !isStudent(user)) return true;
  if (user.gradeLevel === 'okuloncesi') return false; // Minik has its own activities (/minik)
  if (user.grade) return user.grade <= GAMES_MAX_GRADE;
  return !user.gradeLevel || user.gradeLevel === 'ilkokul' || user.gradeLevel === 'ortaokul';
}

/** Minik (okul öncesi) student. */
export function isMinik(user: Pick<AppUser, 'role' | 'gradeLevel'> | null | undefined): boolean {
  return isStudent(user) && user!.gradeLevel === 'okuloncesi';
}

export function isTeacher(user: Pick<AppUser, 'role'> | null | undefined): boolean {
  return !!user && user.role === 'teacher';
}

export function isParent(user: Pick<AppUser, 'role'> | null | undefined): boolean {
  return !!user && user.role === 'parent';
}

export function roleLabel(role: UserRole | undefined): string {
  switch (role) {
    case 'admin':
      return 'Yönetici';
    case 'teacher':
      return 'Öğretmen';
    case 'parent':
      return 'Veli';
    default:
      return 'Öğrenci';
  }
}
