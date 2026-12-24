import { buildNav } from '@/shared/core/nav/nav-config';
import { TOOLS } from '@/shared/features/tools/tool-catalog';
import type { AppUser } from '@/shared/models/user';

import { accountLinks, allPaths, menuFor, nativeRouteFor, targetOf } from './menu';

const base = { uid: 'u', email: 'a@b.c', displayName: 'A', createdAt: 0, subscriptionStatus: 'none' } as const;
const user = (p: Partial<AppUser>): AppUser => ({ ...base, role: 'student', ...p }) as AppUser;

const student = user({ role: 'student', gradeLevel: 'ilkokul', grade: 4 });
const teacher = user({ role: 'teacher' });
const parent = user({ role: 'parent' });

/** Web menüsündeki (panel hariç) her bağlantı uygulamada da olmalı. */
function webPaths(u: AppUser): string[] {
  return buildNav(u)
    .filter((g) => g.id !== 'panel')
    .flatMap((g) => (g.items?.length ? g.items.map((i) => i.path) : g.path ? [g.path] : []));
}

describe('menu', () => {
  it.each([
    ['öğrenci', student],
    ['öğretmen', teacher],
    ['veli', parent],
    ['ortaokul', user({ role: 'student', gradeLevel: 'ortaokul', grade: 8 })],
    ['minik', user({ role: 'student', gradeLevel: 'okuloncesi' })],
  ])('%s: web menüsündeki her özellik uygulamada var', (_name, u) => {
    const app = new Set(allPaths(u));
    for (const p of webPaths(u)) {
      if (p === '/araclar') continue; // hub; araçların her biri ayrı listede
      expect(app.has(p) || targetOf(p).kind === 'native').toBeTrue();
    }
  });

  it('öğretmen ve öğrenci tüm sınıf araçlarını görür, veli görmez', () => {
    for (const u of [student, teacher]) {
      const app = new Set(allPaths(u));
      TOOLS.forEach((t) => expect(app.has(t.link)).toBeTrue());
    }
    expect(menuFor(parent, 'araclar')).toEqual([]);
  });

  it('öğretmen araçlarını yalnız öğretmen görür', () => {
    expect(allPaths(teacher)).toContain('/ogretmen/sorular');
    expect(allPaths(student)).not.toContain('/ogretmen/sorular');
    expect(allPaths(parent)).not.toContain('/ogretmen/sorular');
  });

  it('veliye ders/sınav sekmesi boş, keşfet dolu', () => {
    expect(menuFor(parent, 'dersler')).toEqual([]);
    expect(menuFor(parent, 'kesfet').length).toBeGreaterThan(0);
  });

  it('paket satın alma bağlantısı uygulamada yok', () => {
    for (const u of [student, teacher, parent]) {
      expect(accountLinks(u).map((l) => l.path)).not.toContain('/fiyatlandirma');
    }
  });

  it('native ekranı olan yollar native açılır', () => {
    expect(targetOf('/ogretmen')).toEqual({ kind: 'native', route: '/' });
    expect(targetOf('/deneme')).toEqual({ kind: 'native', route: '/deneme' });
    expect(targetOf('/yazili')).toEqual({ kind: 'native', route: '/yazili' });
    expect(targetOf('/duello')).toEqual({ kind: 'native', route: '/duello' });
    expect(targetOf('/arkadaslar')).toEqual({ kind: 'native', route: '/arkadaslar' });
    expect(targetOf('/okuma-kurdu')).toEqual({ kind: 'native', route: '/okuma-kurdu' });
    expect(targetOf('/araclar/ses-olcer')).toEqual({ kind: 'native', route: '/arac/ses-olcer' });
    expect(targetOf('/canlandirmalar')).toEqual({ kind: 'native', route: '/canlandirmalar' });
    expect(targetOf('/fiyatlandirma')).toEqual({ kind: 'web', path: '/fiyatlandirma' });
  });
});

