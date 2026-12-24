// OTOMATIK KOPYA: OdivonSchool/src/app/core/ottoman-history.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
export type OttomanEraId = 'kurulus' | 'yukselme' | 'duraklama' | 'gerileme' | 'dagilma';

export interface OttomanEra {
  id: OttomanEraId;
  name: string;
  shortName: string;
  years: string;
  startYear: number;
  endYear: number;
  accent: string;
  accentSoft: string;
  badgeBg: string;
  capital: string;
  summary: string;
  highlights: string[];
}

export interface SultanEvent {
  year: string;
  title: string;
  detail: string;
}

export interface OttomanSultan {
  order: number;
  slug: string;
  name: string;
  epithet: string;
  eraId: OttomanEraId;
  reignStart: number;
  reignEnd: number;
  reignLabel: string;
  reignYears: number;
  birthYear: string;
  deathYear: string;
  birthPlace: string;
  father: string;
  mother: string;
  capital: string;
  mahlas?: string;
  summary: string;
  lifeStory: string;
  keyEvents: SultanEvent[];
  legacy: string;
  quote?: string;
  examTip: string;
}

export const OTTOMAN_ERAS: readonly OttomanEra[] = [
  {
    id: 'kurulus',
    name: 'Kuruluş Dönemi',
    shortName: 'Kuruluş',
    years: '1299 – 1453',
    startYear: 1299,
    endYear: 1453,
    accent: '#0d9488',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    badgeBg: '#ccfbf1',
    capital: 'Söğüt → Bursa → Edirne',
    summary:
      'Söğüt’te küçük bir uç beyliği olarak doğan Osmanlı, Bizans’a karşı gaza politikası, iskân siyaseti ve güçlü devlet teşkilatıyla kısa sürede Balkanlar ve Anadolu’nun hâkimi oldu.',
    highlights: [
      '1299’da bağımsızlık ve beylikten devlete geçiş',
      'Rumeli’ye geçiş (Çimpe Kalesi) ve Balkan fetihleri',
      '1402 Ankara Savaşı ve 11 yıllık Fetret Devri’nin aşılması',
      'Devşirme, tımar ve yeniçeri teşkilatının kurulması',
    ],
  },
  {
    id: 'yukselme',
    name: 'Yükselme Dönemi',
    shortName: 'Yükselme',
    years: '1453 – 1579',
    startYear: 1453,
    endYear: 1579,
    accent: '#b45309',
    accentSoft: 'rgba(180, 83, 9, 0.13)',
    badgeBg: '#fef3c7',
    capital: 'İstanbul (Kostantiniyye)',
    summary:
      'İstanbul’un fethiyle imparatorluğa dönüşen Osmanlı; Avrupa, Asya ve Afrika’da üç kıtaya hükmeden, Akdeniz’i bir Türk gölü hâline getiren ve bilim-sanatta altın çağını yaşayan cihan devleti oldu.',
    highlights: [
      '1453 İstanbul’un Fethi ile Orta Çağ’ın kapanıp Yeni Çağ’ın açılması',
      'Mısır Seferi (1517) ile Halifeliğin Osmanlı’ya geçmesi',
      'Mohaç, Preveze ve Rodos zaferleriyle zirve gücü',
      'Mimar Sinan, Bâkî ve Fuzûlî ile kültür-sanat şaheserleri',
    ],
  },
  {
    id: 'duraklama',
    name: 'Duraklama Dönemi',
    shortName: 'Duraklama',
    years: '1579 – 1699',
    startYear: 1579,
    endYear: 1699,
    accent: '#991b1b',
    accentSoft: 'rgba(153, 27, 27, 0.12)',
    badgeBg: '#fee2e2',
    capital: 'İstanbul',
    summary:
      'Sokulllu Mehmed Paşa’nın ölümünden Karlofça Antlaşması’na uzanan bu dönemde devlet doğal sınırlarına ulaştı; iç isyanlar, tımar sistemindeki bozulmalar ve uzun savaşlara rağmen ıslahat arayışları başladı.',
    highlights: [
      'Ekber ve Erşed sistemiyle veraset yasasında köklü değişiklik',
      'Celâlî isyanları ve yeniçeri ocağında disiplin sorunları',
      'IV. Murad ve Köprülüler döneminde merkezi otoritenin yeniden sağlanması',
      'II. Viyana Kuşatması (1683) ve Karlofça Antlaşması (1699)',
    ],
  },
  {
    id: 'gerileme',
    name: 'Gerileme Dönemi',
    shortName: 'Gerileme',
    years: '1699 – 1792',
    startYear: 1699,
    endYear: 1792,
    accent: '#6d28d9',
    accentSoft: 'rgba(109, 40, 217, 0.12)',
    badgeBg: '#ede9fe',
    capital: 'İstanbul',
    summary:
      'Karlofça ile ilk kez büyük toprak kaybı yaşayan Osmanlı, önce kaybettiği yerleri geri alma, ardından mevcut sınırları koruma siyaseti izledi; Lale Devri ile ilk kez Batı’nın teknik üstünlüğü örnek alındı.',
    highlights: [
      'Lale Devri (1718–1730) ve İbrahim Müteferrika’nın ilk Türk matbaası',
      'Batı tarzı askerî okulların (Hendesehane, Mühendishane) açılması',
      '1774 Küçük Kaynarca Antlaşması ve Kırım’ın kaybı',
      '1792 Yaş Antlaşması ile Gerileme Dönemi’nin kapanması',
    ],
  },
  {
    id: 'dagilma',
    name: 'Dağılma Dönemi',
    shortName: 'Dağılma',
    years: '1792 – 1922',
    startYear: 1792,
    endYear: 1922,
    accent: '#1e3a8a',
    accentSoft: 'rgba(30, 58, 138, 0.12)',
    badgeBg: '#dbeafe',
    capital: 'İstanbul',
    summary:
      'Fransız İhtilali’nin yaydığı milliyetçilik akımı ve büyük devletlerin rekabeti karşısında denge politikası izleyen Osmanlı; Tanzimat, Islahat ve Meşrutiyet hamleleriyle modernleşmeye çalıştı, 1922’de saltanatın kaldırılmasıyla tarih sahnesinden çekildi.',
    highlights: [
      'Nizam-ı Cedid, Vaka-i Hayriye ve köklü devlet modernleşmesi',
      'Tanzimat (1839), Islahat (1856) ve Kanun-ı Esasi (1876)',
      'Trablusgarp, Balkan ve I. Dünya Savaşları',
      '1 Kasım 1922’de saltanatın kaldırılması ve Cumhuriyet’e giden yol',
    ],
  },
];

