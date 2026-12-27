import { getSultanBySlug } from '@/shared/core/ottoman-history';
import { buildAccountLinks, buildNav, type NavGroup, type NavItem } from '@/shared/core/nav/nav-config';
import { minikActivity } from '@/shared/core/minik';
import { SIMULATIONS } from '@/shared/core/simulations';
import { ANIMATIONS_3D } from '@/shared/core/animations3d';
import { heroLessonBySlug } from '@/shared/core/hero-lessons';
import { adventureById } from '@/shared/games/adventure3d';
import { TOOLS, TOOL_CATEGORIES } from '@/shared/features/tools/tool-catalog';
import { readingTextById } from '@/shared/games/reading-texts';
import { isTeacher, type AppUser } from '@/shared/models/user';

/**
 * Uygulamanın menüsü web sitesinin menüsünden üretilir (core/nav/nav-config.ts
 * buildNav + araç kataloğu). Web'e eklenen her özellik `npm run sync-shared`
 * sonrası uygulamada da görünür; rol kuralları (öğrenci/öğretmen/veli/minik) aynıdır.
 *
 * Native ekranı olanlar NATIVE_ROUTES ile kendi ekranına gider; diğerleri web
 * sayfası olarak uygulama içi WebView'da açılır (plan: hibrit başlangıç).
 */
export interface MenuItem {
  label: string;
  desc?: string;
  path: string;
  icon: string;
  badge?: string;
}

export interface MenuSection {
  id: string;
  title: string;
  items: MenuItem[];
}

export type MenuTab = 'dersler' | 'kesfet' | 'araclar';

/** Web yolu -> uygulamadaki native ekran. */
export const NATIVE_ROUTES: Record<string, string> = {
  '/ogretmen': '/',
  '/veli': '/',
  '/panel/anasayfa': '/',
  '/panel/profil': '/hesap',
  '/panel/kategoriler': '/test',
  '/kategoriler': '/test',
  '/tekrar': '/tekrar',
  '/radar': '/radar',
  '/deneme': '/deneme',
  '/yazili': '/yazili',
  '/lgs': '/lgs',
  '/yks': '/yks',
  '/kpss': '/kpss',
  '/defter-notlari': '/defter',
  '/kutuphane': '/kutuphane',
  '/duello': '/duello',
  '/teneffus': '/teneffus',
  '/arkadaslar': '/arkadaslar',
  '/oyunlar': '/oyunlar',
  '/oyunlar/macera-adasi': '/oyunlar/macera-adasi',
  '/lig': '/lig',
  '/panel/gecmis': '/gecmis',
  '/panel/favorilerim': '/favorilerim',
  '/okuma-kurdu': '/okuma-kurdu',
  '/soru-coz': '/soru-coz',
  '/simulasyonlar': '/simulasyonlar',
  '/canlandirmalar': '/canlandirmalar',
  '/osmanli-tarihi': '/osmanli-tarihi',
  '/minik': '/minik',
  '/ogretmen/icerik': '/ogretmen/icerik',
  '/ogretmen/kutuphane': '/ogretmen/kutuphane',
  '/ogretmen/rubrikler': '/ogretmen/rubrikler',
  '/ogretmen/ders-programi': '/ogretmen/ders-programi',
  '/ogretmen/sorular': '/ogretmen/sorular',
  '/ogretmen/sinav/yeni': '/ogretmen/sinav/yeni',
  '/ogretmen/yazili': '/ogretmen/yazili',
  '/ogretmen/optik': '/ogretmen/optik',
  '/ogretmen/sinav-analizi': '/ogretmen/sinav-analizi',
  '/okul': '/okul',
  '/ogretmen/sunumlar': '/ogretmen/sunumlar',
  '/ogretmen/evrak-paketi': '/ogretmen/evrak-paketi',
  '/ogretmen/asistan': '/ogretmen/asistan',
  '/evraklar': '/evraklar',
  '/okuma': '/okuma',
  '/program': '/program',
  '/puan-hesaplama': '/puan-hesaplama',
  '/davet': '/davet',
  '/araclar/zar': '/arac/zar',
  '/araclar/pomodoro': '/arac/pomodoro',
  '/araclar/birim-cevirici': '/arac/birim-cevirici',
  '/araclar/takdir-tesekkur': '/arac/takdir-tesekkur',
  '/araclar/rastgele-ogrenci': '/arac/rastgele-ogrenci',
  '/araclar/sans-carki': '/arac/sans-carki',
  '/araclar/grup': '/arac/grup',
  '/araclar/puan-tablosu': '/arac/puan-tablosu',
  '/araclar/trafik-isigi': '/arac/trafik-isigi',
  '/araclar/geri-sayim': '/arac/geri-sayim',
  '/araclar/kac-ders-kaldi': '/arac/kac-ders-kaldi',
  '/araclar/nefes-molasi': '/arac/nefes-molasi',
  '/araclar/oturma-plani': '/arac/oturma-plani',
  '/araclar/kelime-avi': '/arac/kelime-avi',
  '/araclar/islem-kagidi': '/arac/islem-kagidi',
  '/araclar/goz-jimnastigi': '/arac/goz-jimnastigi',
  '/araclar/periyodik-tablo': '/arac/periyodik-tablo',
  '/araclar/ders-akisi': '/arac/ders-akisi',
  '/araclar/kelime-bulutu': '/arac/kelime-bulutu',
  '/araclar/beyaz-tahta': '/arac/beyaz-tahta',
  '/araclar/ses-olcer': '/arac/ses-olcer',
  '/araclar/grafik-hesap-makinesi': '/arac/grafik-hesap-makinesi',
};

