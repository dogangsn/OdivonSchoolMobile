/** Web'deki src/styles.scss renkleri (Odivon tasarım sistemi). */
export const colors = {
  primary: '#4f46e5',
  primaryActive: '#3730a3',
  primaryLight: '#eef2ff',
  secondary: '#0ea5e9',
  accent: '#8b5cf6',
  success: '#10b981',
  successLight: '#ecfdf5',
  warning: '#f59e0b',
  warningLight: '#fffbeb',
  danger: '#ef4444',
  dangerLight: '#fef2f2',
  text: '#0f172a',
  textMuted: '#64748b',
  border: '#e2e8f0',
  surface: '#ffffff',
  background: '#f8fafc',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const font = { body: 15, small: 13, title: 22, h2: 18, big: 28 } as const;