export const OTTOMAN_SULTANS: readonly OttomanSultan[] = [
  // ======================== 1. KURULUŞ DÖNEMİ (1299–1453) ========================
  {
    order: 1,
    slug: 'osman-gazi',
    name: 'Osman Gazi',
    epithet: 'Osmanlı Devleti’nin Kurucusu · Fahreddin',
    eraId: 'kurulus',
    reignStart: 1299,
    reignEnd: 1326,
    reignLabel: '1299 – 1326',
    reignYears: 27,
    birthYear: '1258',
    deathYear: '1326',
    birthPlace: 'Söğüt',
    father: 'Ertuğrul Gazi',
    mother: 'Halime Hatun',
    capital: 'Söğüt / Karacahisar',
    summary:
      'Kayı boyunun beyi Ertuğrul Gazi’nin oğlu olan Osman Gazi, Anadolu Selçuklu’nun zayıflamasıyla 1299’da Osmanlı Beyliği’nin bağımsızlığını ilan etti.',
    lifeStory:
      'Gençliğinden itibaren Ahî lideri Şeyh Edebâli’nin manevi rehberliğinde yetişen Osman Gazi, onun kızı Bala Hatun ile evlenerek Ahî teşkilatının güçlü desteğini aldı. Bizans tekfurlarına karşı gaza ve adalet odaklı akınlar düzenledi; fethedilen yerlerde yerli halka hoşgörü göstererek kalıcı hâkimiyetin temelini attı. Ömrünün son yıllarında Bursa kuşatmasını yönetti ve şehrin fethini göremeden vefat etti.',
    keyEvents: [
      { year: '1288', title: 'Karacahisar’ın Fethi', detail: 'İlk kez adına hutbe okuttu ve kadı atadı.' },
      { year: '1299', title: 'Bağımsızlık İlanı', detail: 'Osmanlı Beyliği resmen bağımsız bir devlet hâline geldi.' },
      { year: '1302', title: 'Koyunhisar (Bapheus) Savaşı', detail: 'Bizans ile yapılan ilk düzenli meydan savaşını kazandı.' },
      { year: '1326', title: 'Bursa Kuşatması', detail: 'Oğlu Orhan Gazi’ye Bursa’nın fethini vasiyet ederek vefat etti.' },
    ],
    legacy:
      'İlk Osmanlı bakır akçesini bastırdı, ilk vergi (baç) uygulamasını başlattı ve adaletli yönetim geleneğini kurdu. Türbesi Bursa Tophane’dedir.',
    quote: 'Ey oğul! Beysin! Bundan sonra öfke bize, uysallık sana; güceniklik bize, gönül almak sana; suçlamak bize, katlanmak sana…',
    examTip:
      'Bizans ile yapılan ilk savaş Koyunhisar (1302), ilk Osmanlı parası ise Osman Gazi döneminde basılan bakır akçedir.',
  },
  {
    order: 2,
    slug: 'orhan-gazi',
    name: 'Orhan Gazi',
    epithet: 'İhtiyarüddin · Sultanü’l-Guzât',
    eraId: 'kurulus',
    reignStart: 1326,
    reignEnd: 1362,
    reignLabel: '1326 – 1362',
    reignYears: 36,
    birthYear: '1281',
    deathYear: '1362',
    birthPlace: 'Söğüt',
    father: 'Osman Gazi',
    mother: 'Malhun Hatun',
    capital: 'Bursa',
    summary:
      'Bursa’yı fethedip başkent yapan Orhan Gazi, Osmanlı’yı beylikten düzenli teşkilatlı bir devlete dönüştürdü ve Rumeli’ye ilk kez ayak bastı.',
    lifeStory:
      'Babası Osman Gazi’nin vasiyetiyle 1326’da Bursa’yı fetheden Orhan Gazi, kardeşi Alâeddin Paşa ile birlikte devletin ilk kurumsal yapılarını inşa etti. Karesioğulları Beyliği’ni topraklarına katarak Anadolu Türk siyasi birliği yolunda ilk adımı attı ve ilk Osmanlı donanmasına kavuştu. Bizans’taki taht kavgalarına destek vererek Gelibolu’daki Çimpe Kalesi’ni aldı ve Rumeli fetihlerini başlattı.',
    keyEvents: [
      { year: '1326', title: 'Bursa’nın Fethi', detail: 'Şehir fethedilerek Osmanlı’nın ilk büyük başkenti yapıldı.' },
      { year: '1329', title: 'Palekanon (Maltepe) Savaşı', detail: 'Bizans ordusu yenildi; İznik (1331) ve İzmit (1337) fethedildi.' },
      { year: '1345', title: 'Karesioğulları’nın Alınması', detail: 'Anadolu Türk birliği için ilk adım atıldı ve donanma kazanıldı.' },
      { year: '1353', title: 'Çimpe Kalesi’nin Alınması', detail: 'Osmanlı ordusu ilk kez Rumeli’ye (Avrupa yakasına) geçti.' },
    ],
    legacy:
      'İlk düzenli ordu (Yaya ve Müsellem), ilk Divan-ı Hümayun, ilk vezirlik makamı, ilk medrese (İznik Medresesi) ve ilk gümüş akçe onun döneminde kuruldu.',
    examTip:
      '“İlk”lerin padişahıdır: İlk düzenli ordu, ilk medrese (İznik), ilk divan, ilk tersane (Karamürsel) ve Rumeli’ye ilk geçiş (Çimpe Kalesi).',
  },
  {
    order: 3,
    slug: 'birinci-murad',
    name: 'I. Murad',
    epithet: 'Murad Hüdâvendigâr',
    eraId: 'kurulus',
    reignStart: 1362,
    reignEnd: 1389,
    reignLabel: '1362 – 1389',
    reignYears: 27,
    birthYear: '1326',
    deathYear: '1389',
    birthPlace: 'Bursa',
    father: 'Orhan Gazi',
    mother: 'Nilüfer Hatun',
    capital: 'Bursa → Edirne',
    summary:
      'Edirne’yi fethedip başkent yapan I. Murad, Balkanlar’da kalıcı Osmanlı hâkimiyetini kurdu ve Yeniçeri Ocağı ile Kapıkulu sistemini tesis etti.',
    lifeStory:
      'Tahta çıktıktan kısa süre sonra Edirne’yi alarak başkenti Rumeli’ye taşıyan I. Murad, Balkanlar’daki Haçlı ittifaklarına karşı Sırpsındığı ve I. Kosova zaferlerini kazandı. Anadolu’da Germiyanoğulları’ndan çeyiz, Hamitoğulları’ndan para yoluyla toprak alarak barışçıl genişleme politikası uyguladı. I. Kosova Meydan Savaşı’nı kazandıktan sonra savaş meydanını gezerken Sırp soylusu Miloš Obilić tarafından şehit edildi.',
    keyEvents: [
      { year: '1363', title: 'Edirne’nin Fethi', detail: 'Sazlıdere Savaşı sonrası Edirne alındı ve başkent yapıldı.' },
      { year: '1364', title: 'Sırpsındığı Savaşı', detail: 'Osmanlı ile Haçlılar arasındaki ilk savaş zaferle sonuçlandı.' },
      { year: '1371', title: 'Çirmen Savaşı', detail: 'Makedonya’nın kapıları Osmanlı’ya açıldı.' },
      { year: '1389', title: 'I. Kosova Savaşı', detail: 'Osmanlı ordusu ilk kez top kullandı; zafer sonrası I. Murad şehit düştü.' },
    ],
    legacy:
      'Yeniçeri Ocağı, Rumeli Beylerbeyliği, Kazaskerlik, Defterdarlık ve Tımar sistemi onun döneminde kuruldu. Savaş meydanında şehit olan tek Osmanlı padişahıdır.',
    examTip:
      '“Ülke padişah ve oğullarının ortak malıdır” anlayışını getirerek merkezi otoriteyi güçlendirdi; ilk Haçlı savaşı (Sırpsındığı) onun dönemindedir.',
  },
  {
    order: 4,
    slug: 'yildirim-bayezid',
    name: 'I. Bayezid',
    epithet: 'Yıldırım Bayezid · Sultân-ı İklîm-i Rûm',
    eraId: 'kurulus',
    reignStart: 1389,
    reignEnd: 1402,
    reignLabel: '1389 – 1402',
    reignYears: 13,
    birthYear: '1360',
    deathYear: '1403',
    birthPlace: 'Edirne',
    father: 'I. Murad',
    mother: 'Gülçiçek Hatun',
    capital: 'Edirne / Bursa',
    summary:
      'Savaş meydanlarındaki olağanüstü hızı nedeniyle “Yıldırım” unvanını alan I. Bayezid, İstanbul’u kuşatan ilk padişah oldu ve Anadolu Türk birliğini büyük ölçüde sağladı.',
    lifeStory:
      'Babası I. Murad’ın Kosova’da şehit olması üzerine savaş alanında tahta çıktı. Kısa sürede Anadolu beyliklerinin çoğunu Osmanlı’ya bağladı ve Anadolu Beylerbeyliği’ni kurdu. 1396’da büyük bir Haçlı ordusunu Niğbolu’da bozguna uğrattı ve İstanbul’u dört kez kuşattı; kuşatma için Anadolu Hisarı’nı yaptırdı. 1402’de Timur ile yapılan Ankara Savaşı’nda yenilerek esir düştü ve 1403’te Akşehir’de vefat etti.',
    keyEvents: [
      { year: '1391', title: 'İstanbul’un İlk Kuşatması', detail: 'Tarihte İstanbul’u kuşatan ilk Osmanlı padişahı oldu.' },
      { year: '1395', title: 'Anadolu Hisarı’nın İnşası', detail: 'Boğaz’dan Bizans’a gelecek yardımları kesmek için Güzelcehisar’ı yaptırdı.' },
      { year: '1396', title: 'Niğbolu Savaşı', detail: 'Avrupa’nın büyük Haçlı ordusu kesin yenilgiye uğratıldı.' },
      { year: '1402', title: 'Ankara Savaşı', detail: 'Timur’a karşı kaybedilen savaş sonrası 11 yıllık Fetret Devri başladı.' },
    ],
    legacy:
      'Bursa Ulu Camii, Yıldırım Külliyesi ve Anadolu Hisarı gibi abidevi eserler bıraktı. İlk kez Gelibolu’da büyük bir tersane kurdurdu.',
    examTip:
      'Niğbolu zaferi sonrası Abbasi Halifesi tarafından “Sultân-ı İklîm-i Rûm” (Anadolu Diyarının Sultanı) unvanı verildi.',
  },
  {
    order: 5,
    slug: 'celebi-mehmed',
    name: 'I. Mehmed',
    epithet: 'Çelebi Mehmed · Devletin İkinci Kurucusu',
    eraId: 'kurulus',
    reignStart: 1413,
    reignEnd: 1421,
    reignLabel: '1413 – 1421',
    reignYears: 8,
    birthYear: '1389',
    deathYear: '1421',
    birthPlace: 'Bursa',
    father: 'I. Bayezid',
    mother: 'Devlet Hatun',
    capital: 'Edirne / Bursa',
    summary:
      'Ankara Savaşı’nın ardından 11 yıl süren Fetret Devri’ni sonlandırarak dağılma tehlikesi geçiren Osmanlı Devleti’ni yeniden ayağa kaldırdı.',
    lifeStory:
      'Fetret Devri boyunca kardeşleri İsa, Süleyman ve Musa Çelebilerle giriştiği taht mücadelesini 1413’te kazanarak tek başına hükümdar oldu. Anadolu’da yeniden kurulan beyliklerle dengeli ilişkiler kurdu, Balkanlar’da Osmanlı otoritesini tazeledi. Venediklilerle ilk deniz savaşını yaptı ve devlet içindeki Şeyh Bedreddin ile Düzmece Mustafa isyanlarını bastırdı.',
    keyEvents: [
      { year: '1413', title: 'Fetret Devri’nin Sona Ermesi', detail: 'Kardeşler arasındaki taht kavgalarını bitirip birliği yeniden sağladı.' },
      { year: '1416', title: 'İlk Osmanlı-Venedik Deniz Savaşı', detail: 'Çalı Bey komutasındaki Osmanlı donanması Venedik ile karşılaştı.' },
      { year: '1416', title: 'Şeyh Bedreddin İsyanı', detail: 'Osmanlı tarihindeki ilk dinî-sosyal nitelikli isyan bastırıldı.' },
      { year: '1419', title: 'Eflak’ın Vergiye Bağlanması', detail: 'Balkanlar’daki Osmanlı hâkimiyeti yeniden pekiştirildi.' },
    ],
    legacy:
      'Bursa’daki eşsiz çinileriyle ünlü Yeşil Camii ve Yeşil Türbe’yi yaptırdı. Devletin dağılmasını önlediği için “İkinci Kurucu” olarak anılır.',
    examTip:
      'Fetret Devri’ni bitirdiği için “Devletin İkinci Kurucusu” sayılır; ilk deniz savaşı (Venedik, 1416) ve Şeyh Bedreddin İsyanı onun dönemindedir.',
  },
  {
    order: 6,
    slug: 'ikinci-murad',
    name: 'II. Murad',
    epithet: 'Koca Murad · Hayır Babası',
    eraId: 'kurulus',
    reignStart: 1421,
    reignEnd: 1451,
    reignLabel: '1421–1444 · 1446–1451',
    reignYears: 28,
    birthYear: '1404',
    deathYear: '1451',
    birthPlace: 'Amasya',
    father: 'I. Mehmed',
    mother: 'Emine Hatun',
    capital: 'Edirne',
    mahlas: 'Murâdî',
    summary:
      'Varna ve II. Kosova zaferleriyle Balkanlar’ın kesin olarak Türk yurdu olmasını sağlayan II. Murad, kendi isteğiyle tahttan çekilen ilk padişahtır.',
    lifeStory:
      'Henüz 17 yaşında tahta çıkan II. Murad, İstanbul’u kuşattı ve Anadolu beyliklerinin çoğunu yeniden Osmanlı’ya bağladı. 1444’te Edirne-Segedin Antlaşması’nı imzaladıktan sonra tahtı 12 yaşındaki oğlu II. Mehmed’e bırakarak Manisa’ya çekildi. Ancak Haçlıların antlaşmayı bozması üzerine yeniden ordunun başına geçip Varna (1444) ve II. Kosova (1448) zaferlerini kazandı.',
    keyEvents: [
      { year: '1444', title: 'Edirne-Segedin Antlaşması', detail: 'Osmanlı’nın Macarlarla imzaladığı ilk büyük barış antlaşması.' },
      { year: '1444', title: 'Varna Savaşı', detail: 'Antlaşmayı bozan Haçlı ordusu kesin bir yenilgiye uğratıldı.' },
      { year: '1446', title: 'Buçuktepe İsyanı', detail: 'Osmanlı tarihindeki ilk yeniçeri isyanı çıktı; II. Murad tekrar tahta döndü.' },
      { year: '1448', title: 'II. Kosova Savaşı', detail: 'Balkanlar’daki Türk hâkimiyeti kesinleşti; Avrupa savunmaya çekildi.' },
    ],
    legacy:
      'Bursa Muradiye Külliyesi, Edirne Üç Şerefeli Camii ve Uzunköprü’yü inşa ettirdi. Türkçe bilim ve edebiyat eserlerinin yazılmasını teşvik etti.',
    examTip:
      'II. Kosova Savaşı (1448) ile Balkanlar kesin olarak Türk yurdu oldu (Anadolu için Miryokefalon ne ise Balkanlar için II. Kosova odur).',
  },

  // ======================== 2. YÜKSELME DÖNEMİ (1453–1579) ========================
  {
    order: 7,
    slug: 'fatih-sultan-mehmed',
    name: 'II. Mehmed',
    epithet: 'Fatih Sultan Mehmed · Ebü’l-Feth',
    eraId: 'yukselme',
    reignStart: 1451,
    reignEnd: 1481,
    reignLabel: '1444–1446 · 1451–1481',
    reignYears: 32,
    birthYear: '1432',
    deathYear: '1481',
    birthPlace: 'Edirne',
    father: 'II. Murad',
    mother: 'Hüma Hatun',
    capital: 'Edirne → İstanbul',
    mahlas: 'Avnî',
    summary:
      '21 yaşında İstanbul’u fethederek 1000 yıllık Bizans İmparatorluğu’na son veren Fatih Sultan Mehmed, çağ açıp çağ kapatan büyük bir komutan, bilgin ve devlet adamıdır.',
    lifeStory:
      'Akşemseddin, Molla Gürânî gibi büyük âlimlerden eğitim alan, birden fazla dil bilen ve mühendislik hesapları yapabilen II. Mehmed, 1451’de ikinci kez tahta geçti. Rumeli Hisarı’nı yaptırdı, Şahi toplarını döktürdü ve gemileri karadan Haliç’e indirerek 29 Mayıs 1453’te İstanbul’u fethetti. Ardından Sırbistan, Mora, Trabzon Rum İmparatorluğu, Bosna ve Kırım’ı alarak Karadeniz’i Türk gölüne çevirdi.',
    keyEvents: [
      { year: '1453', title: 'İstanbul’un Fethi', detail: 'Bizans yıkıldı, Osmanlı imparatorluk oldu; Orta Çağ kapandı, Yeni Çağ açıldı.' },
      { year: '1461', title: 'Trabzon’un Fethi', detail: 'Trabzon Rum İmparatorluğu’na son verilerek Bizans’ı diriltme umudu bitti.' },
      { year: '1473', title: 'Otlukbeli Savaşı', detail: 'Akkoyunlu hükümdarı Uzun Hasan yenilerek Doğu Anadolu güvenliği sağlandı.' },
      { year: '1475', title: 'Kırım’ın Fethi', detail: 'Karadeniz tamamen bir Türk gölü hâline geldi; İpek Yolu kontrol altına alındı.' },
    ],
    legacy:
      'Topkapı Sarayı, Fatih Külliyesi, Sahn-ı Seman Medreseleri ve Kapalıçarşı’yı kurdu. Kanunname-i Âl-i Osman ile devlet teşkilatını yazılı yasaya bağladı; Ali Kuşçu’yu İstanbul’a davet etti.',
    quote: 'Ya ben İstanbul’u alırım, ya İstanbul beni!',
    examTip:
      'Kanunname-i Âl-i Osman (kardeş katli, cülus bahşişi, müsadere), Divan başkanlığının sadrazama devredilmesi ve ilk altın para (Sultânî) Fatih dönemindedir.',
  },
  {
    order: 8,
    slug: 'ikinci-bayezid',
    name: 'II. Bayezid',
    epithet: 'Bayezid-i Velî · Sofu Bayezid',
    eraId: 'yukselme',
    reignStart: 1481,
    reignEnd: 1512,
    reignLabel: '1481 – 1512',
    reignYears: 31,
    birthYear: '1447',
    deathYear: '1512',
    birthPlace: 'Dimetoka',
    father: 'II. Mehmed',
    mother: 'Gülbahar Hatun',
    capital: 'İstanbul',
    mahlas: 'Adlî',
    summary:
      'Yükselme Dönemi içinde bir “dinlenme ve pekiştirme” devri yöneten II. Bayezid, Cem Sultan olayı nedeniyle Batı’da temkinli davrandı; bilim, kültür ve denizciliğe büyük önem verdi.',
    lifeStory:
      'Fatih’in vefatı sonrası kardeşi Cem Sultan ile yaşadığı taht mücadelesi, Cem’in Rodos Şövalyeleri’ne ve Papalık’a sığınmasıyla uluslararası bir soruna dönüştü. Bu süreçte fetihler yavaşlasa da Kili ve Akkerman alınarak Kırım ile kara bağlantısı sağlandı. 1492’de İspanya’dan sürülen Sefarad Yahudilerini Osmanlı gemileriyle kurtarıp topraklarına kabul etti. Şahkulu İsyanı sonrası oğlu Yavuz Sultan Selim lehine tahttan çekildi.',
    keyEvents: [
      { year: '1481', title: 'Cem Sultan Olayı', detail: 'İç sorun iken Avrupa’nın müdahalesiyle dış politikayı etkileyen bir meseleye dönüştü.' },
      { year: '1484', title: 'Kili ve Akkerman’ın Fethi', detail: 'Boğdan ve Kırım arasında kesintisiz kara bağlantısı kuruldu.' },
      { year: '1492', title: 'İspanya’dan Sefarad Göçü', detail: 'Kemal Reis komutasındaki gemilerle zulümden kaçan Yahudiler Osmanlı’ya getirildi.' },
      { year: '1511', title: 'Şahkulu İsyanı', detail: 'Safevî destekli ayaklanma Anadolu’da büyük sarsıntı yarattı.' },
    ],
    legacy:
      'İstanbul Beyazıt Camii ve Külliyesi, Edirne II. Bayezid Külliyesi (müzikle tedavi yapılan darüşşifa) ve Avarız vergisi uygulaması onun dönemindendir.',
    examTip:
      'Cem Sultan olayı yüzünden Yükselme içinde “Duraklama” gibi geçmiştir; 1509 “Küçük Kıyamet” İstanbul depremi de bu dönemdedir.',
  },
  {
    order: 9,
    slug: 'yavuz-sultan-selim',
    name: 'I. Selim',
    epithet: 'Yavuz Sultan Selim · Hâdimü’l-Haremeyn',
    eraId: 'yukselme',
    reignStart: 1512,
    reignEnd: 1520,
    reignLabel: '1512 – 1520',
    reignYears: 8,
    birthYear: '1470',
    deathYear: '1520',
    birthPlace: 'Amasya',
    father: 'II. Bayezid',
    mother: 'Gülbahar Hatun',
    capital: 'İstanbul',
    mahlas: 'Selîmî',
    summary:
      'Sekiz yıllık kısa saltanatına seksen yıllık iş sığdıran Yavuz Sultan Selim, tüm seferlerini doğuya ve güneye yaparak Osmanlı topraklarını yaklaşık 2,5 kat büyüttü ve Halifeliği Osmanlı’ya getirdi.',
    lifeStory:
      'Trabzon sancakbeyliği yıllarında Safevî tehlikesini yakından gören I. Selim, tahta geçer geçmez Doğu seferine çıktı ve 1514’te Çaldıran’da Şah İsmail’i yendi. Turnadağ Savaşı ile Dulkadiroğulları’na son vererek Anadolu Türk siyasi birliğini kesin olarak tamamladı. 1516 Mercidabık ve 1517 Ridaniye zaferleriyle Memlûk Devleti’ni yıkarak Suriye, Filistin, Mısır ve Hicaz’ı fethetti; Baharat Yolu’nu kontrol altına aldı.',
    keyEvents: [
      { year: '1514', title: 'Çaldıran Savaşı', detail: 'Safevî hükümdarı Şah İsmail yenildi; Doğu Anadolu Osmanlı’ya bağlandı.' },
      { year: '1515', title: 'Turnadağ Savaşı', detail: 'Dulkadiroğulları Beyliği alınarak Anadolu Türk siyasi birliği kesinleşti.' },
      { year: '1516', title: 'Mercidabık Savaşı', detail: 'Memlûk ordusu yenilerek Suriye ve Filistin fethedildi.' },
      { year: '1517', title: 'Ridaniye Savaşı & Mısır Seferi', detail: 'Memlûk Devleti yıkıldı; Halifelik ve Kutsal Emanetler İstanbul’a geldi.' },
    ],
    legacy:
      'Osmanlı hazinesini ağzına kadar doldurdu ve kendi mührüyle mühürledi. Haliç Tersanesi’ni (Tersane-i Âmire) kurarak büyük deniz gücünün altyapısını hazırladı.',
    quote: 'Benim altınla doldurduğum hazineyi, torunlarımdan her kim doldurabilirse kendi mührü ile mühürlesin; aksi hâlde Hazine-i Hümayun benim mührümle mühürlensin.',
    examTip:
      'Anadolu Türk birliğinin kesin sağlanması (Turnadağ, 1515) ve Halifeliğin Osmanlı’ya geçmesi (Mısır Seferi, 1517) Yavuz döneminin en çok sorulan iki maddesidir.',
  },
  {
    order: 10,
    slug: 'kanuni-sultan-suleyman',
    name: 'I. Süleyman',
    epithet: 'Kanuni Sultan Süleyman · Muhteşem Süleyman',
    eraId: 'yukselme',
    reignStart: 1520,
    reignEnd: 1566,
    reignLabel: '1520 – 1566',
    reignYears: 46,
    birthYear: '1494',
    deathYear: '1566',
    birthPlace: 'Trabzon',
    father: 'I. Selim',
    mother: 'Ayşe Hafsa Sultan',
    capital: 'İstanbul',
    mahlas: 'Muhibbî',
    summary:
      '46 yıl ile en uzun süre tahtta kalan Osmanlı padişahı olan Kanuni Sultan Süleyman döneminde Osmanlı Devleti siyasi, askerî, hukuki ve kültürel gücünün zirvesine ulaştı.',
    lifeStory:
      'Babası Yavuz’un bıraktığı güçlü hazine ve orduyla tahta çıkan I. Süleyman, Avrupa’da Belgrad’ı, Akdeniz’de Rodos’u fethetti. 1526 Mohaç Meydan Savaşı’nı yalnızca iki saatte kazanarak Macaristan’ı Osmanlı’ya bağladı ve 1529’da Viyana kapılarına dayandı. Barbaros Hayreddin Paşa ile 1538 Preveze Deniz Zaferi’ni kazanarak Akdeniz’i Türk gölü yaptı. 13. seferi olan Zigetvar Kuşatması sırasında 71 yaşında vefat etti.',
    keyEvents: [
      { year: '1521–1522', title: 'Belgrad ve Rodos’un Fethi', detail: 'Orta Avrupa ve Doğu Akdeniz’in kilit kapıları açıldı.' },
      { year: '1526', title: 'Mohaç Meydan Savaşı', detail: 'Macar ordusu 2 saatte mağlup edildi; Budin’e girildi.' },
      { year: '1535', title: 'Fransa’ya Kapitülasyonlar', detail: 'Avrupa Hristiyan birliğini bölmek için Fransa’ya ticari imtiyaz verildi.' },
      { year: '1538', title: 'Preveze Deniz Zaferi', detail: 'Barbaros Hayreddin Paşa Haçlı donanmasını yendi; Akdeniz Türk gölü oldu.' },
      { year: '1555', title: 'Amasya Antlaşması', detail: 'Osmanlı ile İran (Safevîler) arasındaki ilk resmî antlaşma imzalandı.' },
    ],
    legacy:
      'Mimar Sinan’ın inşa ettiği Süleymaniye Camii ve Külliyesi, kapsamlı kanunnameleri ve “Muhibbî” mahlasıyla yazdığı 2.700’ü aşkın gazelle tarihe damga vurdu.',
    quote: 'Halk içinde muteber bir nesne yok devlet gibi / Olmaya devlet cihanda bir nefes sıhhat gibi.',
    examTip:
      'En uzun süre tahtta kalan padişahtır (46 yıl). Preveze (1538), Mohaç (1526), ilk İran antlaşması (Amasya, 1555) ve Fransa’ya kapitülasyonlar onun dönemindedir.',
  },
  {
    order: 11,
    slug: 'ikinci-selim',
    name: 'II. Selim',
    epithet: 'Sarı Selim',
    eraId: 'yukselme',
    reignStart: 1566,
    reignEnd: 1574,
    reignLabel: '1566 – 1574',
    reignYears: 8,
    birthYear: '1524',
    deathYear: '1574',
    birthPlace: 'İstanbul',
    father: 'I. Süleyman',
    mother: 'Hürrem Sultan',
    capital: 'İstanbul',
    mahlas: 'Selîmî',
    summary:
      'Kanuni’nin ardından tahta çıkan II. Selim, devlet yönetiminde tecrübeli Sadrazam Sokullu Mehmed Paşa ile çalışarak Kıbrıs ve Tunus’un fethini gerçekleştirdi.',
    lifeStory:
      'Ordunun başında sefere çıkmayan ilk Osmanlı padişahı olarak bilinen II. Selim, devlet işlerini büyük ölçüde Sokullu Mehmed Paşa’ya bıraktı. Döneminde Doğu Akdeniz’in güvenliği için 1571’de Kıbrıs fethedildi. Buna tepki olarak kurulan Haçlı donanması İnebahtı’da Osmanlı donanmasını yaksa da kısa sürede yeni bir donanma inşa edildi ve 1574’te Tunus fethedildi.',
    keyEvents: [
      { year: '1569', title: 'Don-Volga Kanal Projesi', detail: 'Sokullu’nun Orta Asya ile bağlantı kurma girişimi başlatıldı.' },
      { year: '1571', title: 'Kıbrıs’ın Fethi', detail: 'Venedik’ten alınan ada ile Doğu Akdeniz tamamen güvenceye alındı.' },
      { year: '1571', title: 'İnebahtı Deniz Savaşı', detail: 'Haçlı donanması Osmanlı donanmasını yaktı; ancak donanma hızla yeniden kuruldu.' },
      { year: '1574', title: 'Tunus’un Fethi', detail: 'Kuzey Afrika’da Osmanlı hâkimiyeti güçlendirildi.' },
    ],
    legacy:
      'Mimar Sinan’ın “ustalık eserim” dediği Edirne Selimiye Camii, II. Selim’in emriyle inşa edildi.',
    quote: 'Biz Kıbrıs’ı almakla sizin kolunuzu kestik; siz İnebahtı’da donanmamızı yakmakla sadece sakalımızı tıraş ettiniz. (Sokullu Mehmed Paşa)',
    examTip:
      'Ordunun başında sefere çıkmayan ve İstanbul’da vefat eden ilk padişahtır; Selimiye Camii ve Kıbrıs’ın fethi (1571) onun dönemindedir.',
  },

  // ======================== 3. DURAKLAMA DÖNEMİ (1579–1699) ========================
  {
    order: 12,
    slug: 'ucuncu-murad',
    name: 'III. Murad',
    epithet: 'Sancaktan Yetişen Son Padişahlardan',
    eraId: 'duraklama',
    reignStart: 1574,
    reignEnd: 1595,
    reignLabel: '1574 – 1595',
    reignYears: 21,
    birthYear: '1546',
    deathYear: '1595',
    birthPlace: 'Manisa',
    father: 'II. Selim',
    mother: 'Nurbanu Sultan',
    capital: 'İstanbul',
    mahlas: 'Murâdî',
    summary:
      '1579’da Sokullu Mehmed Paşa’nın ölümüyle Duraklama Dönemi’ne girilen III. Murad devrinde, Ferhat Paşa Antlaşması ile Osmanlı Doğu’da en geniş sınırlarına ulaştı.',
    lifeStory:
      'Saltanatının ilk yılları Sokullu Mehmed Paşa’nın yönetiminde Yükselme devrinin devamı niteliğinde geçti; 1578’de Fas (Vadiüsseyl Savaşı) Osmanlı himayesine girdi. 1579’da Sokullu’nun vefatının ardından uzun süren Osmanlı-Safevî savaşları yaşandı ve 1590 Ferhat Paşa Antlaşması ile Doğu’da en geniş sınırlara ulaşıldı. Bu dönemde yeniçeri ocağına usulsüz alımlar ve enflasyon artmaya başladı.',
    keyEvents: [
      { year: '1577', title: 'İstanbul Rasathanesi', detail: 'Takiyüddin Efendi tarafından Osmanlı’nın ilk gözlemevi kuruldu.' },
      { year: '1578', title: 'Vadiüsseyl Savaşı', detail: 'Portekiz yenildi; Fas Osmanlı himayesine girdi.' },
      { year: '1579', title: 'Sokullu’nun Ölümü', detail: 'Tarihçiler tarafından Duraklama Dönemi’nin başlangıcı kabul edilir.' },
      { year: '1590', title: 'Ferhat Paşa Antlaşması', detail: 'Osmanlı Devleti Doğu’da tarihinin en geniş sınırlarına ulaştı.' },
    ],
    legacy:
      'Manisa Muradiye Camii’ni Mimar Sinan’a yaptırdı; Takiyüddin’in astronomi çalışmalarına destek verdi.',
    examTip:
      'Osmanlı’nın Doğu’da en geniş sınırlara ulaştığı antlaşma III. Murad dönemindeki Ferhat Paşa Antlaşması’dır (1590).',
  },
  {
    order: 13,
    slug: 'ucuncu-mehmed',
    name: 'III. Mehmed',
    epithet: 'Eğri Fatihi',
    eraId: 'duraklama',
    reignStart: 1595,
    reignEnd: 1603,
    reignLabel: '1595 – 1603',
    reignYears: 8,
    birthYear: '1566',
    deathYear: '1603',
    birthPlace: 'Manisa',
    father: 'III. Murad',
    mother: 'Safiye Sultan',
    capital: 'İstanbul',
    mahlas: 'Adlî',
    summary:
      'Sancakta yetişip tahta çıkan son Osmanlı padişahı olan III. Mehmed, bizzat ordunun başına geçerek Eğri Kalesi’ni fethetti ve Haçova Meydan Savaşı’nı kazandı.',
    lifeStory:
      'Avusturya ile 1593’te başlayan Uzun Savaşlar sırasında cepheden gelen kötü haberler üzerine, Kanuni’den sonra ilk kez ordunun başında sefere çıkan padişah oldu. 1596’da Eğri Kalesi’ni fethedip ardından Haçova’da büyük bir zafer kazandı. Ancak Anadolu’da ekonomik sıkıntılar nedeniyle Karayazıcı önderliğinde büyük Celâlî isyanları patlak verdi.',
    keyEvents: [
      { year: '1595', title: 'Sancağa Çıkma Usulünün Sonu', detail: 'Sancak tecrübesiyle tahta çıkan son padişah oldu.' },
      { year: '1596', title: 'Eğri’nin Fethi ve Haçova Zaferi', detail: 'Avusturya ordusuna karşı son büyük meydan zaferlerinden biri kazanıldı.' },
      { year: '1598', title: 'Büyük Celâlî İsyanları', detail: 'Anadolu’da Karayazıcı ve Deli Hasan isyanları köyden kente göçü (Büyük Kaçgun) tetikledi.' },
    ],
    legacy:
      'İstanbul’daki Yeni Camii’nin temeli annesi Safiye Sultan tarafından bu dönemde atıldı.',
    examTip:
      'Sancağa çıkarak yetişen son padişah III. Mehmed’dir; sancak sistemini resmen kaldıran ise oğlu I. Ahmed’dir.',
  },
  {
    order: 14,
    slug: 'birinci-ahmed',
    name: 'I. Ahmed',
    epithet: 'Sultanahmet’in Banisi · Bahtî',
    eraId: 'duraklama',
    reignStart: 1603,
    reignEnd: 1617,
    reignLabel: '1603 – 1617',
    reignYears: 14,
    birthYear: '1590',
    deathYear: '1617',
    birthPlace: 'Manisa',
    father: 'III. Mehmed',
    mother: 'Handan Sultan',
    capital: 'İstanbul',
    mahlas: 'Bahtî',
    summary:
      '14 yaşında tahta çıkan I. Ahmed, “Ekber ve Erşed” sistemini getirerek kardeş katline son verdi ve İstanbul’un simgesi Sultanahmet Camii’ni yaptırdı.',
    lifeStory:
      'Sancağa çıkmadan tahta oturan ilk padişah olan I. Ahmed, küçük yaşına rağmen kararlı bir yönetim sergiledi. Kuyucu Murad Paşa aracılığıyla Anadolu’daki Celâlî isyanlarını bastırdı. 1606’da Avusturya ile Zitvatorok Antlaşması’nı imzaladı. Hanedanın devamlılığını korumak için tahta çıkma kuralını “hanedanın en yaşlı ve en olgun üyesi” (Ekber ve Erşed) esasına bağladı.',
    keyEvents: [
      { year: '1606', title: 'Zitvatorok Antlaşması', detail: 'Avusturya arşidükü protokolde Osmanlı padişahına denk sayıldı; Orta Avrupa’da üstünlük kaybı başladı.' },
      { year: '1609–1616', title: 'Sultanahmet Camii’nin İnşası', detail: 'Sedefkâr Mehmed Ağa tarafından altı minareli eşsiz külliye yapıldı.' },
      { year: '1617', title: 'Ekber ve Erşed Sistemi', detail: 'Veraset sistemi kesin kurala bağlandı, kafes usulü başladı.' },
    ],
    legacy:
      'İstanbul’un siluetini taçlandıran Sultanahmet Camii (Mavi Camii) ve tasavvufi şiirleriyle tanınır.',
    examTip:
      'Sancak sistemini kaldırıp Kafes Usulü + Ekber ve Erşed sistemini getiren padişah I. Ahmed’dir; Zitvatorok (1606) da onun dönemindedir.',
  },
  {
    order: 15,
    slug: 'birinci-mustafa',
    name: 'I. Mustafa',
    epithet: 'Ekber ve Erşed ile Tahta Çıkan İlk Padişah',
    eraId: 'duraklama',
    reignStart: 1617,
    reignEnd: 1623,
    reignLabel: '1617–1618 · 1622–1623',
    reignYears: 2,
    birthYear: '1591',
    deathYear: '1639',
    birthPlace: 'Manisa',
    father: 'III. Mehmed',
    mother: 'Halime Sultan',
    capital: 'İstanbul',
    summary:
      'Ağabeyi I. Ahmed’in vefatıyla Ekber ve Erşed kuralı uyarınca tahta çıkan ilk padişah olan I. Mustafa, sağlık sorunları nedeniyle iki kez kısa süre hükümdarlık yaptı.',
    lifeStory:
      'Uzun yıllar sarayda kafes hayatı yaşadığı için devlet yönetimi tecrübesi kazanamadı ve ruhsal sağlık sorunları yaşadı. İlk saltanatı yalnızca 3 ay sürdü ve yerine yeğeni II. Osman geçti. Genç Osman’ın 1622’de katledilmesiyle isyancılar tarafından ikinci kez tahta çıkarıldıysa da ertesi yıl tahttan indirilerek yerine IV. Murad geçti.',
    keyEvents: [
      { year: '1617', title: 'İlk Tahta Çıkış', detail: 'Osmanlı’da ilk kez babadan oğula değil, kardeşten kardeşe saltanat geçti.' },
      { year: '1622', title: 'İkinci Saltanat', detail: 'Yeniçeri ayaklanması sonrası ikinci kez tahta oturdu.' },
      { year: '1623', title: 'Tahttan İndirilmesi', detail: 'Devlet işlerini yürütemediği için ulema fetvasıyla tahttan indirildi.' },
    ],
    legacy:
      'Veraset sistemindeki köklü değişimin ilk canlı örneği oldu; Ayasofya Camii avlusundaki eski vaftizhanede defnedilmiştir.',
    examTip:
      'Ekber ve Erşed yasasıyla tahta çıkan ve iki kez saltanat süren padişah olarak bilinir.',
  },
  {
    order: 16,
    slug: 'genc-osman',
    name: 'II. Osman',
    epithet: 'Genç Osman · İlk Islahatçı Padişah',
    eraId: 'duraklama',
    reignStart: 1618,
    reignEnd: 1622,
    reignLabel: '1618 – 1622',
    reignYears: 4,
    birthYear: '1604',
    deathYear: '1622',
    birthPlace: 'İstanbul',
    father: 'I. Ahmed',
    mother: 'Mahfiruz Hatice Sultan',
    capital: 'İstanbul',
    mahlas: 'Fârisî',
    summary:
      'Henüz 14 yaşında tahta çıkan Genç Osman, Osmanlı’da köklü kurumsal ıslahat yapmayı düşünen ilk padişah oldu ancak Yeniçeri isyanı sonucu trajik biçimde şehit edildi.',
    lifeStory:
      'İyi bir eğitim alan, zeki ve cesur bir hükümdar olan II. Osman, 1621 Hotin Seferi’nde Yeniçeri Ocağı’nın disiplinsizliğini bizzat gördü. Bunun üzerine Yeniçeri Ocağı’nı kaldırıp Anadolu’dan yeni bir ordu kurmayı, saray dışından evlenerek sarayı halka açmayı ve başkenti Anadolu’ya taşımayı planladı. Ancak bu tasarıları öğrenen yeniçerilerin ayaklanmasıyla Yedikule Zindanları’nda katledildi.',
    keyEvents: [
      { year: '1621', title: 'Hotin Seferi ve Antlaşması', detail: 'Lehistan seferinde yeniçerilerin itaatsizliğini görerek ıslahat kararı aldı.' },
      { year: '1622', title: 'Islahat Tasarıları', detail: 'Şeyhülislamın yetkilerini kısıtladı, saray dışından evlendi.' },
      { year: '1622', title: 'Haile-i Osmaniye', detail: 'Yeniçeriler tarafından tahttan indirilip öldürülen ilk Osmanlı padişahı oldu.' },
    ],
    legacy:
      'Osmanlı tarihinde köklü yapısal ıslahat fikrini ortaya atan ilk padişah olarak reform tarihinin öncüsü kabul edilir.',
    examTip:
      'Yeniçeri Ocağı’nı kaldırmayı düşünen ilk padişah ve yeniçeriler tarafından öldürülen ilk padişah II. Osman (Genç Osman)’dır.',
  },
  {
    order: 17,
    slug: 'dorduncu-murad',
    name: 'IV. Murad',
    epithet: 'Bağdat Fatihi',
    eraId: 'duraklama',
    reignStart: 1623,
    reignEnd: 1640,
    reignLabel: '1623 – 1640',
    reignYears: 17,
    birthYear: '1612',
    deathYear: '1640',
    birthPlace: 'İstanbul',
    father: 'I. Ahmed',
    mother: 'Kösem Sultan',
    capital: 'İstanbul',
    mahlas: 'Murâdî',
    summary:
      '11 yaşında tahta çıkan IV. Murad, idareyi eline aldıktan sonra sert tedbirlerle devlet otoritesini yeniden kurdu, Revan ve Bağdat’ı fethederek “Bağdat Fatihi” unvanını aldı.',
    lifeStory:
      'İlk yıllarında yönetim annesi Kösem Sultan’ın elindeydi. 1632’den itibaren dizginleri bizzat devralan IV. Murad; yeniçeri ve sipahi zorbalarını tasfiye etti, içki ve tütün yasaklarıyla asayişi sağladı. Devletin sorunlarını tespit etmek için Koçi Bey ve Kâtip Çelebi’ye risaleler (raporlar) hazırlattı. Safevîlere karşı Revan ve Bağdat seferlerine bizzat komuta ederek 1639 Kasr-ı Şirin Antlaşması’nı sağladı.',
    keyEvents: [
      { year: '1631', title: 'Koçi Bey Risalesi', detail: 'Devletteki bozulmaların nedenlerini inceleyen ilk kapsamlı rapor sunuldu.' },
      { year: '1635', title: 'Revan Seferi', detail: 'Revan Kalesi fethedildi; zafer anısına Topkapı’da Revan Köşkü yapıldı.' },
      { year: '1638', title: 'Bağdat’ın Fethi', detail: 'Bağdat Safevîlerden geri alındı; Topkapı’da Bağdat Köşkü inşa edildi.' },
      { year: '1639', title: 'Kasr-ı Şirin Antlaşması', detail: 'Bugünkü Türkiye-İran sınırını büyük ölçüde belirleyen antlaşma imzalandı.' },
    ],
    legacy:
      'Bağdat ve Revan Köşkleri’ni yaptırdı; Hezârfen Ahmed Çelebi’nin Galata’dan uçuşu ve Lagâri Hasan Çelebi’nin roket denemesi onun döneminde yaşandı.',
    examTip:
      'Bugünkü Türkiye-İran sınırını çizen Kasr-ı Şirin Antlaşması (1639) ve Koçi Bey Risalesi IV. Murad dönemindedir.',
  },
  {
    order: 18,
    slug: 'sultan-ibrahim',
    name: 'İbrahim',
    epithet: 'Sultan İbrahim',
    eraId: 'duraklama',
    reignStart: 1640,
    reignEnd: 1648,
    reignLabel: '1640 – 1648',
    reignYears: 8,
    birthYear: '1615',
    deathYear: '1648',
    birthPlace: 'İstanbul',
    father: 'I. Ahmed',
    mother: 'Kösem Sultan',
    capital: 'İstanbul',
    summary:
      'Ağabeyi IV. Murad’ın vefatıyla hanedanın hayattaki tek erkek üyesi olarak tahta çıkan Sultan İbrahim döneminde Girit Kuşatması başladı.',
    lifeStory:
      'Kafes hayatının getirdiği ağır korkularla büyüyen Sultan İbrahim, saltanatının ilk yıllarında Kemankeş Kara Mustafa Paşa’nın başarılı mali ve idari politikaları sayesinde huzurlu bir dönem yaşadı. 1645’te Venedik’e karşı 24 yıl sürecek Girit Seferi başlatıldı. Ancak sonraki yıllarda saray içi çekişmeler ve mali bunalımlar arttı; 1648’de tahttan indirilerek yerine küçük oğlu IV. Mehmed geçirildi.',
    keyEvents: [
      { year: '1640', title: 'Kemankeş Kara Mustafa Paşa Islahatları', detail: 'Para ayarlandı, hazine dengesi geçici olarak toparlandı.' },
      { year: '1642', title: 'Azak Kalesi’nin Geri Alınması', detail: 'Kazaklardan geri alınan kale ile Karadeniz güvenliği korundu.' },
      { year: '1645', title: 'Girit Seferi’nin Başlaması', detail: 'Osmanlı tarihinin en uzun kuşatması (24 yıl) başlatıldı.' },
    ],
    legacy:
      'Osmanlı hanedanının soyunun devamını sağlamış, üç oğlu (IV. Mehmed, II. Süleyman, II. Ahmed) padişah olmuştur.',
    examTip:
      '24 yıl sürecek Girit Seferi Sultan İbrahim döneminde başlamış, IV. Mehmed döneminde (1669) tamamlanmıştır.',
  },
  {
    order: 19,
    slug: 'dorduncu-mehmed',
    name: 'IV. Mehmed',
    epithet: 'Avcı Mehmed',
    eraId: 'duraklama',
    reignStart: 1648,
    reignEnd: 1687,
    reignLabel: '1648 – 1687',
    reignYears: 39,
    birthYear: '1642',
    deathYear: '1693',
    birthPlace: 'İstanbul',
    father: 'İbrahim',
    mother: 'Turhan Hatice Sultan',
    capital: 'İstanbul / Edirne',
    summary:
      'Henüz 6 yaşında tahta çıkarak en genç padişah olan IV. Mehmed’in 39 yıllık saltanatında Köprülüler Devri ile parlak bir toparlanma yaşandı; Bucaş Antlaşması ile Batı’da en geniş sınırlara ulaşıldı.',
    lifeStory:
      'Çocukluk yıllarında saray içi bunalımlar (Çınar Vakası) yaşanırken, Tarhuncu Ahmed Paşa ilk kez denk bütçeyi hazırladı. 1656’da Köprülü Mehmed Paşa’nın şartlı olarak sadrazam olmasıyla “Duraklama içinde Yükselme” denen Köprülüler Devri başladı. Girit fethedildi, Bucaş Antlaşması ile Batı’da en geniş sınırlara erişildi. Ancak 1683 II. Viyana Kuşatması’nın başarısızlığı sonrası 1687’de tahttan indirildi.',
    keyEvents: [
      { year: '1653', title: 'Tarhuncu Ahmed Paşa Bütçesi', detail: 'Osmanlı tarihinde ilk kez modern anlamda denk bütçe hazırlandı.' },
      { year: '1656', title: 'Köprülüler Devri’nin Başlaması', detail: 'Köprülü Mehmed Paşa saraya şartlar sunarak sadrazam oldu.' },
      { year: '1669', title: 'Girit’in Fethi', detail: 'Köprülü Fazıl Ahmed Paşa 24 yıllık kuşatmayı zaferle bitirdi.' },
      { year: '1672', title: 'Bucaş Antlaşması', detail: 'Osmanlı Devleti Batı’da tarihinin en geniş sınırlarına ulaştı.' },
      { year: '1683', title: 'II. Viyana Kuşatması', detail: 'Bozgun sonrası Avrupa’da Kutsal İttifak kuruldu ve geri çekilme başladı.' },
    ],
    legacy:
      'Annesi Turhan Sultan, Eminönü’ndeki Yeni Camii ve Mısır Çarşısı’nı tamamlattı. Kanuni’den sonra en uzun tahtta kalan ikinci padişahtır.',
    examTip:
      'En genç tahta çıkan padişah (6 yaş), ilk denk bütçe (Tarhuncu), Batı’da en geniş sınırlar (Bucaş, 1672) ve II. Viyana Kuşatması (1683) IV. Mehmed dönemindedir.',
  },
  {
    order: 20,
    slug: 'ikinci-suleyman',
    name: 'II. Süleyman',
    epithet: 'Zor Zamanların Hükümdarı',
    eraId: 'duraklama',
    reignStart: 1687,
    reignEnd: 1691,
    reignLabel: '1687 – 1691',
    reignYears: 4,
    birthYear: '1642',
    deathYear: '1691',
    birthPlace: 'İstanbul',
    father: 'İbrahim',
    mother: 'Saliha Dilaşub Sultan',
    capital: 'İstanbul / Edirne',
    summary:
      'Kutsal İttifak savaşlarının en çetin yıllarında tahta çıkan II. Süleyman, Köprülü Fazıl Mustafa Paşa’yı sadrazamlığa getirerek Belgrad’ı geri almayı başardı.',
    lifeStory:
      '39 yıl kafes hayatı yaşadıktan sonra 45 yaşında tahta çıktı. Başlangıçta yeniçeri taşkınlıkları ve Avusturya ilerleyişiyle sarsılan devleti, 1689’da Köprülü Fazıl Mustafa Paşa’yı sadrazam atayarak toparladı. Mali ıslahatlar yapıldı, Niş ve Belgrad Avusturya’dan geri alındı. Sağlık sorunları nedeniyle 4 yıllık saltanatın ardından Edirne’de vefat etti.',
    keyEvents: [
      { year: '1687', title: 'Sancak-ı Şerif Çıkarılması', detail: 'İstanbul’daki büyük askerî isyan halkın desteğiyle bastırıldı.' },
      { year: '1689', title: 'Köprülü Fazıl Mustafa Paşa', detail: 'Savaş ekonomisini ve vergi adaletini yeniden düzenledi.' },
      { year: '1690', title: 'Belgrad’ın Geri Alınması', detail: 'Avusturya’nın eline geçen stratejik Belgrad Kalesi yeniden fethedildi.' },
    ],
    legacy:
      'Savaş yıllarında dahi vergi adaletini gözeterek gayrimüslim tebaanın cizye yükünü düzenleyen fermanlar çıkardı.',
    examTip:
      'Kutsal İttifak savaşları sırasında Belgrad’ı geri alan Köprülü Fazıl Mustafa Paşa onun sadrazamıydı.',
  },
  {
    order: 21,
    slug: 'ikinci-ahmed',
    name: 'II. Ahmed',
    epithet: 'Kutsal İttifak Yıllarının Sultanı',
    eraId: 'duraklama',
    reignStart: 1691,
    reignEnd: 1695,
    reignLabel: '1691 – 1695',
    reignYears: 4,
    birthYear: '1643',
    deathYear: '1695',
    birthPlace: 'İstanbul',
    father: 'İbrahim',
    mother: 'Hatice Muazzez Sultan',
    capital: 'Edirne',
    summary:
      'Saltanatının tamamını Edirne’de ve Kutsal İttifak savaşları gölgesinde geçiren II. Ahmed, Salankamen yenilgisine rağmen Sakız Adası’nı Venedik’ten geri aldırdı.',
    lifeStory:
      'Ağabeyi II. Süleyman’ın vefatıyla 48 yaşında tahta çıktı. Kısa süre sonra Sadrazam Köprülü Fazıl Mustafa Paşa’nın Salankamen Savaşı’nda şehit düşmesi cephede ağır bir darbe oldu. Buna karşın Venedik işgalindeki Sakız Adası’nın geri alınması için sefer emri verdi. Hattat ve şair yönüyle bilinen II. Ahmed, 1695’te Edirne’de vefat etti.',
    keyEvents: [
      { year: '1691', title: 'Salankamen Savaşı', detail: 'Köprülü Fazıl Mustafa Paşa şehit düştü; Avusturya cephesinde ağır kayıp verildi.' },
      { year: '1694', title: 'Sakız Adası’nın İşgali', detail: 'Venedik donanması Sakız’ı aldı; geri alınması için hazırlık yapıldı.' },
      { year: '1695', title: 'Malikâne Sistemine Geçiş', detail: 'İltizamların ömür boyu kiralanması usulü maliyede uygulanmaya başlandı.' },
    ],
    legacy:
      'Hattatlığı ve bestekârlığı ile bilinir; Osmanlı tarihinde İstanbul’u padişah olarak hiç görmeden Edirne’de saltanat sürüp vefat eden hükümdardır.',
    examTip:
      'Malikâne sistemine geçiş (1695) ve Salankamen Savaşı II. Ahmed döneminin öne çıkan olaylarıdır.',
  },
  {
    order: 22,
    slug: 'ikinci-mustafa',
    name: 'II. Mustafa',
    epithet: 'Ordunun Başında Sefere Çıkan Son Padişah',
    eraId: 'duraklama',
    reignStart: 1695,
    reignEnd: 1703,
    reignLabel: '1695 – 1703',
    reignYears: 8,
    birthYear: '1664',
    deathYear: '1703',
    birthPlace: 'Edirne',
    father: 'IV. Mehmed',
    mother: 'Emetullah Râbia Gülnûş Sultan',
    capital: 'Edirne',
    mahlas: 'İkbâlî / Meftûnî',
    summary:
      'Ordunun başında bizzat sefere çıkan son Osmanlı padişahı olan II. Mustafa döneminde 1699 Karlofça Antlaşması imzalanarak Duraklama Dönemi sona erdi.',
    lifeStory:
      'Tahta çıkar çıkmaz bizzat Avusturya üzerine üç sefer düzenleyen II. Mustafa, ilk seferlerde başarılar kazandıysa da 1697 Zenta Savaşı’nda yenildi. 16 yıl süren Kutsal İttifak savaşlarını bitiren 1699 Karlofça ve 1700 İstanbul Antlaşmaları imzalandı. Başkenti Edirne’ye taşıyacağı söylentisi ve Şeyhülislam Feyzullah Efendi’ye tepkiler nedeniyle 1703 Edirne Vakası ile tahttan indirildi.',
    keyEvents: [
      { year: '1697', title: 'Zenta Savaşı', detail: 'Avusturya karşısında alınan yenilgi barış görüşmelerini zorunlu kıldı.' },
      { year: '1699', title: 'Karlofça Antlaşması', detail: 'Osmanlı ilk kez büyük ölçekte toprak kaybetti; Gerileme Dönemi başladı.' },
      { year: '1700', title: 'İstanbul Antlaşması', detail: 'Rusya Azak Kalesi’ni alarak Karadeniz’e inme yolunda ilk adımı attı.' },
      { year: '1703', title: 'Edirne Vakası', detail: 'İstanbul’dan yürüyen isyancılar II. Mustafa’yı tahttan indirip III. Ahmed’i çıkardı.' },
    ],
    legacy:
      'Ordusunun başında sefere bizzat katılan son Osmanlı padişahı olarak tarihe geçti.',
    examTip:
      'Karlofça Antlaşması (1699) ile Duraklama bitip Gerileme başladı; 1703 Edirne Vakası ile II. Mustafa tahttan indirildi.',
  },

  // ======================== 4. GERİLEME DÖNEMİ (1699–1792) ========================
  {
    order: 23,
    slug: 'ucuncu-ahmed',
    name: 'III. Ahmed',
    epithet: 'Lale Devri Padişahı · Necîb',
    eraId: 'gerileme',
    reignStart: 1703,
    reignEnd: 1730,
    reignLabel: '1703 – 1730',
    reignYears: 27,
    birthYear: '1673',
    deathYear: '1736',
    birthPlace: 'Hacıoğlu Pazarcık',
    father: 'IV. Mehmed',
    mother: 'Emetullah Râbia Gülnûş Sultan',
    capital: 'İstanbul',
    mahlas: 'Necîb',
    summary:
      'Prut Zaferi ile Azak’ı geri alan III. Ahmed, 1718 Pasarofça Antlaşması’nın ardından “Lale Devri”ni başlatarak Osmanlı’da Batı’ya açılan ilk kültürel ve teknik yeniliklere öncülük etti.',
    lifeStory:
      '1703 Edirne Vakası ile tahta çıkarak başkenti yeniden İstanbul’a döndüren III. Ahmed, 1711 Prut Savaşı’nda Rus Çarı Deli Petro’yu yenerek Karlofça ile kaybedilen yerleri geri alma umudunu yeşertti. 1718 Pasarofça sonrası Sadrazam Nevşehirli Damat İbrahim Paşa ile 12 yıllık barış ve yenileşme dönemi olan Lale Devri’ni yürüttü. 1730 Patrona Halil İsyanı ile tahttan çekildi.',
    keyEvents: [
      { year: '1711', title: 'Prut Savaşı ve Antlaşması', detail: 'Rusya yenildi ve Azak Kalesi geri alındı.' },
      { year: '1718', title: 'Pasarofça Antlaşması', detail: 'Avrupa’nın üstünlüğü kabul edildi ve Lale Devri (1718–1730) başladı.' },
      { year: '1727', title: 'İlk Türk Matbaası', detail: 'İbrahim Müteferrika ve Sait Efendi ilk özel Türk matbaasını kurdu.' },
      { year: '1730', title: 'Patrona Halil İsyanı', detail: 'Lale Devri sona erdi; III. Ahmed tahttan çekildi (matbaa kapatılmadı).' },
    ],
    legacy:
      'Topkapı önündeki zarif III. Ahmed Çeşmesi, ilk Türk matbaası, Tulumbacılar Ocağı (itfaiye), çiçek aşısı ve Avrupa’ya geçici elçilikler (Yirmisekiz Çelebi Mehmed) onun dönemindedir.',
    examTip:
      'Lale Devri’nde askerî ıslahat YOKTUR; kültürel, sosyal ve teknik (matbaa, itfaiye, kâğıt/çini fabrikası, çiçek aşısı) ıslahatlar vardır.',
  },
  {
    order: 24,
    slug: 'birinci-mahmud',
    name: 'I. Mahmud',
    epithet: 'Batı Tarzı Askerî Islahatların Öncüsü',
    eraId: 'gerileme',
    reignStart: 1730,
    reignEnd: 1754,
    reignLabel: '1730 – 1754',
    reignYears: 24,
    birthYear: '1696',
    deathYear: '1754',
    birthPlace: 'Edirne',
    father: 'II. Mustafa',
    mother: 'Saliha Sultan',
    capital: 'İstanbul',
    mahlas: 'Sebkatî',
    summary:
      'Osmanlı’da Batı tarzı ilk askerî ıslahatları başlatan I. Mahmud, 1739 Belgrad Antlaşması ile 18. yüzyılın en kârlı barışını imzaladı ve Karadeniz’in son kez Türk gölü kalmasını sağladı.',
    lifeStory:
      'Patrona Halil İsyanı sonrası tahta çıkarak isyancıları etkisiz hâle getiren I. Mahmud, ordunun modernleşmesi için Fransız uzman Comte de Bonneval’i (Humbaracı Ahmed Paşa) göreve getirdi. Bu reformların meyvesini 1736–1739 Osmanlı-Rus-Avusturya savaşlarında aldı; iki cephede birden zafer kazanarak Belgrad’ı geri aldı.',
    keyEvents: [
      { year: '1734', title: 'Hendesehane’nin Açılması', detail: 'Osmanlı’da Batı tarzında açılan ilk askerî teknik okul kuruldu.' },
      { year: '1739', title: 'Belgrad Antlaşması', detail: 'Belgrad geri alındı; Karadeniz son kez Türk gölü olarak tescil edildi.' },
      { year: '1740', title: 'Fransa’ya Sürekli Kapitülasyon', detail: 'Belgrad’daki arabuluculuğu nedeniyle Fransa’nın imtiyazları sürekli hâle getirildi.' },
    ],
    legacy:
      'Nuruosmaniye Camii’nin inşasını başlattı, Ayasofya ve Fatih’te kütüphaneler açtı, İstanbul’a Taksim su tesislerini kazandırdı.',
    examTip:
      'Batı tarzı ilk askerî ıslahatlar (Humbaracı Ahmed Paşa, Hendesehane) ve 18. yüzyılın en kazançlı antlaşması (Belgrad, 1739) I. Mahmud dönemindedir.',
  },
  {
    order: 25,
    slug: 'ucuncu-osman',
    name: 'III. Osman',
    epithet: 'Barış Yıllarının Sultanı',
    eraId: 'gerileme',
    reignStart: 1754,
    reignEnd: 1757,
    reignLabel: '1754 – 1757',
    reignYears: 3,
    birthYear: '1699',
    deathYear: '1757',
    birthPlace: 'Edirne',
    father: 'II. Mustafa',
    mother: 'Şehsuvar Sultan',
    capital: 'İstanbul',
    summary:
      '51 yıl kafeste kaldıktan sonra tahta çıkan III. Osman’ın yaklaşık 3 yıllık saltanatı büyük bir savaş yaşanmadan barış içinde geçti; Nuruosmaniye Camii tamamlandı.',
    lifeStory:
      'Osmanlı tarihinde en uzun süre kafeste yaşayıp tahta çıkan padişahlardan biri olan III. Osman, tebdil-i kıyafetle İstanbul sokaklarını gezerek halkın durumunu denetledi. Saltanatı boyunca Avrupa’daki Yedi Yıl Savaşları’ndan uzak durarak devleti barışta tuttu; ancak İstanbul’da yaşanan büyük yangınlar ve şiddetli kışlar dönemin başlıca sorunları oldu.',
    keyEvents: [
      { year: '1755', title: 'Nuruosmaniye Camii’nin Açılışı', detail: 'Osmanlı’da barok mimari üslubun ilk büyük camisi ibadete açıldı.' },
      { year: '1755', title: 'Haliç’in Donması', detail: 'Şiddetli kış nedeniyle Haliç tamamen buz tuttu.' },
      { year: '1756', title: 'Büyük İstanbul Yangını', detail: 'Cibali’den başlayıp geniş bir bölgeyi etkileyen yangın sonrası imar çalışmaları yapıldı.' },
    ],
    legacy:
      'Ahırkapı Feneri’ni yaptırdı ve İstanbul’un ilk barok büyük külliyesi olan Nuruosmaniye’yi tamamlattı.',
    examTip:
      'Barok mimari üslubun Osmanlı’daki ilk büyük örneği olan Nuruosmaniye Camii, III. Osman döneminde tamamlanmıştır.',
  },
  {
    order: 26,
    slug: 'ucuncu-mustafa',
    name: 'III. Mustafa',
    epithet: 'Cihangir · Reform Arayışçısı',
    eraId: 'gerileme',
    reignStart: 1757,
    reignEnd: 1774,
    reignLabel: '1757 – 1774',
    reignYears: 17,
    birthYear: '1717',
    deathYear: '1774',
    birthPlace: 'Edirne',
    father: 'III. Ahmed',
    mother: 'Emine Mihrişah Kadın',
    capital: 'İstanbul',
    mahlas: 'Cihângîr',
    summary:
      'Koca Ragıp Paşa ve Baron de Tott ile askerî-mali yenilikler yapan III. Mustafa döneminde Çeşme Baskını yaşandı ve Mühendishane-i Bahr-i Hümayun’un temeli atıldı.',
    lifeStory:
      'Çalışkan ve tutumlu bir padişah olan III. Mustafa, ilk yıllarında büyük devlet adamı Koca Ragıp Paşa ile devlet maliyesini güçlendirdi. 1768’de Rusya’nın Lehistan’a müdahalesi üzerine Osmanlı-Rus Savaşı başladı. 1770’te Rus donanmasının Çeşme’de Osmanlı donanmasını yakması üzerine Baron de Tott öncülüğünde Sürat Topçuları Ocağı ve deniz mühendishanesi kuruldu.',
    keyEvents: [
      { year: '1763', title: 'Laleli Camii’nin İnşası', detail: 'İstanbul’da barok üslubun zarif örneklerinden Laleli Külliyesi açıldı.' },
      { year: '1768', title: 'Osmanlı-Rus Savaşı’nın Başlaması', detail: 'Kırım’ın elden çıkmasına giden ağır savaş süreci başladı.' },
      { year: '1770', title: 'Çeşme Baskını', detail: 'Rus donanması Çeşme Limanı’nda Osmanlı donanmasını yaktı.' },
      { year: '1773', title: 'Mühendishane-i Bahr-i Hümayun', detail: 'Bugünkü İTÜ ve Deniz Harp Okulu’nun temeli olan Deniz Mühendishanesi kuruldu.' },
    ],
    legacy:
      'İç borçlanma (Esham) sisteminin hazırlığını yaptırdı, Sürat Topçuları’nı kurdurdu ve Laleli Külliyesi’ni inşa ettirdi.',
    examTip:
      '1770 Çeşme Baskını ve Deniz Mühendishanesi’nin (Mühendishane-i Bahr-i Hümayun) temeli III. Mustafa dönemindedir.',
  },
  {
    order: 27,
    slug: 'birinci-abdulhamid',
    name: 'I. Abdülhamid',
    epithet: 'Islahatçı ve Merhametli Sultan',
    eraId: 'gerileme',
    reignStart: 1774,
    reignEnd: 1789,
    reignLabel: '1774 – 1789',
    reignYears: 15,
    birthYear: '1725',
    deathYear: '1789',
    birthPlace: 'İstanbul',
    father: 'III. Ahmed',
    mother: 'Râbia Şermi Kadın',
    capital: 'İstanbul',
    summary:
      '1774 Küçük Kaynarca Antlaşması’nın ağır koşulları altında tahta çıkan I. Abdülhamid, cülus bahşişini kaldırdı, Esham (iç borçlanma) sistemini uyguladı ve İstihkâm Okulu’nu açtı.',
    lifeStory:
      'Ağabeyi III. Mustafa’nın vefatıyla savaşın en kritik anında tahta çıkan I. Abdülhamid, 1774’te Küçük Kaynarca Antlaşması’nı imzalamak zorunda kaldı. Sadrazam Halil Hamid Paşa ve Cezayirli Gazi Hasan Paşa ile donanma, topçu ve maliye alanında önemli ıslahatlar gerçekleştirdi. Özi Kalesi’nin Rusların eline geçip halkının katledildiği haberini alınca üzüntüsünden felç geçirerek vefat etti.',
    keyEvents: [
      { year: '1774', title: 'Küçük Kaynarca Antlaşması', detail: 'Kırım bağımsız oldu; Osmanlı ilk kez savaş tazminatı ödedi ve Halifelik siyasi güç olarak kullanıldı.' },
      { year: '1775', title: 'Esham Sistemi ve Cülus’un Kaldırılması', detail: 'Hazine için ilk iç borçlanma (Esham) başlatıldı, cülus bahşişi ve ulufe alım-satımı yasaklandı.' },
      { year: '1779', title: 'Aynalıkavak Tenkihnamesi', detail: 'Kırım üzerindeki Rus nüfuzu arttı; 1783’te Rusya Kırım’ı ilhak etti.' },
    ],
    legacy:
      'Bahçekapı’daki Hamidiye Külliyesi ve kütüphanesini, Beylerbeyi Camii’ni yaptırdı; yabancı uzmanların Müslüman olma şartını kaldırdı.',
    examTip:
      'Küçük Kaynarca Antlaşması (1774), cülus bahşişinin kaldırılması, Esham (iç borçlanma) uygulaması ve ulufe alım-satımının yasaklanması I. Abdülhamid dönemindedir.',
  },

  // ======================== 5. DAĞILMA DÖNEMİ (1792–1922) ========================
  {
    order: 28,
    slug: 'ucuncu-selim',
    name: 'III. Selim',
    epithet: 'Nizam-ı Cedid’in Kurucusu · İlhamî',
    eraId: 'dagilma',
    reignStart: 1789,
    reignEnd: 1807,
    reignLabel: '1789 – 1807',
    reignYears: 18,
    birthYear: '1761',
    deathYear: '1808',
    birthPlace: 'İstanbul',
    father: 'III. Mustafa',
    mother: 'Mihrişah Sultan',
    capital: 'İstanbul',
    mahlas: 'İlhamî',
    summary:
      'Fransız İhtilali ile aynı yıl tahta çıkan III. Selim, “Nizam-ı Cedid” adıyla Osmanlı’da ilk kez planlı, programlı ve radikal devlet ıslahatlarını başlattı.',
    lifeStory:
      'Sanatçı ruhlu, usta bir bestekâr (Sûzidilârâ makamının mucidi) ve vizyoner bir devlet adamı olan III. Selim, 1792 Yaş Antlaşması sonrası köklü reformlara girişti. İlk kez daimî elçilikler açtırdı (ilk elçilik Londra), yeniçerilere alternatif modern Nizam-ı Cedid ordusunu kurdu ve İrad-ı Cedid hazinesini oluşturdu. 1798’de Napolyon’un Mısır işgaline karşı Akka’da Cezzar Ahmed Paşa zafer kazandı. 1807 Kabakçı Mustafa İsyanı ile tahttan indirildi.',
    keyEvents: [
      { year: '1792', title: 'Yaş Antlaşması', detail: 'Kırım’ın Rusya’ya ait olduğu kabul edildi; Dağılma Dönemi başladı.' },
      { year: '1793', title: 'Nizam-ı Cedid & İlk Daimî Elçilik', detail: 'Modern ordu kuruldu; Londra’ya ilk daimî elçi (Yusuf Agâh Efendi) gönderildi.' },
      { year: '1795', title: 'Mühendishane-i Berr-i Hümayun', detail: 'Kara Mühendishanesi açıldı; Fransızca ilk resmî yabancı dil oldu.' },
      { year: '1807', title: 'Kabakçı Mustafa İsyanı', detail: 'Nizam-ı Cedid’e tepkiyle çıkan isyan sonucu III. Selim tahttan indirildi.' },
    ],
    legacy:
      'Devlet matbaası (Matbaa-i Âmire), Selimiye Kışlası, yerli malı teşviki ve Türk musikisine kazandırdığı onlarca seçkin beste ile anılır.',
    examTip:
      'İlk radikal ve planlı ıslahatlar (Nizam-ı Cedid), ilk daimî elçilik (Londra), ilk devlet matbaası ve Meşveret Meclisi III. Selim dönemindedir.',
  },
  {
    order: 29,
    slug: 'dorduncu-mustafa',
    name: 'IV. Mustafa',
    epithet: 'Kısa Saltanatlı Sultan',
    eraId: 'dagilma',
    reignStart: 1807,
    reignEnd: 1808,
    reignLabel: '1807 – 1808',
    reignYears: 1,
    birthYear: '1779',
    deathYear: '1808',
    birthPlace: 'İstanbul',
    father: 'I. Abdülhamid',
    mother: 'Ayşe Sineperver Sultan',
    capital: 'İstanbul',
    summary:
      'Kabakçı Mustafa İsyanı’nın ardından tahta çıkarılan IV. Mustafa, Nizam-ı Cedid’i lağvetti; bir yıl sonra Alemdar Mustafa Paşa’nın İstanbul’a yürüyüşüyle tahttan indirildi.',
    lifeStory:
      'III. Selim’in tahttan indirilmesiyle 28 yaşında hükümdar olan IV. Mustafa, isyancıların baskısıyla Nizam-ı Cedid ordusunu dağıttı. Ancak Rusçuk Ayanı Alemdar Mustafa Paşa, III. Selim’i yeniden tahta çıkarmak için ordusuyla İstanbul’a yürüdü. Saray baskını sırasında III. Selim şehit edilirken, Şehzade Mahmud (II. Mahmud) kaçmayı başardı ve IV. Mustafa tahttan indirildi.',
    keyEvents: [
      { year: '1807', title: 'Nizam-ı Cedid’in Kaldırılması', detail: 'Yeniçerilerin isteğiyle modern ordu dağıtıldı.' },
      { year: '1808', title: 'Alemdar Mustafa Paşa Olayı', detail: 'Rusçuk Ayanı İstanbul’a gelerek IV. Mustafa’yı tahttan indirip II. Mahmud’u çıkardı.' },
    ],
    legacy:
      'Kısa saltanatı, Osmanlı’da gelenekçilerle yenilikçiler arasındaki mücadelenin dönüm noktalarından biri oldu.',
    examTip:
      'Alemdar Mustafa Paşa olayıyla tahttan indirilip yerine II. Mahmud’un geçmesi, hemen ardından Sened-i İttifak’ın imzalanmasına zemin hazırladı.',
  },
  {
    order: 30,
    slug: 'ikinci-mahmud',
    name: 'II. Mahmud',
    epithet: 'Adlî · Reformcu ve Kurucu Padişah',
    eraId: 'dagilma',
    reignStart: 1808,
    reignEnd: 1839,
    reignLabel: '1808 – 1839',
    reignYears: 31,
    birthYear: '1785',
    deathYear: '1839',
    birthPlace: 'İstanbul',
    father: 'I. Abdülhamid',
    mother: 'Nakşidil Sultan',
    capital: 'İstanbul',
    mahlas: 'Adlî',
    summary:
      'Yeniçeri Ocağı’nı kaldırarak (Vaka-i Hayriye) modernleşmenin önündeki en büyük engeli aşan II. Mahmud, devlet kurumlarından eğitime kadar Osmanlı’yı baştan aşağı yeniledi.',
    lifeStory:
      '1808’de ayanlarla Sened-i İttifak’ı imzalayarak başlayan II. Mahmud, 1826’da Yeniçeri Ocağı’nı kaldırıp Asakir-i Mansure-i Muhammediye ordusunu kurdu. Divan-ı Hümayun yerine modern bakanlıkları (nazırlıklar) getirdi, tımar ve müsadere sistemini kaldırdı. İlk resmî gazete Takvim-i Vekayi’yi çıkardı, ilköğretimi İstanbul’da zorunlu yaptı ve Tıbbiye ile Harbiye’yi açtı. Döneminde Yunanistan bağımsız oldu ve Mısır Valisi Kavalalı Mehmed Ali Paşa isyanı yaşandı.',
    keyEvents: [
      { year: '1808', title: 'Sened-i İttifak', detail: 'Padişahın yetkileri ayanlar karşısında ilk kez sınırlandı.' },
      { year: '1826', title: 'Vaka-i Hayriye', detail: 'Yeniçeri Ocağı kaldırıldı; modern ordu ve ıslahatların önü açıldı.' },
      { year: '1829', title: 'Edirne Antlaşması', detail: 'Yunanistan, Osmanlı’dan ayrılarak bağımsızlık kazanan ilk azınlık oldu.' },
      { year: '1831', title: 'Takvim-i Vekayi & İlk Nüfus Sayımı', detail: 'İlk resmî gazete yayımlandı; askerlik ve vergi için ilk nüfus sayımı yapıldı.' },
      { year: '1838', title: 'Balta Limanı Ticaret Antlaşması', detail: 'İngiltere’ye geniş ticari ayrıcalıklar tanındı; Osmanlı ekonomisi yarı sömürgeleşti.' },
    ],
    legacy:
      'Mekteb-i Tıbbiye, Mekteb-i Harbiye, Rüştiyeler, Avrupa’ya öğrenci gönderilmesi, posta-karantina-pasaport teşkilatı, muhtarlık ve modern bakanlıklar onun eseridir.',
    quote: 'Ben tebaamdan Müslümanları camide, Hristiyanları kilisede, Musevileri havrada görmek isterim; aralarında başka bir fark yoktur.',
    examTip:
      'Sınavlarda en çok çıkan ıslahatçı padişahtır: Sened-i İttifak, Vaka-i Hayriye, Takvim-i Vekayi, Nazırlıklar, Tımar ve Müsadere’nin kaldırılması hep II. Mahmud dönemindedir.',
  },
  {
    order: 31,
    slug: 'abdulmecid',
    name: 'Abdülmecid',
    epithet: 'Tanzimat ve Islahat Padişahı',
    eraId: 'dagilma',
    reignStart: 1839,
    reignEnd: 1861,
    reignLabel: '1839 – 1861',
    reignYears: 22,
    birthYear: '1823',
    deathYear: '1861',
    birthPlace: 'İstanbul',
    father: 'II. Mahmud',
    mother: 'Bezmialem Valide Sultan',
    capital: 'İstanbul',
    summary:
      '1839 Tanzimat ve 1856 Islahat Fermanlarını ilan eden Sultan Abdülmecid, Osmanlı’da hukuk devleti, kanun üstünlüğü ve modern şehirleşmenin kapılarını araladı.',
    lifeStory:
      'Henüz 16 yaşında tahta çıkan Abdülmecid, birkaç ay sonra Gülhane Hatt-ı Hümayunu’nu (Tanzimat Fermanı) ilan ederek tüm tebaanın can, mal ve namus güvenliğini kanun güvencesine aldı. 1853–1856 Kırım Savaşı’nda İngiltere ve Fransa ile müttefik olarak Rusya’ya karşı zafer kazanıldı; bu savaş sırasında ilk dış borç (1854) alındı. Dolmabahçe Sarayı’nı yaptırarak devlet merkezini buraya taşıdı.',
    keyEvents: [
      { year: '1839', title: 'Tanzimat Fermanı', detail: 'Padişah kendi gücünün üstünde kanun gücünü tanıdı; anayasacılığa ilk adım atıldı.' },
      { year: '1841', title: 'Londra Boğazlar Sözleşmesi', detail: 'Boğazlar uluslararası bir statü kazandı.' },
      { year: '1853–1856', title: 'Kırım Savaşı & Paris Antlaşması', detail: 'Osmanlı ilk kez Avrupa devleti sayıldı; ilk dış borç (1854) ve ilk telgraf hattı geldi.' },
      { year: '1856', title: 'Islahat Fermanı', detail: 'Gayrimüslimlere geniş hukuki ve idari haklar tanındı.' },
    ],
    legacy:
      'Dolmabahçe Sarayı, ilk kâğıt para (Kaime), Bank-ı Dersaadet, ilk demiryolu (İzmir–Aydın), Şirket-i Hayriye vapurları, Encümen-i Daniş ve ilk özel gazete (Tercüman-ı Ahval) onun dönemindedir.',
    examTip:
      'Tanzimat (1839), Islahat (1856), ilk dış borç (1854 İngiltere), ilk kâğıt para (Kaime) ve ilk demiryolu Abdülmecid dönemindedir.',
  },
  {
    order: 32,
    slug: 'abdulaziz',
    name: 'Abdülaziz',
    epithet: 'Avrupa’yı Ziyaret Eden İlk Padişah',
    eraId: 'dagilma',
    reignStart: 1861,
    reignEnd: 1876,
    reignLabel: '1861 – 1876',
    reignYears: 15,
    birthYear: '1830',
    deathYear: '1876',
    birthPlace: 'İstanbul',
    father: 'II. Mahmud',
    mother: 'Pertevniyal Valide Sultan',
    capital: 'İstanbul',
    summary:
      'Barış amacıyla Avrupa’ya resmi seyahat yapan ilk ve tek Osmanlı padişahı olan Sultan Abdülaziz, dünyanın en büyük üçüncü donanmasını kurdu ve eğitim-hukukta kalıcı kurumlar açtı.',
    lifeStory:
      'Güçlü fiziği, spora ve resme ilgisiyle tanınan Sultan Abdülaziz, 1867’de Paris, Londra ve Viyana’yı kapsayan tarihî Avrupa seyahatine çıktı. Donanmayı modern zırhlı gemilerle güçlendirdi; hukukta Mecelle’nin hazırlanmasını, eğitimde Galatasaray Sultanisi, Darüşşafaka ve Darülfünun’un açılmasını sağladı. 1875’te mali iflas (Ramazan Kararnamesi) ve Balkan bunalımları sonrası 1876’da tahttan indirildi.',
    keyEvents: [
      { year: '1863', title: 'Memleket Sandıkları', detail: 'Mithat Paşa öncülüğünde bugünkü Ziraat Bankası’nın temeli atıldı.' },
      { year: '1867', title: 'Avrupa Seyahati', detail: 'Bir Osmanlı padişahı ilk kez barışçıl diplomasi için Avrupa başkentlerini ziyaret etti.' },
      { year: '1868', title: 'Galatasaray Sultanisi & Şura-yı Devlet', detail: 'Modern lise eğitimi ve Danıştay/Yargıtay temelleri kuruldu.' },
      { year: '1869', title: 'Mecelle ve Süveyş Kanalı', detail: 'Ahmet Cevdet Paşa ilk Osmanlı medeni kanunu Mecelle’yi hazırlamaya başladı.' },
    ],
    legacy:
      'Çırağan ve Beylerbeyi Sarayları, ilk posta pulu, Darüşşafaka, Robert Kolej, Hilâl-i Ahmer (Kızılay) ve dünyanın 3. büyük donanması onun döneminin mirasıdır.',
    examTip:
      'Yurt dışına (Avrupa’ya) seyahat eden tek Osmanlı padişahı Abdülaziz’dir; Ziraat Bankası’nın temeli (Memleket Sandıkları) ve Mecelle de onun dönemindedir.',
  },
  {
    order: 33,
    slug: 'besinci-murad',
    name: 'V. Murad',
    epithet: 'En Kısa Süre Tahtta Kalan Padişah',
    eraId: 'dagilma',
    reignStart: 1876,
    reignEnd: 1876,
    reignLabel: '1876 (93 Gün)',
    reignYears: 0,
    birthYear: '1840',
    deathYear: '1904',
    birthPlace: 'İstanbul',
    father: 'Abdülmecid',
    mother: 'Şevkefza Kadın',
    capital: 'İstanbul',
    summary:
      'Yalnızca 93 gün tahtta kalarak Osmanlı tarihinin en kısa süre saltanat süren padişahı olan V. Murad, yaşadığı ağır ruhsal sarsıntı nedeniyle tahttan indirildi.',
    lifeStory:
      'İyi derecede Fransızca bilen, piyano çalan, Batı kültürünü yakından tanıyan ve Genç Osmanlılar (Jön Türkler) ile yakın ilişkileri bulunan V. Murad, amcası Abdülaziz’in tahttan indirilmesiyle hükümdar oldu. Ancak yaşanan sarsıcı olaylar sağlığını ciddi biçimde bozdu ve meşrutiyeti ilan edecek gücü bulamadı. 93 gün sonra sağlık raporu ve fetva ile tahttan indirilerek Çırağan Sarayı’nda ikamete alındı.',
    keyEvents: [
      { year: '30 Mayıs 1876', title: 'Tahta Çıkış', detail: 'Abdülaziz’in ardından Meşrutiyet beklentisiyle tahta çıktı.' },
      { year: '31 Ağustos 1876', title: 'Tahttan İndirilmesi', detail: '93 günlük saltanatın ardından yerine kardeşi II. Abdülhamid geçti.' },
    ],
    legacy:
      'Besteleri ve Batı müziğine ilgisiyle tanınır; ömrünün kalan 28 yılını Çırağan Sarayı’nda geçirdi.',
    examTip:
      'Osmanlı tarihinde en kısa süre tahtta kalan padişahtır (93 gün).',
  },
  {
    order: 34,
    slug: 'ikinci-abdulhamid',
    name: 'II. Abdülhamid',
    epithet: 'Ulu Hakan · Denge Siyasetinin Ustası',
    eraId: 'dagilma',
    reignStart: 1876,
    reignEnd: 1909,
    reignLabel: '1876 – 1909',
    reignYears: 33,
    birthYear: '1842',
    deathYear: '1918',
    birthPlace: 'İstanbul',
    father: 'Abdülmecid',
    mother: 'Tîrimüjgân Kadın',
    capital: 'İstanbul',
    summary:
      'I. ve II. Meşrutiyet’i ilan eden II. Abdülhamid, 33 yıllık saltanatında zorlu uluslararası dengeleri yönetti; eğitim, demiryolu, telgraf ve sağlık alanında büyük bir altyapı hamlesi başlattı.',
    lifeStory:
      '1876’da Türk tarihinin ilk anayasası Kanun-ı Esasi’yi ilan ederek I. Meşrutiyet’i açtı. 1877–1878 Osmanlı-Rus Savaşı (93 Harbi) sonrasında meclisi tatil edip yönetimi Yıldız Sarayı’nda topladı. 1881’de dış borçlar için Düyun-ı Umumiye kurulduysa da uzun bir barış dönemi sağlayarak Hicaz Demiryolu, Ziraat Bankası, Hamidiye Etfal Hastanesi ve yüzlerce modern okul açtırdı. 1908’de II. Meşrutiyet’i ilan etti; 1909’daki 31 Mart Vakası sonrası meclis kararıyla tahttan indirildi.',
    keyEvents: [
      { year: '1876', title: 'Kanun-ı Esasi & I. Meşrutiyet', detail: 'Türk tarihinin ilk anayasası ilan edildi ve Mebusan Meclisi açıldı.' },
      { year: '1877–1878', title: '93 Harbi ve Berlin Antlaşması', detail: 'Sırbistan, Karadağ ve Romanya bağımsız oldu; Ermeni meselesi uluslararasılaştı.' },
      { year: '1881', title: 'Muharrem Kararnamesi & Düyun-ı Umumiye', detail: 'Dış borçların ödenmesi için Genel Borçlar İdaresi kuruldu.' },
      { year: '1900–1908', title: 'Hicaz Demiryolu & Eğitim Hamlesi', detail: 'Şam’dan Medine’ye uzanan demiryolu, Darülfünun ve yüzlerce idadi-rüştiye açıldı.' },
      { year: '1908–1909', title: 'II. Meşrutiyet ve 31 Mart Vakası', detail: 'Anayasal rejim yeniden açıldı; 31 Mart sonrası meclis kararıyla tahttan indirilen ilk padişah oldu.' },
    ],
    legacy:
      'Hicaz Demiryolu, Yıldız Sarayı, Hamidiye Etfal Hastanesi, Darülaceze, Sanayi-i Nefise (Mimar Sinan Üniv.), Mülkiye, Hukuk ve Ticaret mektepleri onun döneminin eserleridir.',
    examTip:
      'I. ve II. Meşrutiyet, Kanun-ı Esasi (1876), 93 Harbi, Düyun-ı Umumiye (1881) ve meclis kararıyla tahttan indirilen ilk padişah olması (1909) çok sık sorulur.',
  },
  {
    order: 35,
    slug: 'besinci-mehmed-resad',
    name: 'V. Mehmed',
    epithet: 'Sultan Mehmed Reşad',
    eraId: 'dagilma',
    reignStart: 1909,
    reignEnd: 1918,
    reignLabel: '1909 – 1918',
    reignYears: 9,
    birthYear: '1844',
    deathYear: '1918',
    birthPlace: 'İstanbul',
    father: 'Abdülmecid',
    mother: 'Gülcemal Kadın',
    capital: 'İstanbul',
    summary:
      'Anayasal yetkilerin meclise devredildiği II. Meşrutiyet yıllarında tahtta bulunan Sultan Reşad döneminde Trablusgarp, Balkan Savaşları ve I. Dünya Savaşı (Çanakkale Zaferi) yaşandı.',
    lifeStory:
      '31 Mart Vakası’nın ardından 64 yaşında tahta çıkan V. Mehmed Reşad, 1909 Kanun-ı Esasi değişiklikleriyle tam bir meşruti hükümdar konumuna geçti; yönetim büyük ölçüde İttihat ve Terakki hükümetlerince yürütüldü. Saltanatı Osmanlı tarihinin en ağır savaş yıllarına denk geldi: Trablusgarp, I. ve II. Balkan Savaşları ile I. Dünya Savaşı. 1915 Çanakkale Zaferi’ni gördü ve savaşın bitiminden birkaç ay önce vefat etti.',
    keyEvents: [
      { year: '1909', title: 'Kanun-ı Esasi Değişiklikleri', detail: 'Padişahın meclisi feshetme ve sürgün yetkisi sınırlandı; meclis üstünlüğü sağlandı.' },
      { year: '1911–1912', title: 'Trablusgarp ve Balkan Savaşları', detail: 'Kuzey Afrika’daki son toprak ve Rumeli’nin büyük bölümü kaybedildi.' },
      { year: '1914–1918', title: 'I. Dünya Savaşı', detail: 'Osmanlı İttifak Devletleri safında savaşa girdi.' },
      { year: '1915', title: 'Çanakkale Zaferi', detail: '“Çanakkale Geçilmez” destanı yazıldı; Sultan Reşad “Gazi” unvanı aldı.' },
    ],
    legacy:
      '1911’de Rumeli’ye (Selanik, Manastır, Kosova) çıkarak tebaasını ziyaret eden son Osmanlı padişahı oldu. Türbesi Eyüpsultan’dadır.',
    examTip:
      'Trablusgarp, Balkan Savaşları ve Çanakkale Zaferi dahil I. Dünya Savaşı’nın neredeyse tamamı Sultan Mehmed Reşad dönemindedir.',
  },
  {
    order: 36,
    slug: 'altinci-mehmed-vahdeddin',
    name: 'VI. Mehmed',
    epithet: 'Sultan Vahdeddin · Son Osmanlı Padişahı',
    eraId: 'dagilma',
    reignStart: 1918,
    reignEnd: 1922,
    reignLabel: '1918 – 1922',
    reignYears: 4,
    birthYear: '1861',
    deathYear: '1926',
    birthPlace: 'İstanbul',
    father: 'Abdülmecid',
    mother: 'Gülüstü Kadın',
    capital: 'İstanbul',
    summary:
      '623 yıllık Osmanlı İmparatorluğu’nun 36. ve son padişahı olan Sultan Vahdeddin döneminde Mondros Mütarekesi imzalandı, Millî Mücadele zaferle sonuçlandı ve 1 Kasım 1922’de saltanat kaldırıldı.',
    lifeStory:
      'I. Dünya Savaşı’nın son aylarında tahta çıkan VI. Mehmed Vahdeddin, ağır yenilgi ve işgal koşullarıyla karşılaştı. 30 Ekim 1918’de Mondros Ateşkes Antlaşması imzalandı ve İtilaf Devletleri İstanbul’u fiilen işgal etti. Anadolu’da Mustafa Kemal Paşa önderliğinde başlayan Kurtuluş Savaşı’nın Büyük Taarruz ile zafere ulaşmasının ardından TBMM, 1 Kasım 1922’de saltanatı kaldırdı. 17 Kasım 1922’de İstanbul’dan ayrılan Vahdeddin, 1926’da İtalya’nın San Remo kentinde vefat etti.',
    keyEvents: [
      { year: '30 Ekim 1918', title: 'Mondros Ateşkes Antlaşması', detail: 'Osmanlı Devleti fiilen sona erdi ve Anadolu’da işgaller başladı.' },
      { year: '19 Mayıs 1919', title: 'Millî Mücadele’nin Başlaması', detail: 'Mustafa Kemal Paşa Samsun’a çıkarak kurtuluş hareketini başlattı.' },
      { year: '10 Ağustos 1920', title: 'Sevr Antlaşması', detail: 'TBMM tarafından kesinlikle reddedilen, hukuken ölü doğmuş antlaşma imzalandı.' },
      { year: '1 Kasım 1922', title: 'Saltanatın Kaldırılması', detail: 'TBMM kararıyla 623 yıllık Osmanlı saltanatı resmen sona erdi.' },
    ],
    legacy:
      '623 yıllık Osmanlı Hanedanı’nın son padişahı olarak tarihe geçti; saltanatın kaldırılmasıyla Türkiye Cumhuriyeti’nin kuruluş yolu açıldı.',
    examTip:
      '1 Kasım 1922’de saltanatın kaldırılmasıyla Osmanlı Devleti resmen sona ermiştir (Halifelik ise 3 Mart 1924’e kadar Abdülmecid Efendi ile sürmüştür).',
  },
];