const toItem = (i: NavItem): MenuItem => ({ label: i.label, desc: i.desc, path: i.path, icon: i.icon, badge: i.badge });

function group(nav: NavGroup[], id: string): NavGroup | undefined {
  return nav.find((g) => g.id === id);
}

function fromGroup(g: NavGroup | undefined, title?: string): MenuSection[] {
  if (!g) return [];
  const items = g.items?.length ? g.items.map(toItem) : g.path ? [{ label: g.label, path: g.path, icon: g.icon }] : [];
  return items.length ? [{ id: g.id, title: title ?? g.label, items }] : [];
}

/** Bir sekmede gösterilecek bölümler; boş liste = sekme bu rolde gizli. */
export function menuFor(user: AppUser | null, tab: MenuTab): MenuSection[] {
  const nav = buildNav(user);
  switch (tab) {
    case 'dersler':
      return [...fromGroup(group(nav, 'ogretmen'), 'Öğretmen'), ...fromGroup(group(nav, 'ogren'))];
    case 'kesfet':
      return [...fromGroup(group(nav, 'oyunlar'), 'Oyunlar'), ...fromGroup(group(nav, 'kesfet'))];
    case 'araclar': {
      // Veli ve okul öncesi çocuğa web de araç menüsü göstermez.
      if (!group(nav, 'araclar')) return [];
      const sections: MenuSection[] = TOOL_CATEGORIES.map((c) => ({
        id: `arac-${c.id}`,
        title: c.title,
        items: TOOLS.filter((t) => t.category === c.id).map((t) => ({
          label: t.title,
          desc: t.description,
          path: t.link,
          icon: t.emoji,
        })),
      })).filter((s) => s.items.length);
      if (isTeacher(user) || user?.role === 'admin') {
        sections.push({
          id: 'evrak',
          title: 'Evraklar',
          items: [{ label: 'Yıllık plan ve evraklar', desc: 'Ders yılı planları', path: '/evraklar', icon: 'folder' }],
        });
      }
      return sections;
    }
  }
}

/**
 * Profil sekmesindeki bağlantılar (web: buildAccountLinks). Paket satın alma
 * bağlantısı uygulamada gösterilmez: mağaza kuralı gereği satın alma uygulama
 * içi ödemeyle yapılacak.
 */
export function accountLinks(user: AppUser): MenuItem[] {
  return buildAccountLinks(user)
    .filter((l) => l.path !== '/fiyatlandirma' && l.path !== '/panel/profil')
    .map(toItem);
}

/** Bir web yolunun uygulamada nereye gittiği. */
export function targetOf(path: string): { kind: 'native'; route: string } | { kind: 'web'; path: string } {
  const native = NATIVE_ROUTES[path];
  return native ? { kind: 'native', route: native } : { kind: 'web', path };
}

/**
 * WebView içinde tıklanan bir Odivon bağlantısının uygulamadaki karşılığı
 * (ör. davet linki /duello/K7M4PX → düello odası). Yoksa null: sayfa WebView'da kalır.
 */
