import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => (
  <Ionicons name={name} color={color as string} size={size} />
);

export default function TabsLayout() {
  const { profile } = useAuth();
  const teacher = profile?.role === 'teacher' || profile?.role === 'admin';
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Ana sayfa', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="calis" options={{ title: teacher ? 'Sınıfım' : 'Çalış', tabBarIcon: icon('book') }} />
      <Tabs.Screen name="oyna" options={{ title: 'Oyna', tabBarIcon: icon('game-controller') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