export interface OttomanQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type MilestoneCategory = 'savas' | 'deniz' | 'antlasma' | 'ferman';

export interface OttomanMilestone {
  id: string;
  year: string;
  title: string;
  category: MilestoneCategory;
  eraId: OttomanEraId;
  sultanSlug: string;
  sultanName: string;
  outcome: 'zafer' | 'donum' | 'anlasma' | 'reform';
  summary: string;
  significance: string;
}

export type CultureCategory = 'teskilat' | 'bilim' | 'sanat' | 'ekonomi';

export interface OttomanCultureTopic {
  id: string;
  title: string;
  subtitle: string;
  category: CultureCategory;
  icon: string;
  period: string;
  summary: string;
  keyPoints: string[];
}

export const MILESTONE_CATEGORIES: readonly { id: MilestoneCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'savas', label: 'Meydan Savaşları' },
  { id: 'deniz', label: 'Deniz Zaferleri' },
  { id: 'antlasma', label: 'Antlaşmalar' },
  { id: 'ferman', label: 'Islahat & Fermanlar' },
];

export const OTTOMAN_MILESTONES: readonly OttomanMilestone[] = [
  {
    id: 'koyunhisar',
    year: '1302',
    title: 'Koyunhisar (Bapheus) Savaşı',
    category: 'savas',
    eraId: 'kurulus',
    sultanSlug: 'osman-gazi',
    sultanName: 'Osman Gazi',
    outcome: 'zafer',
    summary: 'Osmanlı Beyliği ile Bizans İmparatorluğu arasındaki ilk düzenli meydan savaşı.',
    significance: 'Bursa ve İznik yolu Osmanlılara açıldı; Osman Gazi’nin ünü Anadolu’ya yayıldı.',
  },
  {
    id: 'sirpsindigi',
    year: '1364',
    title: 'Sırpsındığı Savaşı',
    category: 'savas',
    eraId: 'kurulus',
    sultanSlug: 'birinci-murad',
    sultanName: 'I. Murad',
    outcome: 'zafer',
    summary: 'Hacı İlbeyi komutasındaki akıncılar, ilk Haçlı ordusunu gece baskınıyla bozguna uğrattı.',
    significance: 'Osmanlı’nın Haçlılarla yaptığı ilk savaş kazanıldı; Edirne’nin güvenliği sağlandı.',
  },
  {
    id: 'nigbolu',
    year: '1396',
    title: 'Niğbolu Savaşı',
    category: 'savas',
    eraId: 'kurulus',
    sultanSlug: 'yildirim-bayezid',
    sultanName: 'I. Bayezid',
    outcome: 'zafer',
    summary: 'Avrupa’nın seçkin şövalyelerinden oluşan büyük Haçlı ordusu kesin yenilgiye uğratıldı.',
    significance: 'Bulgaristan tamamen Osmanlı’ya bağlandı; Abbasi Halifesi “Sultân-ı İklîm-i Rûm” unvanı verdi.',
  },
  {
    id: 'ankara-savasi',
    year: '1402',
    title: 'Ankara Savaşı',
    category: 'savas',
    eraId: 'kurulus',
    sultanSlug: 'yildirim-bayezid',
    sultanName: 'I. Bayezid',
    outcome: 'donum',
    summary: 'Yıldırım Bayezid ile Timur arasında Çubuk Ovası’nda yapılan büyük muharebe.',
    significance: 'Anadolu Türk birliği geçici olarak bozuldu, İstanbul’un fethi 50 yıl gecikti ve Fetret Devri başladı.',
  },
  {
    id: 'ikinci-kosova',
    year: '1448',
    title: 'II. Kosova Savaşı',
    category: 'savas',
    eraId: 'kurulus',
    sultanSlug: 'ikinci-murad',
    sultanName: 'II. Murad',
    outcome: 'zafer',
    summary: 'Hunyadi Yanoş önderliğindeki Haçlı ordusu üç gün süren savaşta mağlup edildi.',
    significance: 'Balkanlar’ın kesin olarak Türk yurdu olduğu tescillendi; Avrupa savunmaya geçti.',
  },
  {
    id: 'istanbul-fethi',
    year: '1453',
    title: 'İstanbul’un Fethi',
    category: 'savas',
    eraId: 'yukselme',
    sultanSlug: 'fatih-sultan-mehmed',
    sultanName: 'II. Mehmed',
    outcome: 'zafer',
    summary: '53 günlük kuşatmanın ardından 29 Mayıs 1453’te Doğu Roma (Bizans) İmparatorluğu yıkıldı.',
    significance: 'Orta Çağ kapandı, Yeni Çağ açıldı; Osmanlı cihan imparatorluğuna dönüştü.',
  },
  {
    id: 'caldiran',
    year: '1514',
    title: 'Çaldıran Savaşı',
    category: 'savas',
    eraId: 'yukselme',
    sultanSlug: 'yavuz-sultan-selim',
    sultanName: 'I. Selim',
    outcome: 'zafer',
    summary: 'Yavuz Sultan Selim, Safevî hükümdarı Şah İsmail’i Van’ın Çaldıran Ovası’nda yendi.',
    significance: 'Doğu Anadolu Osmanlı topraklarına katıldı; Safevî tehdidi uzun süre önlendi.',
  },
  {
    id: 'ridaniye',
    year: '1517',
    title: 'Ridaniye Savaşı (Mısır Seferi)',
    category: 'savas',
    eraId: 'yukselme',
    sultanSlug: 'yavuz-sultan-selim',
    sultanName: 'I. Selim',
    outcome: 'zafer',
    summary: 'Sina Çölü’nü geçen Osmanlı ordusu Memlûk Devleti’ne son verdi.',
    significance: 'Halifelik, Kutsal Emanetler ve Baharat Yolu Osmanlı’ya geçti; hazine altınla doldu.',
  },
  {
    id: 'mohac',
    year: '1526',
    title: 'Mohaç Meydan Savaşı',
    category: 'savas',
    eraId: 'yukselme',
    sultanSlug: 'kanuni-sultan-suleyman',
    sultanName: 'I. Süleyman',
    outcome: 'zafer',
    summary: 'Kanuni Sultan Süleyman, Macar ordusunu tarihin en kısa meydan savaşlarından birinde (2 saatte) yendi.',
    significance: 'Macaristan Osmanlı hâkimiyetine girdi; Osmanlı-Avusturya komşuluğu başladı.',
  },
  {
    id: 'preveze',
    year: '1538',
    title: 'Preveze Deniz Zaferi',
    category: 'deniz',
    eraId: 'yukselme',
    sultanSlug: 'kanuni-sultan-suleyman',
    sultanName: 'I. Süleyman',
    outcome: 'zafer',
    summary: 'Barbaros Hayreddin Paşa, Andrea Doria komutasındaki Haçlı donanmasını ağır yenilgiye uğrattı.',
    significance: 'Akdeniz bir Türk gölü hâline geldi; 27 Eylül günümüzde Denizcilik Günü olarak kutlanır.',
  },
  {
    id: 'amasya-antlasmasi',
    year: '1555',
    title: 'Amasya Antlaşması',
    category: 'antlasma',
    eraId: 'yukselme',
    sultanSlug: 'kanuni-sultan-suleyman',
    sultanName: 'I. Süleyman',
    outcome: 'anlasma',
    summary: 'Osmanlı Devleti ile Safevî (İran) Devleti arasındaki ilk resmî barış antlaşması.',
    significance: 'Bağdat, Irak ve Doğu Anadolu’nun Osmanlı’ya ait olduğu İran tarafından tanındı.',
  },
  {
    id: 'kibris-inebahti',
    year: '1571',
    title: 'Kıbrıs’ın Fethi & İnebahtı',
    category: 'deniz',
    eraId: 'yukselme',
    sultanSlug: 'ikinci-selim',
    sultanName: 'II. Selim',
    outcome: 'donum',
    summary: 'Kıbrıs Venedik’ten fethedildi; ardından Haçlılar İnebahtı’da Osmanlı donanmasını yaktı.',
    significance: 'Doğu Akdeniz güvenliği sağlandı; donanma 6 ay içinde eskisinden daha güçlü biçimde yeniden kuruldu.',
  },
  {
    id: 'ferhat-pasa',
    year: '1590',
    title: 'Ferhat Paşa Antlaşması',
    category: 'antlasma',
    eraId: 'duraklama',
    sultanSlug: 'ucuncu-murad',
    sultanName: 'III. Murad',
    outcome: 'anlasma',
    summary: 'Uzun Osmanlı-İran savaşlarını bitiren ve Hazar Denizi’ne kadar uzanan sınırları belirleyen antlaşma.',
    significance: 'Osmanlı Devleti Doğu’da tarihinin en geniş sınırlarına ulaştı.',
  },
  {
    id: 'zitvatorok',
    year: '1606',
    title: 'Zitvatorok Antlaşması',
    category: 'antlasma',
    eraId: 'duraklama',
    sultanSlug: 'birinci-ahmed',
    sultanName: 'I. Ahmed',
    outcome: 'anlasma',
    summary: 'Avusturya arşidükü protokol bakımından Osmanlı padişahına denk sayıldı.',
    significance: '1533 İstanbul Antlaşması ile kazanılan Orta Avrupa siyasi üstünlüğü sona erdi.',
  },
  {
    id: 'kasri-sirin',
    year: '1639',
    title: 'Kasr-ı Şirin Antlaşması',
    category: 'antlasma',
    eraId: 'duraklama',
    sultanSlug: 'dorduncu-murad',
    sultanName: 'IV. Murad',
    outcome: 'anlasma',
    summary: 'IV. Murad’ın Bağdat’ı fethinin ardından İran ile Zağros Dağları’nı sınır kabul eden barış.',
    significance: 'Bugünkü Türkiye–İran sınırını büyük ölçüde belirleyen kalıcı antlaşmadır.',
  },
  {
    id: 'girit-fethi',
    year: '1669',
    title: 'Girit’in Fethi',
    category: 'deniz',
    eraId: 'duraklama',
    sultanSlug: 'dorduncu-mehmed',
    sultanName: 'IV. Mehmed',
    outcome: 'zafer',
    summary: '24 yıl süren kuşatma Köprülü Fazıl Ahmed Paşa tarafından zaferle sonuçlandırıldı.',
    significance: 'Doğu Akdeniz’de Osmanlı’nın fethettiği son büyük ada oldu.',
  },
  {
    id: 'bucas',
    year: '1672',
    title: 'Bucaş Antlaşması',
    category: 'antlasma',
    eraId: 'duraklama',
    sultanSlug: 'dorduncu-mehmed',
    sultanName: 'IV. Mehmed',
    outcome: 'anlasma',
    summary: 'Lehistan’dan Podolya’nın alındığı ve Ukrayna’nın Osmanlı himayesine girdiği antlaşma.',
    significance: 'Osmanlı Devleti Batı’da tarihinin en geniş sınırlarına ulaştı.',
  },
  {
    id: 'karlofca',
    year: '1699',
    title: 'Karlofça Antlaşması',
    category: 'antlasma',
    eraId: 'duraklama',
    sultanSlug: 'ikinci-mustafa',
    sultanName: 'II. Mustafa',
    outcome: 'donum',
    summary: 'II. Viyana Kuşatması sonrası 16 yıl süren Kutsal İttifak savaşlarını bitiren antlaşma.',
    significance: 'Osmanlı ilk kez büyük ölçekte toprak kaybetti; Duraklama bitti, Gerileme Dönemi başladı.',
  },
  {
    id: 'pasarofca',
    year: '1718',
    title: 'Pasarofça Antlaşması',
    category: 'antlasma',
    eraId: 'gerileme',
    sultanSlug: 'ucuncu-ahmed',
    sultanName: 'III. Ahmed',
    outcome: 'anlasma',
    summary: 'Avusturya ve Venedik ile imzalanan barış antlaşmasıyla Lale Devri başladı.',
    significance: 'Osmanlı ilk kez Avrupa’nın teknik üstünlüğünü kabul ederek Batı’ya yöneldi.',
  },
  {
    id: 'kucuk-kaynarca',
    year: '1774',
    title: 'Küçük Kaynarca Antlaşması',
    category: 'antlasma',
    eraId: 'gerileme',
    sultanSlug: 'birinci-abdulhamid',
    sultanName: 'I. Abdülhamid',
    outcome: 'donum',
    summary: 'Rusya ile imzalanan ve 18. yüzyılın en ağır şartlarını içeren barış antlaşması.',
    significance: 'Kırım bağımsız oldu (ilk kez Müslüman toprak kaybı), ilk kez savaş tazminatı ödendi.',
  },
  {
    id: 'senedi-ittifak',
    year: '1808',
    title: 'Sened-i İttifak',
    category: 'ferman',
    eraId: 'dagilma',
    sultanSlug: 'ikinci-mahmud',
    sultanName: 'II. Mahmud',
    outcome: 'reform',
    summary: 'Padişah II. Mahmud ile Rumeli ve Anadolu ayanları arasında imzalanan sözleşme.',
    significance: 'Osmanlı padişahının yetkileri ilk kez hukuki bir belgeyle sınırlandı.',
  },
  {
    id: 'tanzimat',
    year: '1839',
    title: 'Tanzimat Fermanı (Gülhane Hatt-ı Hümayunu)',
    category: 'ferman',
    eraId: 'dagilma',
    sultanSlug: 'abdulmecid',
    sultanName: 'Abdülmecid',
    outcome: 'reform',
    summary: 'Mustafa Reşid Paşa tarafından Gülhane Parkı’nda okunan, tüm tebaayı kanun önünde eşit sayan ferman.',
    significance: 'Anayasacılık ve hukuk devleti yolunda atılan en büyük adımdır.',
  },
  {
    id: 'kanuni-esasi',
    year: '1876',
    title: 'Kanun-ı Esasi & I. Meşrutiyet',
    category: 'ferman',
    eraId: 'dagilma',
    sultanSlug: 'ikinci-abdulhamid',
    sultanName: 'II. Abdülhamid',
    outcome: 'reform',
    summary: 'Mithat Paşa başkanlığındaki komisyonun hazırladığı Türk tarihinin ilk yazılı anayasası.',
    significance: 'Halk ilk kez seçme-seçilme hakkı kazandı ve Mebusan Meclisi ile parlamenter sisteme geçildi.',
  },
  {
    id: 'canakkale',
    year: '1915',
    title: 'Çanakkale Deniz ve Kara Zaferi',
    category: 'deniz',
    eraId: 'dagilma',
    sultanSlug: 'besinci-mehmed-resad',
    sultanName: 'V. Mehmed',
    outcome: 'zafer',
    summary: '18 Mart Deniz Zaferi ve Anafartalar–Conkbayırı direnişiyle İtilaf Devletleri boğazı geçemedi.',
    significance: 'I. Dünya Savaşı’nın seyri değişti; Mustafa Kemal’in askerî dehası tüm dünyada tanındı.',
  },
];

