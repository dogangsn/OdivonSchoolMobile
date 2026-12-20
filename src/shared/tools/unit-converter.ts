// OTOMATIK KOPYA: OdivonSchool/src/app/tools/unit-converter.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Matematik & Fen dersleri için birim çevirici (Uzunluk, Alan, Hacim, Kütle, Zaman, Sıcaklık, Hız, Veri).
 */

export type UnitCategoryId = 'length' | 'area' | 'volume' | 'mass' | 'time' | 'temp' | 'speed' | 'data';

export interface UnitSpec {
  id: string;
  label: string;
  symbol: string;
  /** Temel birime çarpım faktörü (sıcaklık hariç). */
  factor: number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  units: readonly UnitSpec[];
}

export const UNIT_CATEGORIES: readonly UnitCategory[] = [
  {
    id: 'length',
    label: 'Uzunluk',
    units: [
      { id: 'mm', label: 'Milimetre', symbol: 'mm', factor: 0.001 },
      { id: 'cm', label: 'Santimetre', symbol: 'cm', factor: 0.01 },
      { id: 'dm', label: 'Desimetre', symbol: 'dm', factor: 0.1 },
      { id: 'm', label: 'Metre', symbol: 'm', factor: 1 },
      { id: 'km', label: 'Kilometre', symbol: 'km', factor: 1000 },
    ],
  },
  {
    id: 'area',
    label: 'Alan',
    units: [
      { id: 'mm2', label: 'Milimetrekare', symbol: 'mm²', factor: 1e-6 },
      { id: 'cm2', label: 'Santimetrekare', symbol: 'cm²', factor: 1e-4 },
      { id: 'm2', label: 'Metrekare', symbol: 'm²', factor: 1 },
      { id: 'ar', label: 'Ar', symbol: 'a', factor: 100 },
      { id: 'dekar', label: 'Dekar (Dönüm)', symbol: 'daa', factor: 1000 },
      { id: 'hektar', label: 'Hektar', symbol: 'ha', factor: 10000 },
      { id: 'km2', label: 'Kilometrekare', symbol: 'km²', factor: 1e6 },
    ],
  },
  {
    id: 'volume',
    label: 'Hacim / Sıvı',
    units: [
      { id: 'mL', label: 'Mililitre', symbol: 'mL', factor: 0.001 },
      { id: 'cL', label: 'Santilitre', symbol: 'cL', factor: 0.01 },
      { id: 'L', label: 'Litre (dm³)', symbol: 'L', factor: 1 },
      { id: 'm3', label: 'Metreküp', symbol: 'm³', factor: 1000 },
    ],
  },
  {
    id: 'mass',
    label: 'Kütle',
    units: [
      { id: 'mg', label: 'Miligram', symbol: 'mg', factor: 1e-6 },
      { id: 'g', label: 'Gram', symbol: 'g', factor: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', factor: 1 },
      { id: 't', label: 'Ton', symbol: 't', factor: 1000 },
    ],
  },
  {
    id: 'time',
    label: 'Zaman',
    units: [
      { id: 'sn', label: 'Saniye', symbol: 'sn', factor: 1 },
      { id: 'dk', label: 'Dakika', symbol: 'dk', factor: 60 },
      { id: 'sa', label: 'Saat', symbol: 'sa', factor: 3600 },
      { id: 'gun', label: 'Gün', symbol: 'gün', factor: 86400 },
    ],
  },
  {
    id: 'temp',
    label: 'Sıcaklık',
    units: [
      { id: 'C', label: 'Santigrat (°C)', symbol: '°C', factor: 1 },
      { id: 'F', label: 'Fahrenhayt (°F)', symbol: '°F', factor: 1 },
      { id: 'K', label: 'Kelvin (K)', symbol: 'K', factor: 1 },
    ],
  },
  {
    id: 'speed',
    label: 'Hız',
    units: [
      { id: 'ms', label: 'Metre / Saniye', symbol: 'm/sn', factor: 1 },
      { id: 'kms', label: 'Kilometre / Saat', symbol: 'km/sa', factor: 1 / 3.6 },
    ],
  },
  {
    id: 'data',
    label: 'Veri Boyutu',
    units: [
      { id: 'B', label: 'Bayt', symbol: 'B', factor: 1 },
      { id: 'KB', label: 'Kilobayt', symbol: 'KB', factor: 1024 },
      { id: 'MB', label: 'Megabayt', symbol: 'MB', factor: 1024 ** 2 },
      { id: 'GB', label: 'Gigabayt', symbol: 'GB', factor: 1024 ** 3 },
      { id: 'TB', label: 'Terabayt', symbol: 'TB', factor: 1024 ** 4 },
    ],
  },
];

export interface ConversionOutput {
  value: number;
  formula: string;
}

export function convertUnit(
  catId: UnitCategoryId,
  value: number,
  fromId: string,
  toId: string
): ConversionOutput {
  const num = Number(value);
  if (!Number.isFinite(num)) return { value: 0, formula: '' };

  if (catId === 'temp') {
    let celsius = num;
    if (fromId === 'F') celsius = ((num - 32) * 5) / 9;
    else if (fromId === 'K') celsius = num - 273.15;

    let out = celsius;
    let formula = `${num} °C`;
    if (toId === 'F') {
      out = (celsius * 9) / 5 + 32;
      formula = fromId === 'C' ? `(${num} × 9/5) + 32 = ${roundNice(out)} °F` : `Önce °C (${roundNice(celsius)}), sonra °F`;
    } else if (toId === 'K') {
      out = celsius + 273.15;
      formula = fromId === 'C' ? `${num} + 273,15 = ${roundNice(out)} K` : `Önce °C (${roundNice(celsius)}), sonra + 273,15`;
    } else {
      formula = fromId === 'F' ? `(${num} − 32) × 5/9 = ${roundNice(out)} °C` : fromId === 'K' ? `${num} − 273,15 = ${roundNice(out)} °C` : `${num} °C`;
    }
    return { value: roundNice(out), formula };
  }

  const cat = UNIT_CATEGORIES.find((c) => c.id === catId);
  const from = cat?.units.find((u) => u.id === fromId);
  const to = cat?.units.find((u) => u.id === toId);
  if (!from || !to) return { value: 0, formula: '' };

  const ratio = from.factor / to.factor;
  const out = roundNice(num * ratio);
  const formula =
    ratio >= 1
      ? `${num} ${from.symbol} × ${roundNice(ratio)} = ${out} ${to.symbol}`
      : `${num} ${from.symbol} ÷ ${roundNice(1 / ratio)} = ${out} ${to.symbol}`;
  return { value: out, formula };
}

function roundNice(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
