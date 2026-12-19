// OTOMATIK KOPYA: OdivonSchool/src/app/core/legal.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Veri sorumlusu bilgileri: KVKK aydınlatma metni, gizlilik politikası ve
 * mağaza (App Store / Google Play) gizlilik bağlantıları bu değerleri kullanır.
 * Boş bırakılan alan sayfada "[...]" olarak görünür; yayından önce doldurun.
 */
export const LEGAL = {
  /** Ticari unvan (şahıs şirketiyse ad soyad + "OdivonSchool"). */
  controller: '',
  /** Açık adres. */
  address: '',
  /** KVKK başvuruları ve hesap silme için e-posta. */
  email: '',
  /** KEP adresi (varsa). */
  kep: '',
  /** Metinlerin yürürlük / son güncelleme tarihi. */
  updated: '3 Aralık 2026',
};

/** A missing value shows as a visible placeholder instead of an empty gap. */
export function legalValue(v: string, label: string): string {
  return v.trim() || `[${label}]`;
}

export type LegalDoc = 'kvkk' | 'gizlilik' | 'cerez' | 'hesap-silme';

export const LEGAL_DOCS: { doc: LegalDoc; path: string; title: string }[] = [
  { doc: 'kvkk', path: '/kvkk', title: 'KVKK Aydınlatma Metni' },
  { doc: 'gizlilik', path: '/gizlilik', title: 'Gizlilik Politikası' },
  { doc: 'cerez', path: '/cerez-politikasi', title: 'Çerez Politikası' },
  { doc: 'hesap-silme', path: '/hesap-silme', title: 'Hesap ve Veri Silme' },
];

/** Kişisel veri kategorileri, amaçları ve hukuki sebepleri (KVKK md. 5). */
export const DATA_CATEGORIES: { cat: string; items: string; purpose: string; basis: string }[] = [
  {
    cat: 'Kimlik ve iletişim',
    items: 'Ad soyad, e-posta adresi, kullanıcı adı (öğretmenin açtığı öğrenci hesaplarında)',
    purpose: 'Hesap açmak, giriş, e-posta doğrulama, destek ve zorunlu bildirimler',
    basis: 'Sözleşmenin kurulması ve ifası (md. 5/2-c)',
  },
  {
    cat: 'Eğitim bilgisi',
    items: 'Kademe ve sınıf, okul adı, branş (öğretmen), katıldığı sınıflar',
    purpose: 'Sınıf düzeyine uygun içerik göstermek, öğretmen ve okul paneli',
    basis: 'Sözleşmenin ifası (md. 5/2-c)',
  },
  {
    cat: 'Öğrenme ve performans',
    items: 'Test, ödev, sınav ve oyun cevapları, puanlar, XP, seri, rozet, kazanım başarısı, tekrar kartları, okuma kayıtları, notlar',
    purpose: 'Kişisel çalışma programı, akıllı tekrar, öğretmen ve veli raporları',
    basis: 'Sözleşmenin ifası (md. 5/2-c) ve meşru menfaat (md. 5/2-f)',
  },
  {
    cat: 'Sınıf yönetimi (öğretmenin girdiği)',
    items: 'Yoklama, davranış puanı, not defteri, yazılı cevap puanları, karne görüşü, oturma planı',
    purpose: 'Öğretmenin sınıfını yönetmesi; bu verilerde okul/öğretmen veri sorumlusu, OdivonSchool veri işleyendir',
    basis: 'Öğretmen/okul adına işleme (md. 5/2-c, 5/2-ç)',
  },
  {
    cat: 'Kullanıcı içeriği',
    items: 'Öğretmen soruları, sunumlar, mesajlar, defter notları, çizimler, yapay zekâya gönderilen soru metni veya fotoğrafı',
    purpose: 'İlgili özelliği çalıştırmak',
    basis: 'Sözleşmenin ifası (md. 5/2-c)',
  },
  {
    cat: 'Canlı destek',
    items: 'Ad, e-posta (isteğe bağlı), mesajlar, yazılan sayfa, tarayıcı türü; IP adresi yalnızca hız sınırı ve engelleme için',
    purpose: 'Destek talebini yanıtlamak, kötüye kullanımı önlemek',
    basis: 'Üyede sözleşmenin ifası (md. 5/2-c); misafirde meşru menfaat (md. 5/2-f)',
  },
  {
    cat: 'Abonelik ve ödeme',
    items: 'Paket, dönem, ödeme durumu, sipariş numarası, fatura bilgisi. Kart bilgisi OdivonSchool’a ulaşmaz, PayTR tarafından işlenir',
    purpose: 'Satın alma, fatura, iade',
    basis: 'Sözleşmenin ifası (md. 5/2-c), hukuki yükümlülük (md. 5/2-ç)',
  },
  {
    cat: 'İşlem güvenliği',
    items: 'Giriş zamanları, son görülme, uygulama sürümü, bildirim jetonu, hata kayıtları',
    purpose: 'Güvenlik, kötüye kullanımı önleme, bildirim gönderme',
    basis: 'Meşru menfaat (md. 5/2-f), hukuki yükümlülük (md. 5/2-ç)',
  },
  {
    cat: 'Kullanım istatistiği',
    items: 'Ziyaret edilen sayfalar, cihaz/tarayıcı türü (Google Analytics, anonimleştirilmiş)',
    purpose: 'Siteyi geliştirmek',
    basis: 'Açık rıza (md. 5/1): yalnızca çerez bandında "Kabul et" denirse',
  },
];

/** Hizmet sağlayıcılar (aktarım yapılan alıcı grupları, md. 8-9). */
export const PROCESSORS: { name: string; what: string; where: string }[] = [
  { name: 'Google Firebase (Authentication, Firestore, Cloud Functions)', what: 'Hesap ve uygulama verisi', where: 'Yurt dışı (Google LLC / Google Ireland)' },
  { name: 'Cloudflare, Inc.', what: 'Sitenin barındırılması, ödeme, kitap ve canlı destek servisleri, robot doğrulaması (Turnstile) (IP adresi, istek kayıtları)', where: 'Yurt dışı' },
  { name: 'Google Analytics 4', what: 'Anonim kullanım istatistiği (yalnızca izinle)', where: 'Yurt dışı' },
  { name: 'Google Gemini API', what: 'Yapay zekâ özellikleri açıksa: soru metni veya fotoğrafı', where: 'Yurt dışı' },
  { name: 'Telegram (yönetici bildirimi)', what: 'Canlı destekte yeni mesaj bildirimi: gönderen adı ve mesajın ilk 200 karakteri', where: 'Yurt dışı' },
  { name: 'PayTR Ödeme Hizmetleri A.Ş.', what: 'Kartla ödeme', where: 'Türkiye' },
  { name: 'YouTube (youtube-nocookie.com)', what: 'Ödev ve derslerde gömülü videolar', where: 'Yurt dışı' },
  { name: 'Tarayıcının ses tanıma servisi', what: 'Sesli okuma koçunda konuşmanın yazıya çevrilmesi (tarayıcı sağlayıcısı)', where: 'Tarayıcıya göre değişir' },
];