export const CULTURE_CATEGORIES: readonly { id: CultureCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'teskilat', label: 'Devlet & Ordu' },
  { id: 'bilim', label: 'Bilim & Eğitim' },
  { id: 'sanat', label: 'Mimari & Sanat' },
  { id: 'ekonomi', label: 'Ekonomi & Toplum' },
];

export const OTTOMAN_CULTURE_TOPICS: readonly OttomanCultureTopic[] = [
  {
    id: 'divan-i-humayun',
    title: 'Divan-ı Hümayun',
    subtitle: 'İmparatorluğun Yüksek Yönetim ve Yargı Kurulu',
    category: 'teskilat',
    icon: '⚖️',
    period: 'Orhan Gazi → II. Mahmud',
    summary:
      'Siyasi, askerî, mali ve hukuki kararların alındığı en yüksek devlet meclisidir. Fatih’e kadar padişah, Fatih’ten sonra sadrazam başkanlık etmiştir.',
    keyPoints: [
      'Seyfiye (askerî), İlmiye (hukuk-eğitim) ve Kalemiye (bürokrasi) sınıflarını birleştirir.',
      'Son söz her zaman padişaha ait olduğu için danışma meclisi niteliğindedir.',
      'II. Mahmud döneminde kaldırılarak yerini modern bakanlıklara (nazırlıklara) bıraktı.',
    ],
  },
  {
    id: 'devsime-yeniceri',
    title: 'Devşirme & Kapıkulu Ordusu',
    subtitle: 'Merkezî Otoritenin Daimî Profesyonel Ordusu',
    category: 'teskilat',
    icon: '🛡️',
    period: 'I. Murad → 1826 Vaka-i Hayriye',
    summary:
      'Balkanlar’dan belirli kurallarla alınan gençler Türk-İslam kültürüyle yetiştirilir; zeki olanlar Enderun’da devlet adamı, güçlü olanlar Yeniçeri Ocağı’nda asker olurdu.',
    keyPoints: [
      'Yeniçeriler 3 ayda bir “ulufe” maaşı ve padişah değişiminde “cülus bahşişi” alırdı.',
      'Askerlik dışında işle uğraşmaları ve emekli olmadan evlenmeleri yasaktı.',
      '1826’da II. Mahmud tarafından Vaka-i Hayriye ile kaldırıldı.',
    ],
  },
  {
    id: 'timar-sistemi',
    title: 'Tımar (Dirlik) Sistemi',
    subtitle: 'Toprak, Vergi ve Eyalet Ordusunun Omurgası',
    category: 'ekonomi',
    icon: '🌾',
    period: 'Kuruluş → 1839 Tanzimat',
    summary:
      'Mülkiyeti devlete ait mirî arazilerin vergi gelirleri hizmet karşılığı görevlilere verilir, karşılığında “cebelü” denen atlı askerler beslenirdi.',
    keyPoints: [
      'Hazineye yük olmadan güçlü bir taşra ordusu (Tımarlı Sipahiler) oluşturuldu.',
      'Üretimde süreklilik, kırsalda güvenlik ve düzenli vergi toplama sağlandı.',
      'Araziler Has, Zeamet ve Tımar olmak üzere gelirine göre üçe ayrılırdı.',
    ],
  },
  {
    id: 'enderun-medrese',
    title: 'Enderun & Sahn-ı Seman',
    subtitle: 'Saray Üniversitesi ve Yüksek Eğitim Kurumları',
    category: 'bilim',
    icon: '🎓',
    period: 'II. Murad & Fatih Dönemi',
    summary:
      'Enderun Mektebi devletin en seçkin yöneticilerini yetiştirirken, Sahn-ı Seman ve Süleymaniye Medreseleri dönemin en yüksek bilim merkezleriydi.',
    keyPoints: [
      'Medreselerde naklî (dinî-hukuki) ve aklî (matematik, astronomi, tıp) bilimler okutulurdu.',
      'Enderun’da diplomasi, müzik, hat, strateji ve dil eğitimi birlikte verilirdi.',
      'Öğrencilere “softa / danişmend”, hocalara “müderris” denirdi.',
    ],
  },
  {
    id: 'mimar-sinan',
    title: 'Mimar Sinan & Klasik Mimari',
    subtitle: 'Şehzade, Süleymaniye ve Selimiye’nin Dehası',
    category: 'sanat',
    icon: '🕌',
    period: '16. Yüzyıl Altın Çağı',
    summary:
      'Kanuni, II. Selim ve III. Murad dönemlerinde 50 yıl başmimarlık yapan Koca Sinan, 375’ten fazla cami, köprü, su kemeri ve külliye inşa etti.',
    keyPoints: [
      'Çıraklık eseri Şehzade Camii, kalfalık eseri Süleymaniye, ustalık eseri Edirne Selimiye’dir.',
      'Akustik küpler, hava akımıyla is odası ve depreme dayanıklı temel mühendisliği geliştirdi.',
      'Öğrencisi Sedefkâr Mehmed Ağa Sultanahmet Camii’ni yaptı.',
    ],
  },
  {
    id: 'bilim-insanlari',
    title: 'Osmanlı Bilim Öncüleri',
    subtitle: 'Ali Kuşçu, Pîrî Reis, Takiyüddin & Kâtip Çelebi',
    category: 'bilim',
    icon: '🔭',
    period: '15. – 17. Yüzyıllar',
    summary:
      'Osmanlı bilginleri matematik, astronomi, haritacılık, tıp ve coğrafya alanlarında dünya bilim tarihine kalıcı eserler bıraktı.',
    keyPoints: [
      'Pîrî Reis (1513): Amerika kıtasını gösteren ünlü dünya haritası ve Kitâb-ı Bahriye.',
      'Ali Kuşçu: Fatih’in davetiyle İstanbul’a gelip Ayasofya’da astronomi-matematik okuttu.',
      'Takiyüddin: 1577’de İstanbul Rasathanesi’ni kurdu; Kâtip Çelebi Cihannüma’yı yazdı.',
    ],
  },
  {
    id: 'susleme-sanatlari',
    title: 'Hat, Tezhip, Ebru & Minyatür',
    subtitle: 'İnce Zevkin Kitap ve Çini Sanatları',
    category: 'sanat',
    icon: '✒️',
    period: '14. – 20. Yüzyıllar',
    summary:
      'Osmanlı estetiği; Şeyh Hamdullah’ın hat sanatı, Matrakçı Nasuh ve Levni’nin minyatürleri ve İznik çinileriyle benzersiz bir kimlik kazandı.',
    keyPoints: [
      'Hat (güzel yazı), Tezhip (altınla süsleme), Ebru (su üstü boyama) başlıca kitap sanatlarıdır.',
      'İznik ve Kütahya çinileri cami ve sarayların iç mekânlarını turkuaz ve mercan kırmızısıyla süsledi.',
      '19. yüzyılda Osman Hamdi Bey, Sanayi-i Nefise Mektebi ve Arkeoloji Müzesi’ni kurdu.',
    ],
  },
  {
    id: 'vakif-lonca',
    title: 'Vakıf Kültürü & Lonca Teşkilatı',
    subtitle: 'Sosyal Dayanışma ve Esnaf Ahlakı',
    category: 'ekonomi',
    icon: '🏛️',
    period: 'Kuruluş’tan Son Döneme',
    summary:
      'Eğitim, sağlık, imarethane ve köprü gibi kamu hizmetleri vakıflar eliyle ücretsiz yürütülür; Lonca teşkilatı ise esnaf kalitesini ve fiyatları (narh) denetlerdi.',
    keyPoints: [
      'Loncalarda usta-kalfa-çırak hiyerarşisi ve “gedik” (iş yeri açma izni) kuralı vardı.',
      'Vakıf gelirleri satılamaz, devredilemez ve yalnızca toplum yararına kullanılırdı.',
      'Osmanlı şehirleşmesi “külliye” merkezli sosyal yaşam anlayışıyla şekillendi.',
    ],
  },
];

