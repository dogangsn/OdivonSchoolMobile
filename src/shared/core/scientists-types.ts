// OTOMATIK KOPYA: OdivonSchool/src/app/core/scientists-types.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
export type ScienceEraId =
  | 'antik'
  | 'islam-altin'
  | 'bilimsel-devrim'
  | 'yuzyil-19'
  | 'yuzyil-20'
  | 'yuzyil-21';

export type ScienceFieldId =
  | 'fizik'
  | 'kimya'
  | 'biyoloji'
  | 'matematik'
  | 'astronomi'
  | 'tip'
  | 'muhendislik'
  | 'bilgisayar';

export type WorkType = 'bulus' | 'eser' | 'teori' | 'kesif';

export interface ScienceEra {
  id: ScienceEraId;
  name: string;
  shortName: string;
  years: string;
  startYear: number;
  endYear: number;
  accent: string;
  accentSoft: string;
  badgeBg: string;
  icon: string;
  summary: string;
  highlights: string[];
}

export interface ScienceField {
  id: ScienceFieldId;
  label: string;
  icon: string;
  color: string;
  softBg: string;
}

export interface ScientistWork {
  year: string;
  title: string;
  type: WorkType;
  detail: string;
}

export interface Scientist {
  order: number;
  slug: string;
  name: string;
  title: string;
  eraId: ScienceEraId;
  field: ScienceFieldId;
  fields: ScienceFieldId[];
  nationality: string;
  isTurkishIslamic?: boolean;
  birthYear: number;
  deathYear: number | null;
  lifespanLabel: string;
  birthPlace: string;
  nobelYear?: string;
  summary: string;
  biography: string;
  works: ScientistWork[];
  impact: string;
  quote?: string;
  examTip: string;
}

