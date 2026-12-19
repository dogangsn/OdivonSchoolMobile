// OTOMATIK KOPYA: OdivonSchool/src/app/core/hero-lessons.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Kahramanla Ders: a topic told by the student's 3B hero in six phases
 * (merak, keşfet, kavram, birlikte çöz, sen dene, hatırla). A lesson is pure
 * data — a list of beats the page plays one after another — so a new topic
 * is content, not code. `{ad}` in any text becomes the hero's name.
 */

export type LessonPhase = 'merak' | 'kesfet' | 'kavram' | 'birlikte' | 'dene' | 'hatirla';

export const LESSON_PHASES: { id: LessonPhase; label: string; emoji: string }[] = [
  { id: 'merak', label: 'Merak', emoji: '❓' },
  { id: 'kesfet', label: 'Keşfet', emoji: '🔍' },
  { id: 'kavram', label: 'Kavram', emoji: '💡' },
  { id: 'birlikte', label: 'Birlikte', emoji: '🤝' },
  { id: 'dene', label: 'Sen dene', emoji: '✏️' },
  { id: 'hatirla', label: 'Hatırla', emoji: '⭐' },
];

import type { AdventureId } from '../games/adventure3d';
import type { RegionId } from '../games/bookworm';

/** Parts of the animal cell the Hücre lesson can point at. */
export type CellPart = 'zar' | 'sitoplazma' | 'cekirdek' | 'mitokondri' | 'ribozom';

/**
 * What the 3B scene shows. Each world understands its own kinds:
 * pasta → cake/compare, saat → clock, harita → map, gezegen → planets, hucre → cell.
 * `shares` are slice sizes of one cake (sum 1); `filled` slices get strawberries.
 */
export type LessonScene =
  | { kind: 'empty' }
  | { kind: 'cake'; shares: number[]; filled?: number }
  | { kind: 'compare'; left: { shares: number[]; filled: number; label: string }; right: { shares: number[]; filled: number; label: string } }
  | { kind: 'clock'; hour: number; minute: number; focus?: 'akrep' | 'yelkovan' }
  /** `regions`: all seven region labels; `region`: one region lit; `province`: the hero plants a flag there. */
  | { kind: 'map'; regions?: boolean; region?: RegionId; province?: string }
  /** `focus`: a planet id or 'gunes'; none = the whole system from above. */
  | { kind: 'planets'; focus?: string }
  | { kind: 'cell'; open?: boolean; focus?: CellPart };

/** What a "do" beat lets the child set off in the scene. */
export type LessonAction =
  | { kind: 'cut'; parts: number; filled?: number }
  /** Turn the minute hand forward; the hour hand follows. */
  | { kind: 'turn'; minutes: number }
  | { kind: 'regions' }
  | { kind: 'orbit' }
  | { kind: 'open-cell' };

/** The hero's body language while a beat plays. */
export type LessonPose = 'idle' | 'talk' | 'point' | 'think' | 'cheer' | 'sad';

/** A practice round written into the lesson (for topics without a 3B Macera generator). */
export interface LessonRound {
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
  scene?: LessonScene;
}

export type LessonBeat =
  /** The hero says a line; the scene and an optional concept card change with it. */
  | { kind: 'say'; phase: LessonPhase; text: string; pose?: LessonPose; scene?: LessonScene; card?: { title: string; text: string } }
  /** The child sets off something in the scene (button or a tap on the scene), then the hero explains. */
  | { kind: 'do'; phase: LessonPhase; prompt: string; button: string; action: LessonAction; after: string }
  /**
   * A question. First wrong answer → the hero gives `hint` and the child tries again;
   * second wrong (or the only other option) → `explain` is shown. `pickScene`: options map to the scene's objects (tap a cake).
   */
  | {
      kind: 'ask';
      phase: LessonPhase;
      prompt: string;
      options: string[];
      correct: number;
      hint: string;
      explain: string;
      praise: string;
      scene?: LessonScene;
      pickScene?: boolean;
      /** The hero made this mistake on purpose; the child corrects it. */
      heroMistake?: boolean;
    }
  /** Practice rounds: from a 3B Macera generator (`adventure` + `setId`) or written in (`rounds`). */
  | { kind: 'practice'; phase: LessonPhase; intro: string; count: number; adventure?: AdventureId; setId?: string; rounds?: LessonRound[] }
  /** The take-away card. */
  | { kind: 'remember'; phase: LessonPhase; text: string; items: string[] };

