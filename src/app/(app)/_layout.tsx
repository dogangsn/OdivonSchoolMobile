import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { MemberGate } from '@/features/member-gate';
import { useAuth } from '@/lib/auth';
import { isMemberOnly } from '@/lib/guest';
import { syncPush, useNotificationTaps } from '@/lib/notifications';
import { useTheme } from '@/theme/provider';
import { CONTENT_MAX, useLayout } from '@/ui/layout';
import { openItem } from '@/ui/section-list';

export default function AppLayout() {
  const t = useTheme();
  const { profile, firebaseUser } = useAuth();
  const guest = !firebaseUser;
  const { wide } = useLayout();
  const pushKey = profile ? `${profile.uid}|${profile.role}|${profile.gradeLevel}|${profile.grade}` : '';
  useEffect(() => {
    if (profile) void syncPush(profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushKey]);
  useNotificationTaps((link) => openItem({ path: link, label: 'Bildirim' }));
  return (
    <Stack
      // Misafir üyelik isteyen ekrana girerse ekranın yerine üyelik kapısı görünür (başlık ve geri tuşu kalır).
      screenLayout={({ children, route }) => (guest && isMemberOnly(route.name) ? <MemberGate /> : children)}
      screenOptions={{
        animation: 'slide_from_right',
        headerTintColor: t.c.primary,
        headerStyle: { backgroundColor: t.c.surface },
        headerTitleStyle: { color: t.c.text, fontWeight: '800' },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        // Tablette içerik ortada, en fazla CONTENT_MAX genişlikte; kenarlar arka plan rengiyle dolar.
        contentStyle: wide
          ? { backgroundColor: t.c.background, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' }
          : { backgroundColor: t.c.background },
      }}>
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: t.c.background } }}
      />
      <Stack.Screen name="web" options={{ title: '' }} />
      <Stack.Screen name="bildirimler" options={{ title: 'Bildirimler' }} />
      <Stack.Screen name="sinif/[id]/index" options={{ title: 'Sınıf' }} />
      <Stack.Screen name="sinif/[id]/odev-ver" options={{ title: 'Ödev ver' }} />
      <Stack.Screen name="sinif/[id]/hesap-ac" options={{ title: 'Öğrenci hesabı aç' }} />
      <Stack.Screen name="sinif/[id]/kartlar" options={{ title: 'Giriş kartları' }} />
      <Stack.Screen name="sinif/[id]/rapor" options={{ title: 'Veli raporu' }} />
      <Stack.Screen name="sinif/[id]/karne-gorusu" options={{ title: 'Karne görüşü' }} />
      <Stack.Screen name="sinif/[id]/kart-tara" options={{ title: 'Kartla cevap' }} />
      <Stack.Screen name="sinif/[id]/cevap-kartlari" options={{ title: 'Cevap kartları' }} />
      <Stack.Screen name="sinif/[id]/canli" options={{ title: 'Canlı yarışma' }} />
      <Stack.Screen name="sinif/[id]/yazili/[aid]" options={{ title: 'Yazılı değerlendirme' }} />
      <Stack.Screen name="sinif/[id]/sinav/[aid]" options={{ title: 'Sınav raporu' }} />
      <Stack.Screen name="sinif/[id]/analiz/index" options={{ title: 'Bireysel analiz' }} />
      <Stack.Screen name="sinif/[id]/analiz/kayit/[rid]" options={{ title: 'Sonuç girişi' }} />
      <Stack.Screen name="sinif/[id]/analiz/rapor/[rid]" options={{ title: 'Analiz raporu' }} />
      <Stack.Screen name="ogretmen/analiz-sablonlari" options={{ title: 'Analiz şablonları' }} />
      <Stack.Screen name="ogretmen/odev/yeni" options={{ title: 'Ödev oluştur' }} />
      <Stack.Screen name="fiyatlandirma" options={{ title: 'Paketler' }} />
      <Stack.Screen name="yasal/[doc]" options={{ title: 'Yasal metinler' }} />
      <Stack.Screen name="ogretmen/canli/[classId]/[sessionId]" options={{ headerShown: false }} />
      <Stack.Screen name="canli/[classId]/[sessionId]" options={{ headerShown: false }} />
      <Stack.Screen name="cocuk/[uid]" options={{ title: 'Çocuğum' }} />
      <Stack.Screen name="test/index" options={{ title: 'Konu testleri' }} />
      <Stack.Screen name="test/[id]" options={{ title: 'Test' }} />
      <Stack.Screen name="tekrar" options={{ title: 'Akıllı tekrar' }} />
      <Stack.Screen name="radar" options={{ title: 'Yanlış radarı' }} />
      <Stack.Screen name="deneme/index" options={{ title: 'Deneme Merkezi' }} />
      <Stack.Screen name="deneme/[id]" options={{ title: 'Deneme', gestureEnabled: false }} />
      <Stack.Screen name="yazili/index" options={{ title: 'Okul Yazılısı' }} />
      <Stack.Screen name="yazili/[id]" options={{ title: 'Yazılı', gestureEnabled: false }} />
      <Stack.Screen name="lgs" options={{ title: 'LGS hazırlık' }} />
      <Stack.Screen name="yks" options={{ title: 'YKS simülasyonu' }} />
      <Stack.Screen name="kpss" options={{ title: 'KPSS hazırlık' }} />
      <Stack.Screen name="sinav/[exam]/[paper]" options={{ title: 'Sınav', gestureEnabled: false }} />
      <Stack.Screen name="defter/index" options={{ title: 'Defter Notları' }} />
      <Stack.Screen name="defter/[slug]" options={{ title: 'Defter notu' }} />
      <Stack.Screen name="defter/notlarim/[id]" options={{ title: 'Notum' }} />
      <Stack.Screen name="kutuphane/index" options={{ title: 'Akıllı Kütüphane' }} />
      <Stack.Screen name="kutuphane/[bookId]" options={{ title: 'Kitap' }} />
      <Stack.Screen name="duello/index" options={{ title: 'Düello' }} />
      <Stack.Screen name="duello/[code]" options={{ title: 'Düello', gestureEnabled: false }} />
      <Stack.Screen name="arkadaslar" options={{ title: 'Arkadaşlarım' }} />
      <Stack.Screen name="teneffus/index" options={{ title: 'Teneffüs Oyunları' }} />
      <Stack.Screen name="teneffus/oda/[code]" options={{ title: 'Teneffüs', gestureEnabled: false }} />
      <Stack.Screen name="oyunlar/index" options={{ title: 'Oyunlar' }} />
      <Stack.Screen name="oyun/dinle-uygula/[id]" options={{ title: 'Dinle ve Uygula' }} />
      <Stack.Screen name="oyunlar/macera-adasi" options={{ title: 'Macera Adası' }} />
      <Stack.Screen name="oyun/macera/[game]/[setId]" options={{ title: '3B Macera' }} />
      <Stack.Screen name="konu/[slug]" options={{ title: 'Kahramanla Ders' }} />
      <Stack.Screen name="oyun/hiz/[id]" options={{ title: 'Hız Turu' }} />
      <Stack.Screen name="oyun/eslestir/[id]" options={{ title: 'Eşleştir' }} />
      <Stack.Screen name="oyun/dogru-yanlis/[id]" options={{ title: 'Doğru mu Yanlış mı' }} />
      <Stack.Screen name="oyun/siniflandir/[id]" options={{ title: 'Sınıflandır' }} />
      <Stack.Screen name="oyun/yarisma/[id]" options={{ title: 'Bilgi Yarışması' }} />
      <Stack.Screen name="oyun/saat/[id]" options={{ title: 'Saat Ustası' }} />
      <Stack.Screen name="oyun/sayi-dogrusu/[id]" options={{ title: 'Sayı Doğrusu' }} />
      <Stack.Screen name="oyun/kesir/[id]" options={{ title: 'Kesir Pizzası' }} />
      <Stack.Screen name="oyun/dikkat-radari/[id]" options={{ title: 'Dikkat Radarı' }} />
      <Stack.Screen name="lig" options={{ title: 'Haftalık XP Ligleri' }} />
      <Stack.Screen name="gecmis" options={{ title: 'Test geçmişim' }} />
      <Stack.Screen name="favorilerim" options={{ title: 'Favori sorularım' }} />
      <Stack.Screen name="okuma-kurdu" options={{ title: 'Okuma Kurdu' }} />
      <Stack.Screen name="hesap/index" options={{ title: 'Profil ayarları' }} />
      <Stack.Screen name="hesap/avatar" options={{ title: 'Avatarım' }} />
      <Stack.Screen name="hesap/veli" options={{ title: 'Veli bağlantısı' }} />
      <Stack.Screen name="hesap/siniflarim" options={{ title: 'Sınıflarım' }} />
      <Stack.Screen name="hesap/sil" options={{ title: 'Hesap silme' }} />
      <Stack.Screen name="ogretmen/rubrikler" options={{ title: 'Dereceli puanlama' }} />
      <Stack.Screen name="ogretmen/ders-programi" options={{ title: 'Ders programım' }} />
      <Stack.Screen name="ogretmen/sorular/index" options={{ title: 'Soru bankam' }} />
      <Stack.Screen name="ogretmen/sorular/[id]" options={{ title: 'Soru' }} />
      <Stack.Screen name="ogretmen/sinav/yeni" options={{ title: 'Sınav oluştur' }} />
      <Stack.Screen name="ogretmen/yazili" options={{ title: 'Yazılı kağıdı' }} />
      <Stack.Screen name="ogretmen/optik" options={{ title: 'Optik form' }} />
      <Stack.Screen name="ogretmen/sinav-analizi" options={{ title: 'Sınav analizi' }} />
      <Stack.Screen name="okul" options={{ title: 'Okulum' }} />
      <Stack.Screen name="ogretmen/sunumlar" options={{ title: 'Ders sunumlarım' }} />
      <Stack.Screen name="ogretmen/sunum/[id]/index" options={{ title: 'Sunum' }} />
      <Stack.Screen name="ogretmen/sunum/[id]/sun" options={{ title: 'Canlı sunum' }} />
      <Stack.Screen name="ogretmen/evrak-paketi" options={{ title: 'Evrak paketi' }} />
      <Stack.Screen name="ogretmen/asistan" options={{ title: 'Öğretmen asistanı' }} />
      <Stack.Screen name="ogretmen/icerik/index" options={{ title: 'İçeriklerim' }} />
      <Stack.Screen name="ogretmen/icerik/[id]" options={{ title: 'İçerik' }} />
      <Stack.Screen name="ogretmen/kutuphane" options={{ title: 'Öğretmen kütüphanesi' }} />
      <Stack.Screen name="minik/index" options={{ title: 'Minik' }} />
      <Stack.Screen name="minik/[id]" options={{ title: 'Minik' }} />
      <Stack.Screen name="simulasyonlar" options={{ title: 'Simülasyonlar' }} />
      <Stack.Screen name="osmanli-tarihi/index" options={{ title: 'Osmanlı Tarihi' }} />
      <Stack.Screen name="osmanli-tarihi/[slug]" options={{ title: 'Padişah' }} />
      <Stack.Screen name="simulasyon/[slug]" options={{ title: 'Simülasyon' }} />
      <Stack.Screen name="canlandirmalar" options={{ title: '3B Canlandırmalar' }} />
      <Stack.Screen name="canlandirma/[slug]" options={{ title: 'Canlandırma' }} />
      <Stack.Screen name="soru-coz" options={{ title: 'Soru Çöz' }} />
      <Stack.Screen name="evraklar" options={{ title: 'Yıllık plan' }} />
      <Stack.Screen name="program" options={{ title: 'Çalışma programım' }} />
      <Stack.Screen name="puan-hesaplama" options={{ title: 'Puan hesaplama' }} />
      <Stack.Screen name="davet" options={{ title: 'Arkadaşını davet et' }} />
      <Stack.Screen name="okuma/index" options={{ title: 'Sesli Okuma Koçu' }} />
      <Stack.Screen name="okuma/[textId]" options={{ title: 'Sesli Okuma' }} />
      <Stack.Screen name="okuma/gunun-okumasi" options={{ title: 'Günün Okuması' }} />
      <Stack.Screen name="arac/zar" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/pomodoro" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/birim-cevirici" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/takdir-tesekkur" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/rastgele-ogrenci" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/sans-carki" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/grup" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/puan-tablosu" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/trafik-isigi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/geri-sayim" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/kac-ders-kaldi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/nefes-molasi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/oturma-plani" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/kelime-avi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/islem-kagidi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/goz-jimnastigi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/periyodik-tablo" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/ders-akisi" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/kelime-bulutu" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/beyaz-tahta" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/ses-olcer" options={{ title: 'Araç' }} />
      <Stack.Screen name="arac/grafik-hesap-makinesi" options={{ title: 'Araç' }} />
    </Stack>
  );
}