describe('native ekranlar', () => {
  it('test çözme ve akıllı tekrar uygulamanın kendi ekranında açılır', () => {
    expect(targetOf('/panel/kategoriler')).toEqual({ kind: 'native', route: '/test' });
    expect(targetOf('/kategoriler')).toEqual({ kind: 'native', route: '/test' });
    expect(targetOf('/tekrar')).toEqual({ kind: 'native', route: '/tekrar' });
  });
});

describe('nativeRouteFor', () => {
  it('WebView içindeki Odivon bağlantılarını native ekrana çevirir', () => {
    expect(nativeRouteFor('/duello/k7m4px')).toBe('/duello/K7M4PX');
    expect(nativeRouteFor('/duello?kod=K7M4PX')).toBe('/duello');
    expect(nativeRouteFor('/arkadaslar/')).toBe('/arkadaslar');
    expect(nativeRouteFor('/deneme')).toBe('/deneme');
    expect(nativeRouteFor('/sinav/tyt/2025')).toBe('/sinav/tyt/2025');
    expect(nativeRouteFor('/lgs/2024')).toBe('/sinav/lgs/2024');
    expect(nativeRouteFor('/kpss')).toBe('/kpss');
    expect(nativeRouteFor('/defter-notlari/mat-4-kesirler')).toBe('/defter/mat-4-kesirler');
    expect(nativeRouteFor('/defter-notlari/notlarim/yeni')).toBe('/defter/notlarim/yeni');
    expect(nativeRouteFor('/okuma-kurdu')).toBe('/okuma-kurdu');
    expect(nativeRouteFor('/araclar/beyaz-tahta')).toBe('/arac/beyaz-tahta');
    expect(nativeRouteFor('/canlandirmalar')).toBe('/canlandirmalar');
    expect(nativeRouteFor('/canlandirma/hucre')).toBe('/canlandirma/hucre');
    expect(nativeRouteFor('/canlandirma/yok')).toBeNull();
    expect(nativeRouteFor('/simulasyonlar')).toBe('/simulasyonlar');
    expect(nativeRouteFor('/simulasyon/acilar')).toBe('/simulasyon/acilar');
    expect(nativeRouteFor('/simulasyon/yok')).toBeNull();
    expect(nativeRouteFor('/okuma')).toBe('/okuma');
    expect(nativeRouteFor('/okuma/okul-yolu')).toBe('/okuma/okul-yolu');
    expect(nativeRouteFor('/okuma/gunun-okumasi')).toBe('/okuma/gunun-okumasi');
    expect(nativeRouteFor('/okuma/yok-boyle-metin')).toBeNull();
    expect(nativeRouteFor('/kutuphane/1234')).toBe('/kutuphane/1234');
    expect(nativeRouteFor('/oyun/hiz/toplama-1')).toBe('/oyun/hiz/toplama-1');
    expect(nativeRouteFor('/oyun/saat/tam')).toBe('/oyun/saat/tam');
    expect(nativeRouteFor('/oyun/dinle-uygula/kolay')).toBe('/oyun/dinle-uygula/kolay');
    expect(nativeRouteFor('/oyun/macera/kosu/g3-bolme')).toBe('/oyun/macera/kosu/g3-bolme');
    expect(nativeRouteFor('/oyun/macera/yok/x')).toBeNull();
    expect(nativeRouteFor('/konu/kesir-yarim-ceyrek')).toBe('/konu/kesir-yarim-ceyrek');
    expect(nativeRouteFor('/oyunlar/macera-adasi')).toBe('/oyunlar/macera-adasi');
    expect(nativeRouteFor('/oyunlar')).toBe('/oyunlar');
    expect(nativeRouteFor('/ogretmen')).toBeNull();
    expect(nativeRouteFor('/panel/profil')).toBe('/hesap');
    expect(nativeRouteFor('/duello/1/2')).toBeNull();
  });
});
