import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { font } from '@/theme';
import { useTheme } from '@/theme/provider';

type IonName = ComponentProps<typeof Ionicons>['name'];
type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Sekme başına kutucuk rengi (ön yüz, alt kenar). */
const TILE: Record<string, { face: string; edge: string; icon: IonName }> = {
  index: { face: '#6366f1', edge: '#4338ca', icon: 'home' },
  dersler: { face: '#f59e0b', edge: '#c2780a', icon: 'book' },
  kesfet: { face: '#ec4899', edge: '#be185d', icon: 'sparkles' },
  araclar: { face: '#10b981', edge: '#047857', icon: 'construct' },
  profil: { face: '#06b6d4', edge: '#0e7490', icon: 'person' },
};
const FALLBACK = { face: '#8b5cf6', edge: '#6d28d9', icon: 'ellipse' as IonName };

const BAR_H = 70;
const MAGIC = 66;
const NOTCH_W = 96;

function haptic() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/**
 * Alt menü: oyunsu 3B kutucuklar; ortadaki sekme kavisli oyukta büyük,
 * renk geçişli "sihirli" düğme. Sekme sayısı tekse ortadaki sihirli olur.
 */
export function MagicTabBar({ state, descriptors, insets, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const routes = state.routes.filter((r) => {
    const st = descriptors[r.key]?.options.tabBarItemStyle as { display?: string } | undefined;
    return st?.display !== 'none';
  });
  const magicIndex = routes.length >= 3 && routes.length % 2 === 1 ? (routes.length - 1) / 2 : -1;
  const focusedKey = state.routes[state.index]?.key;

  const go = (key: string) => {
    haptic();
    const ev = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true }) as
      | { defaultPrevented?: boolean }
      | undefined;
    if (focusedKey !== key && !ev?.defaultPrevented) navigateToTab(key);
  };

  const bottom = Math.max(insets.bottom, 8);
  const H = BAR_H + bottom;
  // Kavisli oyuk: çubuğun üst kenarı ortada aşağı kıvrılır.
  const mid = w / 2;
  const d =
    w && magicIndex >= 0
      ? `M0 22 Q0 0 22 0 H${mid - NOTCH_W / 2 - 14} C${mid - NOTCH_W / 2 + 4} 0 ${mid - NOTCH_W / 2 + 6} 30 ${mid} 30 C${
          mid + NOTCH_W / 2 - 6
        } 30 ${mid + NOTCH_W / 2 - 4} 0 ${mid + NOTCH_W / 2 + 14} 0 H${w - 22} Q${w} 0 ${w} 22 V${H} H0 Z`
      : w
        ? `M0 22 Q0 0 22 0 H${w - 22} Q${w} 0 ${w} 22 V${H} H0 Z`
        : '';

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={{ height: H, backgroundColor: 'transparent' }}
      pointerEvents="box-none">
      {w ? (
        <Svg width={w} height={H} style={[StyleSheet.absoluteFill, s.shadow]} pointerEvents="none">
          <Path d={d} fill={t.c.surface} stroke={t.mode === 'dark' ? t.c.border : 'transparent'} strokeWidth={1} />
        </Svg>
      ) : null}
      <View style={[s.row, { paddingBottom: bottom }]} pointerEvents="box-none">
        {routes.map((r, i) => {
          const o = descriptors[r.key].options;
          const label = typeof o.title === 'string' ? o.title : r.name;
          const focused = r.key === focusedKey;
          const badge = o.tabBarBadge;
          if (i === magicIndex) {
            return <MagicButton key={r.key} label={label} focused={focused} onPress={() => go(r.key)} />;
          }
          return (
            <TileTab
              key={r.key}
              name={r.name}
              label={label}
              focused={focused}
              badge={badge}
              onPress={() => go(r.key)}
            />
          );
        })}
      </View>
    </View>
  );
}

