// OTOMATIK KOPYA: OdivonSchool/src/app/core/referral.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { captureInviteFromUrl, clearStoredInvite, inviteLink, nextMilestone, normalizeInviteCode, storedInvite } from './referral';

class MemStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

describe('referral', () => {
  it('normalizes codes', () => {
    expect(normalizeInviteCode(' ab-c2d3 ')).toBe('ABC2D3');
    expect(normalizeInviteCode(5)).toBe('');
  });

  it('remembers ?davet= for 30 days', () => {
    const s = new MemStorage() as unknown as Storage;
    const now = Date.parse('2026-12-18T00:00:00Z');
    expect(captureInviteFromUrl('?davet=abc234', s, now)).toBe('ABC234');
    expect(storedInvite(s, now + 1000)).toBe('ABC234');
    expect(storedInvite(s, now + 31 * 86400000)).toBeNull();
    clearStoredInvite(s);
    expect(storedInvite(s, now)).toBeNull();
  });

  it('ignores bad codes', () => {
    const s = new MemStorage() as unknown as Storage;
    expect(captureInviteFromUrl('?davet=O0I1LL', s)).toBeNull();
    expect(captureInviteFromUrl('?x=1', s)).toBeNull();
  });

  it('builds link and next milestone', () => {
    expect(inviteLink('ABC234', 'https://school.odivon.com')).toBe('https://school.odivon.com/kayit?davet=ABC234');
    expect(nextMilestone(0)?.count).toBe(1);
    expect(nextMilestone(3)?.count).toBe(5);
    expect(nextMilestone(10)).toBeNull();
  });
});
