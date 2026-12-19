// Web'den gelen ortak kod (games/anti-repeat vb.) localStorage kullanır:
// expo-sqlite aynı API'yi senkron bir anahtar-değer deposuyla sağlar.
import 'expo-sqlite/localStorage/install';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { loading, firebaseUser } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!firebaseUser}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!firebaseUser}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}
