// OTOMATIK KOPYA: OdivonSchool/src/app/tools/periodic-table.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * 118 elementlik Türkçe Periyodik Tablo veri seti ve katman dizilimi yardımcıları.
 */

export type ElementCategory =
  | 'alkali'
  | 'alkaline'
  | 'transition'
  | 'post'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble'
  | 'lanthanide'
  | 'actinide';

export interface ChemicalElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  group: number;
  period: number;
  cat: ElementCategory;
}

export const ELEMENT_CATEGORIES: Record<ElementCategory, { label: string; color: string; bg: string }> = {
  nonmetal: { label: 'Ametal', color: '#065f46', bg: '#d1fae5' },
  noble: { label: 'Soygaz', color: '#5b21b6', bg: '#ede9fe' },
  alkali: { label: 'Alkali Metal', color: '#991b1b', bg: '#fee2e2' },
  alkaline: { label: 'Toprak Alkali', color: '#9a3412', bg: '#ffedd5' },
  metalloid: { label: 'Yarı Metal', color: '#0f766e', bg: '#ccfbf1' },
  halogen: { label: 'Halojen', color: '#9d174d', bg: '#fce7f3' },
  post: { label: 'Zayıf Metal', color: '#1e40af', bg: '#dbeafe' },
  transition: { label: 'Geçiş Metali', color: '#854d0e', bg: '#fef9c3' },
  lanthanide: { label: 'Lantanit', color: '#3730a3', bg: '#e0e7ff' },
  actinide: { label: 'Aktinit', color: '#701a75', bg: '#fae8ff' },
};

