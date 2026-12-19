// OTOMATIK KOPYA: OdivonSchool/src/app/games/truefalse-sets.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { shuffled } from './math-generator';
import { markSeen, orderUnseenFirst } from './anti-repeat';

/** One statement of the Doğru mu Yanlış mı? game. */
export interface TrueFalseStatement {
  text: string;
  answer: boolean;
  /** Short teaching note shown after a wrong answer. */
  explanation: string;
}

export interface TrueFalseSet {
  id: string;
  title: string;
  description: string;
  emoji: string;
  subject: string;
  grades: number[];
  /** A game uses STATEMENTS_PER_GAME of them at random. */
  statements: TrueFalseStatement[];
}

export const STATEMENTS_PER_GAME = 10;
/** Time limit for one statement. */
export const STATEMENT_MS = 8_000;
/** A round always has at least this many true and this many false statements (when the set allows). */
export const MIN_EACH_ANSWER = 3;

const d = (text: string, explanation: string): TrueFalseStatement => ({ text, answer: true, explanation });
const y = (text: string, explanation: string): TrueFalseStatement => ({ text, answer: false, explanation });

export const TRUEFALSE_SETS: TrueFalseSet[] = [
  {
    id: 'saglikli-yasam',
    title: 'Sağlıklı Yaşam',
    description: 'Temizlik, beslenme ve sağlık bilgini sına',
    emoji: '🍎',
    subject: 'Hayat Bilgisi',
    grades: [1, 2],
    statements: [
      d('Ellerimizi yemekten önce ve sonra yıkamalıyız.', 'Ellerimizdeki mikroplar yiyeceklere geçebilir. Bu yüzden yemekten önce ve sonra ellerimizi sabunla yıkarız.'),
      y('Dişlerimizi günde bir kez, sadece sabahları fırçalamak yeterlidir.', 'Dişlerimizi günde en az iki kez fırçalamalıyız: sabah kahvaltıdan sonra ve gece yatmadan önce.'),
      d('Sabah kahvaltısı günün en önemli öğünlerinden biridir.', 'Kahvaltı, okulda gün boyu dikkatli ve enerjik olmamızı sağlar.'),
      d('Çok şekerli yiyecekler dişlerimize zarar verebilir.', 'Şeker, dişlerde çürüğe yol açan mikropları besler.'),
      y('Su yerine sürekli gazlı içecek içmek sağlıklıdır.', 'Vücudumuzun en çok ihtiyaç duyduğu içecek sudur. Gazlı içecekler çok şeker içerir.'),
      d('Uyku, büyümemiz ve dinlenmemiz için gereklidir.', 'Vücudumuz uykuda dinlenir ve büyür. Çocuklar her gece yeterince uyumalıdır.'),
      d('Hapşırırken ağzımızı ve burnumuzu mendille ya da dirseğimizin içiyle kapatmalıyız.', 'Böylece mikroplar çevremizdeki insanlara yayılmaz.'),
      y('Meyve ve sebzeleri yıkamadan yiyebiliriz.', 'Meyve ve sebzelerin üzerinde toz ve mikrop olabilir. Yemeden önce onları iyice yıkarız.'),
      d('Spor yapmak ve hareket etmek vücudumuzu güçlendirir.', 'Düzenli hareket kaslarımızı ve kemiklerimizi güçlendirir, kalbimizi sağlıklı tutar.'),
      y('Başkasının diş fırçasını kullanmak doğru bir davranıştır.', 'Diş fırçası kişiye özeldir. Diş fırçası, havlu ve tarak gibi eşyalar başkasıyla paylaşılmaz.'),
      d('Tırnaklarımızı düzenli olarak kesmeliyiz.', 'Uzun tırnakların altında kir ve mikrop birikir.'),
      y('Bir ilacı, doktora sormadan kendi kendimize içebiliriz.', 'İlaçları yalnızca doktorun önerisiyle ve bir büyüğümüzün yardımıyla kullanırız.'),
      d('Dengeli beslenmek için her gün farklı besinler yemeliyiz.', 'Süt, sebze, meyve, tahıl ve et gibi farklı besinler vücudumuzu güçlü tutar.'),
      d('Günde en az 6-8 bardak temiz su içmek vücudumuz için faydalıdır.', 'Su, vücudumuzdaki tüm organların düzenli çalışmasını sağlar.'),
      y('Gece geç saatlere kadar ekran başında kalmak uykumuzu olumlu etkiler.', 'Ekran ışığı uykuya dalmayı zorlaştırır; uyumadan önce ekranları kapatmalıyız.'),
      d('Mevsimine uygun giyinmek hastalanmamızı önler.', 'Soğukta kalın, sıcakta ince ve pamuklu giysiler seçmeliyiz.'),
      y('Açıkta satılan ve üzeri kapalı olmayan yiyecekler her zaman güvenlidir.', 'Açıkta satılan yiyeceklere toz ve mikrop bulaşabilir.'),
      d('Yemeklerden sonra ağzımızı suyla çalkalamak diş sağlığına yardımcı olur.', 'Ağızda kalan yemek artıkları temizlenir.'),
      y('Hastalandığımızda ellerimizi yıkamamıza gerek yoktur.', 'Hastayken mikropların yayılmasını önlemek için ellerimizi daha sık yıkamalıyız.'),
      d('Odamızı her gün havalandırmak temiz hava solumamızı sağlar.', 'Temiz hava dikkatimizi ve sağlığımızı korur.'),
    ],
  },
  {
    id: 'trafik-guvenlik',
    title: 'Trafik ve Güvenlik',
    description: 'Trafikte güvende kalma kurallarını hatırla',
    emoji: '🚦',
    subject: 'Hayat Bilgisi',
    grades: [1, 2, 3],
    statements: [
      y('Yaya ışığı kırmızı yanarken karşıdan karşıya geçeriz.', 'Kırmızı ışık “dur” demektir. Yayalar, yaya ışığı yeşil yanınca geçer.'),
      d('Karşıdan karşıya geçerken yaya geçidini kullanmalıyız.', 'Yaya geçidi, yayaların güvenle geçmesi için yapılmıştır. Sürücüler orada yayalara yol verir.'),
      d('Karşıya geçmeden önce sola, sağa, sonra tekrar sola bakarız.', 'Ülkemizde araçlar yolun sağından gider. Bu yüzden önce bize en yakın şeritten, soldan gelen araçlara bakarız.'),
      y('Arabada emniyet kemerini yalnızca ön koltukta oturanlar takar.', 'Arabadaki herkes, arka koltukta oturanlar da emniyet kemeri takmalıdır.'),
      d('Çocuklar arabada arka koltukta oturmalıdır.', 'Küçük çocuklar için arabadaki en güvenli yer arka koltuktur.'),
      d('Trafik ışığında sarı ışık “dikkat, hazırlan” anlamına gelir.', 'Sarı ışık, ışığın birazdan değişeceğini haber verir.'),
      d('Okul servisinden inmek için aracın tamamen durmasını beklemeliyiz.', 'Araç hareket ederken inmek ya da ayağa kalkmak çok tehlikelidir.'),
      d('Kaldırımı olmayan bir yolda, araçları karşıdan görecek şekilde yolun sol kenarından yürürüz.', 'Böylece bize doğru gelen araçları görebilir ve dikkatli davranabiliriz.'),
      y('Bisiklet sürerken kask takmamıza gerek yoktur.', 'Kask, düştüğümüzde başımızı korur. Bisiklete binerken mutlaka kask takarız.'),
      d('Park etmiş iki aracın arasından aniden yola çıkmak tehlikelidir.', 'Sürücüler araçların arkasındaki çocukları göremez. Karşıya görüşün açık olduğu yerden geçeriz.'),
      y('Topumuz yola kaçarsa hemen peşinden koşmalıyız.', 'Önce durur, yolu kontrol ederiz ve bir büyüğümüzden yardım isteriz.'),
      d('Trafik polisinin işaretlerine uymalıyız.', 'Trafik polisi, trafiğin düzenli ve güvenli akmasını sağlar. Onun işaretleri ışıklardan önce gelir.'),
      y('Yaya ışığı yeşil yanınca etrafa bakmadan koşarak geçebiliriz.', 'Yeşil ışıkta bile geçmeden önce sağa sola bakar, koşmadan yürürüz.'),
    ],
  },
  {
    id: 'mevsimler-doga',
    title: 'Mevsimler ve Zaman',
    description: 'Mevsimler, aylar ve doğadaki değişimler',
    emoji: '🍂',
    subject: 'Hayat Bilgisi',
    grades: [1, 2, 3],
    statements: [
      d('Bir yılda dört mevsim vardır.', 'Mevsimler ilkbahar, yaz, sonbahar ve kıştır.'),
      d('Bir yıl 12 aydan oluşur.', 'Ocaktan başlayıp aralıkta biten 12 ay, bir yılı oluşturur.'),
      y('Kış mevsiminde ağaçların çoğu çiçek açar.', 'Ağaçların çoğu ilkbaharda çiçek açar. Kışın birçok ağaç yapraksız kalır.'),
      d('Sonbaharda bazı ağaçların yaprakları sararır ve dökülür.', 'Havalar soğuyunca bazı ağaçlar yapraklarını döker.'),
      d('Yaz mevsiminde günler, kış mevsimindekinden daha uzundur.', 'Yazın Güneş daha erken doğar ve daha geç batar. Bu yüzden gündüzler uzundur.'),
      y('Bir haftada 5 gün vardır.', 'Bir haftada 7 gün vardır: pazartesi, salı, çarşamba, perşembe, cuma, cumartesi ve pazar.'),
      d('Ocak, kış mevsiminin aylarından biridir.', 'Kış ayları aralık, ocak ve şubattır.'),
      y('Temmuz bir sonbahar ayıdır.', 'Temmuz bir yaz ayıdır. Sonbahar ayları eylül, ekim ve kasımdır.'),
      d('Ayılar kışın bir bölümünü kış uykusunda geçirir.', 'Ayılar kışın yiyecek bulmakta zorlanır. Bu yüzden inlerinde uzun süre uyurlar.'),
      d('Leylekler gibi bazı kuşlar, havalar soğuyunca daha sıcak yerlere göç eder.', 'Göçmen kuşlar sonbaharda sıcak ülkelere gider, ilkbaharda geri döner.'),
      y('Kar yağışı en çok yaz mevsiminde görülür.', 'Kar, havanın çok soğuk olduğu kış mevsiminde yağar.'),
      d('Nisan bir ilkbahar ayıdır.', 'İlkbahar ayları mart, nisan ve mayıstır.'),
      d('Bir gün 24 saattir.', 'Bir gün, gündüz ve geceyle birlikte 24 saattir.'),
    ],
  },
  {
    id: 'vucudumuz',
    title: 'Vücudumuzu Tanıyalım',
    description: 'Organlarımız, iskeletimiz ve duyularımız',
    emoji: '🫀',
    subject: 'Fen Bilimleri',
    grades: [3, 4],
    statements: [
      d('Kalp, kanı bütün vücudumuza pompalar.', 'Kalp, göğüs boşluğumuzda bulunan ve kanı vücuda pompalayan güçlü bir kastır.'),
      y('Akciğerlerimiz yediğimiz besinleri sindirir.', 'Akciğerler solunum organımızdır. Besinleri midemiz ve bağırsaklarımız sindirir.'),
      d('Kemiklerimiz vücudumuza destek olur ve şekil verir.', 'İskeletimiz olmasaydı vücudumuz dik duramazdı.'),
      y('İskeletimiz yalnızca kafatasından oluşur.', 'İskelet; kafatası, omurga, kaburgalar, kol ve bacak kemikleri gibi pek çok kemikten oluşur.'),
      d('Kaslarımız hareket etmemizi sağlar.', 'Kaslar kasılıp gevşeyerek kemiklerimizi hareket ettirir.'),
      y('Kalbimiz yalnızca biz uyurken çalışır.', 'Kalbimiz ömrümüz boyunca, gece gündüz hiç durmadan çalışır.'),
      d('Burnumuz koklama duyu organımızdır.', 'Beş duyu organımız göz, kulak, burun, dil ve deridir.'),
      d('Dilimiz sayesinde tat alırız.', 'Dilimiz tatlı, tuzlu, ekşi ve acı tatları ayırt etmemizi sağlar.'),
      d('Gözlerimizi korumak için Güneş’e doğrudan bakmamalıyız.', 'Güneş’e doğrudan bakmak gözlerimize kalıcı zarar verebilir.'),
      y('Kulağımıza kalem gibi sivri cisimler sokmak zararsızdır.', 'Sivri cisimler kulak zarımızı yaralayabilir. Kulaklarımızı yalnızca dışından temizleriz.'),
      d('Derimiz sıcak ve soğuğu hissetmemizi sağlar.', 'Deri, dokunma duyu organımızdır; sıcaklığı, acıyı ve basıncı hisseder.'),
      d('Kafatası beynimizi korur.', 'Beynimiz çok önemli ve hassas bir organdır. Sert kafatası onu darbelere karşı korur.'),
      y('Çok yüksek sesle müzik dinlemek kulaklarımız için faydalıdır.', 'Çok yüksek ses, işitme duyumuza zarar verebilir.'),
    ],
  },
  {
    id: 'maddeyi-taniyalim',
    title: 'Maddeyi Tanıyalım',
    description: 'Katı, sıvı, gaz ve maddenin özellikleri',
    emoji: '🧊',
    subject: 'Fen Bilimleri',
    grades: [3, 4],
    statements: [
      d('Su, dondurucuda katı hâle geçer.', 'Su soğuyunca donar ve buza dönüşür. Buz, suyun katı hâlidir.'),
      d('Buz ısıtılınca erir ve su olur.', 'Katı bir maddenin ısınarak sıvı hâle geçmesine erime denir.'),
      d('Sıvılar konuldukları kabın şeklini alır.', 'Suyu bardağa koyarsak bardağın, şişeye koyarsak şişenin şeklini alır.'),
      y('Katıların belirli bir şekli yoktur.', 'Katıların belirli bir şekli vardır. Bir taş ya da kalem, kaptan kaba konunca şeklini değiştirmez.'),
      d('Hava da bir maddedir ve yer kaplar.', 'Şişirdiğimiz balonu dolduran havadır. Hava yer kaplar ve bir kütlesi vardır.'),
      d('Gazlar bulundukları ortama yayılır.', 'Parfüm kokusunun bütün odaya yayılması buna bir örnektir.'),
      y('Süt bir gazdır.', 'Süt bir sıvıdır; akar ve konulduğu kabın şeklini alır.'),
      d('Su kaynatılınca su buharına dönüşür.', 'Sıvı bir maddenin ısınarak gaz hâle geçmesine buharlaşma denir.'),
      y('Taş suya atıldığında yüzer.', 'Taş suya atılınca dibe batar. Tahta ve mantar gibi maddeler ise suda yüzer.'),
      d('Pamuk, taştan daha yumuşaktır.', 'Maddeleri sertlik ve yumuşaklıklarına göre karşılaştırabiliriz.'),
      y('Cam esnek bir maddedir; bükülünce kırılmadan eski hâline döner.', 'Cam esnek değildir, kırılgandır. Lastik ve sünger ise esnek maddelerdir.'),
      d('Islak çamaşırların güneşte kuruması buharlaşmaya bir örnektir.', 'Çamaşırdaki su ısınarak buharlaşır ve havaya karışır.'),
      d('Tuz suda çözünür.', 'Tuzu suya karıştırınca gözden kaybolur ama su tuzlu olur. Tuz suda çözünmüştür.'),
    ],
  },
  {
    id: 'dunya-gunes-ay',
    title: 'Dünya, Güneş ve Ay',
    description: 'Gök cisimleri hakkında doğru bilgiyi bul',
    emoji: '🌍',
    subject: 'Fen Bilimleri',
    grades: [3, 4],
    statements: [
      d('Dünya’nın şekli küreye benzer.', 'Dünya tam bir küre değildir ama şekli küreye çok benzer.'),
      d('Güneş bir yıldızdır.', 'Güneş, bize en yakın yıldızdır. Isı ve ışık kaynağıdır.'),
      y('Ay kendi ışığını üretir.', 'Ay bir ışık kaynağı değildir. Güneş’ten aldığı ışığı yansıttığı için parlak görünür.'),
      d('Dünya, Güneş’in etrafında döner.', 'Dünya hem kendi etrafında hem de Güneş’in etrafında döner.'),
      d('Dünya’nın kendi etrafında dönmesiyle gece ve gündüz oluşur.', 'Dünya’nın Güneş’e dönük tarafında gündüz, diğer tarafında gece yaşanır.'),
      d('Ay, Dünya’nın etrafında döner.', 'Ay, Dünya’nın doğal uydusudur ve onun etrafında döner.'),
      y('Dünya’nın yüzeyinin büyük kısmı karalarla kaplıdır.', 'Dünya yüzeyinin büyük kısmı, yaklaşık dörtte üçü sularla kaplıdır.'),
      d('Güneş, Dünya’dan çok daha büyüktür.', 'Güneş o kadar büyüktür ki içine bir milyondan fazla Dünya sığabilir.'),
      d('Ay’ın yüzeyinde kraterler vardır.', 'Ay’ın yüzeyi tozlu ve kayalıktır; üzerinde çukurlar yani kraterler bulunur.'),
      y('Ay’ın şekli gerçekten her gece değişir.', 'Ay’ın şekli değişmez. Biz Ay’ın Güneş’ten ışık alan kısmını her gece farklı görürüz. Buna Ay’ın evreleri denir.'),
      d('Dünya’nın en dış katmanına yer kabuğu denir.', 'Üzerinde yaşadığımız taş ve topraktan oluşan katman yer kabuğudur.'),
      y('Güneş geceleri söner, sabah yeniden yanar.', 'Güneş hiç sönmez. Gece, Dünya’nın o an Güneş’e dönük olmayan tarafında yaşanır.'),
      d('Dünya, Güneş’in etrafındaki bir turunu yaklaşık bir yılda tamamlar.', 'Bu tur yaklaşık 365 gün sürer.'),
    ],
  },
  {
    id: 'harfler-kelimeler',
    title: 'Harfler ve Kelimeler',
    description: 'Alfabe, hece ve noktalama bilgini sına',
    emoji: '🔤',
    subject: 'Türkçe',
    grades: [2, 3, 4],
    statements: [
      d('Türk alfabesinde 29 harf vardır.', 'Alfabemiz 8 sesli ve 21 sessiz harften oluşur.'),
      d('Alfabemizde 8 sesli harf vardır.', 'Sesli harfler a, e, ı, i, o, ö, u, ü harfleridir.'),
      y('“Q” harfi Türk alfabesinde yer alır.', 'Türk alfabesinde q, w ve x harfleri yoktur.'),
      d('Cümleler büyük harfle başlar.', 'Her cümlenin ilk kelimesi büyük harfle başlar.'),
      y('Soru cümlelerinin sonuna nokta konur.', 'Soru cümlelerinin sonuna soru işareti (?) konur.'),
      d('Kişi ve yer adları büyük harfle başlar.', 'Ali, Ankara ve Türkiye gibi özel isimler büyük harfle yazılır.'),
      d('“Siyah” ve “kara” eş anlamlı kelimelerdir.', 'Eş anlamlı kelimeler yazılışları farklı, anlamları aynı olan kelimelerdir.'),
      y('“Uzun” ile “büyük” zıt anlamlı kelimelerdir.', '“Uzun” kelimesinin zıt anlamlısı “kısa”, “büyük” kelimesinin zıt anlamlısı “küçük” kelimesidir.'),
      d('“Kitaplar” kelimesi çokluk bildirir.', '-lar ve -ler ekleri kelimeye çokluk anlamı katar.'),
      y('Alfabede “c” harfi “ç” harfinden sonra gelir.', 'Alfabe a, b, c, ç, d diye devam eder. Yani “c” harfi “ç” harfinden önce gelir.'),
      d('Sevinç ve şaşırma bildiren cümlelerin sonuna ünlem işareti konabilir.', 'Örneğin “Ne güzel bir gün!” cümlesinin sonunda ünlem işareti vardır.'),
      d('“Masa” kelimesi iki heceden oluşur.', 'Ma-sa: iki hecelidir. Her hecede bir sesli harf bulunur.'),
      y('“Kelebek” kelimesi iki heceden oluşur.', 'Ke-le-bek: üç hecelidir. Kelimedeki sesli harfleri sayarak hece sayısını bulabiliriz.'),
    ],
  },
  {
    id: 'sayilar-islemler',
    title: 'Sayılar ve İşlemler',
    description: 'Toplama, çıkarma, şekiller ve ölçüler',
    emoji: '🔢',
    subject: 'Matematik',
    grades: [1, 2],
    statements: [
      d('5 + 3 işleminin sonucu 8 olur.', '5 sayısından başlayıp 3 ileri sayarsak 6, 7, 8 deriz.'),
      y('10 sayısı 9 sayısından küçüktür.', '10 sayısı 9 sayısından büyüktür. Sayarken 9 sayısından sonra 10 gelir.'),
      d('12 − 5 işleminin sonucu 7 olur.', '12 sayısından 5 geri sayarsak 11, 10, 9, 8, 7 deriz.'),
      d('Bir onluk, 10 birlikten oluşur.', '10 tane birliği bir araya getirince 1 onluk elde ederiz.'),
      d('47 sayısında 4 onluk ve 7 birlik vardır.', '47 = 40 + 7. Onlar basamağında 4, birler basamağında 7 vardır.'),
      y('Üçgenin 4 kenarı vardır.', 'Üçgenin 3 kenarı ve 3 köşesi vardır. 4 kenarı olan şekiller kare ve dikdörtgendir.'),
      d('Karenin bütün kenarları eşit uzunluktadır.', 'Karenin 4 kenarı vardır ve hepsi aynı uzunluktadır.'),
      y('6 + 6 işleminin sonucu 13 olur.', '6 + 6 = 12. İki tane 6, 12 eder.'),
      d('Yarım saat 30 dakikadır.', 'Bir saat 60 dakikadır; bunun yarısı 30 dakikadır.'),
      y('Bir saat 100 dakikadır.', 'Bir saat 60 dakikadır.'),
      d('15 sayısından hemen sonra 16 sayısı gelir.', 'Birer ileri sayarken 14, 15, 16 diye devam ederiz.'),
      d('Dairenin köşesi yoktur.', 'Daire yuvarlaktır; kenarı ve köşesi yoktur.'),
      d('1 lira 100 kuruştur.', 'Paralarımızda 100 kuruş, 1 liraya eşittir.'),
      y('9 − 9 işleminin sonucu 1 olur.', 'Bir sayıdan kendisini çıkarırsak sonuç 0 olur: 9 − 9 = 0.'),
    ],
  },
  {
    id: 'carpma-bolme-kesir',
    title: 'Çarpma, Bölme ve Kesirler',
    description: 'Çarpım tablosu, bölme, kesir ve ölçme',
    emoji: '✖️',
    subject: 'Matematik',
    grades: [3, 4],
    statements: [
      d('7 × 8 işleminin sonucu 56 olur.', '7 × 8 = 56. Çarpım tablosunda 7 sayısının 8 katı 56 eder.'),
      d('Bir sayıyı 1 ile çarparsak sonuç yine o sayı olur.', 'Örneğin 9 × 1 = 9 ve 25 × 1 = 25.'),
      y('Bir sayıyı 0 ile çarparsak sonuç o sayının kendisi olur.', 'Herhangi bir sayının 0 ile çarpımı 0 olur. Örneğin 8 × 0 = 0.'),
      d('24 ÷ 6 işleminin sonucu 4 olur.', '6 × 4 = 24 olduğu için 24 ÷ 6 = 4.'),
      y('6 × 9 işleminin sonucu 52 olur.', '6 × 9 = 54. İpucu: 6 × 10 = 60, bundan 6 çıkarınca 54 kalır.'),
      d('Bir bütünü 2 eş parçaya bölünce parçalardan her biri yarımdır.', 'Bir elmayı 2 eş parçaya bölersek her parça elmanın yarısıdır.'),
      d('Çeyrek, bir bütünün 4 eş parçasından biridir.', 'Bir pizzayı 4 eş dilime bölersek her dilim pizzanın çeyreğidir.'),
      y('1/2, 1/4 kesrinden küçüktür.', 'Bir bütün 2 parçaya bölünürse parçalar, 4 parçaya bölündüğündekinden büyük olur. Yani 1/2 daha büyüktür.'),
      d('Çarpma işleminde çarpanların yeri değişirse sonuç değişmez.', '4 × 3 ile 3 × 4 aynı sonucu verir: 12.'),
      d('Bir doğal sayıyı 10 ile çarpınca sayının sağına bir sıfır ekleriz.', 'Örneğin 25 × 10 = 250.'),
      y('35 ÷ 5 işleminin sonucu 6 olur.', '35 ÷ 5 = 7, çünkü 5 × 7 = 35.'),
      d('1 metre 100 santimetredir.', 'Uzunluk ölçerken 100 santimetre, 1 metreye eşittir.'),
      y('1 kilogram 100 gramdır.', '1 kilogram 1000 gramdır.'),
      d('0 ÷ 5 işleminin sonucu 0 olur.', 'Elimizde hiç şeker yokken 5 arkadaşa paylaştırırsak her birine 0 şeker düşer.'),
    ],
  },
  {
    id: 'ataturk-cumhuriyet',
    title: 'Atatürk ve Cumhuriyet',
    description: 'Atatürk, Millî Mücadele ve Cumhuriyet bilgini sına',
    emoji: '🇹🇷',
    subject: 'Hayat Bilgisi',
    grades: [2, 3, 4],
    statements: [
      d('Mustafa Kemal Atatürk 1881 yılında Selanik\'te doğdu.', 'Atatürk 1881\'de Selanik\'te doğdu. Annesinin adı Zübeyde Hanım, babasının adı Ali Rıza Efendi\'dir.'),
      y('Cumhuriyet 23 Nisan 1920\'de ilan edildi.', '23 Nisan 1920\'de Türkiye Büyük Millet Meclisi açıldı. Cumhuriyet ise 29 Ekim 1923\'te ilan edildi.'),
      d('Atatürk, 23 Nisan\'ı çocuklara bayram olarak armağan etti.', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı dünya çocuklarının da katıldığı bir bayramdır.'),
      d('"Kemal" adını Mustafa\'ya matematik öğretmeni verdi.', 'Matematik öğretmeni Mustafa Bey, onun bu dersteki başarısını görünce ona "Kemal" adını verdi.'),
      y('Atatürk 19 Mayıs 1919\'da İzmir\'e çıkarak Millî Mücadele\'yi başlattı.', 'Atatürk 19 Mayıs 1919\'da Samsun\'a çıktı. İzmir, 9 Eylül 1922\'de düşmandan kurtarıldı.'),
      d('Türkiye Cumhuriyeti\'nin başkenti Ankara\'dır.', 'Ankara, 13 Ekim 1923\'te başkent oldu.'),
      y('İstiklâl Marşı\'nın şairi Ziya Gökalp\'tir.', 'İstiklâl Marşı\'nı Mehmet Âkif Ersoy yazdı. Marş 12 Mart 1921\'de kabul edildi.'),
      d('Cumhuriyet yönetiminde halk, yöneticilerini seçimle belirler.', 'Cumhuriyette egemenlik milletindir; halk seçimlerle milletvekillerini ve yöneticilerini seçer.'),
      y('Kurtuluş Savaşı\'nda sadece askerler savaştı, halk hiç yardım etmedi.', 'Kadın, erkek, genç, yaşlı herkes cepheye cephane taşıdı ve yardım etti. Zafer milletçe kazanıldı.'),
      d('30 Ağustos Zafer Bayramı, Büyük Taarruz\'un kazanılmasını kutlar.', '30 Ağustos 1922\'de Başkomutanlık Meydan Muharebesi kazanıldı. Bu gün Zafer Bayramı olarak kutlanır.'),
      y('Atatürk 10 Kasım 1938\'de Ankara\'da vefat etti.', 'Atatürk 10 Kasım 1938\'de İstanbul\'da, Dolmabahçe Sarayı\'nda vefat etti.'),
      d('Harf İnkılabı ile Latin harflerine geçildi.', '1928\'de kabul edilen yeni Türk alfabesi Türkçenin seslerine daha uygundur ve okuma yazmayı kolaylaştırdı.'),
      y('Türk kadınları seçme ve seçilme hakkını hiç kazanamadı.', 'Cumhuriyet döneminde Türk kadınları seçme ve seçilme hakkını kazandı; milletvekili seçimlerinde 1934\'te bu hak tanındı.'),
    ],
  },
  {
    id: 'miknatis-elektrik',
    title: 'Mıknatıs ve Elektrik',
    description: 'Mıknatıslar, elektrik devreleri ve güvenlik',
    emoji: '🧲',
    subject: 'Fen Bilimleri',
    grades: [3, 4],
    statements: [
      d('Mıknatısın aynı kutupları birbirini iter.', 'N ile N ya da S ile S yaklaştırılınca mıknatıslar birbirini iter; farklı kutuplar ise çeker.'),
      y('Mıknatıs tahta ve plastiği çeker.', 'Mıknatıs demir, nikel ve kobalt içeren maddeleri çeker. Tahta, plastik ve cam çekilmez.'),
      d('Bir mıknatıs ikiye bölünürse her parçanın yine iki kutbu olur.', 'Mıknatıs kaç parçaya bölünürse bölünsün her parçada N ve S kutbu bulunur.'),
      y('Pusulanın iğnesi her zaman doğuyu gösterir.', 'Pusulanın iğnesi küçük bir mıknatıstır ve kuzey-güney yönünü gösterir.'),
      d('Basit bir elektrik devresinde pil, enerji kaynağıdır.', 'Pil devreye enerji sağlar; kablolar iletir, ampul ise elektrik enerjisini ışığa dönüştürür.'),
      y('Anahtar açıkken devredeki ampul yanar.', 'Anahtar açıkken devre tamamlanmaz ve akım geçmez. Ampulün yanması için anahtarın kapalı olması gerekir.'),
      d('Islak elle prize dokunmak tehlikelidir.', 'Su elektriği iletir; ıslak elle prize ya da elektrikli araca dokunmak elektrik çarpmasına neden olabilir.'),
      y('Prize metal bir çatal sokmak elektriği kontrol etmenin güvenli bir yoludur.', 'Metaller elektriği iletir. Prize hiçbir cisim sokulmaz; bu çok tehlikelidir.'),
      d('Güneş ve rüzgâr yenilenebilir enerji kaynaklarıdır.', 'Güneş ve rüzgâr tükenmez ve çevreyi kirletmez. Kömür ve petrol ise tükenebilir kaynaklardır.'),
      y('Kullanılmayan cihazların fişini prizde bırakmak elektrik tasarrufu sağlar.', 'Prizde bırakılan bazı cihazlar kapalıyken bile elektrik harcar. Kullanmadığımız cihazların fişini çekmeliyiz.'),
      d('Buzdolabı kapağının contasında mıknatıs vardır.', 'Contadaki mıknatıs kapağın sıkıca kapanmasını sağlar ve soğuğun kaçmasını önler.'),
      y('Pille çalışan oyuncaklar şehir elektriğine bağlanmadan çalışamaz.', 'Pil kendi içinde enerji depolar; pille çalışan oyuncaklar prize bağlanmadan çalışır.'),
      d('Atık piller özel toplama kutularına atılmalıdır.', 'Piller doğaya zarar veren maddeler içerir. Bu yüzden çöpe değil atık pil kutularına atılır.'),
    ],
  },
  {
    id: 'yazim-noktalama',
    title: 'Yazım ve Noktalama',
    description: 'Büyük harf, noktalama ve yazım kurallarını sına',
    emoji: '✍️',
    subject: 'Türkçe',
    grades: [3, 4],
    statements: [
      d('Cümleler büyük harfle başlar.', 'Her cümlenin ilk harfi büyük yazılır.'),
      y('Soru cümlelerinin sonuna nokta konur.', 'Soru cümlelerinin sonuna soru işareti (?) konur.'),
      d('Kişi adları büyük harfle başlar.', 'Ali, Ece, Atatürk gibi kişi adları büyük harfle yazılır.'),
      d('Özel adlara gelen ekler kesme işaretiyle ayrılır.', 'Örneğin Ankara\'ya, Ece\'nin, Türkiye\'den yazarız.'),
      y('"Bir şey" sözcüğü bitişik yazılır.', '"Bir şey" her zaman ayrı yazılır.'),
      d('Sıralanan sözcükler arasına virgül konur.', 'Örnek: Elma, armut ve kiraz aldım.'),
      y('Ünlem işareti yalnızca soru sorarken kullanılır.', 'Ünlem işareti (!) sevinç, korku, şaşırma gibi duyguları bildiren cümlelerin sonuna konur.'),
      d('"de" bağlacı ayrı yazılır.', 'Örnek: Ben de geleceğim. Bulunma bildiren -de eki ise bitişik yazılır: Evde kaldım.'),
      y('"Herkez" sözcüğünün doğru yazılışı budur.', 'Doğru yazılış "herkes"tir.'),
      d('Başkasının sözü aynen aktarılırken tırnak işareti kullanılır.', 'Örnek: Annem "Ödevini bitir." dedi.'),
      y('Gün ve ay adları cümle içinde her zaman büyük harfle başlar.', 'Belirli bir tarih bildirmeyen gün ve ay adları küçük harfle yazılır: "Her pazartesi kütüphaneye giderim." Belirli bir tarih bildiriyorsa büyük harfle başlar: "29 Ekim 1923 Pazartesi".'),
      d('Kısaltmalardan sonra gelen ekler kesme işaretiyle ayrılır.', 'Örnek: TBMM\'de, TDK\'ye yazarız.'),
      y('"Yanlız" sözcüğünün doğru yazılışı budur.', 'Doğru yazılış "yalnız"dır; sözcük "yalın" kökünden gelir.'),
    ],
  },
  {
    id: 'harita-yon',
    title: 'Harita ve Yönler',
    description: 'Yön bulma ve harita okuma bilgini sına',
    emoji: '🧭',
    subject: 'Sosyal Bilgiler',
    grades: [3, 4],
    statements: [
      d('Haritalarda kuzey yönü genellikle üst taraftadır.', 'Haritalar çoğunlukla kuzey üste gelecek şekilde çizilir; güney alt, doğu sağ, batı sol taraftadır.'),
      y('Güneş her sabah batıdan doğar.', 'Güneş doğudan doğar, batıdan batar.'),
      d('Ana yönler kuzey, güney, doğu ve batıdır.', 'Ara yönler ise kuzeydoğu, kuzeybatı, güneydoğu ve güneybatıdır.'),
      y('Pusula yön bulmaya yaramaz.', 'Pusulanın iğnesi kuzeyi gösterir; böylece diğer yönleri de buluruz.'),
      d('Ülkemizde öğle vakti Güneş güney yönündedir.', 'Kuzey yarım kürede olduğumuz için öğle vakti Güneş gökyüzünün güney tarafında görünür.'),
      y('Haritada mavi renk genellikle dağları gösterir.', 'Haritalarda mavi renk deniz, göl ve akarsuları; kahverengi tonlar ise yüksek yerleri gösterir.'),
      d('Kroki, bir yerin kuşbakışı basit bir çizimidir.', 'Krokiler ölçek kullanılmadan, yerlerin birbirine göre konumunu gösteren basit çizimlerdir.'),
      y('Ağaç gövdelerindeki yosunlar genellikle güney tarafta yoğundur.', 'Yosunlar nemli ve az güneş alan kuzey tarafta daha yoğundur.'),
      d('Türkiye üç tarafı denizlerle çevrili bir ülkedir.', 'Türkiye\'nin kuzeyinde Karadeniz, batısında Ege Denizi, güneyinde Akdeniz bulunur.'),
      y('Akdeniz Türkiye\'nin kuzeyindedir.', 'Akdeniz güneyimizdedir. Kuzeyimizde Karadeniz vardır.'),
      d('Kuzeye bakan bir kişinin sağ tarafı doğudur.', 'Kuzeye dönünce sağımız doğu, solumuz batı, arkamız güney olur.'),
      y('Haritalarda kullanılan işaretlerin anlamı hiçbir yerde yazmaz.', 'Haritadaki işaretlerin anlamları lejant (açıklama) bölümünde gösterilir.'),
    ],
  },
  {
    id: 'afet-cevre',
    title: 'Afetler ve Çevre',
    description: 'Afetlere hazırlık ve çevreyi koruma bilgini sına',
    emoji: '🌍',
    subject: 'Hayat Bilgisi',
    grades: [2, 3, 4],
    statements: [
      d('Deprem anında çök, kapan, tutun hareketi yapılır.', 'Sağlam bir eşyanın yanında çöker, başımızı ve ensemizi korur, tutunuruz.'),
      y('Deprem sırasında asansörle binadan çıkmak en güvenli yoldur.', 'Deprem sırasında asansör kullanılmaz; elektrik kesilebilir ve asansör durabilir.'),
      d('Deprem çantasında su, el feneri ve düdük bulunmalıdır.', 'Deprem çantası afet sonrası ilk saatlerde ihtiyaç duyacağımız malzemeleri içerir.'),
      y('Dere yataklarına ev yapmak selden korur.', 'Dere yatakları sel suyunun geçtiği yerlerdir; buralara yapı yapmak tehlikelidir.'),
      d('Ağaçlar toprağın kaymasını ve selleri azaltır.', 'Ağaç kökleri toprağı tutar ve suyu emer.'),
      y('Orman yangınları sadece kendiliğinden çıkar, insanlar neden olmaz.', 'Orman yangınlarının çoğu söndürülmeyen ateş, sigara ve cam atıkları gibi insan kaynaklı nedenlerle çıkar.'),
      d('Acil durumlarda 112 aranır.', '112 Acil Çağrı Merkezi yangın, kaza ve sağlık gibi acil durumlarda tek numaradan hizmet verir.'),
      y('Atıkları ayrıştırmak çevreye hiçbir fayda sağlamaz.', 'Ayrıştırılan atıklar geri dönüştürülür; böylece doğal kaynaklar korunur ve çöp azalır.'),
      d('Dişlerimizi fırçalarken musluğu kapatmak su tasarrufu sağlar.', 'Musluğu açık bırakmak her dakika litrelerce suyun boşa akması demektir.'),
      y('Çığ, yazın sıcak havalarda kumsallarda görülen bir afettir.', 'Çığ, karlı ve dik dağ yamaçlarında büyük kar kütlelerinin kaymasıdır.'),
      d('Toplanma alanları afet sonrası güvenle bekleyebileceğimiz açık alanlardır.', 'Yaşadığımız yerin toplanma alanını önceden öğrenmeliyiz.'),
      y('Pilleri çöpe atmak doğaya zarar vermez.', 'Piller toprağa ve suya zarar veren maddeler içerir; atık pil kutularına atılmalıdır.'),
    ],
  },
];

export function trueFalseSetById(id: string): TrueFalseSet | undefined {
  return TRUEFALSE_SETS.find((s) => s.id === id);
}

/**
 * Statements for one round: random, but with at least MIN_EACH_ANSWER true and
 * false ones (when the set has them) so "always tap Doğru" never wins.
 */
export function statementsForGame(
  set: Pick<TrueFalseSet, 'statements'> & { id?: string },
  rng: () => number = Math.random,
  count = STATEMENTS_PER_GAME
): TrueFalseStatement[] {
  const poolKey = rng === Math.random && set.id ? `tf_${set.id}` : undefined;
  const all = orderUnseenFirst(poolKey, set.statements, (s) => s.text, rng);
  const n = Math.min(count, all.length);
  const picked = all.slice(0, n);
  const rest = all.slice(n);
  for (const want of [true, false]) {
    const target = Math.min(MIN_EACH_ANSWER, all.filter((s) => s.answer === want).length, n);
    while (picked.filter((s) => s.answer === want).length < target) {
      const inIdx = rest.findIndex((s) => s.answer === want);
      // Swap out one of the over-represented kind (from the end, so the order stays random).
      const outIdx = picked.map((s) => s.answer !== want).lastIndexOf(true);
      if (inIdx < 0 || outIdx < 0) break;
      const [incoming] = rest.splice(inIdx, 1);
      rest.push(picked[outIdx]);
      picked[outIdx] = incoming;
    }
  }
  markSeen(poolKey, picked, set.statements.length, (s) => s.text);
  return shuffled(rng, picked);
}

/** Points for a correct answer: 100, up to +50 for speed, up to +50 for a streak. */
export function trueFalsePoints(elapsedMs: number, streakBefore: number, limitMs = STATEMENT_MS): number {
  const speedBonus = Math.round(50 * Math.max(0, Math.min(1, 1 - elapsedMs / limitMs)));
  const streakBonus = Math.min(50, 10 * Math.max(0, streakBefore));
  return 100 + speedBonus + streakBonus;
}

export function answerLabel(answer: boolean): string {
  return answer ? 'Doğru' : 'Yanlış';
}