export const SCIENCE_ERAS: readonly ScienceEra[] = [
  {
    id: 'antik',
    name: 'Antik Çağ',
    shortName: 'Antik Çağ',
    years: 'MÖ 624 – MS 500',
    startYear: -624,
    endYear: 500,
    accent: '#0d9488',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    badgeBg: '#ccfbf1',
    icon: '🏛️',
    summary:
      'Doğa olaylarının mitoloji yerine akıl, gözlem ve geometriyle açıklanmaya başlandığı çağ. Matematik, tıp, astronomi ve fiziğin ilk temelleri atıldı.',
    highlights: [
      'Thales ve Pisagor ile ispat temelli geometrinin doğuşu',
      'Hipokrat ile tıbbın bilimsel ve etik disiplin hâline gelmesi',
      'Öklid’in Elementler eseri ve Arşimet’in mekanik yasaları',
      'Eratosthenes’in Dünya’nın çevresini gölge açısıyla hesaplaması',
    ],
  },
  {
    id: 'islam-altin',
    name: 'Türk-İslam ve Orta Çağ Bilimi',
    shortName: 'İslam Altın Çağı',
    years: '720 – 1660',
    startYear: 720,
    endYear: 1660,
    accent: '#b45309',
    accentSoft: 'rgba(180, 83, 9, 0.13)',
    badgeBg: '#fef3c7',
    icon: '🧭',
    summary:
      'Bağdat Beytü’l-Hikme’den Semerkant ve İstanbul rasathanelerine uzanan bilim uygarlığı. Cebir, optik, deneysel yöntem, tıp ansiklopedileri, sibernetik ve haritacılık zirveye ulaştı.',
    highlights: [
      'El-Harezmi ile cebir ve algoritma kavramlarının kurulması',
      'İbn-i Heysem’in deneysel optiği ve İbn-i Sina’nın El-Kanun fi’t-Tıb eseri',
      'El-Cezeri’nin sibernetik ve otomatik makineleri, El-Biruni’nin yer ölçümü',
      'Uluğ Bey, Ali Kuşçu, Akşemseddin, Piri Reis ve Mimar Sinan’ın kalıcı eserleri',
    ],
  },
  {
    id: 'bilimsel-devrim',
    name: 'Bilimsel Devrim ve Aydınlanma',
    shortName: 'Bilimsel Devrim',
    years: '1450 – 1800',
    startYear: 1450,
    endYear: 1800,
    accent: '#2563eb',
    accentSoft: 'rgba(37, 99, 235, 0.12)',
    badgeBg: '#dbeafe',
    icon: '🔭',
    summary:
      'Güneş merkezli evren modeli, teleskop ve mikroskobun icadı, kütleçekim yasası ve modern kimyanın doğuşuyla bilim modern deneysel kimliğini kazandı.',
    highlights: [
      'Kopernik, Galileo ve Kepler ile modern astronominin kuruluşu',
      'Isaac Newton’ın hareket yasaları, kütleçekim ve Principia eseri',
      'Hooke ve Leeuwenhoek ile hücre ve mikroorganizmaların keşfi',
      'Lavoisier ile kütlenin korunumu ve James Watt ile buhar çağı',
    ],
  },
  {
    id: 'yuzyil-19',
    name: '19. Yüzyıl — Elektrik, Evrim ve Sanayi',
    shortName: '19. Yüzyıl',
    years: '1800 – 1900',
    startYear: 1800,
    endYear: 1900,
    accent: '#7c3aed',
    accentSoft: 'rgba(124, 58, 237, 0.12)',
    badgeBg: '#ede9fe',
    icon: '⚡',
    summary:
      'Elektromanyetizma, atom teorisi, periyodik tablo, kalıtım yasaları, evrim kuramı, aşılar ve iletişim teknolojileri insan yaşamını kökten dönüştürdü.',
    highlights: [
      'Faraday, Maxwell, Tesla ve Edison ile elektrik çağının başlaması',
      'Dalton atom teorisi ve Mendeleyev’in Periyodik Tablosu',
      'Darwin’in evrim kuramı, Mendel’in genetiği ve Pasteur’ün aşıları',
      'Babbage ve Ada Lovelace ile programlanabilir hesaplamanın temelleri',
    ],
  },
  {
    id: 'yuzyil-20',
    name: '20. Yüzyıl — Atom, DNA ve Dijital Devrim',
    shortName: '20. Yüzyıl',
    years: '1900 – 2000',
    startYear: 1900,
    endYear: 2000,
    accent: '#db2777',
    accentSoft: 'rgba(219, 39, 119, 0.12)',
    badgeBg: '#fce7f3',
    icon: '⚛️',
    summary:
      'Görelilik ve kuantum mekaniği evreni yeniden tanımladı; DNA’nın çift sarmalı çözüldü, penisilin milyonlarca hayat kurtardı ve bilgisayar ile uzay çağı başladı.',
    highlights: [
      'Einstein, Marie Curie, Bohr, Planck ve Feynman ile modern fizik',
      'Rosalind Franklin, Watson ve Crick ile DNA çift sarmalının çözülmesi',
      'Alan Turing ve Grace Hopper ile modern bilgisayar biliminin doğuşu',
      'Cahit Arf, Feza Gürsey, Gazi Yaşargil ve Oktay Sinanoğlu’nun dünya çapında başarıları',
    ],
  },
  {
    id: 'yuzyil-21',
    name: '21. Yüzyıl — Gen, Uzay ve Yeni Teknolojiler',
    shortName: '21. Yüzyıl',
    years: '2000 – Günümüz',
    startYear: 2000,
    endYear: 2026,
    accent: '#059669',
    accentSoft: 'rgba(5, 150, 105, 0.12)',
    badgeBg: '#d1fae5',
    icon: '🧬',
    summary:
      'DNA onarımı, CRISPR gen düzenleme, mRNA aşıları, kara delik görüntüleme, World Wide Web ve giyilebilir biyomedikal teknolojiler geleceği şekillendiriyor.',
    highlights: [
      'Aziz Sancar’ın DNA onarım mekanizmasıyla 2015 Nobel Kimya Ödülü',
      'CRISPR-Cas9 gen düzenleme ve mRNA aşı devrimi (Karikó, Şahin, Türeci)',
      'Tim Berners-Lee’nin World Wide Web ağı ile küresel bilgi çağı',
      'Feryal Özel ile kara delik görüntüsü ve Canan Dağdeviren’in biyomedikal buluşları',
    ],
  },
];

export const SCIENCE_FIELDS: readonly ScienceField[] = [
  { id: 'fizik', label: 'Fizik', icon: '⚛️', color: '#2563eb', softBg: '#dbeafe' },
  { id: 'kimya', label: 'Kimya', icon: '🧪', color: '#059669', softBg: '#d1fae5' },
  { id: 'biyoloji', label: 'Biyoloji', icon: '🧬', color: '#16a34a', softBg: '#dcfce7' },
  { id: 'matematik', label: 'Matematik', icon: '📐', color: '#7c3aed', softBg: '#ede9fe' },
  { id: 'astronomi', label: 'Astronomi', icon: '🔭', color: '#4f46e5', softBg: '#e0e7ff' },
  { id: 'tip', label: 'Tıp', icon: '🩺', color: '#dc2626', softBg: '#fee2e2' },
  { id: 'muhendislik', label: 'Mühendislik', icon: '⚙️', color: '#d97706', softBg: '#fef3c7' },
  { id: 'bilgisayar', label: 'Bilgisayar', icon: '💻', color: '#0891b2', softBg: '#cffafe' },
];

export const WORK_TYPE_LABELS: Record<WorkType, { label: string; icon: string }> = {
  bulus: { label: 'Buluş / İcat', icon: '💡' },
  eser: { label: 'Eser / Kitap', icon: '📘' },
  teori: { label: 'Teori / Yasa', icon: '📐' },
  kesif: { label: 'Keşif', icon: '🔬' },
};