export function getEraById(id: OttomanEraId): OttomanEra {
  return OTTOMAN_ERAS.find((e) => e.id === id) ?? OTTOMAN_ERAS[0];
}

export function getSultanBySlug(slug: string): OttomanSultan | null {
  return OTTOMAN_SULTANS.find((s) => s.slug === slug) ?? null;
}

export function filterSultans(
  eraId: OttomanEraId | 'all',
  query: string,
): OttomanSultan[] {
  const q = query.trim().toLocaleLowerCase('tr');
  return OTTOMAN_SULTANS.filter((s) => {
    if (eraId !== 'all' && s.eraId !== eraId) return false;
    if (!q) return true;
    const haystack = [
      s.name,
      s.epithet,
      s.reignLabel,
      s.capital,
      s.mahlas ?? '',
      s.summary,
      s.lifeStory,
      s.legacy,
      s.examTip,
      ...s.keyEvents.map((e) => `${e.year} ${e.title} ${e.detail}`),
    ]
      .join(' ')
      .toLocaleLowerCase('tr');
    return haystack.includes(q);
  });
}

function pickDistinct<T>(items: readonly T[], count: number, exclude: (item: T) => boolean): T[] {
  const pool = items.filter((i) => !exclude(i));
  const copy = [...pool];
  const out: T[] = [];
  while (out.length < count && copy.length > 0) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateOttomanQuiz(count = 10): OttomanQuizQuestion[] {
  const questions: OttomanQuizQuestion[] = [];
  const candidates = shuffle([...OTTOMAN_SULTANS]);

  for (const s of candidates) {
    if (questions.length >= count) break;
    const type = questions.length % 3;

    if (type === 0 && s.keyEvents.length > 0) {
      const ev = s.keyEvents[Math.floor(Math.random() * s.keyEvents.length)];
      const distractors = pickDistinct(OTTOMAN_SULTANS, 3, (o) => o.order === s.order).map((o) => o.name);
      const options = shuffle([s.name, ...distractors]);
      questions.push({
        prompt: `“${ev.title}” (${ev.year}) hangi Osmanlı padişahı döneminde gerçekleşmiştir?`,
        options,
        correctIndex: options.indexOf(s.name),
        explanation: `${ev.title} (${ev.year}), ${s.name} (${s.reignLabel}) döneminde yaşanmıştır: ${ev.detail}`,
      });
    } else if (type === 1) {
      const era = getEraById(s.eraId);
      const distractors = pickDistinct(OTTOMAN_ERAS, 3, (e) => e.id === era.id).map((e) => e.name);
      const options = shuffle([era.name, ...distractors]);
      questions.push({
        prompt: `${s.name} (${s.reignLabel}) Osmanlı tarihinin hangi döneminde hüküm sürmüştür?`,
        options,
        correctIndex: options.indexOf(era.name),
        explanation: `${s.name}, ${era.name} (${era.years}) padişahıdır. ${s.summary}`,
      });
    } else {
      const distractors = pickDistinct(OTTOMAN_SULTANS, 3, (o) => o.order === s.order).map((o) => o.name);
      const options = shuffle([s.name, ...distractors]);
      const prompt = s.mahlas
        ? `Şiirlerinde “${s.mahlas}” mahlasını kullanan ve “${s.epithet}” olarak bilinen padişah kimdir?`
        : `“${s.epithet}” unvanıyla anılan Osmanlı padişahı kimdir?`;
      questions.push({
        prompt,
        options,
        correctIndex: options.indexOf(s.name),
        explanation: `${s.name} (${s.reignLabel}) — ${s.examTip}`,
      });
    }
  }

  return questions;
}
