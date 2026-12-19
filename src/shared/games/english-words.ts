// OTOMATIK KOPYA: OdivonSchool/src/app/games/english-words.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Ortaokul İngilizce kelime setleri (Kelime Labirenti). Themes follow the
 * MEB 5-8. sınıf İngilizce units; each word has one common Turkish meaning.
 */
export interface EnglishWordSet {
  id: string;
  grade: 5 | 6 | 7 | 8;
  title: string;
  emoji: string;
  words: [en: string, tr: string][];
}

export const ENGLISH_WORD_SETS: EnglishWordSet[] = [
  {
    id: 'en5-town',
    grade: 5,
    title: 'My Town',
    emoji: '🏙️',
    words: [
      ['bakery', 'fırın'], ['hospital', 'hastane'], ['library', 'kütüphane'], ['bank', 'banka'], ['park', 'park'], ['museum', 'müze'],
      ['pharmacy', 'eczane'], ['street', 'sokak'], ['near', 'yakın'], ['opposite', 'karşısında'], ['between', 'arasında'], ['next to', 'yanında'],
    ],
  },
  {
    id: 'en5-routine',
    grade: 5,
    title: 'My Daily Routine',
    emoji: '⏰',
    words: [
      ['wake up', 'uyanmak'], ['get dressed', 'giyinmek'], ['have breakfast', 'kahvaltı yapmak'], ['brush teeth', 'diş fırçalamak'], ['go to bed', 'yatmak'], ['always', 'her zaman'],
      ['usually', 'genellikle'], ['never', 'asla'], ['morning', 'sabah'], ['evening', 'akşam'], ['wash face', 'yüz yıkamak'], ['take a shower', 'duş almak'],
    ],
  },
  {
    id: 'en5-health',
    grade: 5,
    title: 'Health',
    emoji: '🩺',
    words: [
      ['headache', 'baş ağrısı'], ['toothache', 'diş ağrısı'], ['fever', 'ateş'], ['cough', 'öksürük'], ['cold', 'soğuk algınlığı'], ['sore throat', 'boğaz ağrısı'],
      ['medicine', 'ilaç'], ['rest', 'dinlenmek'], ['doctor', 'doktor'], ['stomachache', 'karın ağrısı'], ['sick', 'hasta'], ['get well soon', 'geçmiş olsun'],
    ],
  },
  {
    id: 'en5-animals',
    grade: 5,
    title: 'The Animal Shelter',
    emoji: '🐾',
    words: [
      ['shelter', 'barınak'], ['feed', 'beslemek'], ['hungry', 'aç'], ['thirsty', 'susamış'], ['injured', 'yaralı'], ['brush', 'tımarlamak'],
      ['cage', 'kafes'], ['vet', 'veteriner'], ['puppy', 'köpek yavrusu'], ['kitten', 'kedi yavrusu'], ['take care of', 'bakmak'], ['tired', 'yorgun'],
    ],
  },
  {
    id: 'en6-breakfast',
    grade: 6,
    title: 'Yummy Breakfast',
    emoji: '🍳',
    words: [
      ['honey', 'bal'], ['jam', 'reçel'], ['butter', 'tereyağı'], ['olive', 'zeytin'], ['cheese', 'peynir'], ['egg', 'yumurta'],
      ['bread', 'ekmek'], ['juice', 'meyve suyu'], ['tea', 'çay'], ['sausage', 'sucuk'], ['tomato', 'domates'], ['cucumber', 'salatalık'],
    ],
  },
  {
    id: 'en6-weather',
    grade: 6,
    title: 'Weather and Emotions',
    emoji: '🌦️',
    words: [
      ['sunny', 'güneşli'], ['rainy', 'yağmurlu'], ['snowy', 'karlı'], ['windy', 'rüzgârlı'], ['cloudy', 'bulutlu'], ['stormy', 'fırtınalı'],
      ['happy', 'mutlu'], ['sad', 'üzgün'], ['angry', 'kızgın'], ['scared', 'korkmuş'], ['bored', 'sıkılmış'], ['excited', 'heyecanlı'],
    ],
  },
  {
    id: 'en6-jobs',
    grade: 6,
    title: 'Occupations',
    emoji: '👩‍🚒',
    words: [
      ['firefighter', 'itfaiyeci'], ['nurse', 'hemşire'], ['farmer', 'çiftçi'], ['pilot', 'pilot'], ['dentist', 'diş hekimi'], ['engineer', 'mühendis'],
      ['lawyer', 'avukat'], ['cook', 'aşçı'], ['architect', 'mimar'], ['vet', 'veteriner'], ['waiter', 'garson'], ['police officer', 'polis memuru'],
    ],
  },
  {
    id: 'en6-planet',
    grade: 6,
    title: 'Saving the Planet',
    emoji: '🌍',
    words: [
      ['recycle', 'geri dönüştürmek'], ['reuse', 'yeniden kullanmak'], ['reduce', 'azaltmak'], ['waste', 'atık'], ['pollution', 'kirlilik'], ['plastic', 'plastik'],
      ['glass', 'cam'], ['save', 'tasarruf etmek'], ['energy', 'enerji'], ['nature', 'doğa'], ['turn off', 'kapatmak'], ['protect', 'korumak'],
    ],
  },
  {
    id: 'en7-appearance',
    grade: 7,
    title: 'Appearance and Personality',
    emoji: '🧑',
    words: [
      ['tall', 'uzun boylu'], ['short', 'kısa boylu'], ['curly', 'kıvırcık'], ['straight', 'düz'], ['slim', 'zayıf'], ['beard', 'sakal'],
      ['friendly', 'arkadaş canlısı'], ['generous', 'cömert'], ['lazy', 'tembel'], ['honest', 'dürüst'], ['shy', 'utangaç'], ['brave', 'cesur'],
    ],
  },
  {
    id: 'en7-sports',
    grade: 7,
    title: 'Sports',
    emoji: '⚽',
    words: [
      ['swimming', 'yüzme'], ['cycling', 'bisiklet sürme'], ['skiing', 'kayak'], ['wrestling', 'güreş'], ['archery', 'okçuluk'], ['champion', 'şampiyon'],
      ['team', 'takım'], ['score', 'sayı yapmak'], ['win', 'kazanmak'], ['lose', 'kaybetmek'], ['match', 'maç'], ['coach', 'antrenör'],
    ],
  },
  {
    id: 'en7-wild',
    grade: 7,
    title: 'Wild Animals',
    emoji: '🐆',
    words: [
      ['endangered', 'nesli tükenmekte olan'], ['habitat', 'yaşam alanı'], ['hunt', 'avlanmak'], ['extinct', 'nesli tükenmiş'], ['forest', 'orman'], ['desert', 'çöl'],
      ['cheetah', 'çita'], ['eagle', 'kartal'], ['whale', 'balina'], ['wolf', 'kurt'], ['turtle', 'kaplumbağa'], ['protect', 'korumak'],
    ],
  },
  {
    id: 'en7-planets',
    grade: 7,
    title: 'Planets',
    emoji: '🪐',
    words: [
      ['planet', 'gezegen'], ['star', 'yıldız'], ['orbit', 'yörünge'], ['moon', 'ay'], ['sun', 'güneş'], ['space', 'uzay'],
      ['astronaut', 'astronot'], ['telescope', 'teleskop'], ['spaceship', 'uzay gemisi'], ['gravity', 'yerçekimi'], ['surface', 'yüzey'], ['distance', 'uzaklık'],
    ],
  },
  {
    id: 'en8-friendship',
    grade: 8,
    title: 'Friendship',
    emoji: '🤝',
    words: [
      ['accept', 'kabul etmek'], ['refuse', 'reddetmek'], ['invite', 'davet etmek'], ['apologize', 'özür dilemek'], ['trust', 'güvenmek'], ['share', 'paylaşmak'],
      ['support', 'desteklemek'], ['reliable', 'güvenilir'], ['gossip', 'dedikodu'], ['secret', 'sır'], ['true friend', 'gerçek dost'], ['let down', 'hayal kırıklığına uğratmak'],
    ],
  },
  {
    id: 'en8-kitchen',
    grade: 8,
    title: 'In the Kitchen',
    emoji: '🍲',
    words: [
      ['boil', 'kaynatmak'], ['chop', 'doğramak'], ['fry', 'kızartmak'], ['bake', 'fırında pişirmek'], ['pour', 'dökmek'], ['stir', 'karıştırmak'],
      ['slice', 'dilimlemek'], ['grate', 'rendelemek'], ['peel', 'soymak'], ['add', 'eklemek'], ['recipe', 'tarif'], ['ingredient', 'malzeme'],
    ],
  },
  {
    id: 'en8-internet',
    grade: 8,
    title: 'The Internet',
    emoji: '💻',
    words: [
      ['download', 'indirmek'], ['upload', 'yüklemek'], ['password', 'şifre'], ['account', 'hesap'], ['log in', 'giriş yapmak'], ['search', 'aramak'],
      ['website', 'web sitesi'], ['connection', 'bağlantı'], ['click', 'tıklamak'], ['share', 'paylaşmak'], ['online', 'çevrim içi'], ['subscribe', 'abone olmak'],
    ],
  },
  {
    id: 'en8-science',
    grade: 8,
    title: 'Science',
    emoji: '🔬',
    words: [
      ['experiment', 'deney'], ['invention', 'icat'], ['discover', 'keşfetmek'], ['scientist', 'bilim insanı'], ['laboratory', 'laboratuvar'], ['research', 'araştırma'],
      ['result', 'sonuç'], ['develop', 'geliştirmek'], ['observe', 'gözlemlemek'], ['microscope', 'mikroskop'], ['theory', 'kuram'], ['measure', 'ölçmek'],
    ],
  },
];

export function englishSetById(id: string): EnglishWordSet | undefined {
  return ENGLISH_WORD_SETS.find((s) => s.id === id);
}
