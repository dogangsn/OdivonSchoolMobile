// OTOMATIK KOPYA: OdivonSchool/src/app/core/entitlements.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { FREE_DAILY_TESTS, hasVip, isUnlimited, startOfToday, testsLeft } from './entitlements';

describe('entitlements', () => {
  const now = Date.now();
  const student = { role: 'student' as const, subscriptionStatus: 'none' as const };

  it('free students are limited, teachers and admins are not', () => {
    expect(isUnlimited(student)).toBeFalse();
    expect(isUnlimited({ ...student, role: 'teacher' })).toBeTrue();
    expect(isUnlimited({ ...student, role: 'admin' })).toBeTrue();
    expect(isUnlimited(null)).toBeFalse();
  });

  it('active paid plans are unlimited, expired ones are not', () => {
    const pro = { ...student, subscriptionStatus: 'active' as const, subscriptionPlan: 'pro' as const };
    expect(isUnlimited({ ...pro, subscriptionExpiresAt: now + 86_400_000 })).toBeTrue();
    expect(isUnlimited({ ...pro, subscriptionExpiresAt: now - 1000 })).toBeFalse();
  });

  it('only VIP gets VIP features', () => {
    const base = { ...student, subscriptionStatus: 'active' as const, subscriptionExpiresAt: now + 86_400_000 };
    expect(hasVip({ ...base, subscriptionPlan: 'pro' })).toBeFalse();
    expect(hasVip({ ...base, subscriptionPlan: 'vip' })).toBeTrue();
  });

  it('counts remaining tests', () => {
    expect(testsLeft(student, 0)).toBe(FREE_DAILY_TESTS);
    expect(testsLeft(student, 99)).toBe(0);
    expect(testsLeft({ ...student, role: 'teacher' }, 99)).toBeNull();
  });

  it('startOfToday is local midnight', () => {
    const d = new Date(startOfToday(now));
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
  });
});
