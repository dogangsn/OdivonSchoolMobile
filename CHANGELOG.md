# Sürüm notları

Sürüm numarası `ANA.ARA.YAMA` biçiminde, `app.json` > `expo.version` alanında.
Yeni özellik gelince ARA, yalnız düzeltme gelince YAMA artırılır. Derleme
numarası (Android `versionCode`) her APK derlemesinde GitHub Actions çalışma
numarasından otomatik verilir; telefona yeni APK eskisinin üstüne kurulur.

Her derleme `v<sürüm>-<derleme>` etiketli bir GitHub sürümü olur. En son APK
her zaman: https://github.com/dogangsn/OdivonSchoolMobile/releases/latest/download/odivon-school.apk

## 0.42.0
- Teneffüs: web'e eklenen 14 yeni canlı oyun mobilde native: Mangala, Noktalar ve Kutular, Sayı Tahmin (4 basamak), Reversi, Wordle Düellosu, Kelime Izgarası (Boggle), Harf Çorbası, Kod Adları, Casus Kim?, Türkiye Haritası, Doğru mu Uydurma mı?, Reaksiyon Düellosu, Renk Tuzağı, Hedef Sayı. Toplam 25 oyun.
- Teneffüs: Kod Adları için lobide takım seçimi; hızlı eşleşmede kuyruğa sunucu karşılamasından sonra girilir (web ile aynı).

## 0.41.1
- Teneffüs: eşleşme penceresinde "bot ile oyna" düğmesinin ekranı kaplaması düzeltildi; Teneffüs düğmeleri oyunsu 3B düğmelerle değişti (ortalanmış pencerelerde de doğru boyda).
- Koyu temada Amiral Battı tahtası koyu deniz renklerine geçti.

## 0.41.0
- Teneffüs Oyunları uygulamada (native): XOX, SOS, Amiral Battı, İsim-Şehir-Hayvan, Tabu, Dörtlü Bağla, Adam Asmaca, Kelime Zinciri, Taş-Kağıt-Makas, Hafıza Kartları ve Çiz ve Bil. Hızlı eşleşme, bota karşı, kodla arkadaş odası; öğretmenler için sınıf (hakem) modu, QR ile katılım, takımlar, duraklat ve sırayı geç.
- Animasyonlu tasarım: renkli kapak ve uçuşan balonlar, sallanan oyun simgeleri, eşleşmede radar halkaları, nabız gibi atan "Sıra sende" şeridi, düşen pullar (Dörtlü Bağla), dönen kartlar (Hafıza), kazanan karelerde parıltı, zıplayan puanlar ve kazanınca konfeti.
- Web ile aynı odalar: web'deki arkadaşlarınla birlikte oynanır; teneffüs davet bağlantısı uygulamada açılır.
- Menüde Teneffüs ve Bilim İnsanları (web) bağlantıları göründü.

## 0.40.1
- Uygulamadan giriş yapan ya da uygulamayı açan kullanıcının "son görülme" bilgisi yönetim paneline yazılıyor (web ile aynı kural: en fazla 6 saatte bir).

## 0.40.0
- Açılış ekranı yenilendi: animasyonlu, ışıklı halka ve yörüngelerle modern yükleme.
- Öğretmenin sınıf sayfası tamamen uygulamada: ödevler, öğrenciler (şifre sıfırlama, veliye gönderme), mesajlar, not defteri (ölçekli puanlama, e-Okul CSV), yoklama ve oturma planı, takvim ve toplu duyuru, davranış puanı ve veliyle yazışma.
- Ödev ver ve ödev oluştur (yazılı/video), yazılı değerlendirme, sınav raporu ve telafi, öğrenci hesabı açma, giriş kartları, veli raporu, karne görüşü, cevap kartları ve fotoğrafla kartla cevap, canlı yarışma (öğretmen ekranı ve öğrencinin katılımı).
- Bireysel Analiz Formu: şablonlar, öğrenci öğrenci sonuç girişi, görüş taslakları ve tek A4 rapor yazdırma.
- Veli paneli ayrıntılı rapor: zorlandığı kazanımlar, denemeler, son testler, Minik özeti, okul kartı ve öğretmenle yazışma, arkadaşlar ve düellolar.
- Paketler (fiyatlandırma), KVKK, gizlilik, çerez ve hesap silme metinleri uygulamada.
- Okulum: e-Okul Excel listesinden toplu öğrenci yükleme ve proforma yazdırma uygulamada.

