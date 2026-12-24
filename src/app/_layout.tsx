// Web'den gelen ortak kod (games/anti-repeat vb.) localStorage kullanır:
// expo-sqlite aynı API'yi senkron bir anahtar-değer deposuyla sağlar.
import 'expo-sqlite/localStorage/install';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect, useState } from 'react';
import { Dimensions, Platform } from 'react-native';

import { BootSplash } from '@/features/boot/splash';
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

  // Yerel splash'i açılış animasyonu (BootSplash) gizler; o da uygulama hazır olunca kaybolur.
  const [booted, setBooted] = useState(false);
  const onBooted = useCallback(() => setBooted(true), []);

  const t = useTheme();
  // Açılış animasyonu hep ilk çocuk: yükleme bitince yeniden başlamaz (zIndex ile üstte durur).
  return (
    <>
      {booted ? null : <BootSplash ready={!loading} onDone={onBooted} />}
      {loading ? null : <AppStack mode={t.mode} verify={verify} guest={!firebaseUser} />}
    </>
  );
}

function AppStack({ mode, verify, guest }: { mode: string; verify: boolean; guest: boolean }) {
  const t = useTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: t.c.background } }}>
        {/* Misafir de uygulamaya girer (web'deki gibi); giriş/kayıt ekranları üstüne açılır. */}
        <Stack.Protected guard={!verify}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={verify}>
          <Stack.Screen name="dogrula" />
        </Stack.Protected>
        <Stack.Protected guard={guest}>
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
