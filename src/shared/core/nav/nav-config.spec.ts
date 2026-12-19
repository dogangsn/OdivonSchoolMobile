// OTOMATIK KOPYA: OdivonSchool/src/app/core/nav/nav-config.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { buildNav, homePath } from './nav-config';
import type { AppUser } from '../../models/user';

const base = { uid: 'u', email: 'a@b.c', displayName: 'A', createdAt: 0, subscriptionStatus: 'none' } as const;
const user = (p: Partial<AppUser>): AppUser => ({ ...base, role: 'student', ...p }) as AppUser;
const ids = (u: AppUser | null) => buildNav(u).map((g) => g.id);
const allPaths = (u: AppUser | null) =>
  buildNav(u).flatMap((g) => (g.path ? [g.path] : (g.items ?? []).map((i) => i.path)));

describe('nav-config', () => {
  it('misafire panel göstermez, fiyatlandırmayı gösterir', () => {
    expect(ids(null)).not.toContain('panel');
    expect(ids(null)).toContain('fiyat');
    expect(allPaths(null)).toContain('/kategoriler');
  });

  it('öğretmene "Sınıfım" grubunu verir', () => {
    const t = user({ role: 'teacher' });
    expect(ids(t)).toContain('ogretmen');
    expect(homePath(t)).toBe('/ogretmen');
  });

  it('veliye test ve araç gruplarını göstermez', () => {
    const p = user({ role: 'parent' });
    expect(ids(p)).not.toContain('ogren');
    expect(ids(p)).not.toContain('araclar');
    expect(homePath(p)).toBe('/veli');
  });

  it('oyunları ilkokul ve ortaokul öğrencisine gösterir', () => {
    expect(ids(user({ grade: 3, gradeLevel: 'ilkokul' }))).toContain('oyunlar');
    expect(ids(user({ grade: 7, gradeLevel: 'ortaokul' }))).toContain('oyunlar');
    expect(ids(user({ grade: 10, gradeLevel: 'lise' }))).not.toContain('oyunlar');
  });

  it('okul öncesi çocuğa sade menü verir', () => {
    const m = user({ gradeLevel: 'okuloncesi' as AppUser['gradeLevel'] });
    expect(homePath(m)).toBe('/minik');
    expect(ids(m)).not.toContain('ogren');
  });

  it('bir grupta aynı bağlantı iki kez yer almaz', () => {
    for (const u of [null, user({}), user({ role: 'teacher' }), user({ role: 'parent' })]) {
      for (const g of buildNav(u)) {
        const paths = (g.items ?? []).map((i) => i.path);
        expect(new Set(paths).size).toBe(paths.length);
      }
    }
  });
});