## 0.39.0
- Dinle ve Uygula oyunu uygulamanın içinde: komut sesli okunur, şekillere söylenen sırayla dokunulur.
- Uygulamada karşılığı olan bir sayfaya giden bağlantı (ör. öğretmen kütüphanesinden sunum) artık web görünümü yerine uygulama ekranını açar.

## 0.38.0
- 3B Macera oyunları uygulamanın içinde: Macera Adası haritası (bölgeler yıldızla açılır) ve bütün macera dünyaları (Sayı Koşusu, Ada Atlama, Kule Ustası, Kesir Pastanesi, Labirent…). Kahraman ve kostüm seçimi, kapılara/adalara dokunarak cevap, yanlışta açıklama.
- Kahramanla Ders uygulamanın içinde: kahraman konuyu altı bölümde (Merak → Hatırla) sesli anlatır; sahnede pastayı kes, saati kur gibi adımlar ve sorular.
- 3B dünyalar web ile aynı kodu kullanır; tabela ve yazı dokuları telefonda Skia ile çizilir.

## 0.37.0
- 3B Canlandırmalar uygulamanın içinde: Güneş Sistemi, mevsimler, hücre, atom, DNA, dalgalar, fonksiyon yüzeyi, manyetik alan, moleküller, Dünya'nın katmanları, fraktal, kalp, elektrik devresi, prizma ve Ay evreleri. Tek parmakla döndür, iki parmakla yakınlaş, nesneye dokun; sahneler web ile aynı kodu kullanır (expo-gl + three.js).

## 0.36.0
- Öğretmen: Ders sunumlarım uygulamanın içinde. Anlatım, soru, anket, açık cevap ve çizim slaytları hazırlanır; "Sınıfta sun" ile telefon kumanda olur, öğrencilerin cevapları ve çizimleri canlı görünür, doğru cevap gösterilir.
- Evrak paketi: zümre, veli toplantısı, ŞÖK tutanakları, rehberlik planı ve BEP; sınıf seçince öğrenci listesi, başarı ve devamsızlık özeti gelir. Yazdır / PDF ya da Word olarak paylaş.
- Öğretmen asistanı: ders planı, yazılı soruları, sunum, veli mesajı, rubrik ve etkinlik fikri; üretilen sunum tek dokunuşla sunumlara kaydedilir.

## 0.35.0
- Öğretmen: Sınav oluştur (soru bankası, ortak havuz ya da otomatik deneme; sınıflara gönderme) uygulamanın içinde.
- Yazılı kağıdı: A/B gruplu sınav kağıdı ve cevap anahtarı, telefondan yazdır / PDF.
- Optik form: formları yazdır, telefon kamerasıyla çekip oku, yanlış okunan cevabı düzelt, puanları not defterine aktar.
- Sınav analizi: ortalama, puan dağılımı, soru güçlüğü ve ayırt ediciliği, kazanım başarısı; yazdırılabilir rapor.
- Okulum: okul lisansı başvurusu, okul koduyla katılma, öğretmen kodu, sınıflara lisans tanımlama, faturalar. Excel ile toplu öğrenci yükleme web sayfasında kalır.