export function nativeRouteFor(pathWithQuery: string): string | null {
  const [path, qs = ''] = pathWithQuery.split(/[?#]/);
  // ?web=1: native ekranı olan bir sayfanın yalnız web'de kalan bölümü (ör. okulda Excel yükleme).
  if (/(^|&)web=1(&|$)/.test(qs)) return null;
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const room = /^\/duello\/([A-Za-z0-9]{6})$/.exec(clean);
  if (room) return `/duello/${room[1].toUpperCase()}`;
  const tRoom = /^\/teneffus\/oda\/([A-Za-z0-9]{6})$/.exec(clean);
  if (tRoom) return `/teneffus/oda/${tRoom[1].toUpperCase()}`;
  const game =
    /^\/oyun\/(hiz|eslestir|dogru-yanlis|siniflandir|yarisma|saat|sayi-dogrusu|kesir|dikkat-radari|dinle-uygula)\/([\w-]+)$/.exec(
      clean
    );
  if (game) return `/oyun/${game[1]}/${game[2]}`;
  const adv = /^\/oyun\/macera\/([\w-]+)\/([\w-]+)$/.exec(clean);
  if (adv && adventureById(adv[1])) return `/oyun/macera/${adv[1]}/${adv[2]}`;
  const konu = /^\/konu\/([\w-]+)$/.exec(clean);
  if (konu && heroLessonBySlug(konu[1])) return `/konu/${konu[1]}`;
  const exam = /^\/sinav\/(lgs|tyt|ayt|ydt|kpss)\/([\w-]+)$/.exec(clean);
  if (exam) return `/sinav/${exam[1]}/${exam[2]}`;
  const note = /^\/defter-notlari\/(notlarim\/)?([\w-]+)$/.exec(clean);
  if (note) return note[1] ? `/defter/notlarim/${note[2]}` : `/defter/${note[2]}`;
  const book = /^\/kutuphane\/(\d+)$/.exec(clean);
  if (book) return `/kutuphane/${book[1]}`;
  const yazili = /^\/yazili\/([\w-]+)$/.exec(clean);
  if (yazili) return `/yazili/${yazili[1]}`;
  const reading = /^\/okuma\/([\w-]+)$/.exec(clean);
  if (reading && (reading[1] === 'gunun-okumasi' || readingTextById(reading[1]))) return `/okuma/${reading[1]}`;
  const tq = /^\/ogretmen\/sorular\/([\w-]+)$/.exec(clean);
  if (tq && tq[1] !== 'uret') return `/ogretmen/sorular/${tq[1]}`;
  const deck = /^\/ogretmen\/sunum\/([\w-]+)$/.exec(clean);
  if (deck) return `/ogretmen/sunum/${deck[1]}`;
  const content = /^\/ogretmen\/icerik\/([\w-]+)$/.exec(clean);
  if (content) return `/ogretmen/icerik/${content[1]}`;
  const minik = /^\/minik\/([\w-]+)$/.exec(clean);
  if (minik && minikActivity(minik[1])) return `/minik/${minik[1]}`;
  const sim = /^\/simulasyon\/([\w-]+)$/.exec(clean);
  if (sim && SIMULATIONS.some((x) => x.slug === sim[1])) return `/simulasyon/${sim[1]}`;
  const anim = /^\/canlandirma\/([\w-]+)$/.exec(clean);
  if (anim && ANIMATIONS_3D.some((x) => x.slug === anim[1])) return `/canlandirma/${anim[1]}`;
  const sultan = /^\/osmanli-tarihi\/([\w-]+)$/.exec(clean);
  if (sultan && getSultanBySlug(sultan[1])) return `/osmanli-tarihi/${sultan[1]}`;
  if (/^\/lgs\/\d{4}$/.test(clean)) return `/sinav/lgs/${clean.slice(5)}`;
  // Öğretmen sınıf sayfası ve alt sayfaları (web /ogretmen/sinif/:id/...) → native /sinif/:id/...
  const cls = /^\/ogretmen\/sinif\/([\w-]+)(\/.*)?$/.exec(clean);
  if (cls) {
    const sub = cls[2] ?? '';
    if (
      /^(\/(karne-gorusu|analiz|kart-tara|cevap-kartlari|kartlar|rapor|hesap-ac|odev-ver|canli))?$/.test(sub) ||
      /^\/(sinav|yazili)\/[\w-]+$/.test(sub) ||
      /^\/analiz\/(kayit|rapor)\/[\w-]+$/.test(sub)
    ) {
      const ogr = /(^|&)ogrenci=([\w-]+)/.exec(qs);
      return `/sinif/${cls[1]}${sub}${sub === '/rapor' && ogr ? `?ogrenci=${ogr[2]}` : ''}`;
    }
  }
  if (clean === '/ogretmen/odev/yeni') return qs ? `/ogretmen/odev/yeni?${qs}` : '/ogretmen/odev/yeni';
  if (clean === '/ogretmen/analiz-sablonlari') return '/ogretmen/analiz-sablonlari';
  const legal: Record<string, string> = {
    '/kvkk': 'kvkk',
    '/gizlilik': 'gizlilik',
    '/cerez-politikasi': 'cerez',
    '/hesap-silme': 'hesap-silme',
  };
  if (legal[clean]) return `/yasal/${legal[clean]}`;
  if (clean === '/fiyatlandirma') return '/fiyatlandirma';
  const live = /^\/(ogretmen\/)?canli\/([\w-]+)\/([\w-]+)$/.exec(clean);
  if (live) return `/${live[1] ?? ''}canli/${live[2]}/${live[3]}`;
  // Ana sayfa karşılığı web'deki öğretmen panelidir; o WebView'da kalır.
  const native = NATIVE_ROUTES[clean];
  if (!native || native === '/' || native === '/profil') return null;
  // ?sinif=<id>: sınav oluşturucu ve optik form sınıfı önceden seçer.
  const sinif = /(^|&)sinif=([\w-]+)/.exec(qs);
  return sinif && (native === '/ogretmen/sinav/yeni' || native === '/ogretmen/optik')
    ? `${native}?sinif=${sinif[2]}`
    : native;
}

/** Testler ve kapsam kontrolü için: kullanıcının uygulamada ulaşabildiği tüm web yolları. */
export function allPaths(user: AppUser | null): string[] {
  const tabs: MenuTab[] = ['dersler', 'kesfet', 'araclar'];
  return [...new Set(tabs.flatMap((t) => menuFor(user, t).flatMap((s) => s.items.map((i) => i.path))))];
}
