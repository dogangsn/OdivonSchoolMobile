import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider as NavThemeProvider } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { dark, light, type Theme, type ThemePref } from './index';

const KEY = 'odivon.themePref';

interface Ctx {
  theme: Theme;
  pref: ThemePref;
  setPref(p: ThemePref): void;
}

const ThemeContext = createContext<Ctx | null>(null);

export function resolveMode(pref: ThemePref, system: 'light' | 'dark' | null | undefined): 'light' | 'dark' {
  return pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === 'light' || v === 'dark' || v === 'system') setPrefState(v);
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const mode = resolveMode(pref, (system as 'light' | 'dark' | null | undefined) ?? null);
    return {
      theme: { mode, c: mode === 'dark' ? dark : light },
      pref,
      setPref(p) {
        setPrefState(p);
        AsyncStorage.setItem(KEY, p).catch(() => {});
      },
    };
  }, [pref, system]);

  const c = value.theme.c;
  const base = value.theme.mode === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: c.primary, background: c.background, card: c.surface, text: c.text, border: c.border },
  };

  return (
    <ThemeContext.Provider value={value}>
      <NavThemeProvider value={navTheme}>{children}</NavThemeProvider>
    </ThemeContext.Provider>
  );
}

function useCtx(): Ctx {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('ThemeProvider eksik');
  return ctx;
}

export function useTheme(): Theme {
  return useCtx().theme;
}

export function useThemePref(): [ThemePref, (p: ThemePref) => void] {
  const { pref, setPref } = useCtx();
  return [pref, setPref];
}

/** Temaya bağlı StyleSheet; tema değişmedikçe yeniden üretilmez. */
type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function makeStyles<T extends NamedStyles<T>>(fn: (t: Theme) => T & NamedStyles<T>) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(fn(theme)), [theme]);
  };
}
