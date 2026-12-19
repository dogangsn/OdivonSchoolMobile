// OTOMATIK KOPYA: OdivonSchool/src/app/core/avatar.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { ANIMALS, isUnlocked, resolveAvatar, unlocksAt } from './avatar';

describe('avatar', () => {
  const lvl1 = { xp: 0, role: 'student' as const, subscriptionStatus: 'none' as const };
  const lvl5 = { ...lvl1, xp: 900 };

  it('unlocks by level and keeps premium items for paid plans', () => {
    const tiger = ANIMALS.find((a) => a.id === 'kaplan')!;
    const unicorn = ANIMALS.find((a) => a.id === 'unicorn')!;
    expect(isUnlocked(tiger, lvl1)).toBeFalse();
    expect(isUnlocked(tiger, lvl5)).toBeTrue();
    expect(isUnlocked(unicorn, lvl5)).toBeFalse();
    expect(isUnlocked(unicorn, { ...lvl5, subscriptionStatus: 'active', subscriptionPlan: 'pro', subscriptionExpiresAt: Date.now() + 1e7 })).toBeTrue();
  });

  it('falls back to defaults for locked or unknown choices', () => {
    const r = resolveAvatar({ a: 'kaplan', bg: 'nope', f: 'altin' }, lvl1);
    expect(r.animal.id).toBe('baykus');
    expect(r.bg.id).toBe('mor');
    expect(r.frame.id).toBe('yok');
    expect(resolveAvatar({ a: 'kaplan' }, lvl5).animal.id).toBe('kaplan');
    expect(unlocksAt(5)).toContain('Kaplan');
  });
});