## 0.34.0
- Osmanlı Tarihi uygulamanın içinde: padişahlar zaman çizelgesi, padişah ayrıntısı, olaylar, kültür, iki padişahı karşılaştırma ve bilgi yarışması.
- Öğretmen: Ders programım (haftalık program, zil saatleri, günlük plan) ve Soru bankam (soru yazma, kazanım seçimi, havuza önerme ve geri çekme) artık uygulamanın içinde.
- Sorular ve konu listesi daha az okumayla önbellekten geliyor (web'deki kota iyileştirmesinin mobil karşılığı).

## 0.33.1
- Keşfet, Dersler ve Araçlar sayfalarındaki kutucuklar artık hepsi aynı boyda (başlık ve açıklama uzunluğundan bağımsız).
- Düello ana sayfa kartında düğmeler eşit genişlikte, yazı kesilmiyor.

## 0.33.0
- Düello öne çıktı: ana sayfanın en üstünde Düello Arenası kartı (oda kur, kodla katıl, gelen davete tek dokunuşla katıl, galibiyet/seri); misafire de üyelik çağrısıyla gösteriliyor.
- Düello odası yenilendi: renk geçişli arena, VS lobi, karo karo oda kodu, zıplayan geri sayım, süre halkası, renkli ve şekilli şık kutucukları, "soruyu sen aldın" rozeti, kürsü ve kazanınca konfeti.
- Senkron düzeltmesi: React Compiler sunucu saati çağrısını önbelleğe aldığı için geri sayım ve süre donabiliyordu; saat artık zamanlayıcıda okunuyor.
- Bağlantı: sessizce ölen bağlantıyı 7 sn içinde fark edip yeniden bağlanma, en çok 5 sn bekleme, arka plandan dönünce hemen bağlanma, açılışta ping serisiyle daha iyi saat eşitleme.
- Cevap: çift dokunma tek cevap gönderir, cevap sunucuya ulaşmazsa 2 sn sonra "tekrar dokun" uyarısı, bağlantı yokken açık uyarı.

## 0.32.0
- Yeni alt menü: her sekme kendi renginde oyunsu 3B kutucuk (seçilen zıplar, eğilir, parlar); ortada kavisli
  oyukta dönen renk geçişli "sihirli" Keşfet düğmesi. Dokununca titreşim. Yatay tablette yan menü aynı kalır.

## 0.31.0
- Uyarı pencereleri yenilendi: sistem Alert'i yerine uygulamanın temalı, animasyonlu diyaloğu (ikon, başlık,
  açıklama, yan yana ya da alt alta düğmeler, silme gibi işlemlerde kırmızı düğme, karanlık tema, titreşim,
  geri tuşu ve boşluğa dokununca vazgeç). Tüm onay ve uyarılar (çıkış, silme, sınavı bitir...) bunu kullanır.