function TileTab({
  name,
  label,
  focused,
  badge,
  onPress,
}: {
  name: string;
  label: string;
  focused: boolean;
  badge?: string | number;
  onPress: () => void;
}) {
  const t = useTheme();
  const tile = TILE[name] ?? FALLBACK;
  const lift = useSharedValue(focused ? 1 : 0);
  const press = useSharedValue(0);
  useEffect(() => {
    lift.value = focused ? withSpring(1, { damping: 9, stiffness: 220 }) : withTiming(0, { duration: 180 });
  }, [focused, lift]);
  const box = useAnimatedStyle(() => ({
    transform: [
      { translateY: -12 * lift.value + press.value * 3 },
      { rotate: `${-7 * lift.value}deg` },
      { scale: 1 + 0.12 * lift.value - press.value * 0.06 },
    ],
  }));
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => (press.value = withTiming(1, { duration: 80 }))}
      onPressOut={() => (press.value = withTiming(0, { duration: 120 }))}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={s.tab}>
      <Animated.View style={box}>
        <View
          style={[
            s.tile,
            focused
              ? { backgroundColor: tile.face, borderBottomColor: tile.edge, borderBottomWidth: 4 }
              : {
                  backgroundColor: t.mode === 'dark' ? `${tile.face}2e` : `${tile.face}1f`,
                  borderBottomColor: t.mode === 'dark' ? `${tile.face}55` : `${tile.face}40`,
                  borderBottomWidth: 3,
                },
          ]}>
          <Ionicons name={tile.icon} size={focused ? 22 : 20} color={focused ? '#fff' : tile.face} />
          {focused ? <View style={s.shine} /> : null}
        </View>
        {badge !== undefined ? (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[s.label, { color: focused ? t.c.text : t.c.textFaint, fontWeight: focused ? '900' : '700' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function MagicButton({ label, focused, onPress }: { label: string; focused: boolean; onPress: () => void }) {
  const t = useTheme();
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);
  const press = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1);
  }, [spin]);
  useEffect(() => {
    pulse.value = focused
      ? withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1)
      : withTiming(0);
  }, [focused, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const halo = useAnimatedStyle(() => ({
    opacity: 0.08 + pulse.value * 0.3,
    transform: [{ scale: 1 + pulse.value * 0.18 }],
  }));
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -22 }, { scale: 1 - press.value * 0.08 }] }));
  return (
    <Pressable
      onPress={() => {
        press.value = withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 6 }));
        onPress();
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={s.magicWrap}>
      <Animated.View style={[s.halo, halo]} />
      <Animated.View style={[s.magic, { borderColor: t.c.background }, body]}>
        <Animated.View style={[StyleSheet.absoluteFill, ring]}>
          <LinearGradient
            colors={['#f59e0b', '#ec4899', '#8b5cf6', '#6366f1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Ionicons name={focused ? 'sparkles' : 'sparkles-outline'} size={30} color="#fff" />
      </Animated.View>
      <Text numberOfLines={1} style={[s.label, s.magicLabel, { color: focused ? '#db2777' : t.c.textMuted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  shadow: { shadowColor: '#1e1b4b', shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: -4 } },
  row: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingBottom: 6, minHeight: BAR_H },
  tile: { width: 44, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shine: {
    position: 'absolute',
    top: 3,
    left: 6,
    width: 14,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ rotate: '-20deg' }],
  },
  label: { fontSize: font.tiny, maxWidth: 76 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  magicWrap: { flex: 1.2, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6, minHeight: BAR_H },
  halo: {
    position: 'absolute',
    bottom: 33,
    width: MAGIC + 16,
    height: MAGIC + 16,
    borderRadius: (MAGIC + 16) / 2,
    backgroundColor: '#ec4899',
  },
  magic: {
    width: MAGIC,
    height: MAGIC,
    borderRadius: MAGIC / 2,
    marginBottom: 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    shadowColor: '#ec4899',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  magicLabel: { fontWeight: '900', marginTop: -20 },
});
