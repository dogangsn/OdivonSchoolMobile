// Bu dosya scripts/gen-legal.py ile web legal-page.html şablonundan üretilir; elle düzenlemeyin.
import type { LegalBlock } from './types';

export const LEGAL_CONTENT: Record<string, LegalBlock[]> = {
  kvkk: [
    {
      t: 'p',
      parts: [
        {
          text: 'Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) md. 10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, OdivonSchool’u (school.odivon.com ve mobil uygulamaları) kullanan öğrenci, veli ve öğretmenleri bilgilendirmek için hazırlanmıştır.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '1. Veri sorumlusu',
        },
      ],
    },
    {
      t: 'dl',
      rows: [
        ['Unvan', '{controller}'],
        ['Adres', '{address}'],
        ['E-posta', '{email}'],
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Öğretmenin veya okulun OdivonSchool’a girdiği sınıf yönetimi verilerinde (yoklama, not, davranış puanı, karne görüşü gibi) veri sorumlusu ilgili okul veya öğretmendir; OdivonSchool bu verileri onların talimatıyla işleyen ',
        },
        {
          text: 'veri işleyendir',
          b: true,
        },
        {
          text: '.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '2. İşlenen veriler, amaçlar ve hukuki sebepler',
        },
      ],
    },
    {
      t: 'categories',
    },
    {
      t: 'p',
      parts: [
        {
          text: 'OdivonSchool özel nitelikli kişisel veri (sağlık, din, biyometrik vb.) istemez. Lütfen mesaj, not veya yapay zekâya gönderilen metinlere bu tür bilgileri yazmayın.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '3. Toplama yöntemi',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Veriler; kayıt ve profil formlarından, uygulama içindeki kullanımınızdan (test çözme, oyun, ödev), öğretmenin sınıf işlemlerinden, velinin bağlantı kodundan ve çerezlerden elektronik ortamda, otomatik veya kısmen otomatik yollarla toplanır.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '4. Kimlere aktarılır',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Öğretmen:',
            b: true,
          },
          {
            text: ' öğrencinin katıldığı sınıfın öğretmeni, o sınıftaki ödev, sınav ve ilerleme verilerini görür.',
          },
        ],
        [
          {
            text: 'Veli:',
            b: true,
          },
          {
            text: ' öğrencinin bağlantı koduyla eklediği veli, çocuğunun ilerlemesini görür. Öğrenci bağlantıyı kaldırabilir.',
          },
        ],
        [
          {
            text: 'Okul yöneticisi:',
            b: true,
          },
          {
            text: ' okul lisansı olan okullarda, okul paneli okulun öğretmen ve öğrenci özetlerini görür.',
          },
        ],
        [
          {
            text: 'Hizmet sağlayıcılar:',
            b: true,
          },
          {
            text: ' aşağıdaki tabloda.',
          },
        ],
        [
          {
            text: 'Yetkili kurumlar:',
            b: true,
          },
          {
            text: ' kanunen yetkili kamu kurum ve kuruluşlarına, talep hâlinde ve kanunun izin verdiği ölçüde.',
          },
        ],
      ],
    },
    {
      t: 'processors',
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Yurt dışında bulunan hizmet sağlayıcılara aktarım, KVKK md. 9’da öngörülen uygun güvenceler (standart sözleşme) sağlanarak ya da bu mümkün değilse arızi aktarım için açık rızanıza dayanılarak yapılır.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '5. Saklama süresi',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Hesap verileri, hesap açık kaldığı sürece saklanır. Hesap silinince en geç 30 gün içinde silinir veya anonim hâle getirilir.',
          },
        ],
        [
          {
            text: 'Ödeme ve fatura kayıtları, vergi mevzuatı gereği 10 yıl saklanır.',
          },
        ],
        [
          {
            text: 'Canlı destek yazışmaları son mesajdan 1 yıl sonra, giriş yapmadan yazılan (misafir) yazışmalar 90 gün sonra silinir.',
          },
        ],
        [
          {
            text: 'Ders yılı biten sınıfların ödev ve ilerleme verileri, öğretmen sınıfı silene kadar saklanır.',
          },
        ],
        [
          {
            text: 'Analitik veriler Google Analytics’te en fazla 14 ay tutulur.',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '6. 18 yaş altındaki kullanıcılar',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'OdivonSchool’un öğrencilerinin çoğu 18 yaşından küçüktür. Öğrenci hesabı velinin bilgisi ve onayıyla açılmalıdır; öğretmenin açtığı öğrenci hesaplarında okul, velileri bilgilendirmekle sorumludur. Çocuklar adına KVKK md. 11 kapsamındaki haklar veli veya vasi tarafından kullanılır. Öğrenci hesaplarında reklam gösterilmez ve veriler reklam amacıyla kullanılmaz veya satılmaz.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '7. Haklarınız (KVKK md. 11)',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Veri sorumlusuna başvurarak şu haklarınızı kullanabilirsiniz:',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme,',
          },
        ],
        [
          {
            text: 'İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,',
          },
        ],
        [
          {
            text: 'Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,',
          },
        ],
        [
          {
            text: 'Eksik veya yanlış işlenmişse düzeltilmesini isteme,',
          },
        ],
        [
          {
            text: 'KVKK md. 7 şartları çerçevesinde silinmesini veya yok edilmesini isteme,',
          },
        ],
        [
          {
            text: 'Düzeltme ve silme işlemlerinin aktarıldığı üçüncü kişilere bildirilmesini isteme,',
          },
        ],
        [
          {
            text: 'Münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme,',
          },
        ],
        [
          {
            text: 'Kanuna aykırı işleme sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme.',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: '8. Başvuru',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Başvurunuzu Türkçe olarak, kimliğinizi doğrulayacak bilgilerle ',
        },
        {
          text: '{email}',
          b: true,
        },
        {
          text: ' adresine (hesabınızda kayıtlı e-posta adresinden), ya da yazılı olarak ',
        },
        {
          text: '{address}',
          b: true,
        },
        {
          text: ' adresine iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz sonuçlandırılır. Yanıttan memnun kalmazsanız Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsiniz.',
        },
      ],
    },
  ],
  gizlilik: [
    {
      t: 'p',
      parts: [
        {
          text: 'Bu politika, OdivonSchool web sitesi ve mobil uygulamalarında (Android ve iOS) hangi bilgileri neden topladığımızı, nasıl koruduğumuzu ve sizin nelere karar verebildiğinizi özetler. Ayrıntılı yasal bilgi için ',
        },
        {
          text: 'KVKK Aydınlatma Metni',
          to: '/kvkk',
        },
        {
          text: '’ne bakın.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Kısaca',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: '✅ Yalnızca hizmeti çalıştırmak için gereken bilgiyi toplarız.',
          },
        ],
        [
          {
            text: '✅ Verilerinizi satmayız, reklam için kullanmayız, öğrencilere reklam göstermeyiz.',
          },
        ],
        [
          {
            text: '✅ Kart bilgisi bize ulaşmaz; ödemeyi PayTR alır.',
          },
        ],
        [
          {
            text: '✅ Analitik çerezler yalnızca izin verirseniz açılır.',
          },
        ],
        [
          {
            text: '✅ Hesabınızı ve verilerinizi silebilirsiniz (',
          },
          {
            text: 'nasıl?',
            to: '/hesap-silme',
          },
          {
            text: ').',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Topladığımız bilgiler',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Hesap:',
            b: true,
          },
          {
            text: ' ad soyad, e-posta (öğretmenin açtığı öğrenci hesaplarında yalnızca kullanıcı adı), rol, sınıf, okul ve branş.',
          },
        ],
        [
          {
            text: 'Öğrenme verisi:',
            b: true,
          },
          {
            text: ' çözdüğünüz sorular, cevaplarınız, puanlar, seri, rozetler, okuma kayıtları, notlarınız.',
          },
        ],
        [
          {
            text: 'Sınıf verisi:',
            b: true,
          },
          {
            text: ' öğretmeninizin girdiği ödev, not, yoklama ve davranış kayıtları.',
          },
        ],
        [
          {
            text: 'Cihaz:',
            b: true,
          },
          {
            text: ' uygulama sürümü, tarayıcı türü, bildirim izni verdiyseniz bildirim jetonu.',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Cihaz izinleri',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Kamera:',
            b: true,
          },
          {
            text: ' yalnızca öğretmen optik form veya cevap kartı taradığında ve öğrenci soru fotoğrafı gönderdiğinde, sizin başlatmanızla açılır. Optik form ve kart taraması cihazınızda yapılır; görüntü saklanmaz.',
          },
        ],
        [
          {
            text: 'Mikrofon:',
            b: true,
          },
          {
            text: ' sesli okuma koçu ve sınıf ses ölçeri için, yalnızca siz başlattığınızda. Ses ölçer sesi kaydetmez. Sesli okumada konuşma, tarayıcınızın ses tanıma servisiyle yazıya çevrilir; ses kaydını biz saklamayız.',
          },
        ],
        [
          {
            text: 'Bildirimler:',
            b: true,
          },
          {
            text: ' isteğe bağlıdır, profilden kapatılabilir.',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Yapay zekâ özellikleri',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Odi, fotoğrafla soru çözümü ve öğretmen asistanı açık olduğunda, gönderdiğiniz soru metni veya fotoğrafı cevap üretmek için Google Gemini API’ye iletilir. Bu içeriğe adınız veya e-postanız eklenmez. Fotoğrafa yüz veya kişisel bilgi koymamaya özen gösterin.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Güvenlik',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Veriler Google Firebase altyapısında şifreli bağlantı (HTTPS) üzerinden aktarılır ve saklanır. Her kayda kimin erişebileceği sunucu tarafı güvenlik kurallarıyla sınırlanır: öğrenci kendi verisini, öğretmen yalnızca kendi sınıfını, veli yalnızca bağlı çocuğunu görür. Öğretmenin açtığı öğrenci hesaplarının şifreleri hiçbir yerde saklanmaz.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Çocukların gizliliği',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'OdivonSchool okul çağındaki çocuklar için tasarlanmıştır. Öğrenci hesapları veli bilgisi ve onayıyla ya da okul aracılığıyla açılmalıdır. Öğrenci profillerinde herkese açık bilgi yoktur; öğrenciler yalnızca kendi sınıflarındaki arkadaşlarıyla (lig, düello) ad ve avatar paylaşır. Veliler çocuklarının verilerine erişim, düzeltme ve silme taleplerini ',
        },
        {
          text: '{email}',
          b: true,
        },
        {
          text: ' adresine iletebilir.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Değişiklikler ve iletişim',
        },
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Bu politikayı güncellediğimizde tarih yukarıda değişir; önemli değişiklikleri uygulama içinde duyururuz. Sorularınız için: ',
        },
        {
          text: '{email}',
          b: true,
        },
        {
          text: ' · {controller}',
        },
      ],
    },
  ],
  cerez: [
    {
      t: 'p',
      parts: [
        {
          text: 'OdivonSchool çerez ve benzeri tarayıcı depolama teknolojilerini (localStorage, IndexedDB) aşağıdaki amaçlarla kullanır. Reklam veya pazarlama çerezi kullanmayız.',
        },
      ],
    },
    {
      t: 'table',
      rows: [
        ['Tür', 'Ne için', 'İzin'],
        [
          'Zorunlu',
          'Oturum açma (Firebase Authentication), güvenlik, çevrimdışı kabuk (service worker)',
          'Gerekmez; site bunlarsız çalışmaz',
        ],
        [
          'Tercih',
          'Erişilebilirlik ayarları, misafir test hakkı, taslaklar (ödev, evrak, yoklama), sınıf araçlarındaki listeler, kütüphanede kaldığınız sayfa',
          'Gerekmez; yalnızca sizin cihazınızda tutulur',
        ],
        [
          'Analitik',
          'Google Analytics 4: hangi sayfaların kullanıldığını anonim olarak ölçmek (_ga, _ga_*)',
          'Açık rıza: yalnızca “Kabul et” derseniz',
        ],
        [
          'Üçüncü taraf içerik',
          'Gömülü YouTube videoları; çerezsiz alan adı (youtube-nocookie.com) kullanılır',
          'Videoyu oynattığınızda',
        ],
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Web sitesinde tarayıcı ayarlarından çerezleri silebilir veya engelleyebilirsiniz; zorunlu çerezler engellenirse oturum açılamaz.',
        },
      ],
    },
  ],
  'hesap-silme': [
    {
      t: 'p',
      parts: [
        {
          text: 'OdivonSchool hesabınızı ve ona bağlı kişisel verilerinizi istediğiniz zaman sildirebilirsiniz.',
        },
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Nasıl?',
        },
      ],
    },
    {
      t: 'ol',
      items: [
        [
          {
            text: 'Hesabınızda kayıtlı e-posta adresinden ',
          },
          {
            text: '{email}',
            b: true,
          },
          {
            text: ' adresine “Hesap silme talebi” konulu bir e-posta gönderin.',
          },
        ],
        [
          {
            text: 'E-postada kullanıcı adınızı veya hesabınızın e-posta adresini yazın. Öğrenci hesabıysa talebi veli gönderebilir.',
          },
        ],
        [
          {
            text: 'Öğretmenin açtığı öğrenci hesapları için öğretmeninize de başvurabilirsiniz; öğretmen öğrenciyi sınıftan çıkarabilir.',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Neler silinir?',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Profil (ad, e-posta, sınıf, avatar), test ve oyun sonuçları, tekrar kartları, notlarınız, okuma kayıtları, veli bağlantıları.',
          },
        ],
        [
          {
            text: 'Sınıf ödev teslimleriniz ve ilerleme kayıtlarınız (öğretmen panelinden de kalkar).',
          },
        ],
      ],
    },
    {
      t: 'h2',
      parts: [
        {
          text: 'Neler saklanır?',
        },
      ],
    },
    {
      t: 'ul',
      items: [
        [
          {
            text: 'Ödeme ve fatura kayıtları: vergi mevzuatı gereği 10 yıl.',
          },
        ],
        [
          {
            text: 'Anonim hâle getirilmiş istatistikler (kimseyle ilişkilendirilemez).',
          },
        ],
        [
          {
            text: 'Öğretmen olarak hazırlayıp kütüphanede paylaştığınız içerikler, siz istemedikçe adınız kaldırılarak kalabilir.',
          },
        ],
      ],
    },
    {
      t: 'p',
      parts: [
        {
          text: 'Talepler en geç 30 gün içinde tamamlanır ve size e-postayla bildirilir.',
        },
      ],
    },
  ],
};
