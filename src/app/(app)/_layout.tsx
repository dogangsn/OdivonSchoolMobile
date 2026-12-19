import { Stack } from 'expo-router';

import { colors } from '@/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerBackButtonDisplayMode: 'minimal',
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="web" options={{ title: '' }} />
      <Stack.Screen name="sinif/[id]" options={{ title: 'Sınıf' }} />
      <Stack.Screen name="cocuk/[uid]" options={{ title: 'Çocuğum' }} />
    </Stack>
  );
}