export type LessonWorldId = 'pasta' | 'saat' | 'harita' | 'gezegen' | 'hucre';

export interface HeroLesson {
  slug: string;
  title: string;
  emoji: string;
  subject: string;
  grades: number[];
  /** MEB kazanım kodu(ları), when known. */
  outcomes: string[];
  summary: string;
  /** Which 3B world the lesson happens in. */
  world: LessonWorldId;
  minutes: number;
  beats: LessonBeat[];
}

const HALF = [0.5, 0.5];
const QUARTER = [0.25, 0.25, 0.25, 0.25];

export const HERO_LESSONS: HeroLesson[] = [
  {
    slug: 'kesir-yarim-ceyrek',
    title: 'Bütün, Yarım ve Çeyrek',
    emoji: '🎂',
    subject: 'Matematik',
    grades: [2, 3],
    outcomes: ['MAT.2.1.6', 'MAT.3.1.6'],
    summary: 'Kahramanınla pastanede pastayı eş parçalara böl; yarım ile çeyreği keşfet.',
    world: 'pasta',
    minutes: 6,
    beats: [
      // 1. Merak
      { kind: 'say', phase: 'merak', pose: 'talk', scene: { kind: 'cake', shares: [1] }, text: 'Merhaba, ben {ad}! Odivon Pastanesi’ne hoş geldin.' },
      { kind: 'say', phase: 'merak', pose: 'think', text: 'Bir sorunum var: tek bir pastam var ama arkadaşlarım geldi. Herkese eşit pay vermeliyim.' },
      { kind: 'say', phase: 'merak', pose: 'point', text: 'Bu pasta şu an bir BÜTÜN. Hiç kesilmedi. Bana yardım eder misin?' },
      // 2. Keşfet
      { kind: 'say', phase: 'kesfet', pose: 'talk', text: 'Önce iki arkadaşım için keselim. Pastayı tam ortadan ikiye böl.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Pastayı 2 eş parçaya kes', button: '🔪 Kes', action: { kind: 'cut', parts: 2, filled: 1 }, after: 'İki parça da aynı büyüklükte! Her birine YARIM denir.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', text: 'Çilekli parça pastanın yarısı. Öbür parça da yarısı. İki yarım bir bütün eder.' },
      { kind: 'say', phase: 'kesfet', pose: 'talk', text: 'Şimdi iki arkadaşım daha geldi, dört kişi olduk. Her yarımı da ikiye bölelim.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Pastayı 4 eş parçaya kes', button: '🔪 Kes', action: { kind: 'cut', parts: 4, filled: 1 }, after: 'Dört eş parça oldu. Her birine ÇEYREK denir.' },
      {
        kind: 'ask',
        phase: 'kesfet',
        scene: { kind: 'cake', shares: [0.62, 0.38], filled: 1 },
        prompt: 'Ben de böyle kestim. Bu iki parça eş mi?',
        options: ['Evet, eş', 'Hayır, eş değil'],
        correct: 1,
        hint: 'Çilekli parçaya bak. Öbür parçayla aynı büyüklükte mi?',
        explain: 'Parçalardan biri büyük, biri küçük. Eş olmayan parçalara yarım diyemeyiz.',
        praise: 'Doğru! Biri büyük kaldı. Yarım olması için parçalar EŞ olmalı.',
      },
      // 3. Kavram
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'cake', shares: HALF, filled: 1 },
        card: { title: 'Yarım', text: 'Bir bütünü 2 eş parçaya bölersek her parça YARIM olur.' },
        text: 'Bir bütünü iki eş parçaya bölersek her parça yarım olur.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'cake', shares: QUARTER, filled: 1 },
        card: { title: 'Çeyrek', text: 'Bir bütünü 4 eş parçaya bölersek her parça ÇEYREK olur.' },
        text: 'Dört eş parçaya bölersek her parça çeyrek olur. Unutma: parçalar mutlaka eş olmalı!',
      },
      // 4. Birlikte çöz (the hero's deliberate mistake)
      {
        kind: 'say',
        phase: 'birlikte',
        pose: 'think',
        scene: { kind: 'compare', left: { shares: HALF, filled: 1, label: 'Yarım' }, right: { shares: QUARTER, filled: 1, label: 'Çeyrek' } },
        text: 'Hmm, hangisi daha büyük dilim: yarım mı, çeyrek mi? Bence çeyrek! Çünkü 4, 2’den büyük.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        heroMistake: true,
        pickScene: true,
        prompt: '{ad} haklı mı? Daha büyük olan çilekli dilime dokun.',
        options: ['Yarım', 'Çeyrek'],
        correct: 0,
        hint: 'İki çilekli dilimi karşılaştır. Hangisi tabakta daha çok yer kaplıyor?',
        explain: 'Yarım dilim, çeyrek dilimin iki katı. Pastayı ne kadar çok parçaya bölersek dilimler o kadar küçülür.',
        praise: 'Haklısın, ben yanıldım! Ne kadar çok parçaya bölersek dilimler o kadar küçülür. Yarım, çeyrekten büyük.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        scene: { kind: 'cake', shares: QUARTER, filled: 2 },
        prompt: 'Peki iki çeyrek yan yana gelince ne olur?',
        options: ['Bir bütün', 'Bir yarım', 'Bir çeyrek'],
        correct: 1,
        hint: 'Çilekli iki dilim pastanın ne kadarını kaplıyor? Pastayı ortadan ikiye ayıran çizgiyi düşün.',
        explain: 'İki çeyrek yan yana gelince pastanın yarısını kaplar: iki çeyrek bir yarım eder.',
        praise: 'Süper! İki çeyrek bir yarım eder. Dört çeyrek de bir bütün.',
      },
      // 5. Sen dene
      { kind: 'practice', phase: 'dene', adventure: 'pasta', setId: 'kesir-yarim-ceyrek', count: 3, intro: 'Şimdi sıra sende! Pastanede üç sipariş var.' },
      // 6. Hatırla
      {
        kind: 'remember',
        phase: 'hatirla',
        text: 'Bugün pastanede çok şey öğrendik!',
        items: ['Kesilmemiş pasta bir BÜTÜN.', '2 eş parçanın her biri YARIM, 4 eş parçanın her biri ÇEYREK.', 'Parçalar mutlaka eş olmalı.', 'Çok parça, küçük dilim: yarım çeyrekten büyük.'],
      },
    ],
  },
  {
    slug: 'saat-tam-yarim',
    title: 'Saati Okuyalım: Tam ve Yarım',
    emoji: '🕒',
    subject: 'Matematik',
    grades: [1, 2],
    outcomes: ['MAT.1.3', 'MAT.2.3'],
    summary: 'Kahramanınla Saat Kulesi’nde akrebi ve yelkovanı tanı; tam ve yarım saatleri oku.',
    world: 'saat',
    minutes: 6,
    beats: [
      { kind: 'say', phase: 'merak', pose: 'talk', scene: { kind: 'clock', hour: 3, minute: 0 }, text: 'Merhaba, ben {ad}! Bugün Saat Kulesi’nin önündeyiz.' },
      { kind: 'say', phase: 'merak', pose: 'think', text: 'Arkadaşımla saat 5’te parkta buluşacağız. Ama kule saatini nasıl okuyacağımı bilmiyorum!' },
      { kind: 'say', phase: 'merak', pose: 'point', text: 'Saatin üstünde iki ok var. Haydi onları birlikte tanıyalım.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'clock', hour: 3, minute: 0, focus: 'yelkovan' }, text: 'Uzun ok YELKOVAN. Dakikaları gösterir ve hızlı döner.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'clock', hour: 3, minute: 0, focus: 'akrep' }, text: 'Kısa ok AKREP. Saati gösterir ve çok yavaş ilerler.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Yelkovanı bir tam tur çevir', button: '🔄 Çevir', action: { kind: 'turn', minutes: 60 }, after: 'Yelkovan bir tam tur döndü, akrep ise 3’ten 4’e geçti. Bir saat geçti!' },
      {
        kind: 'ask',
        phase: 'kesfet',
        scene: { kind: 'clock', hour: 4, minute: 0 },
        prompt: 'Akrep 4’te, yelkovan 12’de. Saat kaç?',
        options: ['Saat 4', 'Saat 12', 'Saat 4 buçuk'],
        correct: 0,
        hint: 'Yelkovan 12’deyse saat “tam”dır. Akrep hangi sayıyı gösteriyor?',
        explain: 'Yelkovan 12’de olunca saat tamdır; kaç olduğunu akrep söyler: saat 4.',
        praise: 'Harika! Yelkovan 12’de, akrep 4’te: saat tam 4.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'clock', hour: 4, minute: 0, focus: 'yelkovan' },
        card: { title: 'Tam saat', text: 'Yelkovan 12’de ise saat TAMDIR. Kaç olduğunu akrep gösterir.' },
        text: 'Yelkovan 12’deyse saat tamdır. Kaç olduğunu akrebe bakarak söyleriz.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'clock', hour: 4, minute: 30, focus: 'yelkovan' },
        card: { title: 'Yarım saat', text: 'Yelkovan 6’da ise saat BUÇUKTUR. Akrep iki sayının arasındadır.' },
        text: 'Yelkovan 6’ya gelince yarım saat geçmiştir. Buna buçuk deriz: saat 4 buçuk.',
      },
      { kind: 'say', phase: 'birlikte', pose: 'think', scene: { kind: 'clock', hour: 6, minute: 0 }, text: 'Bu saati ben okuyayım: uzun ok 12’de, kısa ok 6’da. O hâlde saat 12 buçuk!' },
      {
        kind: 'ask',
        phase: 'birlikte',
        heroMistake: true,
        prompt: '{ad} doğru mu okudu? Saat kaç?',
        options: ['Saat 12 buçuk', 'Saat 6', 'Saat 6 buçuk'],
        correct: 1,
        hint: 'Saati KISA ok gösterir. Kısa ok hangi sayıda?',
        explain: 'Kısa ok (akrep) 6’da, uzun ok (yelkovan) 12’de. Yelkovan 12’de olduğu için saat tam: saat 6.',
        praise: 'Haklısın, okları karıştırdım! Saati kısa ok gösterir: saat 6.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        scene: { kind: 'clock', hour: 5, minute: 30 },
        prompt: 'Buluşma saatimize bakalım. Bu saat kaç?',
        options: ['Saat 5', 'Saat 5 buçuk', 'Saat 6 buçuk'],
        correct: 1,
        hint: 'Yelkovan 6’da. Yelkovan 6’dayken saate ne deriz?',
        explain: 'Yelkovan 6’da olduğu için buçuk; akrep 5 ile 6’nın arasında: saat 5 buçuk.',
        praise: 'Süper! Akrep 5 ile 6’nın arasında, yelkovan 6’da: saat 5 buçuk. Galiba biraz geç kaldım!',
      },
      { kind: 'practice', phase: 'dene', adventure: 'saat', setId: 'saat-tam-yarim', count: 3, intro: 'Şimdi sıra sende! Kule saati üç kez değişecek, her seferinde saati söyle.' },
      {
        kind: 'remember',
        phase: 'hatirla',
        text: 'Artık kule saatini okuyabiliyoruz!',
        items: ['Kısa ok AKREP: saati gösterir.', 'Uzun ok YELKOVAN: dakikayı gösterir.', 'Yelkovan 12’de ise saat TAM.', 'Yelkovan 6’da ise saat BUÇUK.'],
      },
    ],
  },
  {
    slug: 'cografi-bolgeler',
    title: 'Türkiye’nin Coğrafi Bölgeleri',
    emoji: '🗺️',
    subject: 'Sosyal Bilgiler',
    grades: [4, 5, 6],
    outcomes: [],
    summary: 'Kahramanınla 3B Türkiye haritasında gez; 7 coğrafi bölgeyi ve özelliklerini keşfet.',
    world: 'harita',
    minutes: 7,
    beats: [
      { kind: 'say', phase: 'merak', pose: 'talk', scene: { kind: 'map' }, text: 'Merhaba, ben {ad}! Bugün Türkiye haritasının üstünde geziyoruz.' },
      { kind: 'say', phase: 'merak', pose: 'think', text: 'Ülkemiz çok büyük. Kuzeyde yağmurlu ormanlar, güneyde sıcak sahiller var. Bu kadar farklı yeri nasıl tanıyacağız?' },
      { kind: 'say', phase: 'merak', pose: 'point', text: 'Coğrafyacılar birbirine benzeyen yerleri gruplara ayırmış. Bu gruplara BÖLGE diyoruz.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Haritadaki bölgeleri göster', button: '🗺️ Bölgeleri göster', action: { kind: 'regions' }, after: 'Türkiye’de 7 coğrafi bölge var! Her birinin iklimi, yer şekilleri ve ürünleri farklı.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'map', region: 'karadeniz' }, text: 'Kuzeyde Karadeniz Bölgesi. Dört mevsim bol yağış alır; fındık ve çay burada yetişir.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'map', region: 'akdeniz' }, text: 'Güneyde Akdeniz Bölgesi. Yazları sıcak ve kurak, kışları ılık ve yağışlıdır; portakal ve limon yetişir.' },
      {
        kind: 'ask',
        phase: 'kesfet',
        scene: { kind: 'map', regions: true, province: 'Ankara' },
        prompt: 'Bayrağı başkentimiz Ankara’ya diktim. Ankara hangi bölgede?',
        options: ['İç Anadolu', 'Ege', 'Doğu Anadolu'],
        correct: 0,
        hint: 'Bayrak haritanın tam ortasında. Ortadaki bölgenin adına bak.',
        explain: 'Ankara, Konya ve Kayseri İç Anadolu Bölgesi’ndedir. Bu bölge buğday tarlalarıyla bilinir.',
        praise: 'Doğru! Ankara İç Anadolu’da; bu bölge buğday tarlalarıyla ünlüdür.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'map', regions: true },
        card: { title: 'Coğrafi bölge', text: 'İklimi, yer şekilleri ve ürünleri birbirine benzeyen yerlerin oluşturduğu alan.' },
        text: 'Bölge; iklimi, yer şekilleri ve ürünleri birbirine benzeyen yerlerin oluşturduğu alandır.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'talk',
        card: { title: '7 bölge', text: 'Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu, Güneydoğu Anadolu' },
        text: 'Yedi bölgemiz: Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu ve Güneydoğu Anadolu.',
      },
      { kind: 'say', phase: 'birlikte', pose: 'think', scene: { kind: 'map', region: 'icanadolu' }, text: 'İç Anadolu’yu çok sevdim. Bence bu bölgenin uzun bir deniz kıyısı da var!' },
      {
        kind: 'ask',
        phase: 'birlikte',
        heroMistake: true,
        prompt: '{ad} haklı mı? İç Anadolu’nun denize kıyısı var mı?',
        options: ['Evet, kıyısı var', 'Hayır, kıyısı yok'],
        correct: 1,
        hint: 'Haritada İç Anadolu’nun çevresine bak. Denize değiyor mu?',
        explain: 'İç Anadolu’nun çevresi başka bölgelerle sarılıdır. İç Anadolu, Doğu Anadolu ve Güneydoğu Anadolu’nun denize kıyısı yoktur.',
        praise: 'Haklısın, yanıldım! İç Anadolu’nun çevresi başka bölgelerle sarılı; denize kıyısı yok.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        scene: { kind: 'map', regions: true },
        prompt: 'Yükseltisi en fazla olan, kışları çok soğuk ve uzun geçen bölge hangisi?',
        options: ['Ege', 'Marmara', 'Doğu Anadolu'],
        correct: 2,
        hint: 'Ağrı Dağı’nın da bulunduğu, ülkemizin en doğusundaki bölgeyi düşün.',
        explain: 'Doğu Anadolu ortalama yükseltisi en fazla olan bölgemizdir; kışları çok soğuk ve uzun geçer.',
        praise: 'Doğru! Doğu Anadolu en yüksek bölgemiz; kışları çok soğuk ve uzundur.',
      },
      { kind: 'practice', phase: 'dene', adventure: 'harita', setId: 'harita-bolge', count: 3, intro: 'Şimdi sıra sende! Bir ile bayrak dikeceğim; o ilin hangi bölgede olduğunu bul.' },
      {
        kind: 'remember',
        phase: 'hatirla',
        text: 'Türkiye turumuz bitti!',
        items: ['Türkiye’de 7 coğrafi bölge var.', 'Bölgeler iklim, yer şekilleri ve ürünlere göre ayrılır.', 'Karadeniz yağışlı (fındık, çay); Akdeniz sıcak (portakal, limon).', 'İç Anadolu, Doğu Anadolu ve Güneydoğu Anadolu’nun denize kıyısı yok.'],
      },
    ],
  },
  {
    slug: 'gunes-sistemi',
    title: 'Güneş Sistemi',
    emoji: '🪐',
    subject: 'Fen Bilimleri',
    grades: [5, 6, 7],
    outcomes: [],
    summary: 'Kahramanınla uzaya çık; Güneş’i, gezegenleri ve sıralarını keşfet.',
    world: 'gezegen',
    minutes: 7,
    beats: [
      { kind: 'say', phase: 'merak', pose: 'talk', scene: { kind: 'planets' }, text: 'Merhaba, ben {ad}! Bugün uzaydayız, Güneş sistemimizi geziyoruz.' },
      { kind: 'say', phase: 'merak', pose: 'think', text: 'Gökyüzünde parlayan her şey aynı mı? Güneş, Dünya, Ay... Hangisi ne, karıştırıyorum!' },
      { kind: 'say', phase: 'merak', pose: 'point', text: 'Ortadaki dev ışık topu Güneş. Her şey onun çevresinde dönüyor.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Gezegenleri hızlandır ve izle', button: '🚀 Hızlandır', action: { kind: 'orbit' }, after: 'Gördün mü? Sekiz gezegenin hepsi Güneş’in çevresinde kendi yörüngesinde dolanıyor. Güneş’e yakın olanlar turunu daha çabuk bitiriyor.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'planets', focus: 'merkur' }, text: 'Güneş’e en yakın gezegen Merkür. En küçük gezegen de odur.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'planets', focus: 'jupiter' }, text: 'Bu dev Jüpiter, Güneş sisteminin en büyük gezegeni.' },
      {
        kind: 'ask',
        phase: 'kesfet',
        scene: { kind: 'planets', focus: 'dunya' },
        prompt: 'Biz Dünya’da yaşıyoruz. Dünya, Güneş’e göre kaçıncı sırada?',
        options: ['1. sırada', '3. sırada', '5. sırada'],
        correct: 1,
        hint: 'Güneş’ten başlayarak say: Merkür, Venüs, ...',
        explain: 'Sıra Merkür, Venüs, Dünya diye gider. Dünya Güneş’e göre 3. gezegendir.',
        praise: 'Evet! Dünya Güneş’e en yakın 3. gezegen; bildiğimiz kadarıyla canlıların yaşadığı tek gezegen.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'planets', focus: 'gunes' },
        card: { title: 'Yıldız', text: 'Kendi ışığını ve ısısını üreten gök cismi. Güneş bir yıldızdır.' },
        text: 'Güneş bir YILDIZDIR: kendi ışığını ve ısısını kendisi üretir.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'planets', focus: 'saturn' },
        card: { title: 'Gezegen', text: 'Bir yıldızın çevresinde dolanan, kendi ışığı olmayan büyük gök cismi.' },
        text: 'Gezegenler kendi ışığını üretmez. Güneş’in ışığını yansıttıkları için parlak görünürler.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'talk',
        scene: { kind: 'planets' },
        card: { title: 'Sıralama', text: 'Merkür, Venüs, Dünya, Mars, Jüpiter, Satürn, Uranüs, Neptün' },
        text: 'Güneş’ten uzaklığa göre sıra: Merkür, Venüs, Dünya, Mars, Jüpiter, Satürn, Uranüs, Neptün.',
      },
      { kind: 'say', phase: 'birlikte', pose: 'think', scene: { kind: 'planets', focus: 'gunes' }, text: 'Güneş bu sistemin en büyüğü. O hâlde Güneş de en büyük gezegen olmalı, değil mi?' },
      {
        kind: 'ask',
        phase: 'birlikte',
        heroMistake: true,
        prompt: '{ad} haklı mı? Güneş nedir?',
        options: ['Bir gezegen', 'Bir yıldız'],
        correct: 1,
        hint: 'Güneş kendi ışığını üretiyor mu?',
        explain: 'Güneş kendi ışığını ve ısısını ürettiği için bir yıldızdır. En büyük gezegen Jüpiter’dir.',
        praise: 'Haklısın, karıştırdım! Güneş bir yıldız; en büyük gezegen ise Jüpiter.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        scene: { kind: 'planets' },
        prompt: 'Güneş’e en uzak gezegen hangisi?',
        options: ['Satürn', 'Neptün', 'Uranüs'],
        correct: 1,
        hint: 'Sıralamanın en sonundaki gezegeni düşün.',
        explain: 'Sıra Uranüs, Neptün diye biter. Güneş’e en uzak gezegen Neptün’dür.',
        praise: 'Doğru! Neptün en uzak gezegen; Güneş’in çevresindeki bir turu yaklaşık 165 yıl sürer.',
      },
      { kind: 'practice', phase: 'dene', adventure: 'gezegen', setId: 'gezegen-tani', count: 3, intro: 'Şimdi sıra sende! Bir gezegene konacağım; hangisi olduğunu bil.' },
      {
        kind: 'remember',
        phase: 'hatirla',
        text: 'Uzay yolculuğumuz bitti!',
        items: ['Güneş bir yıldızdır; kendi ışığını üretir.', '8 gezegen Güneş’in çevresinde dolanır.', 'Sıra: Merkür, Venüs, Dünya, Mars, Jüpiter, Satürn, Uranüs, Neptün.', 'En büyük gezegen Jüpiter, en küçüğü Merkür.'],
      },
    ],
  },
  {
    slug: 'hayvan-hucresi',
    title: 'Hayvan Hücresi',
    emoji: '🧫',
    subject: 'Fen Bilimleri',
    grades: [6, 7],
    outcomes: [],
    summary: 'Kahramanınla küçül, hücrenin içine gir; zarı, sitoplazmayı, çekirdeği ve organelleri tanı.',
    world: 'hucre',
    minutes: 7,
    beats: [
      { kind: 'say', phase: 'merak', pose: 'talk', scene: { kind: 'cell' }, text: 'Merhaba, ben {ad}! Bugün küçüldük, hem de çok küçüldük. Bir hayvan hücresinin yanındayız!' },
      { kind: 'say', phase: 'merak', pose: 'think', text: 'Bütün canlılar hücrelerden oluşur. Peki bu minicik hücrenin içinde neler var?' },
      { kind: 'say', phase: 'merak', pose: 'point', text: 'Dışarıdan bakınca yalnızca bir zar görüyoruz. Haydi içeri bakalım.' },
      { kind: 'do', phase: 'kesfet', prompt: 'Hücrenin içine bak', button: '🔍 İçine bak', action: { kind: 'open-cell' }, after: 'İşte hücrenin içi! Her parçanın ayrı bir görevi var, tıpkı bir fabrikanın bölümleri gibi.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'cell', open: true, focus: 'zar' }, text: 'Dıştaki ince örtü HÜCRE ZARI. Hücreye neyin girip çıkacağını kontrol eder.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'cell', open: true, focus: 'sitoplazma' }, text: 'İçini dolduran jöle gibi sıvı SİTOPLAZMA. Organeller bu sıvının içinde durur.' },
      { kind: 'say', phase: 'kesfet', pose: 'point', scene: { kind: 'cell', open: true, focus: 'cekirdek' }, text: 'Ortadaki büyük yapı ÇEKİRDEK. Hücrenin yönetim merkezidir; kalıtım bilgisi (DNA) burada saklanır.' },
      {
        kind: 'ask',
        phase: 'kesfet',
        scene: { kind: 'cell', open: true, focus: 'mitokondri' },
        prompt: 'Parlayan bu fasulye şeklindeki organeller ne iş yapar sence?',
        options: ['Enerji üretir', 'Kalıtım bilgisini saklar', 'Hücreyi dışarıdan sarar'],
        correct: 0,
        hint: 'Fabrikadaki enerji santralini düşün. Kalıtım bilgisi çekirdekteydi, hücreyi saran da zardı.',
        explain: 'Bunlar MİTOKONDRİ. Besinleri kullanarak hücrenin enerjisini üretirler; hücrenin enerji santralidir.',
        praise: 'Doğru! Bunlar mitokondri: hücrenin enerji santrali.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'point',
        scene: { kind: 'cell', open: true },
        card: { title: 'Hücre', text: 'Canlıları oluşturan yapısal ve işlevsel en küçük birim.' },
        text: 'Hücre, canlıları oluşturan yapısal ve işlevsel en küçük birimdir.',
      },
      {
        kind: 'say',
        phase: 'kavram',
        pose: 'talk',
        card: { title: 'Üç temel kısım', text: 'Hücre zarı, sitoplazma ve çekirdek. Organeller sitoplazmada bulunur.' },
        text: 'Hayvan hücresinin üç temel kısmı var: hücre zarı, sitoplazma ve çekirdek.',
      },
      { kind: 'say', phase: 'birlikte', pose: 'think', scene: { kind: 'cell', open: true, focus: 'cekirdek' }, text: 'Çekirdek hücrenin en büyük yapısı. O hâlde hücrenin enerjisini de çekirdek üretiyor olmalı!' },
      {
        kind: 'ask',
        phase: 'birlikte',
        heroMistake: true,
        prompt: '{ad} haklı mı? Hücrede enerjiyi hangi organel üretir?',
        options: ['Çekirdek', 'Mitokondri'],
        correct: 1,
        hint: 'Parlayan fasulye şeklindeki organelleri hatırla.',
        explain: 'Çekirdek hücreyi yönetir ve kalıtım bilgisini saklar; enerjiyi mitokondri üretir.',
        praise: 'Haklısın, yanıldım! Çekirdek yönetir, enerjiyi mitokondri üretir.',
      },
      {
        kind: 'ask',
        phase: 'birlikte',
        scene: { kind: 'cell', open: true, focus: 'ribozom' },
        prompt: 'Bu minik noktalar RİBOZOM. Ribozomlar ne yapar?',
        options: ['Protein üretir', 'Enerji üretir', 'Kalıtım bilgisini saklar'],
        correct: 0,
        hint: 'Enerjiyi mitokondri üretiyordu, kalıtım bilgisi çekirdekteydi. Geriye ne kaldı?',
        explain: 'Ribozomlar hücrenin ihtiyaç duyduğu proteinleri üretir.',
        praise: 'Süper! Ribozomlar protein üretir; hücrenin minik üretim atölyeleridir.',
      },
      {
        kind: 'practice',
        phase: 'dene',
        count: 3,
        intro: 'Şimdi sıra sende! Hücre hakkında üç soru soracağım.',
        rounds: [
          {
            prompt: 'Hücreye madde giriş çıkışını kontrol eden yapı hangisi?',
            options: ['Hücre zarı', 'Çekirdek', 'Ribozom'],
            correct: 0,
            explanation: 'Hücre zarı hücreyi sarar ve madde giriş çıkışını kontrol eder.',
            scene: { kind: 'cell', open: true },
          },
          {
            prompt: 'Hücrenin yönetim merkezi olan ve kalıtım bilgisinin saklandığı yapı hangisi?',
            options: ['Sitoplazma', 'Çekirdek', 'Mitokondri'],
            correct: 1,
            explanation: 'Çekirdek hücrenin yönetim merkezidir; kalıtım bilgisi (DNA) burada saklanır.',
            scene: { kind: 'cell', open: true },
          },
          {
            prompt: 'Hücrenin içini dolduran ve organelleri barındıran sıvı hangisi?',
            options: ['Hücre zarı', 'Ribozom', 'Sitoplazma'],
            correct: 2,
            explanation: 'Sitoplazma hücrenin içini dolduran sıvıdır; organeller onun içinde bulunur.',
            scene: { kind: 'cell', open: true },
          },
        ],
      },
      {
        kind: 'remember',
        phase: 'hatirla',
        text: 'Hücre yolculuğumuz bitti!',
        items: ['Hücre canlıların en küçük yapı birimidir.', 'Hücre zarı madde giriş çıkışını kontrol eder.', 'Çekirdek yönetir ve kalıtım bilgisini saklar.', 'Mitokondri enerji, ribozom protein üretir.'],
      },
    ],
  },
];

