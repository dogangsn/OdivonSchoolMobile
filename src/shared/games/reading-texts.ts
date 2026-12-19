// OTOMATIK KOPYA: OdivonSchool/src/app/games/reading-texts.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Sesli Okuma Koçu: short original passages for 1-4. sınıf, seven per grade (one for every day of the week).
 * Written for this app (not taken from textbooks). Grade 1 keeps sentences
 * very short with common syllable patterns; later grades grow longer.
 */
export interface ReadingText {
  id: string;
  grade: 1 | 2 | 3 | 4;
  title: string;
  emoji: string;
  text: string;
}

/** Doğru kelime/dakika range a reader of this grade aims for by the end of the year. */
export interface SpeedBand {
  min: number;
  max: number;
}

/**
 * Rough end-of-year targets in doğru kelime/dakika. These are approximate
 * guidance values that are commonly cited for Turkish reading fluency
 * (they vary by study, text and child); they are NOT official MEB norms.
 * The app only uses them to give gentle feedback, never to grade a child.
 */
export const SPEED_BANDS: Record<1 | 2 | 3 | 4, SpeedBand> = {
  1: { min: 40, max: 60 },
  2: { min: 70, max: 90 },
  3: { min: 90, max: 110 },
  4: { min: 110, max: 130 },
};

/** Allowed passage length (word count) per grade. */
export const WORD_RANGE: Record<1 | 2 | 3 | 4, SpeedBand> = {
  1: { min: 15, max: 30 },
  2: { min: 30, max: 50 },
  3: { min: 50, max: 80 },
  4: { min: 80, max: 120 },
};

