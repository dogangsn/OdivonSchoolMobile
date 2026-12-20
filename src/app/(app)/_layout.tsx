import { Stack } from 'expo-router';

import { useTheme } from '@/theme/provider';

export default function AppLayout() {
  const t = useTheme();
  return (
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        headerTintColor: t.c.primary,
        headerStyle: { backgroundColor: t.c.surface },
        headerTitleStyle: { color: t.c.text, fontWeight: '800' },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: t.c.background },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="web" options={{ title: '' }} />
      <Stack.Screen name="sinif/[id]" options={{ title: 'Sınıf' }} />
      <Stack.Screen name="cocuk/[uid]" options={{ title: 'Çocuğum' }} />
      <Stack.Screen name="test/index" options={{ title: 'Konu testleri' }} />
      <Stack.Screen name="test/[id]" options={{ title: 'Test' }} />
      <Stack.Screen name="tekrar" options={{ title: 'Akıllı tekrar' }} />
      <Stack.Screen name="radar" options={{ title: 'Yanlış radarı' }} />
      <Stack.Screen name="deneme/index" options={{ title: 'Deneme Merkezi' }} />
      <Stack.Screen name="deneme/[id]" options={{ title: 'Deneme', gestureEnabled: false }} />
      <Stack.Screen name="duello/index" options={{ title: 'Düello' }} />
      <Stack.Screen name="duello/[code]" options={{ title: 'Düello', gestureEnabled: false }} />
      <Stack.Screen name="arkadaslar" options={{ title: 'Arkadaşlarım' }} />
    </Stack>
  );
}