// Kompakt tanım: [z, sembol, Türkçe ad, atom kütlesi, grup (1..18), periyot (1..7, lantanit=8, aktinit=9), kategori]
const RAW: readonly [number, string, string, number, number, number, ElementCategory][] = [
  [1,'H','Hidrojen',1.008,1,1,'nonmetal'],[2,'He','Helyum',4.003,18,1,'noble'],
  [3,'Li','Lityum',6.94,1,2,'alkali'],[4,'Be','Berilyum',9.012,2,2,'alkaline'],
  [5,'B','Bor',10.81,13,2,'metalloid'],[6,'C','Karbon',12.011,14,2,'nonmetal'],
  [7,'N','Azot',14.007,15,2,'nonmetal'],[8,'O','Oksijen',15.999,16,2,'nonmetal'],
  [9,'F','Flor',18.998,17,2,'halogen'],[10,'Ne','Neon',20.18,18,2,'noble'],
  [11,'Na','Sodyum',22.99,1,3,'alkali'],[12,'Mg','Magnezyum',24.305,2,3,'alkaline'],
  [13,'Al','Alüminyum',26.982,13,3,'post'],[14,'Si','Silisyum',28.085,14,3,'metalloid'],
  [15,'P','Fosfor',30.974,15,3,'nonmetal'],[16,'S','Kükürt',32.06,16,3,'nonmetal'],
  [17,'Cl','Klor',35.45,17,3,'halogen'],[18,'Ar','Argon',39.948,18,3,'noble'],
  [19,'K','Potasyum',39.098,1,4,'alkali'],[20,'Ca','Kalsiyum',40.078,2,4,'alkaline'],
  [21,'Sc','Skandiyum',44.956,3,4,'transition'],[22,'Ti','Titanyum',47.867,4,4,'transition'],
  [23,'V','Vanadyum',50.942,5,4,'transition'],[24,'Cr','Krom',51.996,6,4,'transition'],
  [25,'Mn','Mangan',54.938,7,4,'transition'],[26,'Fe','Demir',55.845,8,4,'transition'],
  [27,'Co','Kobalt',58.933,9,4,'transition'],[28,'Ni','Nikel',58.693,10,4,'transition'],
  [29,'Cu','Bakır',63.546,11,4,'transition'],[30,'Zn','Çinko',65.38,12,4,'transition'],
  [31,'Ga','Galyum',69.723,13,4,'post'],[32,'Ge','Germanyum',72.63,14,4,'metalloid'],
  [33,'As','Arsenik',74.922,15,4,'metalloid'],[34,'Se','Selenyum',78.971,16,4,'nonmetal'],
  [35,'Br','Brom',79.904,17,4,'halogen'],[36,'Kr','Kripton',83.798,18,4,'noble'],
  [37,'Rb','Rubidyum',85.468,1,5,'alkali'],[38,'Sr','Stronsiyum',87.62,2,5,'alkaline'],
  [39,'Y','İtriyum',88.906,3,5,'transition'],[40,'Zr','Zirkonyum',91.224,4,5,'transition'],
  [41,'Nb','Niyobyum',92.906,5,5,'transition'],[42,'Mo','Molibden',95.95,6,5,'transition'],
  [43,'Tc','Teknesyum',98,7,5,'transition'],[44,'Ru','Rutenyum',101.07,8,5,'transition'],
  [45,'Rh','Rodyum',102.91,9,5,'transition'],[46,'Pd','Paladyum',106.42,10,5,'transition'],
  [47,'Ag','Gümüş',107.87,11,5,'transition'],[48,'Cd','Kadmiyum',112.41,12,5,'transition'],
  [49,'In','İndiyum',114.82,13,5,'post'],[50,'Sn','Kalay',118.71,14,5,'post'],
  [51,'Sb','Antimon',121.76,15,5,'metalloid'],[52,'Te','Tellür',127.6,16,5,'metalloid'],
  [53,'I','İyot',126.9,17,5,'halogen'],[54,'Xe','Ksenon',131.29,18,5,'noble'],
  [55,'Cs','Sezyum',132.91,1,6,'alkali'],[56,'Ba','Baryum',137.33,2,6,'alkaline'],
  [57,'La','Lantan',138.91,3,8,'lanthanide'],[58,'Ce','Seryum',140.12,4,8,'lanthanide'],
  [59,'Pr','Praseodim',140.91,5,8,'lanthanide'],[60,'Nd','Neodim',144.24,6,8,'lanthanide'],
  [61,'Pm','Prometyum',145,7,8,'lanthanide'],[62,'Sm','Samaryum',150.36,8,8,'lanthanide'],
  [63,'Eu','Evropiyum',151.96,9,8,'lanthanide'],[64,'Gd','Gadolinyum',157.25,10,8,'lanthanide'],
  [65,'Tb','Terbiyum',158.93,11,8,'lanthanide'],[66,'Dy','Disprozyum',162.5,12,8,'lanthanide'],
  [67,'Ho','Holmiyum',164.93,13,8,'lanthanide'],[68,'Er','Erbiyum',167.26,14,8,'lanthanide'],
  [69,'Tm','Tulyum',168.93,15,8,'lanthanide'],[70,'Yb','İterbiyum',173.05,16,8,'lanthanide'],
  [71,'Lu','Lutesyum',174.97,17,8,'lanthanide'],
  [72,'Hf','Hafniyum',178.49,4,6,'transition'],[73,'Ta','Tantal',180.95,5,6,'transition'],
  [74,'W','Tungsten',183.84,6,6,'transition'],[75,'Re','Renyum',186.21,7,6,'transition'],
  [76,'Os','Osmiyum',190.23,8,6,'transition'],[77,'Ir','İridyum',192.22,9,6,'transition'],
  [78,'Pt','Platin',195.08,10,6,'transition'],[79,'Au','Altın',196.97,11,6,'transition'],
  [80,'Hg','Cıva',200.59,12,6,'transition'],[81,'Tl','Talyum',204.38,13,6,'post'],
  [82,'Pb','Kurşun',207.2,14,6,'post'],[83,'Bi','Bizmut',208.98,15,6,'post'],
  [84,'Po','Polonyum',209,16,6,'metalloid'],[85,'At','Astatin',210,17,6,'halogen'],
  [86,'Rn','Radon',222,18,6,'noble'],
  [87,'Fr','Fransiyum',223,1,7,'alkali'],[88,'Ra','Radyum',226,2,7,'alkaline'],
  [89,'Ac','Aktinyum',227,3,9,'actinide'],[90,'Th','Toryum',232.04,4,9,'actinide'],
  [91,'Pa','Protaktinyum',231.04,5,9,'actinide'],[92,'U','Uranyum',238.03,6,9,'actinide'],
  [93,'Np','Neptünyum',237,7,9,'actinide'],[94,'Pu','Plütonyum',244,8,9,'actinide'],
  [95,'Am','Amerikyum',243,9,9,'actinide'],[96,'Cm','Küriyum',247,10,9,'actinide'],
  [97,'Bk','Berkelyum',247,11,9,'actinide'],[98,'Cf','Kaliforniyum',251,12,9,'actinide'],
  [99,'Es','Aynştaynyum',252,13,9,'actinide'],[100,'Fm','Fermiyum',257,14,9,'actinide'],
  [101,'Md','Mendelevyum',258,15,9,'actinide'],[102,'No','Nobelyum',259,16,9,'actinide'],
  [103,'Lr','Lavrensiyum',266,17,9,'actinide'],
  [104,'Rf','Rutherfordiyum',267,4,7,'transition'],[105,'Db','Dubniyum',268,5,7,'transition'],
  [106,'Sg','Seaborgiyum',269,6,7,'transition'],[107,'Bh','Bohriyum',270,7,7,'transition'],
  [108,'Hs','Hassiyum',277,8,7,'transition'],[109,'Mt','Meitneriyum',278,9,7,'transition'],
  [110,'Ds','Darmstadtiyum',281,10,7,'transition'],[111,'Rg','Röntgenyum',282,11,7,'transition'],
  [112,'Cn','Kopernikyum',285,12,7,'transition'],[113,'Nh','Nihonyum',286,13,7,'post'],
  [114,'Fl','Flerovyum',289,14,7,'post'],[115,'Mc','Moskovyum',290,15,7,'post'],
  [116,'Lv','Livermoryum',293,16,7,'post'],[117,'Ts','Tennesin',294,17,7,'halogen'],
  [118,'Og','Oganesson',294,18,7,'noble'],
];

export const ELEMENTS: readonly ChemicalElement[] = RAW.map(([z, symbol, name, mass, group, period, cat]) => ({
  z,
  symbol,
  name,
  mass,
  group,
  period,
  cat,
}));

/** İlk 20 element için okul müfredatı Bohr katman dizilimi (2, 8, 8, 2); diğerleri için kapasite tabanlı özet. */
export function electronShells(z: number): number[] {
  const caps = [2, 8, 8, 18, 18, 32, 32];
  let left = Math.max(0, Math.floor(z));
  const out: number[] = [];
  for (const c of caps) {
    if (left <= 0) break;
    const take = Math.min(left, c);
    out.push(take);
    left -= take;
  }
  return out;
}
