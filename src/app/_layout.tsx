// Web'den gelen ortak kod (games/anti-repeat vb.) localStorage kullanır:
// expo-sqlite aynı API'yi senkron bir anahtar-değer deposuyla sağlar.
import 'expo-sqlite/localStorage/install';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Dimensions, Platform } from 'react-native';

import { claimInviteIfReady, needsEmailVerification } from '@/lib/account';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ThemeProvider, useTheme } from '@/theme/provider';
import { DialogHost } from '@/ui/dialog';

SplashScreen.preventAutoHideAsync();

// Telefonlar dikeyde kalır; tabletler (kısa kenar ≥ 600) yatay da döner (app.json orientation "default").
if (Platform.OS !== 'web') {
  const { width, height } = Dimensions.get('screen');
  if (Math.min(width, height) < 600) {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
  }
}

function RootNavigator() {
  const { loading, firebaseUser, profile, version } = useAuth();
  // version: e-posta doğrulanınca (dogrula ekranı refresh() çağırır) yeniden hesaplanır.
  const verify = !!firebaseUser && needsEmailVerification(firebaseUser, profile) && version >= 0;

  useEffect(() => {
    if (!verify) void claimInviteIfReady(profile, firebaseUser);
  }, [verify, profile, firebaseUser]);

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  const t = useTheme();
  if (loading) return null;

  return (
    <>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: t.c.background } }}>
        {/* Misafir de uygulamaya girer (web'deki gibi); giriş/kayıt ekranları üstüne açılır. */}
        <Stack.Protected guard={!verify}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={verify}>
          <Stack.Screen name="dogrula" />
        </Stack.Protected>
        <Stack.Protected guard={!firebaseUser}>
          <Stack.Screen name="(auth)" options={{ animation: 'slide_from_bottom' }} />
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
        <DialogHost />
      </AuthProvider>
    </ThemeProvider>
  );
}
