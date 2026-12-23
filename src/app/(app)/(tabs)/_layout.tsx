import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useAuth } from '@/lib/auth';
import { menuFor } from '@/lib/menu';
import { HOME_TAB_TITLE, LESSONS_TAB_TITLE, panelFor } from '@/lib/roles';
import { useTheme } from '@/theme/provider';
import { useLayout } from '@/ui/layout';
import { MagicTabBar } from '@/ui/magic-tab-bar';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color as string} size={size} />
  );

/**
 * Sekmeler role göre: menüsü boş olan sekme gizlenir (ör. veliye Dersler ve
 * Araçlar yok). Menü içerikleri web'in menüsünden gelir (lib/menu.ts).
 */
export default function TabsLayout() {
  const { profile } = useAuth();
  const t = useTheme();
  const panel = panelFor(profile);
  const { side } = useLayout();
  const homeIcon: IconName = panel === 'teacher' ? 'school' : panel === 'parent' ? 'people' : 'home';
  const hidden = (tab: 'dersler' | 'kesfet' | 'araclar') => (menuFor(profile, tab).length ? undefined : null);
  return (
    <Tabs
      // Telefonda ve dikey tablette oyunsu alt menü; yatay tablette yan menü.
      tabBar={side ? undefined : (props) => <MagicTabBar {...props} />}
      screenOptions={{
        animation: 'shift',
        tabBarActiveTintColor: t.c.primary,
        tabBarInactiveTintColor: t.c.textFaint,
        // Tablet yatayda sekmeler soldaki yan menüye geçer (öğretmen için sınıf ekranları geniş kalır).
        tabBarPosition: side ? 'left' : 'bottom',
        tabBarVariant: side ? 'material' : 'uikit',
        tabBarLabelPosition: side ? 'beside-icon' : 'below-icon',
        tabBarStyle: side
          ? { backgroundColor: t.c.surface, borderRightColor: t.c.border, minWidth: 220, paddingTop: 12 }
          : { backgroundColor: t.c.surface, borderTopColor: t.c.border },
        tabBarLabelStyle: { fontWeight: '700', fontSize: side ? 14 : 11 },
        headerStyle: { backgroundColor: t.c.background },
        headerShadowVisible: false,
        headerTitleStyle: { color: t.c.text, fontWeight: '800', fontSize: 20 },
        sceneStyle: { backgroundColor: t.c.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: HOME_TAB_TITLE[panel], tabBarIcon: icon(homeIcon), headerShown: false }}
      />
      <Tabs.Screen
        name="dersler"
        options={{ title: LESSONS_TAB_TITLE[panel], tabBarIcon: icon('book'), href: hidden('dersler') }}
      />
      <Tabs.Screen name="kesfet" options={{ title: 'Keşfet', tabBarIcon: icon('compass'), href: hidden('kesfet') }} />
      <Tabs.Screen
        name="araclar"
        options={{ title: 'Araçlar', tabBarIcon: icon('construct'), href: hidden('araclar') }}
      />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person-circle'), headerShown: false }} />
    </Tabs>
  );
}
