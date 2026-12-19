// OTOMATIK KOPYA: OdivonSchool/src/app/core/exams/odivon-tyt-1.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { OriginalPaper, PaperQuestion } from '../central-exam';

/**
 * Odivon TYT Denemesi 1 — Odivon ekibinin TYT biçiminde yazdığı özgün sorular.
 * Her sorunun İLK şıkkı doğrudur (a verilmediyse); gösterimde karıştırılır.
 */
const q = (stem: string, o: string[], ex: string, text?: string, a?: number): PaperQuestion => ({ q: stem, o, ex, text, a });
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

const RAFLAR =
  'Bir kitapçıda roman, şiir, tarih, bilim ve çocuk kitaplarına ayrılmış beş raf, soldan sağa 1’den 5’e kadar numaralanmış yerlere yan yana dizilecektir.\n• Şiir rafı 1. sıradadır.\n• Çocuk rafı 5. sıradadır.\n• Tarih rafı, bilim rafının hemen solundadır.\n• Roman rafı, şiir rafının hemen sağında değildir.';

export const ODIVON_TYT_1: OriginalPaper = {
  id: 'odivon-1',
  exam: 'tyt',
  title: 'Odivon TYT Denemesi 1',
  tests: {
    turkce: [
      q(
        'Aşağıdaki cümlelerin hangisinde altı çizili sözcük terim anlamıyla kullanılmıştır?',
        [
          'Bu üçgenin iç __açı__ ölçülerini hesaplayınız.',
          'Kapının __kolu__ yine kırılmış.',
          'Akşamın __serin__ havası içimizi ferahlattı.',
          'Bu iş için __sağlam__ bir plan yaptık.',
          'Yaşlı adam __derin__ bir nefes aldı.',
        ],
        '“Açı” burada matematiğe özgü bir kavramı karşılar; terimdir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde “hoş görmek, görmezden gelmek” anlamında bir deyim kullanılmıştır?',
        [
          'Çocuğun küçük yaramazlıklarına göz yumdu.',
          'Sabaha kadar gözünü kırpmadı.',
          'Bu işten elini eteğini çekti.',
          'Sınav sonucunu duyunca dili tutuldu.',
          'Sözünü tutmadığı için arkadaşına gücendi.',
        ],
        '“Göz yummak” hoş görmek, görmezden gelmek anlamındadır.'
      ),
      q(
        '“Ağır” sözcüğü aşağıdakilerin hangisinde “kırıcı, incitici” anlamında kullanılmıştır?',
        [
          'Arkadaşına çok ağır sözler söyledi.',
          'Bu dolap tek başına taşınamayacak kadar ağır.',
          'Hasta ağır bir ameliyat geçirdi.',
          'Yaşlı adam ağır adımlarla yürüyordu.',
          'Ağır bir yemekten sonra uykusu geldi.',
        ],
        'Diğerlerinde sırasıyla “kütlesi büyük”, “tehlikeli”, “yavaş”, “sindirimi zor” anlamları vardır.'
      ),
      q(
        'Aşağıdakilerin hangisinde öznel bir yargı vardır?',
        [
          'Bu romanın son bölümü okuru derinden etkiliyor.',
          'Roman, 2019 yılında yayımlandı.',
          'Kitap, on iki bölümden oluşuyor.',
          'Yazar, eserini İstanbul’da tamamlamış.',
          'Romanın ikinci baskısı geçen ay yapıldı.',
        ],
        '“Derinden etkilemek” kişiden kişiye değişebilen bir değerlendirmedir.'
      ),
      q(
        'Aşağıdakilerin hangisinde gerçekleşmesi bir koşula bağlanmış bir yargı vardır?',
        [
          'Düzenli çalışırsan bu sınavı rahatlıkla geçersin.',
          'Yağmur yağınca yollar kaygan hâle geldi.',
          'Erken kalkmak için alarm kurdu.',
          'O, ağabeyinden daha uzun boylu.',
          'Sesini duyar duymaz kapıya koştu.',
        ],
        '“-sa/-se” koşul ekiyle sınavı geçmek, düzenli çalışma koşuluna bağlanmıştır.'
      ),
      q(
        'Aşağıdakilerin hangisinde bir öneri vardır?',
        [
          'Bu konuyu anlamak için önce temel kavramları tekrar etmelisin.',
          'Dün akşamki maçı herkes izlemiş.',
          'Keşke tatile biraz daha erken çıksaydık.',
          'Bu filmi daha önce izlemiş olabilirim.',
          'Sınav sonuçları yarın açıklanacak.',
        ],
        'İlk cümlede bir yol gösteriliyor. Diğerlerinde bilgi, dilek-pişmanlık, olasılık anlamları vardır.'
      ),
      q(
        'Aşağıdakilerin hangisinde ön yargı vardır?',
        [
          'Bu kitabı okumadım ama sıkıcı olduğundan eminim.',
          'Bu kitabı okudum ve çok beğendim.',
          'Kitabın kapağı mavi renkli.',
          'Kitap, okurlar tarafından ilgiyle karşılandı.',
          'Kitabı bitirmem üç gün sürdü.',
        ],
        'Kitabı tanımadan hakkında kesin yargıya varmak ön yargıdır.'
      ),
      q(
        '“Okumayı sevmeyen biri, …” cümlesi aşağıdakilerden hangisiyle anlamca en uygun biçimde tamamlanır?',
        [
          'kitapların sunduğu farklı dünyalardan habersiz yaşar',
          'her gün kütüphaneye gider',
          'kitapçıların en sadık müşterisidir',
          'elinden kitabı düşürmez',
          'yeni çıkan romanları hemen okur',
        ],
        'Okumayı sevmeyen birinin kitaplarla ilgili zengin bir dünyadan yoksun kalacağı söylenir; diğerleri cümlenin başıyla çelişir.'
      ),
      q(
        '“Söz gümüşse sükût altındır.” sözüyle anlamca en yakın cümle aşağıdakilerden hangisidir?',
        [
          'Gereksiz konuşmak yerine susmak çoğu zaman daha değerlidir.',
          'Para, sözden daha değerlidir.',
          'İnsan çok konuşarak saygı kazanır.',
          'Altın, gümüşten daha pahalı bir madendir.',
          'Konuşmak insanı rahatlatır.',
        ],
        'Atasözü, yerinde susmanın konuşmaktan daha değerli olduğunu anlatır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde ünsüz yumuşaması vardır?',
        [
          'Kitabı masanın üzerine bıraktı.',
          'Kardeşimin burnu kanadı.',
          'Sınıfta herkes sustu.',
          'Annem kapıda beni bekliyor.',
          'Bu şarkıyı hiç duymamıştım.',
        ],
        '“Kitap + ı → kitabı”: p, b’ye dönüşmüştür. “Burnu” ünlü düşmesi, “sınıfta” ünsüz benzeşmesi, “bekliyor” ünlü daralmasıdır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde altı çizili sözcük zarftır?',
        [
          'Çocuk __hızlı__ koşuyordu.',
          '__Hızlı__ tren istasyona girdi.',
          '__Bu__ kitabı okudun mu?',
          '__Onlar__ yarın gelecek.',
          'Ali __ile__ Ayşe birlikte geldi.',
        ],
        '“Hızlı” ilk cümlede fiili niteler (zarf); ikincide ismi niteler (sıfat). “Bu” sıfat, “onlar” zamir, “ile” bağlaçtır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde yapım eki almış bir sözcük yoktur?',
        [
          'Annem dün eve geldi.',
          'Gözlüğünü masada unuttu.',
          'Yolcular otobüse bindi.',
          'Sevgi, insanı güzelleştirir.',
          'Kalemliğini çantasına koydu.',
        ],
        'Göz-lük, yol-cu, sev-gi / güzel-leş-tir, kalem-lik yapım eki almıştır. İlk cümlede yalnızca çekim ekleri vardır.'
      ),
      q(
        'Aşağıdakilerden hangisi isim cümlesidir?',
        [
          'En sevdiğim mevsim sonbahardır.',
          'Sonbaharda yapraklar dökülür.',
          'Yarın sinemaya gideceğiz.',
          'Kitabı okuyup bitirdim.',
          'Kapıyı yavaşça kapattı.',
        ],
        'Yüklemi isim soylu sözcük (sonbahar-dır) olan cümle isim cümlesidir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde dolaylı tümleç yoktur?',
        [
          'Akşam yemeğinden sonra kitap okudum.',
          'Ödevini öğretmene teslim etti.',
          'Babam dün İzmir’den döndü.',
          'Kuşlar ağaçta ötüyordu.',
          'Kardeşim bugün okulda kaldı.',
        ],
        '“Akşam yemeğinden sonra” zarf tümleci, “kitap” belirtisiz nesnedir. Diğerlerinde öğretmene, İzmir’den, ağaçta, okulda dolaylı tümleçtir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde gereksiz sözcük kullanımından kaynaklanan bir anlatım bozukluğu vardır?',
        [
          'Toplantıya yaklaşık on beş kişi kadar katıldı.',
          'Toplantıya yaklaşık on beş kişi katıldı.',
          'Sınavdan önce bütün konuları tekrar etti.',
          'Bu kitabı herkese gönül rahatlığıyla öneririm.',
          'Kapıyı kapatıp odadan çıktı.',
        ],
        '“Yaklaşık” ve “kadar” aynı anlamı taşır; biri gereksizdir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde tümleç eksikliğinden kaynaklanan bir anlatım bozukluğu vardır?',
        [
          'Bu konuda sizi ne destekliyorum ne de katılıyorum.',
          'Bu konuda size katılıyor ve sizi destekliyorum.',
          'Kardeşim hem resim yapmayı hem de şarkı söylemeyi sever.',
          'Yarınki geziye sınıfın tamamı katılacak.',
          'Yağmur durunca bahçeye çıktık.',
        ],
        '“Sizi destekliyorum” doğrudur ama “katılmak” fiili “size” tümlecini ister; bu tümleç eksiktir.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde yazım yanlışı vardır?',
        [
          'Bu sorunu hiç bir şekilde çözemedik.',
          'Herhâlde yarın gelirler.',
          'Birçok kişi bu kararı destekledi.',
          'Pek çok öğrenci geziye katıldı.',
          'Her şey yolunda gidiyor.',
        ],
        '“Hiçbir” bitişik yazılır.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde büyük harflerin kullanımıyla ilgili bir yanlışlık vardır?',
        [
          'Her Pazartesi kütüphaneye gidiyoruz.',
          '29 Ekim 1923’te Cumhuriyet ilan edildi.',
          'Ablam Ankara Üniversitesinde okuyor.',
          'Van Gölü, Türkiye’nin en büyük gölüdür.',
          'Nasreddin Hoca fıkralarını çok severim.',
        ],
        'Belirli bir tarih bildirmeyen gün adları küçük harfle yazılır: “her pazartesi”.'
      ),
      q(
        'Aşağıdaki cümlelerin hangisinde iki nokta (:) yanlış kullanılmıştır?',
        [
          'Annem: çarşıdan elma ve armut aldı.',
          'Pazardan şunları aldık: elma, armut, ayva.',
          'Öğretmen şöyle dedi: “Yarın sınav var.”',
          'Bu işin tek çaresi var: sabırlı olmak.',
          'Kadın ağlıyordu: Çocuğu kaybolmuştu.',
        ],
        'İlk cümlede ardından bir açıklama, örnek ya da aktarılan söz gelmediği için iki nokta yersizdir.'
      ),
      q(
        'Bu parçada asıl anlatılmak istenen aşağıdakilerden hangisidir?',
        [
          'Başarısızlıklar, doğru sonuca ulaşma sürecinin öğretici bir parçasıdır.',
          'Bilimsel buluşlar tesadüflerin ürünüdür.',
          'Başarısız olan kişi yeniden denememelidir.',
          'Bilim insanları yalnızca başarılarıyla anılır.',
          'Yanılmamak için hiç deneme yapılmamalıdır.',
        ],
        'Parça, yanılgıların insanı doğruya yaklaştırdığını söyleyip onlardan ders çıkarmayı öğütlüyor.',
        'Başarısızlık çoğu zaman bir son gibi görülür. Oysa bilim tarihinin en önemli buluşlarının pek çoğu, sayısız denemenin ardından gelmiştir. Her başarısız deneme, araştırmacıya neyin işe yaramadığını gösterir ve onu doğru yola biraz daha yaklaştırır. Bu nedenle yanılgılardan korkmak yerine onlardan ders çıkarmayı öğrenmeliyiz.'
      ),
      q(
        'Bu parçadan aşağıdakilerin hangisi çıkarılamaz?',
        [
          'Dijital kaynaklar kütüphanelerin kapanmasına neden olmuştur.',
          'Kütüphanelerin işlevi zamanla genişlemiştir.',
          'Bazı kütüphaneler çocuklara yönelik etkinlikler düzenlemektedir.',
          'Kütüphaneler dijital hizmetler de sunmaktadır.',
          'Dijitalleşmenin kütüphanelere ilgiyi azaltacağı düşünülmüştür.',
        ],
        'Parçaya göre kütüphaneler dijital hizmetlerle ziyaretçi sayısını artırmıştır; kapanmalarından söz edilmez.',
        'Eskiden kütüphaneler yalnızca sessizce kitap okunan yerlerdi. Bugün ise birçok kütüphane atölyeler, söyleşiler ve çocuk etkinlikleri düzenleyen canlı kültür merkezlerine dönüştü. Dijital kaynakların yaygınlaşması kütüphanelere olan ilgiyi azaltacak diye düşünülürken pek çok kütüphane e-kitap ve çevrim içi veri tabanı hizmetleri sunarak ziyaretçi sayısını artırmayı başardı.'
      ),
      q(
        'Bu parçada boş bırakılan yere düşüncenin akışına göre aşağıdakilerden hangisi getirilmelidir?',
        [
          'Oyun, onların pek çok beceriyi doğal yollarla geliştirmesini sağlar.',
          'Oyuncakların fiyatları her geçen yıl artmaktadır.',
          'Bazı çocuklar oyun oynamayı hiç sevmez.',
          'Ekran başında geçirilen süre sınırlandırılmalıdır.',
          'Çocuklar en çok hafta sonları oyun oynar.',
        ],
        'Boşluktan sonraki “Örneğin…” cümlesi, oyunun geliştirdiği becerilere örnek veriyor.',
        'Çocuklar oyun oynarken yalnızca eğlenmez. ---- Örneğin blok oyunları denge ve mekân algısını, rol yapma oyunları ise empati kurmayı destekler.'
      ),
      q(
        'Bu parçada numaralanmış cümlelerden hangisi düşüncenin akışını bozmaktadır?',
        ROMAN,
        'Parça zeytin ve zeytinyağını anlatıyor; IV. cümle kahveden söz ederek akışı bozuyor.',
        '(I) Zeytin ağacı, Akdeniz ikliminin simgelerinden biridir. (II) Yüzyıllarca yaşayabilen bu ağaç, kurak yazlara son derece dayanıklıdır. (III) Meyvesi hem sofralık olarak tüketilir hem de yağa işlenir. (IV) Kahve, dünyada en çok tüketilen içeceklerden biridir. (V) Zeytinyağı, sağlıklı beslenmenin vazgeçilmez ürünleri arasında gösterilir.',
        3
      ),
      q(
        'Bu parça iki paragrafa ayrılmak istenirse ikinci paragraf hangi cümleyle başlar?',
        ROMAN,
        'I ve II. cümleler peri bacalarını, III. cümleden itibaren yer altı şehirleri anlatılıyor.',
        '(I) Kapadokya, peri bacalarıyla dünyanın en ilgi çekici doğal alanlarından biridir. (II) Bu yapılar, volkanik tüflerin rüzgâr ve yağmurla binlerce yıl aşınması sonucu oluşmuştur. (III) Bölgenin yer altı şehirleri ise insan eliyle oyulmuş geniş yaşam alanlarıdır. (IV) Bu şehirlerde ahırlar, mutfaklar ve havalandırma bacaları bulunur. (V) Bazılarının binlerce kişiyi barındırabildiği düşünülmektedir.',
        2
      ),
      q(
        'Bu parçada aşağıdaki düşünceyi geliştirme yollarından hangisi kullanılmıştır?',
        ['Benzetme', 'Tanık gösterme', 'Sayısal verilerden yararlanma', 'Tanımlama', 'Karşıt görüşü çürütme'],
        'Arı kovanı bir fabrikaya benzetilerek anlatılmıştır.',
        'Arı kovanı, iyi işleyen bir fabrikaya benzer. Fabrikada nasıl her işçinin belirli bir görevi varsa kovanda da her arının yaptığı iş bellidir. İşçi arıların bir bölümü bal toplar, bir bölümü kovanı temizler, bir bölümü de yavrulara bakar.'
      ),
      q(
        'Bu parçada sözü edilen Seda ile ilgili aşağıdakilerden hangisine ulaşılamaz?',
        [
          'En çok çocuklara okuma alışkanlığı kazandırmayı sever.',
          'Gönüllü bir etkinliği yıllardır sürdürmektedir.',
          'Mesleği öğretmenliktir.',
          'Kitapları dinleyicilerin görüşünü alarak seçer.',
          'Okumanın ardından sohbet ortamı oluşturur.',
        ],
        'Parçada çocuklardan söz edilmez; Seda yaşlılara okumaktadır.',
        'Seda, mahallesindeki yaşlılara her hafta kitap okuyor. Bunu yapmaya üniversite yıllarında başladı; şimdi bir öğretmen olarak da fırsat buldukça sürdürüyor. Okuyacağı kitapları dinleyicileriyle birlikte seçiyor, okumanın ardından kitap üzerine sohbet ediyorlar.'
      ),
      q(
        'Bu parçanın konusu aşağıdakilerden hangisidir?',
        [
          'Yetersiz uykunun sağlık ve zihinsel beceriler üzerindeki etkileri',
          'Uykuya dalmayı kolaylaştıran yöntemler',
          'Rüyaların nasıl oluştuğu',
          'Bağışıklık sistemini güçlendiren besinler',
          'Karar verme sürecinin aşamaları',
        ],
        'Parça, uykusuzluğun dikkat, bellek, karar verme ve bağışıklık üzerindeki zararlarını anlatıyor.',
        'Uykusuzluk, yalnızca ertesi gün yorgun hissetmemize yol açmaz. Yapılan araştırmalar, uzun süre yeterince uyumayan kişilerin dikkat, bellek ve karar verme becerilerinde belirgin düşüşler yaşadığını gösteriyor. Üstelik bu kişilerin bağışıklık sistemleri de zayıflıyor ve hastalıklara daha kolay yakalanıyorlar.'
      ),
      q(
        'Bu parçada şairin son kitabıyla ilgili vurgulanan aşağıdakilerden hangisidir?',
        [
          'Yalın bir dille daha etkili bir anlatıma ulaştığı',
          'Doğa betimlemelerine ağırlık verdiği',
          'Okurdan uzaklaştığı',
          'İlk kitabındaki süslü dili sürdürdüğü',
          'Şiirlerinin etkisinin azaldığı',
        ],
        'Son kitapta “az sözle çok şey anlatma” ve sadeliğin okura yakınlaştırdığı vurgulanıyor.',
        'Şairin ilk kitabındaki şiirler doğa betimlemeleriyle doluydu; imgeleri yoğun ama dili zaman zaman fazla süslüydü. Son kitabında ise sözcük seçiminde çok daha tutumlu davranmış, az sözle çok şey anlatmayı başarmış. Bu sadelik, şiirlerin etkisini azaltmak bir yana, okurla arasındaki mesafeyi kısaltmış.'
      ),
      q(
        'Bu parçadan aşağıdaki yargıların hangisi çıkarılabilir?',
        [
          'Şehirlerin özgünlüğü, gündelik yaşam alanlarının korunmasına bağlıdır.',
          'Büyük yapılar bir şehrin kimliğini tek başına belirler.',
          'Yeni binalar şehirlere özgünlük kazandırır.',
          'Eski sokaklar ulaşımı zorlaştırdığı için yıkılmalıdır.',
          'Şehirlerin kimliği zamanla hiç değişmez.',
        ],
        'Parçaya göre şehrin kimliği sokaklarında, çarşılarında saklıdır; bunlar yok olunca şehir sesini kaybeder.',
        'Bir şehrin kimliği yalnızca büyük yapılarında değil; sokaklarında, çarşılarında, insanlarının konuşmasında saklıdır. Eski sokaklar yıkılıp yerine birbirinin aynı binalar yükseldiğinde şehir, kendine özgü sesini yavaş yavaş kaybeder.'
      ),
      q(
        'Bu parçada boş bırakılan yere aşağıdakilerden hangisi getirilmelidir?',
        [
          'Bu yüzden dil öğrenen kişi, hata yapmaktan korkmadan pratik yapmalıdır.',
          'Bu yüzden dil bilgisi kuralları hiç öğrenilmemelidir.',
          'Yabancı şehirlerde yol bulmak her zaman zordur.',
          'Dil öğrenmek yalnızca çocukluk döneminde mümkündür.',
          'Sözlük kullanmak dil öğrenmeyi yavaşlatır.',
        ],
        'Parça, dilin kullanılarak öğrenildiğini söylüyor; boşluk bu düşünceden çıkan sonuçla tamamlanmalı.',
        'Bir dili öğrenmenin en etkili yolu, o dili kullanmaktır. Kurallarını ezberleyen ama hiç konuşmayan biri, yabancı bir şehirde yolunu sorarken bile zorlanır. ----'
      ),
      q(
        'Bu parçada eleştirilen durum aşağıdakilerden hangisidir?',
        [
          'Bazı belgesellerin doğayı tek yönlü ve eksik yansıtması',
          'Belgesellerin çok uzun olması',
          'İzleyicilerin belgesel izlememesi',
          'Doğadaki av-avcı ilişkisinin yok olması',
          'Belgesel çekmenin pahalı olması',
        ],
        'Yalnızca kanlı mücadele sahnelerinin seçilmesi, doğadaki iş birliğini ve dengeyi gölgede bırakıyor.',
        'Bazı belgesellerde doğa, yalnızca av ile avcı arasındaki kanlı bir mücadele olarak gösteriliyor. İzleyicinin ilgisini canlı tutmak için seçilen bu sahneler, doğadaki iş birliğini, dengeyi ve sessiz uyumu gölgede bırakıyor.'
      ),
      q(
        'Bu parçanın yazarı aşağıdaki görüşlerden hangisine katılır?',
        [
          'Teknoloji, bilinçli kullanıldığında öğretimi zenginleştirir.',
          'Teknoloji öğretmenlerin yerini almalıdır.',
          'Derslerde video kullanmak öğrencinin dikkatini dağıtır.',
          'Şemalar, simülasyonlardan her zaman daha etkilidir.',
          'Öğrenciler yalnızca gezilerle öğrenebilir.',
        ],
        'Yazar, teknolojinin iyi bir öğretmenin elinde güçlü bir araç olduğunu, önemli olanın amaca hizmet etmesi olduğunu söylüyor.',
        'Teknoloji öğretmenin yerini alamaz ama iyi bir öğretmenin elinde güçlü bir araca dönüşebilir. Bir simülasyon, tahtaya çizilen şemanın anlatamadığını gösterebilir; bir video, öğrenciyi binlerce kilometre uzaktaki bir yanardağın eteğine götürebilir. Önemli olan, aracın amaca hizmet etmesidir.'
      ),
      q(
        'Bu parçada altı çizili sözle anlatılmak istenen aşağıdakilerden hangisidir?',
        [
          'Merak, öğrenmenin itici gücüdür.',
          'Çocuklar yetişkinlerden daha çok bilgiye sahiptir.',
          'Soru sormak insanları yorar.',
          'Büyüdükçe öğrenecek bir şey kalmaz.',
          'Cevapları bilmek merakı artırır.',
        ],
        'Merak bitince öğrenme de durur; yani öğrenmeyi besleyen merak duygusudur.',
        'Çocukken her şeye “neden” diye sorardık. Büyüdükçe sorularımız azaldı; çünkü cevapları bildiğimizi sandık. Oysa __merakımızı kaybettiğimiz gün, öğrenmeyi de bırakırız.__'
      ),
      q('Buna göre 3. sırada hangi raf vardır?', ['Bilim', 'Roman', 'Tarih', 'Şiir', 'Çocuk'], '1 şiir, 5 çocuk. Tarih-bilim yan yana 2-3 ya da 3-4 olabilir. 3-4 olursa roman 2’ye, yani şiirin hemen sağına düşer; bu olamaz. O hâlde 2 tarih, 3 bilim, 4 roman.', RAFLAR),
      q('Buna göre roman rafı kaçıncı sıradadır?', ['1.', '2.', '3.', '4.', '5.'], 'Sıralama: 1 şiir, 2 tarih, 3 bilim, 4 roman, 5 çocuk.', RAFLAR, 3),
      q(
        'Bu parçada asıl anlatılmak istenen aşağıdakilerden hangisidir?',
        [
          'Çeviri, kültürel ve anlatımsal özellikleri de aktarmayı gerektiren zor bir iştir.',
          'Her roman yalnızca tek bir biçimde çevrilebilir.',
          'Çevirmenler yalnızca sözcükleri aktarır.',
          'Mizah başka bir dile hiçbir şekilde aktarılamaz.',
          'Romanlar çevrildiğinde değerini kaybeder.',
        ],
        'Parça, çevirinin sözcük aktarımının ötesinde kültür, mizah ve ses uyumunu da taşımayı gerektirdiğini vurguluyor.',
        'Çeviri, bir metni yalnızca bir dilden ötekine aktarmak değildir. İyi bir çevirmen, sözcüklerin ardındaki kültürü, mizahı, ses uyumunu da yeni dile taşımaya çalışır. Bu yüzden aynı romanın farklı çevirileri, okurda bambaşka etkiler bırakabilir.'
      ),
      q(
        'Bu parçada Van kedisiyle ilgili aşağıdakilerden hangisine değinilmemiştir?',
        ['Ortalama yaşam süresine', 'Göz rengine', 'Suyla ilişkisine', 'Tüy yapısına', 'Korunma çalışmalarına'],
        'Parçada yaşam süresinden söz edilmez.',
        'Van kedisi, çoğu zaman iki farklı renkteki gözleriyle tanınır. Suyu seven nadir kedi türlerinden biri olması da onu ilginç kılar. Uzun, ipeksi ve genellikle beyaz tüyleri vardır. Soyunun korunması için Van’da bir araştırma merkezi kurulmuştur.'
      ),
      q(
        'Bu parçada aşağıdaki soruların hangisinin cevabı yoktur?',
        [
          'Kuşlar göç sırasında günde kaç kilometre yol alır?',
          'Kuşlar yön bulurken hangi doğal işaretlerden yararlanır?',
          'Genç kuşlar göç yolunu nasıl öğrenir?',
          'Göç eden kuşlar manyetik alandan yararlanır mı?',
          'Yıldızlar kuşların yön bulmasında rol oynar mı?',
        ],
        'Parçada kuşların günlük aldığı yola dair bir bilgi yoktur.',
        'Kuşlar göç ederken yollarını nasıl bulur? Araştırmacılar, bazı kuşların güneşin konumunu, yıldızları ve Dünya’nın manyetik alanını kullandığını belirlemiştir. Genç kuşların ilk göçlerinde yaşlı kuşları izleyerek yolu öğrendiği de biliniyor.'
      ),
      q(
        'Bu parçaya göre iyi bir okur aşağıdakilerden hangisidir?',
        [
          'Okuduklarını sorgulayan ve üzerinde düşünen kişi',
          'Çok sayıda kitabı hızla bitiren kişi',
          'Yazarın her görüşüne katılan kişi',
          'Kitaplarını özenle saklayan kişi',
          'Yalnızca ünlü yazarları okuyan kişi',
        ],
        'İyi okur, okuduğunu kendi yaşantısıyla karşılaştırır ve yazarla zihninde tartışır.',
        'İyi okur, kitabı bitirdiğinde onu rafa kaldırıp unutmaz. Okuduklarını kendi yaşantısıyla karşılaştırır, yazarla zihninde tartışır; kimi zaman ona hak verir, kimi zaman karşı çıkar. Böylece kitap, kapağı kapandıktan sonra da onun içinde yaşamaya devam eder.'
      ),
      q(
        'Bu parçaya göre aşağıdakilerden hangisi doğrudur?',
        [
          'Ebrudaki desen, kâğıdın suyun yüzeyine bırakılmasıyla kâğıda geçer.',
          'Ebruda boyalar doğrudan kâğıda sürülür.',
          'Aynı ebru deseni defalarca çoğaltılabilir.',
          'Kitre, boyaların rengini açmak için kullanılır.',
          'Ebru yapımında fırça kullanılmaz.',
        ],
        'Parçada kâğıdın suyun yüzeyine bırakıldığı ve desenin kâğıda geçtiği söyleniyor.',
        'Geleneksel ebru sanatında boyalar, kitre adı verilen bir bitki özüyle koyulaştırılmış suyun yüzeyine serpilir. Sanatçı, fırça ve bizlerle boyaları yönlendirerek desen oluşturur. Ardından kâğıt suyun yüzeyine yavaşça bırakılır ve desen kâğıda geçer. Her ebru tek örnektir; aynı desen bir daha elde edilemez.'
      ),
    ],

    sosyal: [
      // Tarih (1-5)
      q(
        'Tarih öncesi çağlar ile tarih çağlarını birbirinden ayıran gelişme aşağıdakilerden hangisidir?',
        ['Yazının bulunması', 'Ateşin bulunması', 'Tekerleğin icadı', 'Madenlerin işlenmesi', 'Tarımın başlaması'],
        'Yazının bulunmasıyla (MÖ 3200 dolayları, Sümerler) tarih çağları başlar.'
      ),
      q(
        'Kök Türk (Orhun) Kitabeleri’nin Türk tarihi açısından önemi aşağıdakilerden hangisidir?',
        [
          'Türk adının geçtiği ve Türk alfabesiyle yazılmış ilk Türk yazılı belgeleri olması',
          'Arap alfabesiyle yazılmış olması',
          'İslamiyet’in kabulünü anlatması',
          'Malazgirt Savaşı’nı anlatması',
          'Osmanlı Devleti’nin kuruluşunu anlatması',
        ],
        'Kitabeler, Türk adının geçtiği ve Türklerin kendi alfabesiyle yazdığı ilk yazılı belgelerdendir.'
      ),
      q(
        '1071 Malazgirt Meydan Muharebesi’nin en önemli sonucu aşağıdakilerden hangisidir?',
        ['Anadolu’nun kapılarının Türklere açılması', 'İstanbul’un fethedilmesi', 'Haçlı seferlerinin sona ermesi', 'Osmanlı Devleti’nin kurulması', 'Kudüs’ün Bizans’a geçmesi'],
        'Malazgirt zaferiyle Anadolu’ya Türk göçleri hızlandı ve Anadolu Türkleşmeye başladı.'
      ),
      q(
        'İstanbul’un 1453’te fethedilmesi dünya tarihi açısından aşağıdakilerden hangisiyle sonuçlanmıştır?',
        [
          'Orta Çağ’ın sona erip Yeni Çağ’ın başladığının kabul edilmesi',
          'Coğrafi keşiflerin sona ermesi',
          'Osmanlıların ilk kez Balkanlara geçmesi',
          'Kapitülasyonların kaldırılması',
          'Lale Devri’nin başlaması',
        ],
        'İstanbul’un fethi, birçok tarihçi tarafından Orta Çağ’ın sonu ve Yeni Çağ’ın başlangıcı kabul edilir.'
      ),
      q(
        '1924’te çıkarılan Tevhid-i Tedrisat Kanunu ile aşağıdakilerden hangisi gerçekleştirilmiştir?',
        [
          'Eğitim ve öğretim birleştirilerek Maarif Vekâletine (Millî Eğitim Bakanlığına) bağlandı.',
          'Latin harfleri kabul edildi.',
          'Soyadı Kanunu çıkarıldı.',
          'Kadınlara milletvekili seçme ve seçilme hakkı verildi.',
          'Türk Medeni Kanunu kabul edildi.',
        ],
        'Tevhid-i Tedrisat “öğretimin birleştirilmesi” demektir; tüm okullar tek çatı altında toplandı.'
      ),
      // Coğrafya (6-10)
      q(
        '1/500.000 ölçekli bir haritada iki şehir arası 4 cm ölçülmüştür. Bu iki şehir arasındaki gerçek uzaklık kaç km’dir?',
        ['20', '2', '200', '40', '5'],
        '4 · 500.000 = 2.000.000 cm = 20 km.'
      ),
      q(
        'Türkiye’de güneyden kuzeye gidildikçe güneş ışınlarının geliş açısının küçülmesinin temel nedeni aşağıdakilerden hangisidir?',
        [
          'Türkiye’nin Kuzey Yarım Küre’de, Ekvator’un kuzeyinde yer alması',
          'Türkiye’nin üç tarafının denizlerle çevrili olması',
          'Dağların doğu-batı doğrultusunda uzanması',
          'Yer şekillerinin engebeli olması',
          'Batıdan doğuya doğru yükseltinin artması',
        ],
        'Kuzey Yarım Küre’de Ekvator’dan uzaklaştıkça (kuzeye gidildikçe) ışınların geliş açısı küçülür; bu matematik konumun sonucudur.'
      ),
      q('Akdeniz ikliminin görüldüğü kıyılarda yaygın olan doğal bitki örtüsü aşağıdakilerden hangisidir?', ['Maki', 'Bozkır', 'Tundra', 'Savan', 'Tayga'], 'Yazları sıcak ve kurak geçen Akdeniz ikliminde maki yaygındır.'),
      q(
        'Bir ülkenin nüfus piramidinin tabanının geniş olması aşağıdakilerden hangisini gösterir?',
        ['Doğum oranının yüksek olduğunu', 'Ortalama yaşam süresinin uzun olduğunu', 'Yaşlı nüfus oranının yüksek olduğunu', 'Nüfus artış hızının düşük olduğunu', 'Ülkenin sürekli göç verdiğini'],
        'Piramidin tabanı 0-4 yaş grubunu gösterir; geniş taban yüksek doğum oranıdır.'
      ),
      q(
        'Türkiye’de depremlerin sık yaşanmasının temel nedeni aşağıdakilerden hangisidir?',
        [
          'Aktif fay hatları üzerinde bulunması',
          'Yüksek dağlarla kaplı olması',
          'Üç tarafının denizlerle çevrili olması',
          'Karasal iklimin etkili olması',
          'Ormanlık alanların az olması',
        ],
        'Türkiye, Alp-Himalaya deprem kuşağında ve aktif fay hatları üzerindedir.'
      ),
      // Felsefe (11-15)
      q(
        'Aşağıdakilerden hangisi felsefi düşüncenin bir özelliğidir?',
        [
          'Sorgulayıcı ve eleştirel olması',
          'Deney ve gözlemle kesin sonuçlara ulaşması',
          'Kutsal metinlere dayanması',
          'Yalnızca günlük sorunlarla ilgilenmesi',
          'Sanat eseri üretmeyi amaçlaması',
        ],
        'Felsefe, akla dayanan, sorgulayıcı, eleştirel ve tutarlı bir düşünme etkinliğidir.'
      ),
      q(
        'Aşağıdaki sorulardan hangisi varlık felsefesinin (ontoloji) temel sorusudur?',
        [
          'Var olan nedir; varlığın ilk ilkesi nedir?',
          'Doğru bilginin ölçütü nedir?',
          'İyi ve kötü nedir?',
          'Güzel nedir?',
          'En iyi devlet düzeni hangisidir?',
        ],
        'Diğerleri sırasıyla bilgi, ahlak, sanat ve siyaset felsefesinin sorularıdır.'
      ),
      q(
        'Bilginin kaynağının deney ve duyu algısı olduğunu savunan görüş aşağıdakilerden hangisidir?',
        ['Empirizm', 'Rasyonalizm', 'Septisizm', 'Entüisyonizm', 'Kritisizm'],
        'Empirizm (deneycilik), bilginin deneyimle kazanıldığını savunur.'
      ),
      q(
        'Kant’a göre bir eylemi ahlaki kılan aşağıdakilerden hangisidir?',
        [
          'Ödev bilinciyle ve iyi niyetle yapılması',
          'Kişiye haz vermesi',
          'Toplumca kabul görmesi',
          'Faydalı sonuçlar doğurması',
          'Bir ödül beklentisiyle yapılması',
        ],
        'Kant’ın ödev ahlakında eylemin değeri sonuçlarında değil, ödev bilinciyle yapılmasındadır.'
      ),
      q(
        'Sokrates’in, karşısındakine sorular sorarak onun doğru bilgiye kendi kendine ulaşmasını sağladığı yönteme ne ad verilir?',
        ['Doğurtma (maiotik) yöntemi', 'Deney yöntemi', 'Kuşku yöntemi', 'Analoji', 'Tümdengelim'],
        'Sokrates bu yöntemi ebeliğe benzetir: bilgiyi kişinin zihninden “doğurtur”.'
      ),
      // Din (16-20)
      q('Allah’ın varlığını ve birliğini kabul etmeye ne ad verilir?', ['Tevhid', 'Şirk', 'Nifak', 'İhlas', 'Tevekkül'], 'Tevhid, Allah’ın bir ve tek olduğuna inanmaktır.'),
      q('Aşağıdakilerden hangisi İslam’ın şartlarından biri değildir?', ['Meleklere iman', 'Namaz kılmak', 'Oruç tutmak', 'Zekât vermek', 'Hacca gitmek'], 'Meleklere iman, imanın esaslarındandır; İslam’ın şartları arasında yer almaz.'),
      q(
        'Hicretin İslam tarihi açısından önemi aşağıdakilerden hangisidir?',
        [
          'İslam toplumunun Medine’de teşkilatlanması ve hicri takvimin başlangıcı kabul edilmesi',
          'Kur’an’ın ilk ayetlerinin inmesi',
          'Mekke’nin fethedilmesi',
          'Veda Hutbesi’nin okunması',
          'Bedir Savaşı’nın kaybedilmesi',
        ],
        'Hicretle Müslümanlar Medine’de bir toplum ve devlet düzeni kurdu; hicri takvim de hicretle başlar.'
      ),
      q(
        '“Ölçüyü ve tartıyı adaletle tam yapın…” (En’âm suresi, 152. ayet) ayetinde aşağıdakilerden hangisi öğütlenmektedir?',
        ['Ticarette dürüstlük', 'Temizlik', 'Misafirperverlik', 'Alçak gönüllülük', 'Sabır'],
        'Ayet, alışverişte eksik ölçüp tartmamayı, yani ticarette dürüstlüğü emreder.'
      ),
      q(
        'İslam düşüncesinde farklı yorum biçimlerinin (mezheplerin) ortaya çıkmasının nedenlerinden biri aşağıdakilerden hangisidir?',
        [
          'Ayet ve hadislerin farklı biçimlerde anlaşılması',
          'Kur’an’ın farklı nüshalarının bulunması',
          'Peygamberimizin farklı dinler tebliğ etmesi',
          'İbadetlerin kaldırılmış olması',
          'Arapçanın tamamen unutulması',
        ],
        'Dinî metinlerin anlaşılmasındaki farklılıklar, yorum biçimlerinin doğmasına yol açmıştır.'
      ),
    ],

    matematik: [
      q('2,4 ÷ 0,08 + 1,5 · 4 işleminin sonucu kaçtır?', ['36', '30', '33', '42', '24'], '2,4 ÷ 0,08 = 30; 1,5 · 4 = 6; toplam 36.'),
      q('(1/2 + 1/3) ÷ (1 − 1/6) işleminin sonucu kaçtır?', ['1', '5/6', '6/5', '1/2', '2'], 'Pay 5/6, payda 5/6; sonuç 1.'),
      q('3⁴ · 9⁻¹ işleminin sonucu kaçtır?', ['9', '3', '27', '1/9', '81'], '3⁴ · 3⁻² = 3² = 9.'),
      q('√50 + √18 − √8 işleminin sonucu kaçtır?', ['6√2', '4√2', '8√2', '10√2', '2√2'], '5√2 + 3√2 − 2√2 = 6√2.'),
      q('a ve b pozitif tam sayılardır. a · b = 24 olduğuna göre a + b toplamının en küçük değeri kaçtır?', ['10', '11', '14', '25', '9'], 'Çarpanlar birbirine ne kadar yakınsa toplam o kadar küçük olur: 4 + 6 = 10.'),
      q(
        'İki basamaklı AB sayısı, rakamları toplamının 7 katına eşittir.\nBu koşulu sağlayan tüm AB sayılarının toplamı kaçtır?',
        ['210', '168', '189', '126', '231'],
        '10A + B = 7(A + B) → 3A = 6B → A = 2B. Sayılar 21, 42, 63, 84; toplam 210.'
      ),
      q(
        'Dört basamaklı 3a5b sayısı 5 ile ve 9 ile kalansız bölünebilmektedir.\nBuna göre a + b toplamının en büyük değeri kaçtır?',
        ['10', '1', '9', '6', '14'],
        'b = 0 ya da 5. b = 5 ise 3 + a + 5 + 5 = 13 + a, 9’un katı olmalı → a = 5, toplam 10. b = 0 ise a = 1, toplam 1. En büyük 10.'
      ),
      q(
        'Bir sınıftaki öğrenciler 4’erli, 6’şarlı ve 9’arlı gruplara ayrıldığında her seferinde 1 öğrenci artıyor.\nSınıf mevcudu 40’tan fazla olduğuna göre en az kaçtır?',
        ['73', '37', '72', '109', '55'],
        'EKOK(4, 6, 9) = 36. Mevcut 36k + 1 biçimindedir; 40’tan büyük en küçük değer 73.'
      ),
      q('(0,5)² ÷ 0,25 + 0,1 · 10 işleminin sonucu kaçtır?', ['2', '1', '1,5', '2,5', '3'], '0,25 ÷ 0,25 = 1; 0,1 · 10 = 1; toplam 2.'),
      q(
        '−2 < x < 3 ve 1 < y < 4 olduğuna göre 2x − y ifadesinin alabileceği kaç farklı tam sayı değeri vardır?',
        ['12', '11', '13', '10', '14'],
        '−4 < 2x < 6 ve −4 < −y < −1 → −8 < 2x − y < 5. Tam sayılar −7, …, 4: 12 tane.'
      ),
      q('|x − 3| = 5 denklemini sağlayan x değerlerinin toplamı kaçtır?', ['6', '10', '8', '−2', '16'], 'x − 3 = 5 → x = 8; x − 3 = −5 → x = −2. Toplam 6.'),
      q(
        '(x² − 9) / (x² + 6x + 9) · (x + 3) / (x − 3) ifadesinin en sade hâli aşağıdakilerden hangisidir? (x ≠ 3, x ≠ −3)',
        ['1', 'x + 3', 'x − 3', '(x − 3) / (x + 3)', '2'],
        '(x − 3)(x + 3) / (x + 3)² · (x + 3) / (x − 3) = 1.'
      ),
      q('x/2 + x/3 = 10 olduğuna göre x kaçtır?', ['12', '10', '6', '15', '18'], '5x/6 = 10 → x = 12.'),
      q('a/3 = b/5 = c/7 ve a + b + c = 45 olduğuna göre b kaçtır?', ['15', '9', '21', '12', '18'], 'Ortak oran k: 3k + 5k + 7k = 15k = 45 → k = 3; b = 15.'),
      q(
        'Bir annenin yaşı kızının yaşının 4 katıdır. 6 yıl sonra annenin yaşı kızının yaşının 2,5 katı olacaktır.\nKızın bugünkü yaşı kaçtır?',
        ['6', '8', '9', '12', '4'],
        '4k + 6 = 2,5(k + 6) → 4k + 6 = 2,5k + 15 → 1,5k = 9 → k = 6.'
      ),
      q(
        'Etiket fiyatı 400 TL olan bir ürüne önce %25 indirim, ardından indirimli fiyat üzerinden %10 zam yapılıyor.\nÜrünün son fiyatı kaç TL’dir?',
        ['330', '340', '300', '350', '360'],
        '400 · 0,75 = 300; 300 · 1,10 = 330.'
      ),
      q('120 TL’ye alınan bir ürün %30 kârla satılıyor. Satış fiyatı kaç TL’dir?', ['156', '150', '160', '144', '136'], '120 · 1,30 = 156.'),
      q('Ali bir işi tek başına 6 günde, Banu ise 12 günde bitiriyor. İkisi birlikte bu işi kaç günde bitirir?', ['4', '3', '6', '9', '8'], '1/6 + 1/12 = 3/12 = 1/4 → 4 gün.'),
      q(
        'Aralarında 360 km bulunan iki şehirden iki araç, saatteki hızları 70 km ve 50 km olmak üzere aynı anda birbirine doğru yola çıkıyor.\nKaç saat sonra karşılaşırlar?',
        ['3', '4', '2', '5', '6'],
        'Yaklaşma hızı 120 km/sa; 360 ÷ 120 = 3 saat.'
      ),
      q(
        'Tuz oranı %20 olan 50 gram tuzlu suya 30 gram saf su ekleniyor.\nYeni karışımın tuz oranı yüzde kaçtır?',
        ['12,5', '10', '15', '20', '25'],
        'Tuz 10 g; yeni kütle 80 g. 10/80 = %12,5.'
      ),
      q(
        '30 kişilik bir sınıfta 18 öğrenci İngilizce, 14 öğrenci Almanca biliyor; 5 öğrenci bu dillerin hiçbirini bilmiyor.\nHer iki dili de bilen kaç öğrenci vardır?',
        ['7', '5', '9', '4', '11'],
        'En az birini bilen 25 kişi. 18 + 14 − x = 25 → x = 7.'
      ),
      q('f(x) = 3x − 2 olduğuna göre f(f(2)) kaçtır?', ['10', '4', '12', '8', '7'], 'f(2) = 4; f(4) = 10.'),
      q(
        'p: “Bugün hava yağmurlu.” ve q: “Maç ertelendi.” önermeleri veriliyor.\np ⇒ q önermesi aşağıdakilerin hangisinde yanlıştır?',
        ['p doğru, q yanlış olduğunda', 'p yanlış, q doğru olduğunda', 'p ve q doğru olduğunda', 'p ve q yanlış olduğunda', 'Hiçbir durumda yanlış olmaz'],
        'Koşullu önerme yalnızca “doğru ⇒ yanlış” durumunda yanlıştır.'
      ),
      q('5 farklı kitap bir rafa yan yana kaç farklı şekilde dizilebilir?', ['120', '60', '25', '24', '720'], '5! = 120.'),
      q('6 kişilik bir gruptan 2 kişilik bir temsilci grubu kaç farklı şekilde seçilebilir?', ['15', '30', '12', '36', '6'], 'C(6, 2) = 6 · 5 / 2 = 15.'),
      q('İki zar birlikte atılıyor. Üst yüze gelen sayıların toplamının 7 olma olasılığı kaçtır?', ['1/6', '1/12', '7/36', '5/36', '1/3'], 'Toplamı 7 olan 6 durum vardır: 6/36 = 1/6.'),
      q(
        'Beş sayının aritmetik ortalaması 12’dir. Bu sayılardan 20 çıkarılırsa kalan dört sayının aritmetik ortalaması kaç olur?',
        ['10', '8', '12', '11', '9'],
        'Toplam 60; 20 çıkınca 40 kalır; 40 ÷ 4 = 10.'
      ),
      q(
        'Bir kitabın önce 1/3’ü, sonra kalan kısmının 1/4’ü okunuyor ve geriye 60 sayfa kalıyor.\nKitap kaç sayfadır?',
        ['120', '90', '144', '180', '100'],
        'Kalan kısım: 2/3 · 3/4 = 1/2. Kitabın yarısı 60 sayfa → 120 sayfa.'
      ),
      q(
        'Buna göre satışların haftalık günlük ortalamanın üzerinde olduğu kaç gün vardır?',
        ['2', '3', '1', '4', '0'],
        'Toplam 150, ortalama 30. Salı (35) ve perşembe (40) ortalamanın üzerinde.',
        'Bir kırtasiyenin bir haftalık defter satışları:\nPazartesi 20 · Salı 35 · Çarşamba 25 · Perşembe 40 · Cuma 30'
      ),
      q('Bugün günlerden çarşambadır. 100 gün sonra hangi gün olur?', ['Cuma', 'Perşembe', 'Cumartesi', 'Salı', 'Pazar'], '100 = 7 · 14 + 2. Çarşambadan 2 gün sonrası cuma.'),
      q('Bir üçgenin iç açılarının ölçüleri 2, 3 ve 4 ile orantılıdır. En büyük açının ölçüsü kaç derecedir?', ['80', '60', '90', '40', '100'], '2k + 3k + 4k = 180 → k = 20; en büyük açı 80°.'),
      q('Dik kenarları 9 cm ve 12 cm olan bir dik üçgende hipotenüse ait yükseklik kaç cm’dir?', ['7,2', '6', '7,5', '8', '6,4'], 'Hipotenüs 15. h = 9 · 12 ÷ 15 = 7,2.'),
      q('ABC ikizkenar üçgeninde |AB| = |AC| ve m(A) = 40° olduğuna göre m(B) kaç derecedir?', ['70', '40', '50', '80', '140'], 'Taban açıları eşit: (180 − 40) ÷ 2 = 70.'),
      q('Kenar uzunlukları 6 cm ve 10 cm olan bir paralelkenarda bu kenarlar arasındaki açı 30°’dir. Paralelkenarın alanı kaç cm²’dir?', ['30', '60', '15', '30√3', '45'], 'Alan = 6 · 10 · sin 30° = 60 · 1/2 = 30.'),
      q('Yarıçapı 5 cm olan bir çemberde, merkeze 3 cm uzaklıktaki kirişin uzunluğu kaç cm’dir?', ['8', '4', '6', '10', '7'], 'Merkezden kirişe inen dikme kirişi ortalar: √(25 − 9) = 4; kiriş 8.'),
      q('Çevresi 12π cm olan bir dairenin alanı kaç cm²’dir?', ['36π', '12π', '144π', '24π', '18π'], '2πr = 12π → r = 6; alan 36π.'),
      q('Analitik düzlemde A(1, 2) ve B(7, 10) noktaları arasındaki uzaklık kaç birimdir?', ['10', '8', '14', '12', '6'], '√(6² + 8²) = √100 = 10.'),
      q('A(−2, 5) ve B(6, −1) noktalarını birleştiren doğru parçasının orta noktası aşağıdakilerden hangisidir?', ['(2, 2)', '(4, 4)', '(2, 3)', '(4, 2)', '(−4, 3)'], '((−2 + 6) ÷ 2, (5 − 1) ÷ 2) = (2, 2).'),
      q('Ayrıt uzunlukları 3 cm, 4 cm ve 12 cm olan dikdörtgenler prizmasının cisim köşegeninin uzunluğu kaç cm’dir?', ['13', '12', '15', '19', '17'], '√(9 + 16 + 144) = √169 = 13.'),
      q('Taban yarıçapı 3 cm, yüksekliği 8 cm olan dik dairesel silindirin hacmi kaç cm³’tür? (π = 3 alınız.)', ['216', '144', '72', '432', '192'], 'V = 3 · 9 · 8 = 216.'),
    ],

    fen: [
      // Fizik (1-7)
      q('Aşağıdakilerden hangisi temel bir fiziksel büyüklüktür?', ['Kütle', 'Kuvvet', 'Hız', 'Enerji', 'Basınç'], 'SI’da temel büyüklükler: uzunluk, kütle, zaman, akım, sıcaklık, madde miktarı, ışık şiddeti.'),
      q('Kütlesi 600 g, hacmi 200 cm³ olan bir cismin özkütlesi kaç g/cm³’tür?', ['3', '0,33', '4', '1,5', '6'], 'd = m / V = 600 / 200 = 3.'),
      q('Durgun hâlden 2 m/s² sabit ivmeyle hızlanan bir aracın 5 saniye sonundaki hızı kaç m/s’dir?', ['10', '5', '20', '25', '2,5'], 'v = a · t = 2 · 5 = 10.'),
      q('Sürtünmesiz yatay düzlemde duran 4 kg kütleli cisme 20 N büyüklüğünde yatay kuvvet uygulanıyor. Cismin ivmesi kaç m/s²’dir?', ['5', '4', '80', '16', '24'], 'F = m · a → a = 20 / 4 = 5.'),
      q(
        '2 kg kütleli bir cisim 10 m yükseklikten serbest bırakılıyor. Hava direnci önemsiz olduğuna göre cismin yere çarptığı andaki kinetik enerjisi kaç J’dir? (g = 10 m/s²)',
        ['200', '100', '20', '400', '2000'],
        'Potansiyel enerji tamamen kinetiğe dönüşür: m · g · h = 2 · 10 · 10 = 200 J.'
      ),
      q('Direnci 6 Ω olan bir iletkenin uçları arasına 12 V gerilim uygulanıyor. İletkenden geçen akım kaç A’dir?', ['2', '72', '0,5', '6', '18'], 'I = V / R = 12 / 6 = 2.'),
      q(
        'Düz aynada oluşan görüntü için aşağıdakilerden hangisi yanlıştır?',
        ['Görüntü cisimden büyüktür.', 'Görüntü sanaldır.', 'Görüntü düzdür.', 'Görüntünün aynaya uzaklığı, cismin aynaya uzaklığına eşittir.', 'Görüntü cisimle aynı boydadır.'],
        'Düz aynada görüntü cisimle aynı boydadır.'
      ),
      // Kimya (8-14)
      q(
        'Laboratuvarda derişik asitle sulandırma yapılırken aşağıdakilerden hangisi doğrudur?',
        [
          'Asit, suyun üzerine yavaş yavaş eklenir.',
          'Su, asidin üzerine hızlıca dökülür.',
          'Kimyasallar tadına bakılarak tanınır.',
          'Asit şişesi açıkken doğrudan koklanır.',
          'Koruyucu gözlük takılmasına gerek yoktur.',
        ],
        'Asit suya eklenir; tersi yapılırsa açığa çıkan ısıyla asit sıçrayabilir.'
      ),
      q('Proton sayısı 11, nötron sayısı 12 olan bir atomun kütle numarası kaçtır?', ['23', '11', '12', '1', '34'], 'Kütle numarası = proton + nötron = 23.'),
      q(
        '₁₂Mg atomunun periyodik sistemdeki yeri aşağıdakilerden hangisidir?',
        ['3. periyot 2A grubu', '2. periyot 3A grubu', '3. periyot 3A grubu', '2. periyot 2A grubu', '4. periyot 2A grubu'],
        'Elektron dağılımı 2-8-2: üç katman (3. periyot), değerlik elektronu 2 (2A).'
      ),
      q('NaCl (sodyum klorür) bileşiğindeki bağın türü aşağıdakilerden hangisidir?', ['İyonik bağ', 'Apolar kovalent bağ', 'Polar kovalent bağ', 'Metalik bağ', 'Hidrojen bağı'], 'Metal (Na) ile ametal (Cl) arasında elektron alışverişiyle iyonik bağ oluşur.'),
      q('16 gram CH₄ kaç moldür? (C = 12, H = 1)', ['1', '2', '0,5', '4', '16'], 'Mol kütlesi 12 + 4 = 16 g/mol; 16 / 16 = 1 mol.'),
      q('Aşağıdakilerden hangisi homojen bir karışımdır?', ['Tuzlu su', 'Zeytinyağı-su', 'Kum-su', 'Granit', 'Tebeşir tozu-su'], 'Tuzlu suyun her yeri aynı özelliği gösterir; çözeltidir.'),
      q(
        'Asitlerle ilgili aşağıdakilerden hangisi yanlıştır?',
        [
          'Sulu çözeltilerine OH⁻ iyonu verirler.',
          'Mavi turnusol kâğıdını kırmızıya çevirirler.',
          'Sulu çözeltilerinin pH değeri 7’den küçüktür.',
          'Bazlarla tepkimeye girerek tuz ve su oluştururlar.',
          'Sulu çözeltileri elektrik akımını iletir.',
        ],
        'Asitler suya H⁺ iyonu verir; OH⁻ veren bazlardır.'
      ),
      // Biyoloji (15-20)
      q('Aşağıdakilerden hangisi bütün canlılarda ortaktır?', ['Hücresel yapıya sahip olma', 'Fotosentez yapma', 'Akciğerle solunum yapma', 'Çekirdek bulundurma', 'Kas sistemiyle hareket etme'], 'Bütün canlılar hücrelerden oluşur. Bakterilerde çekirdek yoktur.'),
      q('Enzimlerin büyük çoğunluğunun yapısını oluşturan organik bileşik aşağıdakilerden hangisidir?', ['Protein', 'Karbonhidrat', 'Yağ', 'Vitamin', 'Mineral'], 'Enzimlerin büyük çoğunluğu proteinden yapılmıştır.'),
      q('Hücrede protein sentezinin gerçekleştiği yapı aşağıdakilerden hangisidir?', ['Ribozom', 'Lizozom', 'Golgi cisimciği', 'Koful', 'Sentrozom'], 'Protein sentezi ribozomlarda gerçekleşir.'),
      q(
        'Mitoz bölünme ile ilgili aşağıdakilerden hangisi doğrudur?',
        [
          'Kromozom sayısı ana hücreyle aynı olan iki yeni hücre oluşur.',
          'Kromozom sayısı yarıya iner.',
          'Dört yeni hücre oluşur.',
          'Genetik çeşitlilik sağlanır.',
          'Yalnızca üreme hücrelerinde görülür.',
        ],
        'Mitozda kromozom sayısı korunur ve genetik olarak aynı iki hücre oluşur; diğer seçenekler mayozun özellikleridir.'
      ),
      q('Aa × Aa çaprazlamasından oluşacak bir bireyin aa genotipinde olma olasılığı kaçtır?', ['1/4', '1/2', '3/4', '0', '1/8'], 'Olası genotipler AA, Aa, Aa, aa; aa olasılığı 1/4.'),
      q(
        'Bir ekosistemde üretici olarak tanımlanan canlılar aşağıdakilerden hangisidir?',
        [
          'Fotosentez ya da kemosentez ile kendi besinini üreten canlılar',
          'Ölü organizmaları ayrıştıran bakteriler',
          'Yalnızca bitkilerle beslenen hayvanlar',
          'Etçil hayvanlar',
          'Başka canlıların üzerinde yaşayan parazitler',
        ],
        'Üreticiler inorganik maddelerden organik besin üretir.'
      ),
    ],
  },
};
