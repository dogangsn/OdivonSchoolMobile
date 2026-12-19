// OTOMATIK KOPYA: OdivonSchool/src/app/core/entitlements.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { AppUser } from '../models/user';
import { effectivePlan, type PlanId } from '../models/subscription';

/**
 * Ücretsiz ve ücretli paketlerin sınırları tek yerde.
 *
 * Kendi kendine çalışma (konu testi, akıllı tekrar) ücretsiz pakette günlük
 * sınırlıdır. Öğretmenin verdiği ödev, sınav, canlı yarışma ve düello her
 * zaman ücretsizdir; öğretmen ve yöneticiler hiç sınırlanmaz.
 *
 * Not: sınırlar istemcide uygulanır (sorular herkese okunabilir durumda).
 * Sunucu tarafı zorlama, soruların bir Cloud Function üzerinden verilmesiyle
 * (Blaze) mümkün olur.
 */
export const FREE_DAILY_TESTS = 3;
export const FREE_DAILY_REVIEW_CARDS = 10;

type EntitlementUser = Pick<
  AppUser,
  'role' | 'subscriptionStatus' | 'subscriptionExpiresAt' | 'subscriptionPlan' | 'subscriptionPeriod'
> & { schoolLicense?: AppUser['schoolLicense'] };

export function planOf(u: EntitlementUser | null | undefined, now = Date.now()): PlanId {
  return effectivePlan(u, now);
}

/** Öğretmen, yönetici ve ücretli aboneler için günlük sınır yok. */
export function isUnlimited(u: EntitlementUser | null | undefined, now = Date.now()): boolean {
  if (!u) return false;
  if (u.role === 'teacher' || u.role === 'admin') return true;
  return planOf(u, now) !== 'free';
}

/** VIP'e özel özellikler (deneme sınavları, yapay zekâ öğretmen vb.). */
export function hasVip(u: EntitlementUser | null | undefined, now = Date.now()): boolean {
  if (!u) return false;
  if (u.role === 'teacher' || u.role === 'admin') return true;
  return planOf(u, now) === 'vip';
}

/** Yerel gece yarısı (günlük sayaçların başlangıcı). */
export function startOfToday(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Ücretsiz kullanıcının bugün kalan test hakkı (sınırsızsa null). */
export function testsLeft(u: EntitlementUser | null | undefined, usedToday: number): number | null {
  if (isUnlimited(u)) return null;
  return Math.max(0, FREE_DAILY_TESTS - usedToday);
}
