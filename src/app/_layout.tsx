// Web'den gelen ortak kod (games/anti-repeat vb.) localStorage kullanır:
// expo-sqlite aynı API'yi senkron bir anahtar-değer deposuyla sağlar.
import 'expo-sqlite/localStorage/install';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { ThemeProvider, useTheme } from '@/theme/provider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { loading, firebaseUser } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  const t = useTheme();
  if (loading) return null;

  return (
    <>
    <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: t.c.background } }}>
      <Stack.Protected guard={!!firebaseUser}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!firebaseUser}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
