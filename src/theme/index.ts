/**
 * Odivon tasarım dili: web'deki indigo/mor kimlik, aydınlık ve karanlık tema.
 * Renkler bileşenlere sabit değil useTheme() ile gelir; tema değişince her
 * ekran yeniden boyanır.
 */
export interface Palette {
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  text: string;
  textMuted: string;
  textFaint: string;
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  track: string;
  shadow: string;
  /** Kahraman alanı ve ana düğme geçişi. */
  hero: [string, string, string];
}

export const light: Palette = {
  primary: '#4f46e5',
  primaryStrong: '#3730a3',
  primarySoft: '#eef2ff',
  onPrimary: '#ffffff',
  accent: '#8b5cf6',
  accentSoft: '#f5f3ff',
  success: '#10b981',
  successSoft: '#ecfdf5',
  warning: '#f59e0b',
  warningSoft: '#fffbeb',
  danger: '#ef4444',
  dangerSoft: '#fef2f2',
  info: '#0ea5e9',
  infoSoft: '#f0f9ff',
  text: '#0f172a',
  textMuted: '#64748b',
  textFaint: '#94a3b8',
  background: '#f4f5fb',
  surface: '#ffffff',
  surfaceRaised: '#ffffff',
  border: '#e6e8f0',
  track: '#e2e8f0',
  shadow: '#1e1b4b',
  hero: ['#4f46e5', '#6d28d9', '#9333ea'],
};

export const dark: Palette = {
  primary: '#818cf8',
  primaryStrong: '#a5b4fc',
  primarySoft: '#1e1b4b',
  onPrimary: '#0b0d1a',
  accent: '#a78bfa',
  accentSoft: '#2e1065',
  success: '#34d399',
  successSoft: '#052e22',
  warning: '#fbbf24',
  warningSoft: '#3a2805',
  danger: '#f87171',
  dangerSoft: '#3b0d0d',
  info: '#38bdf8',
  infoSoft: '#082f49',
  text: '#eef0fb',
  textMuted: '#a3a9c2',
  textFaint: '#6b7290',
  background: '#0a0c17',
  surface: '#141829',
  surfaceRaised: '#1b2036',
  border: '#262c45',
  track: '#262c45',
  shadow: '#000000',
  hero: ['#312e81', '#4c1d95', '#6b21a8'],
};

export type ThemeMode = 'light' | 'dark';
export type ThemePref = ThemeMode | 'system';

export interface Theme {
  mode: ThemeMode;
  c: Palette;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const font = { tiny: 11, small: 13, body: 15, h3: 17, h2: 20, title: 26, big: 32 } as const;

/** Kartların yumuşak gölgesi (karanlıkta gölge yerine kenar çizgisi belirgin). */
export function elevation(t: Theme, level: 1 | 2 = 1) {
  if (t.mode === 'dark') return {};
  return {
    shadowColor: t.c.shadow,
    shadowOpacity: level === 1 ? 0.06 : 0.12,
    shadowRadius: level === 1 ? 12 : 20,
    shadowOffset: { width: 0, height: level === 1 ? 4 : 8 },
    elevation: level === 1 ? 2 : 6,
  };
}

/** Başarı yüzdesine göre renk (web'deki eşiklerle aynı: <50 kırmızı, <70 sarı). */
export function pctColor(t: Theme, pct: number | null | undefined): string {
  if (pct === null || pct === undefined) return t.c.textFaint;
  if (pct < 50) return t.c.danger;
  if (pct < 70) return t.c.warning;
  return t.c.success;
}

/** Menüde ve kartlarda dönüşümlü kullanılan ikon renkleri. */
export function tint(t: Theme, i: number): { fg: string; bg: string } {
  const list = [
    { fg: t.c.primary, bg: t.c.primarySoft },
    { fg: t.c.accent, bg: t.c.accentSoft },
    { fg: t.c.info, bg: t.c.infoSoft },
    { fg: t.c.success, bg: t.c.successSoft },
    { fg: t.c.warning, bg: t.c.warningSoft },
    { fg: t.c.danger, bg: t.c.dangerSoft },
  ];
  return list[((i % list.length) + list.length) % list.length];
}
