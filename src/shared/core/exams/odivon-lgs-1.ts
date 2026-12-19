// OTOMATIK KOPYA: OdivonSchool/src/app/core/exams/odivon-lgs-1.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { OriginalPaper, PaperQuestion } from '../central-exam';

/**
 * Odivon LGS Denemesi 1 — Odivon ekibinin LGS biçiminde yazdığı özgün sorular.
 * Her sorunun İLK şıkkı doğrudur (a verilmediyse); gösterimde karıştırılır.
 */
const q = (stem: string, o: string[], ex: string, text?: string, a?: number): PaperQuestion => ({ q: stem, o, ex, text, a });
const ROMAN = ['I', 'II', 'III', 'IV'];

export const ODIVON_LGS_1: OriginalPaper = {
  id: 'odivon-1',
  exam: 'lgs',
  title: 'Odivon LGS Denemesi 1',
  tests: {
    turkce: [
      q(
        'Aşağıdaki cümlelerin hangisinde altı çizili sözcük mecaz anlamda kullanılmıştır?',
        [
          'Annesinin __tatlı__ sözleri onu çok rahatlattı.',
          'Pastanın üzerindeki krema çok __tatlı__ olmuş.',
          'Kışın __soğuk__ rüzgârı yüzümüzü yakıyordu.',
          'Elindeki __ağır__ çantayı masanın üzerine bıraktı.',
        ],
        '“Tatlı söz” ifadesinde “tatlı”, tat bildirmez; “gönül okşayan, hoş” anlamında mecazdır. Diğerlerinde sözcükler gerçek anlamıyla kullanılmıştır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde neden-sonuç ilişkisi vardır?',
        ['Yağmur yağdığı için maç ertelendi.', 'Sınavı kazanmak için her gün düzenli çalıştı.', 'Erken gelirsen birlikte sinemaya gideriz.', 'Bu kitap öncekinden daha sürükleyici.'],
        'Maçın ertelenmesinin nedeni yağmurdur. “Kazanmak için” amaç-sonuç, “gelirsen” koşul, son cümle karşılaştırmadır.'
      ),
      q(
        'Bu metinde asıl anlatılmak istenen aşağıdakilerden hangisidir?',
        [
          'Kitap okumak, insanın başkalarını anlama becerisini geliştirir.',
          'Kitap okumanın tek amacı bilgi edinmektir.',
          'Okuma alışkanlığı küçük yaşta kazanılmalıdır.',
          'Romanlar, bilgi kitaplarından daha çok okunur.',
        ],
        'Metin, okumanın bilgiden öte insanı daha anlayışlı yaptığını vurgulayıp “insanlara bakışımızı da değiştirir” yargısıyla bağlanıyor.',
        'Kitap okumak çoğu zaman yalnızca bilgi edinmenin yolu olarak görülür. Oysa okuyan kişi farklı hayatlara konuk olur; başkalarının sevincini, korkusunu, umudunu kendi yüreğinde duyar. Bu deneyim onu daha anlayışlı, başkalarını dinlemeye daha istekli biri yapar. Kısacası kitaplar, bilgimizi olduğu kadar insanlara bakışımızı da değiştirir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde fiilimsi yoktur?',
        ['Kardeşim dün akşam bize geldi.', 'Koşarak eve girdi.', 'Okunacak kitapları masaya koydu.', 'Yüzmeyi çok seviyor.'],
        '“Koşarak” zarf-fiil, “okunacak” sıfat-fiil, “yüzmeyi” isim-fiildir. İlk cümlede fiilimsi yoktur.'
      ),
      q(
        '“Öğretmenimiz yeni kitapları sınıfa getirdi.” cümlesinin öğe dizilişi aşağıdakilerden hangisidir?',
        [
          'Özne – belirtili nesne – dolaylı tümleç – yüklem',
          'Özne – belirtisiz nesne – zarf tümleci – yüklem',
          'Özne – dolaylı tümleç – belirtili nesne – yüklem',
          'Zarf tümleci – belirtili nesne – dolaylı tümleç – yüklem',
        ],
        'Getiren kim? Öğretmenimiz (özne). Neyi? Yeni kitapları (belirtili nesne). Nereye? Sınıfa (dolaylı tümleç). Getirdi (yüklem).'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde yüklem edilgen çatılıdır?',
        ['Mektuplar dün postaya verildi.', 'Çocuk aynada kendini süsledi.', 'Ali kardeşini güldürdü.', 'Kuşlar ağaçlara kondu.'],
        '“Verildi” fiilinin öznesi belli değildir (gizli özne değil, sözde özne “mektuplar”); bu nedenle edilgendir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde yazım yanlışı vardır?',
        ['Bu konuyu herkez çok iyi biliyor.', 'Hiçbir şey söylemeden odadan çıktı.', 'Yarın akşam size de uğrarız.', 'Türkiye’nin başkenti Ankara’dır.'],
        '“Herkes” sözcüğü “herkez” biçiminde yanlış yazılmıştır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde virgül yanlış kullanılmıştır?',
        ['Kardeşim bugün okula gitmedi çünkü, hastaydı.', 'Elma, armut ve ayva aldık.', 'Evet, yarın size geliyorum.', 'Ahmet, buraya gelir misin?'],
        '“Çünkü” bağlacından sonra virgül konmaz. Diğerlerinde virgül eş görevli sözcükler, cevap sözcüğü ve hitap için doğru kullanılmıştır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde kişileştirme yapılmıştır?',
        ['Rüzgâr, pencerenin önünde ıslık çalarak şarkı söylüyordu.', 'Gözleri gökyüzündeki yıldızlar gibi parlıyordu.', 'Bu yolu bin kere yürüdüm, yine de yorulmadım.', 'Duvardaki saat tik tak diye işliyordu.'],
        'Şarkı söylemek insana özgü bir davranıştır; rüzgâra verilmiştir. İkinci seçenekte benzetme, üçüncüde abartma vardır.'
      ),
      q(
        'Yazarın gezip gördüğü yerleri, oralarda yaşadıklarını ve gözlemlerini anlattığı yazı türü aşağıdakilerden hangisidir?',
        ['Gezi yazısı', 'Deneme', 'Fıkra', 'Biyografi'],
        'Gezilip görülen yerlerin anlatıldığı türe gezi yazısı denir.'
      ),
      q(
        'Bu metinde aşağıdakilerden hangisine değinilmemiştir?',
        [
          'Bir arının ortalama kaç yıl yaşadığına',
          'Arıların tozlaşmadaki rolüne',
          'Arı sayısının azalmasının nedenlerine',
          'Arılara yardım etmek için yapılabileceklere',
        ],
        'Metinde arıların ömrüyle ilgili bir bilgi yoktur.',
        'Arılar, bitkilerin tozlaşmasını sağlayarak doğadaki dengenin korunmasına büyük katkı sunar. Meyve ve sebzelerin önemli bir bölümü arıların bu çalışması sayesinde ürün verir. Ne var ki tarım ilaçlarının bilinçsizce kullanılması ve yaşam alanlarının daralması, arı sayısının hızla azalmasına yol açıyor. Uzmanlar, bahçelere çiçekli bitkiler ekmenin bile arılara yardımcı olabileceğini söylüyor.'
      ),
      q(
        'Aşağıdakilerden hangisi yapısına göre birleşik bir cümledir?',
        ['Okula giderken yolda eski bir arkadaşımla karşılaştım.', 'Yarın sabah erkenden yola çıkacağız.', 'Kapıyı açtım, içeri girdim.', 'Çok çalıştı ama sınavı kazanamadı.'],
        '“Giderken” zarf-fiili yan cümlecik oluşturur; cümle birleşiktir. İkinci basit, üçüncü sıralı, dördüncü bağlı cümledir.'
      ),
      q(
        'Buna göre aşağıdakilerden hangisi kesinlikle doğrudur?',
        ['Burak deneme almıştır.', 'Deniz şiir almıştır.', 'Ayşe roman almıştır.', 'Cem deneme almıştır.'],
        'Cem öykü aldı. Ayşe şiir ya da öykü alabilir; öykü alındığı için Ayşe şiir aldı. Deniz deneme almadığına göre roman aldı. Geriye kalan deneme Burak’ındır.',
        'Ayşe, Burak, Cem ve Deniz bir kitap fuarından roman, şiir, öykü ve deneme türlerinde birer kitap alıyor. Her biri farklı türde kitap alıyor.\n• Ayşe şiir ya da öykü kitabı almıştır.\n• Burak roman almamıştır.\n• Cem öykü kitabı almıştır.\n• Deniz deneme kitabı almamıştır.'
      ),
      q(
        'Bu grafiğe göre aşağıdakilerden hangisine ulaşılamaz?',
        [
          'Öğrencilerin çoğu şiir okumayı sevmez.',
          'Macera kitaplarını tercih eden 80 öğrenci vardır.',
          'Polisiye ve şiiri tercih edenlerin toplamı, macerayı tercih edenlerden azdır.',
          'Bilim kurguyu tercih eden 50 öğrenci vardır.',
        ],
        'Anket yalnızca “en çok okunan türü” sorar; şiiri sevip sevmedikleri bilinemez. 200’ün %40’ı 80, %25’i 50’dir; %20 + %15 = %35, %40’tan azdır.',
        'Bir okulda 200 öğrenciye “En çok okuduğun kitap türü hangisi?” diye sorulmuş, her öğrenci bir tür seçmiştir:\nMacera %40 · Bilim kurgu %25 · Polisiye %20 · Şiir %15'
      ),
      q(
        '“Kulak misafiri olmak” deyiminin anlamı aşağıdakilerden hangisidir?',
        ['Başkalarının konuşmasını istemeden duymak', 'Birini dikkatle dinlemek', 'Söylenenlere aldırmamak', 'Bir sırrı başkalarına anlatmak'],
        'Kulak misafiri olmak, başkalarının konuşmasını istemeden işitmektir.'
      ),
      q(
        'Aşağıdakilerin hangisinde betimleme ağır basmaktadır?',
        [
          'Eski evin kapısı yarı açıktı; yosun tutmuş taş duvarlardan sarmaşıklar sarkıyor, pencerelerdeki solgun perdeler rüzgârla hafifçe kıpırdıyordu.',
          'Bazıları teknolojinin insanları yalnızlaştırdığını savunuyor; bense doğru kullanıldığında insanları yakınlaştırdığını düşünüyorum.',
          'Sabah erkenden kalktı, kahvaltısını yaptı ve otobüse yetişmek için koştu.',
          'Fotosentez, bitkilerin ışık enerjisini kullanarak besin üretmesidir.',
        ],
        'İlk seçenekte bir mekân, ayrıntılarıyla göz önünde canlandırılıyor. Diğerleri sırasıyla tartışma, öyküleme ve açıklamadır.'
      ),
      q(
        'Bu metne en uygun başlık aşağıdakilerden hangisidir?',
        ['Küçük Alışkanlıklarla Suyu Korumak', 'Dünyanın En Büyük Okyanusları', 'Nüfus Artışının Nedenleri', 'Bulaşık Makinelerinin Tarihi'],
        'Metin, suyun sınırlı olduğunu söyleyip gündelik küçük alışkanlıklarla su tasarrufu yapılabileceğini anlatıyor.',
        'Dünyadaki suyun yalnızca küçük bir bölümü içilebilir durumdadır. Nüfus arttıkça bu sınırlı kaynağa olan ihtiyaç da artıyor. Dişlerimizi fırçalarken musluğu kapatmak, bulaşık makinesini tam dolmadan çalıştırmamak gibi küçük alışkanlıklar, her yıl binlerce litre suyun boşa gitmesini önleyebilir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde zıt anlamlı sözcükler bir arada kullanılmıştır?',
        ['Hayatın inişlerine ve çıkışlarına alışmak gerekir.', 'Yüce dağların doruklarında hâlâ kar vardı.', 'Kırmızı elmaları sepete özenle yerleştirdi.', 'Okulda kendime yeni bir arkadaş edindim.'],
        '“İniş” ve “çıkış” zıt anlamlıdır.'
      ),
      q(
        '“Gülerek içeri giren çocuk herkesi selamladı.” cümlesindeki fiilimsiler sırasıyla hangi türdendir?',
        ['Zarf-fiil, sıfat-fiil', 'Sıfat-fiil, isim-fiil', 'İsim-fiil, zarf-fiil', 'Zarf-fiil, isim-fiil'],
        '“Gülerek” fiili durum yönünden niteler (zarf-fiil), “giren” ise “çocuk” ismini niteler (sıfat-fiil).'
      ),
      q(
        'Bu metindeki numaralanmış cümlelerden hangisi düşüncenin akışını bozmaktadır?',
        ROMAN,
        'Metin uykunun öğrenmeye etkisini anlatıyor; IV. cümle kahvaltıdan söz ederek konunun dışına çıkıyor.',
        '(I) Düzenli uyku, öğrencilerin derslerdeki başarısını doğrudan etkiler. (II) Yeterince uyuyan çocuklar derste dikkatlerini daha uzun süre toplayabilir. (III) Uyku sırasında beyin, gün içinde öğrenilenleri düzenleyip kalıcı hâle getirir. (IV) Kahvaltıda yumurta, peynir ve zeytin yemek ülkemizde çok yaygındır.',
        3
      ),
    ],

    inkilap: [
      q(
        'Bu maddenin Osmanlı Devleti açısından en önemli sonucu aşağıdakilerden hangisidir?',
        [
          'İtilaf Devletlerine Anadolu’nun her yerini işgal etme imkânı vermesi',
          'Osmanlı ordusunu güçlendirmesi',
          'Boğazların Türklerin denetiminde kalmasını sağlaması',
          'Lozan Antlaşması’nın imzalanmasına yol açması',
        ],
        'Belirsiz “güvenlik” ifadesi, İtilaf Devletlerinin istedikleri yeri işgal etmesine bahane olmuştur.',
        'Mondros Ateşkes Antlaşması’nın 7. maddesi: “İtilaf Devletleri, güvenliklerini tehdit edecek bir durum ortaya çıkarsa herhangi bir stratejik noktayı işgal edebilecektir.”'
      ),
      q(
        'Amasya Genelgesi’ndeki “Milletin bağımsızlığını yine milletin azim ve kararı kurtaracaktır.” ifadesi aşağıdakilerden hangisini gösterir?',
        [
          'Kurtuluşun millî iradeye ve millî egemenliğe dayanacağını',
          'Saltanatın kaldırıldığını',
          'Manda ve himayenin kabul edildiğini',
          'Halifeliğin güçlendirileceğini',
        ],
        'Bu ifade, kurtuluşun İstanbul hükûmetinden değil milletin kendisinden beklendiğini; millî egemenlik anlayışını gösterir.'
      ),
      q(
        'Sivas Kongresi’nde alınan kararlardan biri aşağıdakilerden hangisidir?',
        [
          'Bütün millî cemiyetler Anadolu ve Rumeli Müdafaa-i Hukuk Cemiyeti adı altında birleştirildi.',
          'Saltanat kaldırıldı.',
          'Cumhuriyet ilan edildi.',
          'Misak-ı Millî kararları kabul edildi.',
        ],
        'Sivas Kongresi’nde cemiyetler tek çatı altında toplandı. Misak-ı Millî, Son Osmanlı Mebusan Meclisinde kabul edildi.'
      ),
      q(
        '23 Nisan 1920’de Türkiye Büyük Millet Meclisinin açılmasının en önemli sonucu aşağıdakilerden hangisidir?',
        [
          'Millî egemenliğe dayalı yeni bir yönetimin kurulması',
          'Osmanlı Devleti’nin resmen sona ermesi',
          'Kurtuluş Savaşı’nın kazanılması',
          'Lozan Barış Antlaşması’nın imzalanması',
        ],
        'TBMM, milletin seçtiği temsilcilerle kurulan ve millî egemenliğe dayanan bir meclistir.'
      ),
      q(
        'Bu antlaşma ile ilgili aşağıdakilerden hangisi söylenebilir?',
        [
          'Fransa, TBMM’yi tanıyan ilk İtilaf devleti olmuştur.',
          'Sovyet Rusya ile doğu sınırımız belirlenmiştir.',
          'Kapitülasyonlar tamamen kaldırılmıştır.',
          'Musul sorunu çözülmüştür.',
        ],
        'Ankara Antlaşması (1921) ile Fransa, TBMM’yi resmen tanıyan ilk İtilaf devleti oldu.',
        'Sakarya Meydan Muharebesi’nin kazanılmasından sonra, 20 Ekim 1921’de Fransa ile Ankara Antlaşması imzalanmış ve Fransızlar güney cephesinden çekilmiştir.'
      ),
      q(
        'İtilaf Devletlerinin Lozan Barış Konferansı’na hem TBMM hükûmetini hem de İstanbul hükûmetini çağırması üzerine TBMM aşağıdakilerden hangisini yapmıştır?',
        ['Saltanatı kaldırmıştır.', 'Cumhuriyeti ilan etmiştir.', 'Halifeliği kaldırmıştır.', 'Tevhid-i Tedrisat Kanunu’nu çıkarmıştır.'],
        'İkili temsili önlemek için TBMM 1 Kasım 1922’de saltanatı kaldırdı.'
      ),
      q(
        'Cumhuriyetin ilanı (29 Ekim 1923) ile aşağıdaki sorunlardan hangisi çözülmüştür?',
        ['Devlet başkanlığı ve rejimin adının belirlenmesi sorunu', 'Hilafet sorunu', 'Musul sorunu', 'Boğazlar sorunu'],
        'Cumhuriyetin ilanıyla devletin rejimi belirlendi ve devlet başkanlığı sorunu çözüldü.'
      ),
      q(
        '1928’de Latin harflerine dayalı yeni Türk alfabesinin kabul edilmesinin temel amacı aşağıdakilerden hangisidir?',
        [
          'Okuma yazma oranını artırmak ve eğitimi yaygınlaştırmak',
          'Dış borçları ödemek',
          'Çok partili hayata geçmek',
          'Kapitülasyonları kaldırmak',
        ],
        'Yeni harfler Türkçenin seslerine daha uygundu; okuma yazma öğrenmeyi kolaylaştırdı.'
      ),
      q(
        '1926’da çıkarılan Kabotaj Kanunu ile Türk karasularında yolcu ve yük taşıma hakkı yalnızca Türk gemilerine verilmiştir.\nBu düzenleme Atatürk ilkelerinden en çok hangisiyle ilişkilidir?',
        ['Millîyetçilik', 'Laiklik', 'Halkçılık', 'Cumhuriyetçilik'],
        'Ekonomide tam bağımsızlığı amaçlayan bu kanun, millî çıkarları önceleyen millîyetçilik ilkesiyle ilişkilidir.'
      ),
      q(
        '1936’da imzalanan Montrö Boğazlar Sözleşmesi ile ilgili aşağıdakilerden hangisi doğrudur?',
        [
          'Boğazların yönetimi tamamen Türkiye’ye bırakılmıştır.',
          'Hatay, Türkiye’ye katılmıştır.',
          'Musul, Irak’a bırakılmıştır.',
          'Türkiye, Milletler Cemiyeti’ne üye olmuştur.',
        ],
        'Montrö ile Boğazlar Komisyonu kaldırıldı, Boğazlar üzerinde tam egemenlik sağlandı. Hatay 1939’da katıldı; Milletler Cemiyeti üyeliği 1932’dir.'
      ),
    ],

    din: [
      q(
        'Allah’ın evrendeki her şeyi bir ölçü, düzen ve plan içinde yaratması aşağıdaki kavramlardan hangisiyle ifade edilir?',
        ['Kader', 'Kaza', 'Tevekkül', 'Ecel'],
        'Kader; Allah’ın her şeyi bir ölçü ve plan dâhilinde takdir etmesidir.'
      ),
      q(
        'Allah’ın, zamanı gelince takdir ettiği şeyleri gerçekleştirmesine ne ad verilir?',
        ['Kaza', 'Kader', 'Tevekkül', 'İhlas'],
        'Kaza, kaderde belirlenenlerin zamanı gelince gerçekleşmesidir.'
      ),
      q(
        'Bir işi yapmak için gerekli bütün çabayı gösterdikten sonra sonucu Allah’a bırakmaya ne ad verilir?',
        ['Tevekkül', 'Kader', 'Sabır', 'İhlas'],
        'Tevekkül, tedbiri alıp sonucu Allah’a bırakmaktır; tembellik değildir.'
      ),
      q(
        'Güneşin her gün doğudan doğması ve suyun deniz seviyesinde 100 °C’de kaynaması aşağıdaki yasalardan hangisine örnektir?',
        ['Fiziksel yasalar', 'Toplumsal yasalar', 'Ahlaki yasalar', 'Biyolojik yasalar'],
        'Maddenin ve doğanın işleyişiyle ilgili düzenlilikler fiziksel yasalardır.'
      ),
      q(
        'Aşağıdakilerden hangisine zekât verilemez?',
        ['Kişinin kendi anne ve babasına', 'Borcunu ödeyemeyen borçluya', 'Yolda kalmış yolcuya', 'Fakir ve muhtaç kişiye'],
        'Zekât; anne, baba, dede, nine gibi usule ve çocuk, torun gibi füruya verilmez. Onların bakımı zaten kişinin sorumluluğundadır.'
      ),
      q(
        'Okul, çeşme, kütüphane yaptırmak gibi, kişi öldükten sonra da sevabı devam eden iyiliklere ne ad verilir?',
        ['Sadaka-i cariye', 'Fitre', 'Kurban', 'Zekât'],
        'Sevabı kesintisiz süren hayırlara sadaka-i cariye denir.'
      ),
      q(
        'Ramazan Bayramı’ndan önce, durumu iyi olan Müslümanların ihtiyaç sahiplerine verdiği sadakaya ne ad verilir?',
        ['Fitre', 'Zekât', 'Sadaka-i cariye', 'Kurban'],
        'Fitre (fıtır sadakası) Ramazan ayında, bayramdan önce verilir.'
      ),
      q(
        'Hz. Muhammed’in (s.a.v.) “Kolaylaştırınız, zorlaştırmayınız; müjdeleyiniz, nefret ettirmeyiniz.” sözü onun hangi özelliğini öne çıkarır?',
        ['Hoşgörülü ve kolaylaştırıcı oluşunu', 'Ticaretle uğraşmasını', 'Savaşlardaki cesaretini', 'Çok yolculuk yapmasını'],
        'Hadis, insanlara kolaylık göstermeyi ve onları dinden soğutmamayı öğütler.'
      ),
      q(
        'Aşağıdakilerden hangisi Kur’an-ı Kerim’in ana konuları arasında yer almaz?',
        ['Ayrıntılı bilimsel formüller ve deney yöntemleri', 'İnanç esasları', 'İbadetler', 'Ahlak ilkeleri'],
        'Kur’an bir inanç, ibadet ve ahlak kitabıdır; bilimsel formül kitabı değildir.'
      ),
      q(
        '“…İnsanlara güzel söz söyleyin…” (Bakara suresi, 83. ayet) ayetinde aşağıdakilerden hangisinin önemi vurgulanmaktadır?',
        ['Güzel ve nazik konuşmanın', 'Oruç ibadetinin', 'Hacca gitmenin şartlarının', 'Zekâtın miktarının'],
        'Ayet, insanlarla iletişimde güzel ve nazik dil kullanmayı öğütler.'
      ),
    ],

    ingilizce: [
      // Her soru bir üniteden (2018 programı, LGS 2027): Friendship → Natural Forces.
      q(
        'Which of the following is NOT true according to the messages?',
        [
          'Kerem will bring a cake to the party.',
          'Arda can’t come because of a family visit.',
          'Eylül accepts the invitation.',
          'The party is on Saturday afternoon.',
        ],
        'Kek getireceğini söyleyen Eylül’dür; Kerem ise partiye gelemeyeceği için özür diliyor. Diğer bilgiler mesajlarda var.',
        'Selin: Hi everyone! I’m having a surprise party for Ece on Saturday at 3 p.m. Can you come?\nArda: I’d love to, but my cousins are visiting us that day. Sorry!\nKerem: Unfortunately, I can’t. I’m sorry, I have a swimming competition.\nEylül: Count me in! I’ll bring a chocolate cake.'
      ),
      q(
        'According to the table, which of the following is CORRECT?',
        [
          'Doruk hangs out with friends more often than Nehir.',
          'Nehir never reads books.',
          'Both of them always play video games.',
          'Doruk reads books more often than Nehir.',
        ],
        'Doruk arkadaşlarıyla “usually”, Nehir “rarely” takılıyor; usually daha sık demektir. Kitap okumada Nehir “always”, Doruk “sometimes”.',
        'Free time activities\nDoruk: reading books (sometimes) - hanging out with friends (usually) - video games (often)\nNehir: reading books (always) - hanging out with friends (rarely) - video games (never)'
      ),
      q(
        'Which step is missing in the recipe?',
        [
          'Then, pour the mixture into a hot pan.',
          'Finally, eat it with a fork.',
          'First, buy some apples.',
          'Next, put it in the freezer for two hours.',
        ],
        'Malzemeler karıştırıldıktan sonra omlet tavada pişirilir; eksik adım karışımı sıcak tavaya dökmektir.',
        'How to make an omelette\nFirst, break two eggs into a bowl.\nAdd some salt and mix them well.\n________\nCook it for two minutes and serve.'
      ),
      q(
        'Choose the correct option to complete the phone conversation.',
        [
          'Can I take a message?',
          'Can you speak up, please?',
          'Who is calling, please?',
          'You have the wrong number.',
        ],
        'Ayaz’ın “Yes, please. Tell him...” cevabı, karşı tarafın mesaj almayı teklif ettiğini gösterir.',
        'Ayaz: Hello, this is Ayaz. Can I speak to Mert, please?\nMert’s mum: Hi Ayaz. I’m afraid he’s at the library. ________\nAyaz: Yes, please. Tell him to bring my maths book tomorrow.'
      ),
      q(
        'According to the chart, which of the following is TRUE?',
        [
          'More students use the internet for homework than for shopping.',
          'Social media is the least popular activity.',
          'Online games and homework have the same number of students.',
          'Most students use the internet for shopping.',
        ],
        'Ödev 12, alışveriş 3 öğrenci; ödev daha fazla. En çok tercih edilen sosyal medya, en az tercih edilen alışveriş.',
        'What do 8/B students mostly use the internet for? (40 students)\nSocial media: 15\nHomework: 12\nOnline games: 10\nShopping: 3'
      ),
      q(
        'Which activity would Pelin probably choose?',
        ['Canoeing', 'Paragliding', 'Rock climbing', 'Skydiving'],
        'Pelin yükseklikten korkuyor ve suyu seviyor; seçeneklerdeki tek su sporu kanodur.',
        'Pelin: I’m terrified of heights, so I’d never try air sports. But I adore being in the water. It’s more relaxing for me than anything else.'
      ),
      q(
        'Which question is NOT answered in the brochure?',
        [
          'How much is the hotel per night?',
          'When can we visit the museum?',
          'What can we do in the evening?',
          'What is the town famous for?',
        ],
        'Broşürde müzenin günleri, akşam etkinliği ve kasabanın neyle ünlü olduğu var; otel fiyatı verilmemiş.',
        'Welcome to Şirince!\nThis lovely village is famous for its stone houses and fresh fruit juices.\nThe Village Museum is open from Tuesday to Sunday.\nIn the evening, you can listen to live folk music in the main square.'
      ),
      q(
        'According to the chore chart, which sentence is CORRECT?',
        [
          'Bora doesn’t have to cook on Wednesday.',
          'Leyla has to vacuum on Monday.',
          'Bora has to do the laundry on Monday.',
          'Leyla doesn’t have to do anything on Wednesday.',
        ],
        'Çarşamba günü yemek Leyla’nın görevi; Bora’nın yemek yapmasına gerek yok. Pazartesi Bora süpürüyor, Leyla çamaşır yıkıyor.',
        'Chore chart\nMonday: Bora - vacuum the carpet / Leyla - do the laundry\nWednesday: Bora - water the plants / Leyla - cook dinner'
      ),
      q(
        'What is the main idea of the text?',
        [
          'A Turkish scientist made an important discovery that helps medicine.',
          'Scientists should win prizes every year.',
          'DNA is very easy to understand.',
          'Many people want to study chemistry.',
        ],
        'Metin, Aziz Sancar’ın tıbba katkı sağlayan DNA onarımı keşfini ve aldığı ödülü anlatıyor.',
        'Aziz Sancar was born in Mardin in 1946. He studied medicine and later worked on how cells repair damaged DNA. His discovery helps doctors develop better cancer treatments. In 2015, he was awarded the Nobel Prize in Chemistry.'
      ),
      q(
        'Which of the following is NOT a piece of advice in the leaflet?',
        [
          'Use the lift to leave the building quickly.',
          'Stay away from windows.',
          'Take cover under a strong table.',
          'Prepare an emergency bag.',
        ],
        'Broşürde asansör kullanılmaması gerektiği yazıyor; diğerleri verilen tavsiyelerdir.',
        'EARTHQUAKE SAFETY\nBefore: Prepare an emergency bag with water, a torch and a whistle.\nDuring: Drop, cover and hold on under a strong table. Stay away from windows.\nAfter: Don’t use the lift. Go to an open area.'
      ),
    ],

    matematik: [
      q(
        'Uzunlukları 84 cm ve 126 cm olan iki tahta, hiç artmayacak şekilde eşit uzunlukta ve olabildiğince uzun parçalara ayrılıyor.\nBuna göre toplam kaç parça elde edilir?',
        ['5', '6', '7', '10'],
        'EBOB(84, 126) = 42. 84 ÷ 42 = 2, 126 ÷ 42 = 3; toplam 5 parça.'
      ),
      q(
        'Bir duraktan A otobüsü 12 dakikada bir, B otobüsü 18 dakikada bir kalkıyor. İki otobüs saat 08.00’de birlikte kalktı.\nİki otobüs bir sonraki sefer saat kaçta birlikte kalkar?',
        ['08.36', '08.30', '08.24', '09.00'],
        'EKOK(12, 18) = 36; 36 dakika sonra, yani 08.36’da.'
      ),
      q('2⁵ · 4³ ÷ 8² işleminin sonucu kaçtır?', ['32', '16', '64', '8'], '2⁵ · 2⁶ ÷ 2⁶ = 2⁵ = 32.'),
      q(
        '0,00045 sayısının bilimsel gösterimi aşağıdakilerden hangisidir?',
        ['4,5 · 10⁻⁴', '4,5 · 10⁻⁵', '4,5 · 10⁻³', '4,5 · 10³'],
        'Virgül 4 basamak sağa kaydırılırsa 4,5 elde edilir: 4,5 · 10⁻⁴.'
      ),
      q('√48 + √27 − √12 işleminin sonucu kaçtır?', ['5√3', '3√3', '7√3', '9√3'], '4√3 + 3√3 − 2√3 = 5√3.'),
      q(
        '√70 sayısı hangi iki ardışık doğal sayı arasındadır?',
        ['8 ile 9', '7 ile 8', '9 ile 10', '6 ile 7'],
        '8² = 64 < 70 < 81 = 9².'
      ),
      q('(x + 3)² − (x − 3)² ifadesinin en sade hâli aşağıdakilerden hangisidir?', ['12x', '6x', '18', '2x² + 18'], '(x² + 6x + 9) − (x² − 6x + 9) = 12x.'),
      q('x² − 49 ifadesinin çarpanlarından biri aşağıdakilerden hangisidir?', ['x + 7', 'x − 49', 'x + 49', 'x − 14'], 'İki kare farkı: x² − 49 = (x − 7)(x + 7).'),
      q('3(x − 2) + 5 = 2x + 7 denklemini sağlayan x değeri kaçtır?', ['8', '6', '4', '2'], '3x − 6 + 5 = 2x + 7 → 3x − 1 = 2x + 7 → x = 8.'),
      q('Koordinat düzleminde A(1, 2) ve B(4, 11) noktalarından geçen doğrunun eğimi kaçtır?', ['3', '1/3', '−3', '9'], 'Eğim = (11 − 2) ÷ (4 − 1) = 9 ÷ 3 = 3.'),
      q(
        'y = 2x − 4 doğrusunun x eksenini kestiği nokta aşağıdakilerden hangisidir?',
        ['(2, 0)', '(0, −4)', '(−2, 0)', '(4, 0)'],
        'x eksenini kestiği noktada y = 0: 2x − 4 = 0 → x = 2.'
      ),
      q('2x − 5 < 7 eşitsizliğini sağlayan en büyük tam sayı kaçtır?', ['5', '6', '4', '7'], '2x < 12 → x < 6; en büyük tam sayı 5.'),
      q(
        'Bir torbada 4 kırmızı, 6 mavi ve 5 yeşil top vardır. Torbadan rastgele bir top çekiliyor.\nÇekilen topun mavi olma olasılığı kaçtır?',
        ['2/5', '1/3', '3/5', '1/6'],
        'Toplam 15 top, 6’sı mavi: 6/15 = 2/5.'
      ),
      q(
        'Bir öğrencinin beş sınavdan aldığı notlar 70, 85, 90, 75 ve 80’dir.\nBu notların aritmetik ortalaması kaçtır?',
        ['80', '85', '75', '82'],
        'Toplam 400; 400 ÷ 5 = 80.'
      ),
      q(
        '13 m uzunluğundaki bir merdiven dik bir duvara dayanmıştır. Merdivenin alt ucu duvardan 5 m uzaktadır.\nMerdivenin üst ucu yerden kaç metre yüksektedir?',
        ['12', '8', '10', '11'],
        'Pisagor: 13² = 5² + h² → 169 = 25 + h² → h = 12.'
      ),
      q(
        'Kenar uzunlukları 4 cm, 9 cm ve x cm olan bir üçgende x’in alabileceği kaç farklı tam sayı değeri vardır?',
        ['7', '6', '8', '9'],
        'Üçgen eşitsizliği: 9 − 4 < x < 9 + 4 → 5 < x < 13 → x = 6, 7, …, 12; 7 değer.'
      ),
      q(
        'Benzer iki üçgenin benzerlik oranı 2/3’tür. Küçük üçgenin çevresi 24 cm olduğuna göre büyük üçgenin çevresi kaç cm’dir?',
        ['36', '16', '48', '32'],
        'Çevreler de aynı oranda: 24 · 3/2 = 36.'
      ),
      q(
        'A(3, −2) noktasının x eksenine göre yansıması aşağıdakilerden hangisidir?',
        ['(3, 2)', '(−3, −2)', '(−3, 2)', '(2, 3)'],
        'x eksenine göre yansımada apsis aynı kalır, ordinat işaret değiştirir.'
      ),
      q('Taban yarıçapı 5 cm, yüksekliği 10 cm olan dik dairesel silindirin hacmi kaç cm³’tür? (π = 3 alınız.)', ['750', '150', '300', '1500'], 'V = π · r² · h = 3 · 25 · 10 = 750.'),
      q(
        'Taban ayrıtı 4 cm, yüksekliği 10 cm olan kare dik prizmanın yüzey alanı kaç cm²’dir?',
        ['192', '160', '176', '200'],
        'İki taban: 2 · 16 = 32. Dört yan yüz: 4 · (4 · 10) = 160. Toplam 192.'
      ),
    ],

    fen: [
      q(
        'Dünya’da mevsimlerin oluşmasının temel nedeni aşağıdakilerden hangisidir?',
        [
          'Dünya’nın dönme ekseninin eğik olması ve Güneş etrafında dolanması',
          'Dünya’nın Güneş’e olan uzaklığının yıl içinde çok değişmesi',
          'Ay’ın Dünya etrafında dolanması',
          'Dünya’nın kendi ekseni etrafında dönmesi',
        ],
        'Eksen eğikliği ve dolanma, güneş ışınlarının geliş açısını ve gündüz süresini değiştirir.'
      ),
      q(
        '21 Haziran tarihinde Kuzey Yarım Küre için aşağıdakilerden hangisi doğrudur?',
        ['En uzun gündüz yaşanır.', 'Gece ve gündüz süreleri eşittir.', 'En kısa gündüz yaşanır.', 'Kış mevsimi başlar.'],
        '21 Haziran’da güneş ışınları Yengeç Dönencesi’ne dik gelir; Kuzey Yarım Küre’de en uzun gündüz yaşanır.'
      ),
      q(
        'Aşağıdakilerden hangisi iklimle ilgilidir?',
        [
          'Antalya’da yazlar sıcak ve kurak, kışlar ılık ve yağışlı geçer.',
          'Yarın İstanbul’da sağanak yağış bekleniyor.',
          'Bugün Ankara’da hava sıcaklığı 5 °C.',
          'Bu akşam rüzgâr kuzeyden esecek.',
        ],
        'İklim, uzun yıllar boyunca görülen ortalama hava koşullarıdır; diğerleri kısa süreli hava durumudur.'
      ),
      q('Aşağıdakilerden hangisi bir nükleotidin yapısında bulunmaz?', ['Amino asit', 'Fosfat', 'Deoksiriboz şekeri', 'Organik baz'], 'Nükleotid; fosfat, şeker ve organik bazdan oluşur. Amino asit proteinlerin yapı birimidir.'),
      q(
        'Çift zincirli bir DNA molekülünde 120 adenin ve 80 sitozin nükleotidi bulunmaktadır.\nBu DNA molekülündeki toplam nükleotid sayısı kaçtır?',
        ['400', '200', '320', '240'],
        'A = T = 120, C = G = 80. Toplam 120 + 120 + 80 + 80 = 400.'
      ),
      q(
        'Bezelyelerde sarı tohum rengi (S), yeşil tohum rengine (s) baskındır.\nSs × ss çaprazlamasından oluşacak bir bezelyenin yeşil tohumlu olma olasılığı kaçtır?',
        ['1/2', '1/4', '3/4', '0'],
        'Ss × ss → Ss, Ss, ss, ss. Yeşil (ss) olasılığı 2/4 = 1/2.'
      ),
      q(
        'Aşağıdakilerden hangisi modifikasyona örnektir?',
        [
          'Ortanca bitkisinin, toprağın asitliğine göre farklı renkte çiçek açması',
          'Albinizm',
          'Orak hücre anemisi',
          'Down sendromu',
        ],
        'Modifikasyon, çevrenin etkisiyle oluşan ve kalıtsal olmayan değişikliktir. Diğerleri genetik değişikliklerdir.'
      ),
      q(
        'Kutup ayılarının kalın yağ tabakası ve beyaz tüyleri sayesinde soğuk ve karlı ortamda yaşamını sürdürebilmesi aşağıdakilerden hangisine örnektir?',
        ['Adaptasyon', 'Mutasyon', 'Modifikasyon', 'Çaprazlama'],
        'Canlının yaşadığı ortama uyum sağlamasını kolaylaştıran kalıtsal özellikler adaptasyondur.'
      ),
      q(
        'Bir tuğla farklı yüzeyleri üzerine konarak zemine yaptığı basınç inceleniyor. Buna göre aşağıdakilerden hangisi doğrudur?',
        [
          'Yüzey alanı en küçük olan yüzeyi üzerindeyken basınç en büyüktür.',
          'Basınç her durumda aynıdır.',
          'Yüzey alanı büyüdükçe basınç artar.',
          'Tuğlanın ağırlığı konduğu yüzeye göre değişir.',
        ],
        'Katı basıncı = ağırlık ÷ yüzey alanı. Ağırlık sabitken alan küçüldükçe basınç artar.'
      ),
      q(
        'Durgun bir sıvının kabın tabanına yaptığı basınç aşağıdakilerden hangisine bağlıdır?',
        ['Sıvının derinliğine ve yoğunluğuna', 'Kabın şekline ve sıvının miktarına', 'Kabın taban alanına', 'Sıvının rengine'],
        'Sıvı basıncı = yoğunluk · g · derinlik.'
      ),
      q(
        'Pipetle meyve suyu içerken meyve suyunun pipette yükselmesini sağlayan aşağıdakilerden hangisidir?',
        ['Açık hava basıncı', 'Sıvı basıncı', 'Katı basıncı', 'Sürtünme kuvveti'],
        'Pipetin içindeki hava çekilince basınç azalır; açık hava basıncı sıvıyı yukarı iter.'
      ),
      q(
        'Periyodik sistemde aynı grupta bulunan elementler için aşağıdakilerden hangisi doğrudur?',
        ['Kimyasal özellikleri benzerdir.', 'Proton sayıları aynıdır.', 'Hepsi metaldir.', 'Katman sayıları aynıdır.'],
        'Aynı gruptaki elementlerin son katmanlarındaki elektron sayısı aynıdır; kimyasal özellikleri benzerdir.'
      ),
      q('Aşağıdakilerden hangisi kimyasal bir değişimdir?', ['Demirin paslanması', 'Buzun erimesi', 'Kâğıdın yırtılması', 'Şekerin suda çözünmesi'], 'Paslanmada yeni bir madde (demir oksit) oluşur.'),
      q(
        'pH değeri 2 olan bir çözelti için aşağıdakilerden hangisi doğrudur?',
        [
          'Asidiktir; mavi turnusol kâğıdını kırmızıya çevirir.',
          'Baziktir; kırmızı turnusol kâğıdını maviye çevirir.',
          'Nötrdür.',
          'Ele kayganlık hissi verir.',
        ],
        'pH < 7 olan çözeltiler asidiktir.'
      ),
      q(
        'Saf bir madde hâl değiştirirken sıcaklığı için aşağıdakilerden hangisi doğrudur?',
        ['Sabit kalır.', 'Sürekli artar.', 'Sürekli azalır.', 'Önce artar, sonra azalır.'],
        'Hâl değişimi sırasında alınan ya da verilen ısı, tanecikler arasındaki bağlar için kullanılır; sıcaklık sabit kalır.'
      ),
      q(
        'Eşit kütledeki su ve zeytinyağı özdeş ısıtıcılarla eşit süre ısıtıldığında zeytinyağının sıcaklığının daha çok arttığı görülüyor.\nBunun nedeni aşağıdakilerden hangisidir?',
        [
          'Zeytinyağının öz ısısının sudan küçük olması',
          'Zeytinyağının kütlesinin daha büyük olması',
          'Suya daha fazla ısı verilmesi',
          'Suyun öz ısısının zeytinyağından küçük olması',
        ],
        'Aynı ısıyı alan eşit kütleli maddelerden öz ısısı küçük olanın sıcaklığı daha çok artar.'
      ),
      q(
        'Sabit makara için aşağıdakilerden hangisi doğrudur?',
        [
          'Kuvvetin yönünü değiştirir, kuvvetten kazanç sağlamaz.',
          'Kuvvetten kazanç sağlar, yoldan kayıp yoktur.',
          'İşten kazanç sağlar.',
          'Yükü, ağırlığının yarısı kadar kuvvetle kaldırır.',
        ],
        'Sabit makarada kuvvet yüke eşittir; yalnızca kuvvetin yönü değişir.'
      ),
      q(
        'Desteği ortada olan bir kaldıraçta 60 N ağırlığındaki yük destekten 20 cm uzaktadır. Kuvvet destekten 60 cm uzağa uygulanıyor.\nKaldıracı dengede tutmak için uygulanması gereken kuvvet kaç N’dur?',
        ['20', '30', '40', '180'],
        'Yük · yük kolu = kuvvet · kuvvet kolu → 60 · 20 = F · 60 → F = 20 N.'
      ),
      q(
        'Fotosentez sırasında gerçekleşen enerji dönüşümü aşağıdakilerden hangisidir?',
        ['Işık enerjisi → kimyasal enerji', 'Kimyasal enerji → ışık enerjisi', 'Isı enerjisi → elektrik enerjisi', 'Hareket enerjisi → potansiyel enerji'],
        'Bitkiler ışık enerjisini besinlerde kimyasal enerji olarak depolar.'
      ),
      q(
        'Yünlü kumaşa sürtülen plastik bir çubuğun negatif yükle yüklendiği gözleniyor.\nBunun nedeni aşağıdakilerden hangisidir?',
        ['Kumaştan çubuğa elektron geçmesi', 'Çubuktan kumaşa elektron geçmesi', 'Kumaştan çubuğa proton geçmesi', 'Çubuktan kumaşa proton geçmesi'],
        'Sürtünmeyle yalnızca elektronlar yer değiştirir. Elektron alan çubuk negatif yüklenir.'
      ),
    ],
  },
};