export const READING_TEXTS: ReadingText[] = [
  // ---- 1. sınıf -------------------------------------------------------------
  {
    id: 'minik-kedi',
    grade: 1,
    title: 'Minik Kedi',
    emoji: '🐱',
    text: 'Bu kedi Mina. Mina minik bir kedi. Mina süt içer. Top ile oynar. Akşam olunca sepetinde uyur.',
  },
  {
    id: 'okul-yolu',
    grade: 1,
    title: 'Okul Yolu',
    emoji: '🎒',
    text: 'Ela okula gidiyor. Çantası sırtında. Yolda Ali’yi görüyor. İkisi el ele yürüyor. Okulun kapısı açık. Öğretmen onlara gülümsüyor.',
  },
  {
    id: 'yagmur',
    grade: 1,
    title: 'Yağmur',
    emoji: '🌧️',
    text: 'Bak, yağmur yağıyor. Damla damla iniyor. Lale pencereden bakıyor. Bahçedeki çiçekler su içiyor. Yağmur dinince gökte bir gökkuşağı çıkıyor. Lale çok seviniyor.',
  },
  {
    id: 'annemle-kek',
    grade: 1,
    title: 'Annemle Kek',
    emoji: '🍰',
    text: 'Annemle kek yaptık. Una yumurta ekledik. Biraz süt de koyduk. Kek fırında kabardı. Evi güzel bir koku sardı. Kekten babama da ayırdık.',
  },

  // ---- 2. sınıf -------------------------------------------------------------
  {
    id: 'kaplumbaga-tosbik',
    grade: 2,
    title: 'Kaplumbağa Tosbik',
    emoji: '🐢',
    text:
      'Tosbik çok yavaş yürüyen bir kaplumbağaydı. Bir gün arkadaşları göle gitmeye karar verdi. ' +
      'Tavşan koştu, kuş uçtu, Tosbik yürüdü. Yolda yuvasından düşmüş bir yavru kuş gördü. ' +
      'Tosbik durup ona yardım etti. Göle en son o vardı ama en mutlu da o oldu.',
  },
  {
    id: 'kutuphanede-bir-gun',
    grade: 2,
    title: 'Kütüphanede Bir Gün',
    emoji: '📚',
    text:
      'Bugün sınıfça okul kütüphanesine gittik. Raflar renkli kitaplarla doluydu. ' +
      'Ben uzay hakkında bir kitap seçtim. Kitapta gezegenlerin resimleri vardı. ' +
      'Arkadaşım Can ise dinozorları anlatan bir kitap aldı. Okuduklarımızı birbirimize anlattık. ' +
      'Kitapları iki hafta sonra geri getireceğiz.',
  },
  {
    id: 'dedemin-bahcesi',
    grade: 2,
    title: 'Dedemin Bahçesi',
    emoji: '🍅',
    text:
      'Dedemin köyde küçük bir bahçesi var. Bahçede domates, biber ve fasulye yetişiyor. ' +
      'Sabah erkenden dedemle bitkileri suladık. Sonra kırmızı domatesleri topladık. ' +
      'Dedem, toprağa iyi bakarsak bize bol ürün verir, dedi. ' +
      'Akşam yemeğinde kendi domateslerimizi yedik.',
  },
  {
    id: 'kardan-adam',
    grade: 2,
    title: 'Kardan Adam',
    emoji: '⛄',
    text:
      'Sabah uyandığımda her yer bembeyazdı. Kardeşimle hemen bahçeye koştuk. ' +
      'Önce büyük bir kar topu yuvarladık. Üstüne daha küçük bir top koyduk. ' +
      'Gözleri için iki taş, burnu için bir havuç bulduk. Babam da boynuna eski atkısını sardı. ' +
      'Kardan adamımız çok sevimli oldu.',
  },

  // ---- 3. sınıf -------------------------------------------------------------
  {
    id: 'nisan-coskusu',
    grade: 3,
    title: '23 Nisan Coşkusu',
    emoji: '🇹🇷',
    text:
      '23 Nisan sabahı okulumuz bayraklarla süslenmişti. Bütün öğrenciler bahçede toplandı. ' +
      'Önce İstiklal Marşı’nı hep birlikte söyledik. Sonra müdürümüz kısa bir konuşma yaptı. ' +
      'Bu bayramı çocuklara Atatürk’ün armağan ettiğini anlattı. ' +
      'Ardından sınıfımız halk oyunları gösterisi sundu. Ben çok heyecanlıydım ama hiç hata yapmadım. ' +
      'Gösteriden sonra arkadaşlarımla şiirler okuduk, şarkılar söyledik. ' +
      'Eve dönerken bayrağımı elimden hiç bırakmadım.',
  },
  {
    id: 'arilarin-emegi',
    grade: 3,
    title: 'Arıların Emeği',
    emoji: '🐝',
    text:
      'Bal arıları çok çalışkan böceklerdir. Bir kovanda binlerce arı birlikte yaşar. ' +
      'Her arının bir görevi vardır. Bazıları çiçeklerden çiçeklere uçarak nektar toplar. ' +
      'Bazıları kovanı temizler, bazıları da yavrulara bakar. ' +
      'Arılar topladıkları nektarı kovanda bala dönüştürür. ' +
      'Bir kavanoz bal için arıların milyonlarca çiçeği ziyaret etmesi gerekir. ' +
      'Arılar çiçekten çiçeğe giderken meyvelerin oluşmasına da yardım eder. ' +
      'Bu yüzden arıları korumalıyız.',
  },
  {
    id: 'kayip-yavru',
    grade: 3,
    title: 'Kayıp Yavru',
    emoji: '🐶',
    text:
      'Okuldan dönerken parkın köşesinde titreyen küçük bir köpek yavrusu gördüm. ' +
      'Boynunda mavi bir tasma vardı. Hemen eve koşup anneme haber verdim. ' +
      'Birlikte yavruya ılık su ve biraz yemek götürdük. Tasmanın üstünde bir telefon numarası yazıyordu. ' +
      'Annem numarayı aradı. Yarım saat sonra küçük bir kız ve babası geldi. ' +
      'Kız yavrusunu görünce sevinçten ağladı. Bana teşekkür etti ve köpeğin adının Fındık olduğunu söyledi.',
  },
  {
    id: 'dort-mevsim',
    grade: 3,
    title: 'Dört Mevsim',
    emoji: '🍂',
    text:
      'Bir yılda dört mevsim vardır. İlkbaharda ağaçlar çiçek açar, kuşlar yuva yapar. ' +
      'Yazın günler uzar, hava ısınır. Çocuklar denize girer, bahçede oynar. ' +
      'Sonbaharda yapraklar sararır ve yere düşer. Okullar açılır, rüzgâr serinler. ' +
      'Kışın kar yağar, günler kısalır. Sıcak evlerimizde ailemizle vakit geçiririz. ' +
      'Her mevsimin kendine özgü bir güzelliği vardır. Sen en çok hangi mevsimi seviyorsun?',
  },

  // ---- 4. sınıf -------------------------------------------------------------
  {
    id: 'cocuklarin-bayrami',
    grade: 4,
    title: 'Çocukların Bayramı',
    emoji: '🎈',
    text:
      '23 Nisan 1920 günü Ankara’da Türkiye Büyük Millet Meclisi açıldı. ' +
      'Bu meclis, milletin kendi kararlarını kendisinin verdiği yerdi. ' +
      'Atatürk çocukları çok severdi ve onlara güvenirdi. ' +
      'Geleceği çocukların kuracağına inanırdı. Bu yüzden 23 Nisan’ı çocuklara bayram olarak armağan etti. ' +
      'Bugün bu bayramı dünyanın pek çok ülkesinden gelen çocuklarla birlikte kutluyoruz. ' +
      'Farklı dilleri konuşan çocuklar aynı sahnede şarkı söylüyor, dans ediyor. ' +
      'Böylece barışın ve dostluğun ne kadar güzel olduğunu herkese gösteriyorlar. ' +
      'Biz de bu armağana layık olmak için çok okumalı, birbirimizi sevmeli ve saymalıyız.',
  },
  {
    id: 'leylekler',
    grade: 4,
    title: 'Leyleklerin Yolculuğu',
    emoji: '🪶',
    text:
      'Her ilkbaharda köyümüzdeki eski okulun bacasına bir leylek çifti gelir. ' +
      'Dedem onların her yıl aynı yuvaya döndüğünü söyler. ' +
      'Leylekler kışı sıcak Afrika ülkelerinde geçirir. Havalar ısınınca binlerce kilometre uçarak geri gelirler. ' +
      'Uzun yolculukta yönlerini nasıl buldukları bilim insanlarının da ilgisini çeker. ' +
      'Leylekler yuvalarını dallarla, otlarla ve çamurla onarır. Sonra yumurtalarından yavrular çıkar. ' +
      'Anne ve baba leylek yavrularını sırayla besler. Yaz sonunda yavrular uçmayı öğrenir. ' +
      'Bir sabah gökyüzünde büyük bir sürü toplanır ve hepsi birlikte güneye doğru yola çıkar. ' +
      'Biz de gelecek baharda onları yeniden görmeyi bekleriz.',
  },
  {
    id: 'sahil-temizligi',
    grade: 4,
    title: 'Sahil Temizliği',
    emoji: '🌊',
    text:
      'Geçen cumartesi sınıfça sahil temizliğine katıldık. Öğretmenimiz herkese eldiven ve torba dağıttı. ' +
      'Kumların arasında plastik şişeler, poşetler ve şişe kapakları bulduk. ' +
      'Bir balıkçı bize denize atılan plastiklerin yüzlerce yıl yok olmadığını anlattı. ' +
      'Bu atıkları balıkların ve kaplumbağaların yiyecek sandığını öğrenince çok üzüldük. ' +
      'İki saat içinde tam on iki torba doldurduk. Topladıklarımızı geri dönüşüm kutularına ayırdık. ' +
      'Çalışma bitince sahil pırıl pırıl olmuştu. Martılar başımızın üstünde mutlu mutlu uçuyordu. ' +
      'O gün bir karar aldık: Bundan sonra yanımızda her zaman bir bez çanta ve su matarası taşıyacağız.',
  },
  {
    id: 'bilim-senligi',
    grade: 4,
    title: 'Bilim Şenliği',
    emoji: '🔬',
    text:
      'Okulumuzda bilim şenliği düzenlendi. Her grup bir deney hazırladı. ' +
      'Biz grup olarak limon pili yapmaya karar verdik. Dört limona bakır ve çinko parçaları batırdık. ' +
      'Parçaları kablolarla birbirine bağladık. Sonra uçlara küçük bir ışık taktık. ' +
      'Işık yanınca sınıftaki herkes alkışladı. Ziyaretçilere limonun içindeki asidin elektrik akımı oluşturmaya yardım ettiğini anlattık. ' +
      'Yan masadaki grup ise sirke ve karbonatla bir yanardağ yaptı. Köpükler taşınca küçük kardeşler kahkahalarla güldü. ' +
      'Günün sonunda hepimiz bir şey öğrendik: Merak eden ve deneyen herkes küçük bir bilim insanıdır.',
  },
  {
    id: 'pazar-yeri',
    grade: 1,
    title: 'Pazar Yeri',
    emoji: '🍅',
    text: 'Annem ile pazara gittik. Pazarda elma, armut ve domates vardı. Annem kırmızı elma aldı. Ben de sepeti taşıdım.',
  },
  {
    id: 'benim-fidanim',
    grade: 1,
    title: 'Benim Fidanım',
    emoji: '🌱',
    text: 'Dedem bana bir fidan verdi. Fidanı bahçeye diktik. Her gün su verdim. Fidan yavaş yavaş büyüdü. Ona Yeşil adını verdim.',
  },
  {
    id: 'kayip-eldiven',
    grade: 1,
    title: 'Kayıp Eldiven',
    emoji: '🧤',
    text: 'Ali okulda eldivenini kaybetti. Sınıfa baktı. Bahçeye baktı. Eldiven yoktu. Sonra öğretmen eldiveni getirdi. Ali çok sevindi.',
  },
  {
    id: 'ari-ile-kelebek',
    grade: 2,
    title: 'Arı ile Kelebek',
    emoji: '🦋',
    text: 'Bir sabah çiçek bahçesinde bir arı ile bir kelebek karşılaştı. Kelebek, "Ne kadar çok çalışıyorsun!" dedi. Arı gülümsedi: "Kış gelince bal yiyeceğiz. Şimdi çalışmazsam aç kalırız." Kelebek bunu duyunca düşündü. O gün arıya yardım etmeye karar verdi.',
  },
  {
    id: 'sinif-panomuz',
    grade: 2,
    title: 'Sınıf Panomuz',
    emoji: '📌',
    text: 'Öğretmenimiz sınıf panosunu birlikte hazırlamamızı istedi. Ece resimler çizdi. Mert güzel yazısıyla başlık yazdı. Ben de renkli kâğıtlardan çiçekler kestim. Pano bitince herkes çok beğendi. Birlikte çalışınca işler hem kolay hem eğlenceli oluyor.',
  },
  {
    id: 'kar-tatili',
    grade: 2,
    title: 'Kar Tatili',
    emoji: '❄️',
    text: 'Sabah uyandığımda her yer bembeyazdı. Gece boyunca kar yağmıştı. Okullar tatil olmuştu. Kardeşimle hemen kalın giysilerimizi giydik. Bahçede kardan bir kale yaptık. Annem pencereden bize el salladı. Akşam sıcak bir çorba içtik ve kartopu oyununu anlattık.',
  },
  {
    id: 'kuslarin-yuvasi',
    grade: 3,
    title: 'Kuşların Yuvası',
    emoji: '🐦',
    text: 'Balkonumuzdaki saksının arkasına iki serçe yuva yapmaya başladı. Ağızlarında küçük dallar ve tüyler taşıyorlardı. Annem onları korkutmamak için balkonu bir süre kullanmamamızı söyledi. Birkaç hafta sonra yuvadan cıvıltılar gelmeye başladı. Yavru kuşlar ağızlarını kocaman açıp yiyecek bekliyordu. Anne ve baba serçe gün boyu böcek taşıdı. Bir sabah yavrular ilk kez uçmayı denedi. O gün doğanın ne kadar sabırlı olduğunu öğrendim.',
  },
  {
    id: 'dedemin-radyosu',
    grade: 3,
    title: 'Dedemin Radyosu',
    emoji: '📻',
    text: 'Dedemin rafında eski, ahşap bir radyo duruyor. Dedem çocukken haberleri ve masalları bu radyodan dinlermiş. O zamanlar evlerde televizyon yokmuş. Bütün aile akşamları radyonun başında toplanırmış. Bir gün dedem radyoyu açtı ve bana eski bir türkü dinletti. Sesi biraz cızırtılıydı ama çok güzeldi. Ben de ona tabletimden fotoğraflarımı gösterdim. İkimiz de birbirimizin dünyasına şaşırdık ve çok güldük.',
  },
  {
    id: 'su-damlasinin-yolculugu',
    grade: 3,
    title: 'Su Damlasının Yolculuğu',
    emoji: '💧',
    text: 'Minik bir su damlası denizde yaşıyordu. Güneş onu ısıtınca hafifledi ve buhar olup gökyüzüne yükseldi. Orada başka damlalarla birleşerek bir bulut oldu. Rüzgâr bulutu dağlara taşıdı. Hava soğuyunca damla yağmur olarak toprağa düştü. Bir derenin içinde kayalardan atlayarak yeniden denize doğru aktı. Denize ulaşınca eski arkadaşlarını buldu. Damla gülümsedi. Biliyordu ki güneş yine doğacak ve yolculuğu hiç bitmeyecekti.',
  },
  {
    id: 'cocuk-meclisi',
    grade: 4,
    title: 'Çocuk Meclisi',
    emoji: '🗳️',
    text: 'Okulumuzda bu yıl ilk kez çocuk meclisi seçimi yapıldı. Her sınıf bir temsilci seçti. Bizim sınıfta üç aday vardı. Adaylar sınıfın önüne çıkıp neler yapmak istediklerini anlattı. Zeynep okul bahçesine bir kitap kulübesi kurmayı önerdi. Emre teneffüslerde oyun turnuvaları düzenlemek istiyordu. Üçüncü aday Can ise sınıfları daha temiz tutmak için bir nöbet çizelgesi hazırlamayı anlattı. Herkes adayları dikkatle dinledi ve sorular sordu. Oylar gizlice sandığa atıldı. Sayım bitince Zeynep seçildi. Emre, Zeynep\'i ilk tebrik eden kişi oldu. O gün demokrasinin sadece kazanmak değil, birbirimize saygı göstermek olduğunu anladık.',
  },
  {
    id: 'buyuk-annemin-kilimi',
    grade: 4,
    title: 'Büyükannemin Kilimi',
    emoji: '🧶',
    text: 'Yaz tatilinde köye, büyükannemin yanına gittim. Evin ortasında büyük bir dokuma tezgâhı vardı. Büyükannem bana kilimdeki desenleri tek tek anlattı. Koç boynuzu deseni gücü, el-belinde deseni anneliği, yıldız deseni ise mutluluğu anlatıyormuş. Bu desenleri ona kendi annesi öğretmiş, annesine de büyükannesi. Kilimin renkleri de bitkilerden elde ediliyormuş. Kırmızı rengi kökboyadan, sarı rengi ise papatyadan çıkarıyorlarmış. Bana da bir sıra dokumayı gösterdi. İplikleri sıkıştırırken parmaklarım yoruldu ama çok heyecanlandım. Artık biliyorum: Bir kilim sadece yere serilen bir halı değil, nesilden nesile aktarılan bir hikâyedir.',
  },
  {
    id: 'ruzgar-enerjisi',
    grade: 4,
    title: 'Rüzgâr Gülleri',
    emoji: '🌬️',
    text: 'Ailemle Çanakkale\'ye giderken tepelerde dev beyaz pervaneler gördük. Babam bunların rüzgâr türbini olduğunu söyledi. Rüzgâr pervaneleri döndürünce içlerindeki makineler elektrik üretiyormuş. Ben de "Rüzgâr bitmez mi?" diye sordum. Babam rüzgârın Güneş\'in havayı ısıtmasıyla oluştuğunu, bu yüzden tükenmeyeceğini anlattı. Ayrıca bu türbinler kömür ya da petrol yakmadığı için havayı kirletmiyormuş. Türbinlerin neden hep tepelere kurulduğunu da sordum. Babam yüksek yerlerde rüzgârın daha güçlü ve düzenli estiğini söyledi. Okula dönünce arkadaşlarıma yenilenebilir enerjiyi anlattım. Öğretmenimiz de sınıfça küçük bir rüzgâr gülü yapmamızı önerdi.',
  },
];

export function readingTextById(id: string): ReadingText | undefined {
  return READING_TEXTS.find((t) => t.id === id);
}

export function readingTextsForGrade(grade: number): ReadingText[] {
  return READING_TEXTS.filter((t) => t.grade === grade);
}
