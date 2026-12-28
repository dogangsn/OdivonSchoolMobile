// OTOMATIK KOPYA: OdivonSchool/src/app/core/nav/nav-config.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { AppUser } from '../../models/user';
import { canPlayGames, isMinik, isParent, isStudent, isTeacher } from '../../models/user';
import type { NavIconName } from './nav-icons';

/**
 * Site menüsü tek yerden tanımlanır. Yeni bir özellik eklerken üst menüye yeni bir düğme
 * koymak yerine buradaki uygun gruba bir satır eklemek yeterli: masaüstünde açılır panelde,
 * telefon ve tablette yan çekmecede otomatik görünür. Böylece üst bar sıkışmaz.
 */
export interface NavItem {
  label: string;
  /** Açılır panelde başlığın altında görünen kısa açıklama. */
  desc?: string;
  path: string;
  icon: NavIconName;
  /** Küçük etiket, ör. "Yeni". */
  badge?: string;
  /** routerLinkActive için tam eşleşme (alt sayfalarda aktif görünmesin). */
  exact?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: NavIconName;
  /** Tek bağlantı (grup değil) olarak gösterilir. */
  path?: string;
  items?: NavItem[];
  /** Vurgu rengi (ör. Oyunlar pembe). */
  tone?: 'games' | 'teacher';
  /** Masaüstü panelinin altındaki "Tümünü gör" bağlantısı. */
  more?: { label: string; path: string };
}

type Viewer = AppUser | null;

export function homePath(user: Viewer): string {
  if (!user) return '/';
  if (isTeacher(user)) return '/ogretmen';
  if (isParent(user)) return '/veli';
  if (isMinik(user)) return '/minik';
  return '/panel/anasayfa';
}