## 0.30.0
- Misafir modu (web'deki gibi): uygulama giriş ekranıyla değil, misafir ana sayfasıyla açılır. Misafir konu
  testleri, ders notları, kütüphane, okuma, simülasyonlar ve araçları kullanır; günde 5 test hakkı (telefon +
  sunucu sayacı, IP başına). Hak bitince ve oyunlar, düello, deneme, tekrar, radar, lig gibi bölümlerde
  "Bu bölüm üyelere özel" ekranı çıkar (Üye ol / Giriş yap). Menüde üyelik isteyenler 🔒 Üye rozetli.

## 0.29.0
- Tablet görünümü: içerik ortada en fazla 720 px; menü ve oyun/deneme kutucukları genişliğe göre 3-4 sütun;
  tablette yatay ekran açık (telefon dikeyde kilitli); yatay tablette sekmeler soldaki yan menüye geçer.

## 0.28.0
- Bildirimler: ana sayfada zil (okunmamış rozeti), Bildirimler ekranı (yönetici duyuruları, öğretmen mesajları,
  sınıfına eklenen yeni sorular). Telefon bildirimleri (FCM): girişte izin istenir, admin panelinden gönderilen
  duyurular uygulama kapalıyken de gelir; dokununca ilgili ekran açılır. Çıkışta cihaz anahtarı silinir.
  Not: google-services.json eklenene kadar telefon bildirimi kapalı derlenir, liste çalışır.
- Giriş ekranı: yumuşak pastel arka plan (karanlık temada koyu lacivert), yüzen etiketli modern giriş alanları.

## 0.27.0
- Yeni giriş ekranı: hareketli renkli arka plan, süzülen ders simgeleri, maskot baykuş Odi (yazdığın kullanıcı
  adını gözüyle izler, şifre yazarken kanatlarıyla gözlerini kapatır, şifreyi gösterince bir gözüyle bakar, hatada
  başını sallar, dokununca zıplayıp ipucu söyler), dönen slogan, parıltılı giriş düğmesi.

## 0.26.0
- Hesap açma, şifremi unuttum ve e-posta doğrulama artık uygulamanın içinde (tarayıcı açılmaz).
- Profil ayarları, avatar seçimi, veli bağlantı kodu, sınıfa kodla katılma ve hesap silme ekranları native.
- Öğretmen: "Sınıf aç" uygulama içinde (katılım kodu otomatik oluşur).

## 0.25.0
- Öğretmen: Dereceli puanlama anahtarları (hazır şablonlar, kendi ölçeklerim, düzey/ölçüt düzenleme,
  boş ölçeği yazdır) uygulamanın içinde.

## 0.24.0
- Öğretmen: İçeriklerim (test ve eşleştirme setleri; oluştur, düzenle, sil, kütüphanede paylaş) ve
  Öğretmen kütüphanesi (ara, filtrele, önizle, kendime kopyala) uygulamanın içinde.

## 0.23.0
- Minik (okul öncesi) uygulamanın içinde: yaş seçimi, 11 etkinlik (sayma, renkler, şekiller, örüntü,
  çizgi takibi…), sesli yönerge, yıldızlar, günlük süre sınırı ve veli köşesi. 3B sahneler yerine
  büyük dokunmatik düğmeler.

## 0.22.0
- Etkileşimli simülasyonlar uygulamanın içinde: Açılar, Üçgenin açıları, Alan ve çevre, Ay'ın evreleri,
  Basit elektrik devresi, Yüzer mi batar mı. Parmakla sürükleme, kaydırıcılar ve görev listesi.

## 0.21.0
- Yıllık plan oluşturucu (Evraklar) uygulamanın içinde: kademe, sınıf, ders seçimi, okul bilgileri,
  takvim ve tatil haftaları, haftalık plan önizlemesi, yazdır / PDF kaydet.
- Soru Çöz ekranı uygulamanın içinde (yapay zekâ açılana kadar "çok yakında").

## 0.20.0
- Arkadaşını davet et uygulamanın içinde: davet kodu ve linki, paylaş / WhatsApp,
  davet edilen sayısı, kazanılan XP ve Pro gün, rozet hedefleri.

## 0.19.0
- LGS · YKS · KPSS puan hesaplama uygulamanın içinde: ders ders doğru/yanlış,
  netler, tahmini puan ve yüzdelik/sıralama, LGS hedef puan koçu, OBP.

## 0.18.0
- Kişisel çalışma programı uygulamanın içinde: zorlandığın kazanımlar, tekrar ve
  yeni konulardan haftalık plan; görevi işaretle, testi çözünce kendiliğinden
  işaretlenir, göreve dokununca ilgili ekran açılır. VIP'te haftanın tamamı ve
  programı yeniden oluşturma. Web ile aynı kayıt.

## 0.17.0
- Günün Okuması uygulamanın içinde: göz ısınması (yatay, dikey, Z), günün metnini
  sessiz okuma ve hız ölçümü, 3 anlama sorusu, sonuç ve XP. Okuma koçu listesinin
  en üstünden açılır.

## 0.16.0
- Sesli Okuma Koçu uygulamanın içinde: metin listesi (öğrencinin sınıfı önce) ve
  okuyucu. Telefonun Türkçe ses tanıması okumayı takip edip kelimeleri renklendirir;
  sonuçta doğru kelime/dakika, doğruluk, sınıf hedefi ve takılınan kelimeler (dokununca
  telefon okur). Ses tanıma yoksa ya da izin verilmezse dinleyici modu. Sonuç XP ve
  öğretmenin sınıf özetine web ile aynı şekilde yazılır. Ses kaydedilmez.
- Yeni izinler: mikrofon + ses tanıma (yalnızca okuma koçu ve ses ölçer kullanır).

## 0.15.0
- Okuma Kurdu uygulamanın içinde: kitap ekle (sayfa, tarih, yıldız), her kitap
  Türkiye haritasında bir il açar, bölge rozetleri, okuduklarım listesi ve sınıfın
  ortak haritası + sıralaması. Web ile aynı kayıtlar.

## 0.14.0
- Kalan 10 sınıf aracı da uygulamanın içinde; artık hiçbir araç tarayıcıya gitmiyor:
  oturma planı, kelime avı, işlem kağıdı, göz jimnastiği, periyodik tablo (element
  bulmaca ile), ders akışı, kelime bulutu, beyaz tahta (çok sayfa, silgi, geri al),
  ses ölçer (mikrofon) ve grafik hesap makinesi (kaydırıcılar, kökler, kesişimler,
  eşitsizlik bölgeleri, kutupsal/parametrik eğriler).
- Oturma planı, kelime avı, işlem kağıdı, kelime bulutu ve beyaz tahta telefondan
  yazdırılabilir / PDF olarak kaydedilebilir.
- Yeni izin: ses ölçer için mikrofon (ses kaydedilmez).

## 0.13.0
- Sınıf araçları uygulamanın içinde (12 araç): zar/yazı-tura/sayı çekme, pomodoro,
  birim çevirici, takdir-teşekkür hesaplayıcı, rastgele öğrenci, şans çarkı,
  grup oluşturucu, puan tablosu, trafik ışığı, geri sayım, kaç ders kaldı,
  nefes molası. Sınıf listesi telefonda saklanır, araçlar arasında ortaktır.

## 0.12.0
- Akıllı Kütüphane uygulamanın içinde: MEB ders kitapları (sınıf, ders, arama),
  kaldığın yerden devam, sayfa sayfa okuyucu (yana kaydır, büyüt, sayfaya git),
  sayfaya yapışkan not (basılı tut) ve sayfa özeti. Web ile aynı kayıtlar.

## 0.11.0
- Defter Notları uygulamanın içinde: MEB tema notları (sınıf, ders, arama),
  defter sayfası görünümü, çözümlü örnek, kazanımlar, konu videoları (uygulama
  içinde oynar), konudan test, önceki / sonraki tema.
- Notlarım: kendi notunu yaz, renklendir, düzenle, sil.

## 0.10.0
- LGS, YKS ve KPSS sayfaları ve sınav simülasyonu uygulamanın içinde:
  kitapçıklı Odivon denemeleri (soru ekranı, şık eleme, sonra bak, optik form),
  çıkmış sınavlar için resmî kitapçık bağlantısı + optik form, oturum arası,
  gerçek süre, net / tahmini puan / yüzdelik dilim / sıralama, çözümler.
- KPSS puan hesaplama ve konu testleri uygulamada.

## 0.9.0
- Okul Yazılısı uygulamanın içinde: sınıf, ders ve ünite seç; test + klasik
  karışık kağıt, süre, otomatik kayıt; teslimden sonra klasikleri cevap
  anahtarıyla puanla, 100 üzerinden not, ünite analizi ve cevap anahtarı.

## 0.8.0
- Haftalık XP Ligleri, Test Geçmişim ve Favori Sorularım uygulamanın içinde
- Test çözerken soruyu ☆ ile favorilere ekleme

## 0.7.0
- Saat Ustası (analog saat, oku/kur), Sayı Doğrusu (dokun-kaydır), Kesir
  Pizzası (dilim boyama, karşılaştırma) ve Dikkat Radarı uygulamanın içinde
- react-native-svg eklendi (saat ve kesir çizimleri)

## 0.6.0
- Oyunlar uygulamanın kendi ekranında: oyun merkezi (sınıf seçimi, seviye/XP),
  Hız Turu, Eşleştir, Doğru mu Yanlış mı, Sınıflandır, Bilgi Yarışması;
  sonuç ekranı (yıldız, XP, seri, rozet, tekrar edilecek hatalar)
- Saat, Sayı Doğrusu, Kesir Pizzası, Dikkat, 3B Macera, Okuma Koçu şimdilik
  web sayfası olarak açılıyor (sıradaki iş)

## 0.5.0
- Düello uygulamanın kendi ekranında: kodla katıl, gelen davetler, oda kurma
  (sınıf, ders, ünite, Hız Turu), canlı oda (lobi, soru, açıklama, sonuç,
  rövanş, tepkiler), arkadaş ligi ve düello geçmişi
- Arkadaşlarım ekranı: arkadaş kodu, istekler, sınıf arkadaşlarını ekleme
- Web sayfası içinde düello/deneme bağlantısına dokununca uygulamanın kendi
  ekranı açılır; sayfa içi çerçeveler artık tarayıcıya atmaz

## 0.4.0
- Soru çözme (konu seçimi, test, sonuç), akıllı tekrar, yanlış tespit radarı
  ve Deneme Merkezi uygulamanın kendi ekranlarında
- Web sayfalarında sitenin kendi başlığı gizli
- Uygulama içinde sürüm bilgisi (Profil)

## 0.3.0
- Yeni tasarım: aydınlık / karanlık / sistem teması, animasyonlu geçişler

## 0.2.0
- Girişte role göre panel (öğrenci, öğretmen, veli)
- Menü web'in menüsünden üretilir: tüm özellikler ve araçlar
- Web sayfalarına oturum aktarımı, APK iş akışı

## 0.1.0
- Expo + React Native iskeleti, giriş ve ana ekranlar
