// OTOMATIK KOPYA: OdivonSchool/src/app/games/match-sets.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { SPEED_PRESETS, generateMathPairs, shuffled } from './math-generator';
import { markSeen, orderUnseenFirst } from './anti-repeat';

/** A set of term ↔ match pairs for the Eşleştir (hafıza kartları) game. */
export interface MatchSet {
  id: string;
  title: string;
  description: string;
  emoji: string;
  subject: string;
  grades: number[];
  /** Fixed pairs; a game uses PAIRS_PER_GAME of them at random. */
  pairs?: [string, string][];
  /** Math sets are generated from a Hız Turu preset instead. */
  mathPresetId?: string;
}

export const PAIRS_PER_GAME = 6;

export const MATCH_SETS: MatchSet[] = [
  {
    id: 'es-anlamli',
    title: 'Eş Anlamlı Kelimeler',
    description: 'Aynı anlama gelen kelimeleri bul',
    emoji: '🤝',
    subject: 'Türkçe',
    grades: [2, 3, 4],
    pairs: [
      ['siyah', 'kara'],
      ['cevap', 'yanıt'],
      ['misafir', 'konuk'],
      ['hediye', 'armağan'],
      ['yıl', 'sene'],
      ['doktor', 'hekim'],
      ['kelime', 'sözcük'],
      ['okul', 'mektep'],
      ['beyaz', 'ak'],
      ['kırmızı', 'al'],
      ['öğretmen', 'muallim'],
      ['öğrenci', 'talebe'],
      ['rüzgâr', 'yel'],
      ['kalp', 'yürek'],
      ['zaman', 'vakit'],
      ['hikâye', 'öykü'],
      ['soru', 'sual'],
      ['ihtiyar', 'yaşlı'],
      ['vatan', 'yurt'],
      ['neşe', 'sevinç'],
    ],
  },
  {
    id: 'zit-anlamli',
    title: 'Zıt Anlamlı Kelimeler',
    description: 'Birbirinin tersi olan kelimeleri eşleştir',
    emoji: '🔄',
    subject: 'Türkçe',
    grades: [1, 2, 3, 4],
    pairs: [
      ['büyük', 'küçük'],
      ['uzun', 'kısa'],
      ['sıcak', 'soğuk'],
      ['açık', 'kapalı'],
      ['hızlı', 'yavaş'],
      ['gece', 'gündüz'],
      ['ağır', 'hafif'],
      ['dolu', 'boş'],
      ['temiz', 'kirli'],
      ['ileri', 'geri'],
      ['yaşlı', 'genç'],
      ['tatlı', 'acı'],
      ['sert', 'yumuşak'],
      ['kalın', 'ince'],
      ['kolay', 'zor'],
      ['zengin', 'fakir'],
      ['doğru', 'yanlış'],
      ['taze', 'bayat'],
      ['aydınlık', 'karanlık'],
    ],
  },
  {
    id: 'duyu-organlari',
    title: 'Duyu Organları',
    description: 'Organı ve görevini eşleştir',
    emoji: '👀',
    subject: 'Hayat Bilgisi',
    grades: [1, 2, 3],
    pairs: [
      ['göz', 'görme'],
      ['kulak', 'işitme'],
      ['burun', 'koklama'],
      ['dil', 'tatma'],
      ['deri', 'dokunma'],
    ],
  },
  {
    id: 'meslekler',
    title: 'Meslekler',
    description: 'Meslek ve çalıştığı yeri eşleştir',
    emoji: '🧑‍🚒',
    subject: 'Hayat Bilgisi',
    grades: [1, 2, 3],
    pairs: [
      ['doktor', 'hastane'],
      ['öğretmen', 'okul'],
      ['pilot', 'uçak'],
      ['aşçı', 'mutfak'],
      ['çiftçi', 'tarla'],
      ['itfaiyeci', 'itfaiye istasyonu'],
      ['eczacı', 'eczane'],
      ['fırıncı', 'fırın'],
    ],
  },
  {
    id: 'yasam-alanlari',
    title: 'Canlılar ve Yaşam Alanları',
    description: 'Hayvanı yaşadığı yerle eşleştir',
    emoji: '🐪',
    subject: 'Fen Bilimleri',
    grades: [3, 4],
    pairs: [
      ['balık', 'deniz'],
      ['deve', 'çöl'],
      ['kutup ayısı', 'buzullar'],
      ['arı', 'kovan'],
      ['köstebek', 'toprak altı'],
      ['penguen', 'Antarktika'],
    ],
  },
  {
    id: 'hayvan-yavrulari',
    title: 'Hayvanlar ve Yavruları',
    description: 'Hayvanı yavrusunun adıyla eşleştir',
    emoji: '🐣',
    subject: 'Hayat Bilgisi',
    grades: [1, 2, 3],
    pairs: [
      ['inek', 'buzağı'],
      ['at', 'tay'],
      ['koyun', 'kuzu'],
      ['keçi', 'oğlak'],
      ['tavuk', 'civciv'],
      ['deve', 'köşek'],
      ['kurbağa', 'iribaş'],
      ['kelebek', 'tırtıl'],
    ],
  },
  {
    id: 'milli-gunler',
    title: 'Millî Gün ve Bayramlar',
    description: 'Tarihi, o gün kutlanan bayram ya da anılan olayla eşleştir',
    emoji: '🇹🇷',
    subject: 'Hayat Bilgisi',
    grades: [2, 3, 4],
    pairs: [
      ['23 Nisan', 'Ulusal Egemenlik ve Çocuk Bayramı'],
      ['19 Mayıs', 'Gençlik ve Spor Bayramı'],
      ['30 Ağustos', 'Zafer Bayramı'],
      ['29 Ekim', 'Cumhuriyet Bayramı'],
      ['10 Kasım', 'Atatürk\'ü Anma Günü'],
      ['18 Mart', 'Çanakkale Zaferi'],
      ['15 Temmuz', 'Demokrasi ve Millî Birlik Günü'],
      ['12 Mart', 'İstiklâl Marşı\'nın kabulü'],
    ],
  },
  {
    id: 'yonetim-birimleri',
    title: 'Kim Yönetir?',
    description: 'Yönetim birimini yöneticisiyle eşleştir',
    emoji: '🏛️',
    subject: 'Sosyal Bilgiler',
    grades: [2, 3, 4],
    pairs: [
      ['il', 'vali'],
      ['ilçe', 'kaymakam'],
      ['mahalle', 'muhtar'],
      ['belediye', 'belediye başkanı'],
      ['okul', 'okul müdürü'],
      ['ülke', 'cumhurbaşkanı'],
      ['sınıf', 'sınıf başkanı'],
    ],
  },
  {
    id: 'kisaltmalar',
    title: 'Kısaltmalar',
    description: 'Kısaltmayı açık yazılışıyla eşleştir',
    emoji: '🔤',
    subject: 'Türkçe',
    grades: [3, 4],
    pairs: [
      ['cm', 'santimetre'],
      ['kg', 'kilogram'],
      ['km', 'kilometre'],
      ['TBMM', 'Türkiye Büyük Millet Meclisi'],
      ['Dr.', 'doktor'],
      ['vb.', 've benzeri'],
      ['TL', 'Türk lirası'],
      ['Mah.', 'mahalle'],
      ['Cad.', 'cadde'],
      ['sf.', 'sayfa'],
    ],
  },
  {
    id: 'olcu-birimleri',
    title: 'Neyi Neyle Ölçeriz?',
    description: 'Ölçülen şeyi birimiyle eşleştir',
    emoji: '📏',
    subject: 'Matematik',
    grades: [2, 3, 4],
    pairs: [
      ['uzunluk', 'metre'],
      ['kütle', 'kilogram'],
      ['sıvı miktarı', 'litre'],
      ['zaman', 'dakika'],
      ['para', 'lira'],
      ['açı', 'iletki'],
      ['sıcaklık', 'termometre'],
    ],
  },
  {
    id: 'besin-icerikleri',
    title: 'Besinler ve İçerikleri',
    description: 'Besini, en çok içerdiği maddeyle eşleştir',
    emoji: '🥛',
    subject: 'Fen Bilimleri',
    grades: [4],
    pairs: [
      ['ekmek', 'nişasta'],
      ['zeytinyağı', 'yağ'],
      ['portakal', 'C vitamini'],
      ['süt', 'kalsiyum'],
      ['ıspanak', 'demir'],
      ['yumurta', 'protein'],
      ['su', 'vücudun en çok ihtiyaç duyduğu sıvı'],
    ],
  },
  {
    id: 'bilim-sanat-insanlari',
    title: 'Bilim ve Sanat İnsanları',
    description: 'Kişiyi alanıyla ya da eseriyle eşleştir',
    emoji: '🔬',
    subject: 'Hayat Bilgisi',
    grades: [3, 4],
    pairs: [
      ['Aziz Sancar', 'Nobel Kimya Ödülü'],
      ['Cahit Arf', 'matematik'],
      ['Mimar Sinan', 'Selimiye Camii'],
      ['Piri Reis', 'dünya haritası'],
      ['Âşık Veysel', 'türküler'],
      ['Thomas Edison', 'ampul'],
      ['Gazi Yaşargil', 'beyin cerrahisi'],
    ],
  },
  ...SPEED_PRESETS.filter((p) => p.skills.length === 1 && p.skills[0] !== 'karsilastirma' && p.skills[0] !== 'ritmik').map(
    (p): MatchSet => ({
      id: `mat-${p.id}`,
      title: `${p.title} Eşleştir`,
      description: `İşlemi sonucuyla eşleştir (${p.description})`,
      emoji: p.emoji,
      subject: 'Matematik',
      grades: [p.grade],
      mathPresetId: p.id,
    })
  ),
];

export function matchSetById(id: string): MatchSet | undefined {
  return MATCH_SETS.find((s) => s.id === id);
}

/** Pairs for one game of the set. */
export function pairsForGame(set: MatchSet, rng: () => number = Math.random): [string, string][] {
  if (set.mathPresetId) {
    const preset = SPEED_PRESETS.find((p) => p.id === set.mathPresetId);
    return preset ? generateMathPairs(preset, PAIRS_PER_GAME, rng) : [];
  }
  const all = set.pairs ?? [];
  const poolKey = rng === Math.random ? `match_${set.id}` : undefined;
  const picked = orderUnseenFirst(poolKey, all, (p) => p[0], rng).slice(0, PAIRS_PER_GAME);
  markSeen(poolKey, picked, all.length, (p) => p[0]);
  return picked;
}