/** Kullanıcının rolüne göre üst menü grupları. */
export function buildNav(user: Viewer): NavGroup[] {
  const guest = !user;
  const student = isStudent(user);
  const teacher = isTeacher(user) || user?.role === 'admin';
  const parent = isParent(user);
  /** Okul öncesi çocuk: sade menü (Panel = /minik, Keşfet). */
  const minik = isMinik(user);
  const groups: NavGroup[] = [];

  if (!guest) {
    groups.push({ id: 'panel', label: 'Panel', icon: 'dashboard', path: homePath(user) });
  }

  if (teacher) {
    groups.push({
      id: 'ogretmen',
      label: 'Sınıfım',
      icon: 'school',
      tone: 'teacher',
      more: { label: 'Öğretmen paneline git', path: '/ogretmen' },
      items: [
        { label: 'Sınıflarım', desc: 'Sınıf kur, öğrencileri takip et', path: '/ogretmen', icon: 'users', exact: true },
        { label: 'Soru bankam', desc: 'Kendi sorularını yaz ve üret', path: '/ogretmen/sorular', icon: 'layers' },
        { label: 'Sınav / yazılı oluştur', desc: 'Sorulardan sınav hazırla', path: '/ogretmen/sinav/yeni', icon: 'clipboard' },
        { label: 'Yazılılar', desc: 'Kâğıt sınavları ve okuma', path: '/ogretmen/yazili', icon: 'pen' },
        { label: 'Ders sunumları', desc: 'Tahtaya yansıt, canlı ders', path: '/ogretmen/sunumlar', icon: 'presentation' },
        { label: 'Canlı düello odası', desc: 'Sınıfına kodla katılınan yarış', path: '/duello', icon: 'trophy' },
        { label: 'Teneffüs oyunları', desc: 'Sınıfça ve akıllı tahtada 25 canlı oyun', path: '/teneffus', icon: 'gamepad', badge: 'Yeni' },
        { label: 'İçeriklerim', desc: 'Kendi ders içeriklerin', path: '/ogretmen/icerik', icon: 'file' },
        { label: 'Sınav analizi', desc: 'Kazanım bazlı sonuçlar', path: '/ogretmen/sinav-analizi', icon: 'chart' },
        { label: 'Optik form', desc: 'Telefonla optik okut', path: '/ogretmen/optik', icon: 'scan' },
        { label: 'Ders programım', desc: 'Haftalık program ve zil', path: '/ogretmen/ders-programi', icon: 'calendar' },
        { label: 'Dereceli puanlama', desc: 'Rubrik hazırla', path: '/ogretmen/rubrikler', icon: 'ruler' },
        { label: 'Evrak paketi', desc: 'Zümre, ŞÖK, BEP, toplantı', path: '/ogretmen/evrak-paketi', icon: 'folder' },
        { label: 'Öğretmen kütüphanesi', desc: 'Paylaşılan materyaller', path: '/ogretmen/kutuphane', icon: 'book' },
        { label: 'Öğretmen asistanı', desc: 'Plan, etkinlik, metin', path: '/ogretmen/asistan', icon: 'sparkles' },
        { label: 'Okulum', desc: 'Okul lisansı ve öğretmenler', path: '/okul', icon: 'building' },
      ],
    });
  }

  if (!parent && !minik) {
    const learn: NavItem[] = [
      {
        label: 'Test çöz',
        desc: 'Sınıfına göre konu testleri',
        path: guest ? '/kategoriler' : '/panel/kategoriler',
        icon: 'checklist',
      },
    ];
    if (!guest) {
      learn.push({ label: 'Deneme sınavı', desc: 'LGS, TYT ve sınıf denemeleri', path: '/deneme', icon: 'trophy' });
      if (user?.gradeLevel !== 'kpss') learn.push({ label: 'Okul yazılısı', desc: 'Ünite seç, test + klasik yazılıya gir', path: '/yazili', icon: 'pen' });
    }
    if (student) {
      learn.push(
        { label: 'Akıllı tekrar', desc: 'Unuttuğun konuları hatırlat', path: '/tekrar', icon: 'repeat' },
        { label: 'Yanlış Tespit Radarı', desc: 'Yanlışlarından asıl eksiğini bul', path: '/radar', icon: 'target' },
        { label: 'Çalışma programım', desc: 'Haftalık plan ve hedef', path: '/program', icon: 'calendar' },
        { label: 'Fotoğrafla soru sor', desc: 'Takıldığın soruyu çek', path: '/soru-coz', icon: 'camera' },
      );
    }
    learn.push(
      { label: 'LGS çıkmış sorular', desc: 'Gerçek süreyle, optik formla', path: '/lgs', icon: 'target' },
      { label: 'YKS simülasyonu', desc: 'TYT/AYT oturumları, net ve puan', path: '/yks', icon: 'clipboard' },
      { label: 'KPSS hazırlık', desc: 'Konu testi, deneme, çıkmış sorular', path: '/kpss', icon: 'clipboard' },
      { label: 'Puan hesaplama', desc: 'LGS, YKS (OBP) ve KPSS puan & sıralama', path: '/puan-hesaplama', icon: 'chart', badge: 'Yeni' },
    );
    if (student) {
      learn.push(
        { label: 'Düello', desc: 'Arkadaşınla canlı yarış: ilk bilen alır', path: '/duello', icon: 'trophy', badge: 'Yeni' },
        { label: 'Arkadaşlarım', desc: 'Arkadaş kodu, istekler, düello skoru', path: '/arkadaslar', icon: 'users' },
        { label: 'Haftalık lig', desc: 'Bronz’dan Elmas’a haftalık XP yarışı', path: '/lig', icon: 'trophy', badge: 'Yeni' },
        { label: 'Favori sorularım', desc: 'Yıldızladığın soruları tekrar incele', path: '/panel/favorilerim', icon: 'sparkles' },
        { label: 'Geçmişim', desc: 'Çözdüğün testler ve sonuçlar', path: '/panel/gecmis', icon: 'clock' },
      );
    }
    groups.push({ id: 'ogren', label: 'Ders & Sınav', icon: 'checklist', items: learn });
  }

  const explore: NavItem[] = [
    { label: 'Defter notları', desc: 'Konu özetleri, sınıf sınıf', path: '/defter-notlari', icon: 'notebook' },
    { label: 'Kütüphane', desc: 'Ders kitapları ve okuma', path: '/kutuphane', icon: 'book' },
    { label: 'Sesli okuma', desc: 'Oku, hızını ve doğruluğunu ölç', path: '/okuma', icon: 'mic' },
    { label: 'Okuma Kurdu', desc: 'Kitap oku, rozet kazan', path: '/okuma-kurdu', icon: 'bookmark' },
    { label: 'Minik (okul öncesi)', desc: '4-6 yaş için oyunlu etkinlikler', path: '/minik', icon: 'sparkles' },
  ];
  if (!parent) {
    explore.push(
      { label: 'Teneffüs Oyunları', desc: 'XOX, SOS, Amiral Battı, Mangala, Wordle, Tabu, Kod Adları ve 25 canlı oyun', path: '/teneffus', icon: 'gamepad', badge: 'Yeni' },
      { label: 'Bilim İnsanları', desc: '140’a yakın biyografi, eser/buluş, yol haritası ve karşılaştırma', path: '/bilim-insanlari', icon: 'atom', badge: 'Yeni' },
      { label: 'Osmanlı Tarihi', desc: '5 dönem, 36 padişah ve hayatları', path: '/osmanli-tarihi', icon: 'crown', badge: 'Yeni' },
      { label: 'Simülasyonlar', desc: 'Fen ve matematik deneyleri', path: '/simulasyonlar', icon: 'flask' },
      { label: '3B canlandırmalar', desc: 'Konuları üç boyutlu izle', path: '/canlandirmalar', icon: 'cube' },
    );
  }
  groups.push({ id: 'kesfet', label: 'Keşfet', icon: 'compass', items: explore });

  if (!parent && canPlayGames(user)) {
    groups.push({ id: 'oyunlar', label: 'Oyunlar', icon: 'gamepad', path: '/oyunlar', tone: 'games' });
  }

  if (!parent && !minik) {
    const tools: NavItem[] = [
      { label: 'Grafik hesap makinesi', desc: 'Fonksiyon çiz, hesapla', path: '/araclar/grafik-hesap-makinesi', icon: 'chart' },
      { label: 'Beyaz tahta', desc: 'Çok sayfalı çizim tahtası', path: '/araclar/beyaz-tahta', icon: 'pen' },
      { label: 'Geri sayım', desc: 'Etkinlik ve sınav süresi', path: '/araclar/geri-sayim', icon: 'timer' },
      { label: 'Şans çarkı', desc: 'Çarkı çevir, isim seç', path: '/araclar/sans-carki', icon: 'wheel' },
      { label: 'Rastgele öğrenci', desc: 'Tekrarsız söz hakkı', path: '/araclar/rastgele-ogrenci', icon: 'shuffle' },
      { label: 'Ses ölçer', desc: 'Sınıfın gürültü seviyesi', path: '/araclar/ses-olcer', icon: 'volume' },
      { label: 'Grup oluştur', desc: 'Sınıfı gruplara ayır', path: '/araclar/grup', icon: 'users' },
      { label: 'Oturma planı', desc: 'Sıraları karıştır, yazdır', path: '/araclar/oturma-plani', icon: 'layers' },
      { label: 'Puan tablosu', desc: 'Takım yarışması skoru', path: '/araclar/puan-tablosu', icon: 'trophy' },
    ];
    if (teacher || guest) {
      tools.push({ label: 'Yıllık plan & evraklar', desc: 'Ders yılı planları', path: '/evraklar', icon: 'folder' });
    }
    groups.push({
      id: 'araclar',
      label: 'Araçlar',
      icon: 'wrench',
      items: tools,
      more: { label: 'Tüm sınıf araçları', path: '/araclar' },
    });
  }

  if (guest) {
    groups.push({ id: 'fiyat', label: 'Fiyatlandırma', icon: 'star', path: '/fiyatlandirma' });
  }

  return groups;
}

/** Profil menüsündeki (avatar) bağlantılar. */
export function buildAccountLinks(user: AppUser): NavItem[] {
  const links: NavItem[] = [{ label: 'Profilim', path: '/panel/profil', icon: 'user' }];
  if (isStudent(user)) links.push({ label: 'Geçmişim', path: '/panel/gecmis', icon: 'clock' });
  if (!isParent(user)) links.push({ label: 'Arkadaşını davet et', path: '/davet', icon: 'users', badge: 'XP' });
  links.push({ label: 'Paketler & abonelik', path: '/fiyatlandirma', icon: 'star' });
  return links;
}
