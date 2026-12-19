import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useAuth } from '@/lib/auth';
import { HOME_TAB_TITLE, STUDY_TAB_TITLE, panelFor } from '@/lib/roles';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => (
  <Ionicons name={name} color={color as string} size={size} />
);

export default function TabsLayout() {
  const { profile } = useAuth();
  const panel = panelFor(profile);
  const homeIcon: IconName = panel === 'teacher' ? 'school' : panel === 'parent' ? 'people' : 'home';
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: HOME_TAB_TITLE[panel], tabBarIcon: icon(homeIcon) }} />
      <Tabs.Screen name="calis" options={{ title: STUDY_TAB_TITLE[panel], tabBarIcon: icon(panel === 'teacher' ? 'construct' : 'book') }} />
      {/* Veliler oyun sekmesini görmez; öğretmenler sınıfa göstermek için görür. */}
      <Tabs.Screen
        name="oyna"
        options={{ title: 'Oyna', tabBarIcon: icon('game-controller'), href: panel === 'parent' ? null : undefined }}
      />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