export function heroLessonBySlug(slug: string): HeroLesson | undefined {
  return HERO_LESSONS.find((l) => l.slug === slug);
}

export function heroLessonsForGrade(grade: number): HeroLesson[] {
  return HERO_LESSONS.filter((l) => l.grades.includes(grade));
}

/** Puts the hero's name into a line. */
export function lessonText(text: string, heroName: string): string {
  return text.replace(/\{ad\}/g, heroName);
}

/** Index of each phase's first beat, for the phase strip. */
export function phaseOf(lesson: HeroLesson, index: number): LessonPhase {
  const b = lesson.beats[Math.max(0, Math.min(index, lesson.beats.length - 1))];
  return b.phase;
}

/** Graded items in a lesson: every question plus every practice round. */
export function gradedCount(lesson: HeroLesson): number {
  return lesson.beats.reduce((n, b) => n + (b.kind === 'ask' ? 1 : b.kind === 'practice' ? b.count : 0), 0);
}

/** The scene in force at a beat: the last scene set at or before it. */
export function sceneAt(lesson: HeroLesson, index: number): LessonScene {
  for (let i = Math.min(index, lesson.beats.length - 1); i >= 0; i--) {
    const b = lesson.beats[i];
    if ((b.kind === 'say' || b.kind === 'ask') && b.scene) return b.scene;
    if (b.kind === 'do' && b.action.kind === 'cut') return { kind: 'cake', shares: Array(b.action.parts).fill(1 / b.action.parts), filled: b.action.filled };
  }
  return { kind: 'empty' };
}
