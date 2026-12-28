/**
 * Teneffüs'ün hareketli süsleri: uçuşan balon/emoji arka planı, sallanan emoji,
 * nabız gibi atan "sıra sende" şeridi, kazanan hücre parıltısı, düşen pul ve
 * dönen kart. Hepsi Reanimated ile UI iş parçacığında çalışır.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** Renk tonunu açar ya da koyulaştırır (#rrggbb, -1..1). */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const DEFAULT_FLOATERS = ['🎈', '⭐', '🎉', '✨', '🎲', '🧩'];

/** Arka planda yavaşça yükselen, sallanan emojiler. */
export function Floaters({
  items = DEFAULT_FLOATERS,
  count = 10,
  opacity = 0.35,
}: {
  items?: string[];
  count?: number;
  opacity?: number;
}) {
  const list = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        emoji: items[i % items.length]!,
        left: (i * 37 + 7) % 92,
        size: 18 + ((i * 13) % 16),
        delay: (i * 700) % 5200,
        duration: 7000 + ((i * 1300) % 5000),
        sway: 10 + ((i * 7) % 18),
      })),
    [items, count]
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {list.map((f, i) => (
        <Floater key={i} {...f} opacity={opacity} />
      ))}
    </View>
  );
}

function Floater({
  emoji,
  left,
  size,
  delay,
  duration,
  sway,
  opacity,
}: {
  emoji: string;
  left: number;
  size: number;
  delay: number;
  duration: number;
  sway: number;
  opacity: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1));
  }, [p, delay, duration]);
  const st = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.1, 0.85, 1], [0, opacity, opacity, 0]),
    transform: [
      { translateY: interpolate(p.value, [0, 1], [40, -620]) },
      { translateX: Math.sin(p.value * Math.PI * 4) * sway },
      { rotate: `${Math.sin(p.value * Math.PI * 2) * 15}deg` },
    ],
  }));
  return (
    <Animated.Text style={[{ position: 'absolute', bottom: 0, left: `${left}%`, fontSize: size }, st]}>
      {emoji}
    </Animated.Text>
  );
}

/** Oyunun rengine göre degrade zemin + uçuşan süsler. */
export function PlayBackdrop({
  accent,
  dark,
  children,
  floaters,
  style,
}: {
  accent: string;
  dark: boolean;
  children: ReactNode;
  floaters?: string[];
  style?: StyleProp<ViewStyle>;
}) {
  const colors: [string, string, string] = dark
    ? [shade(accent, -0.75), '#0f172a', shade(accent, -0.65)]
    : [shade(accent, 0.86), '#ffffff', shade(accent, 0.8)];
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ flex: 1 }, style]}>
      <Floaters items={floaters} count={9} opacity={dark ? 0.22 : 0.3} />
      {children}
    </LinearGradient>
  );
}

/** Yavaşça inip çıkan, hafifçe sallanan emoji. */
export function Bob({
  children,
  size = 40,
  delay = 0,
  amp = 6,
}: {
  children: string;
  size?: number;
  delay?: number;
  amp?: number;
}) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      )
    );
  }, [v, delay]);
  const st = useAnimatedStyle(() => ({
    transform: [{ translateY: -amp * v.value }, { rotate: `${-6 + v.value * 12}deg` }],
  }));
  return <Animated.Text style={[{ fontSize: size }, st]}>{children}</Animated.Text>;
}

/** Sıra göstergesi: sıra sendeyse parlayıp nabız gibi atar. */
export function TurnBanner({ mine, text, color }: { mine: boolean; text: string; color: string }) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (mine) {
      v.value = withRepeat(withSequence(withTiming(1, { duration: 650 }), withTiming(0, { duration: 650 })), -1);
    } else {
      v.value = withTiming(0, { duration: 200 });
    }
  }, [mine, v]);
  const st = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + v.value * 0.05 }],
    shadowOpacity: 0.15 + v.value * 0.35,
  }));
  return (
    <Animated.View
      style={[
        {
          alignSelf: 'center',
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: mine ? color : 'rgba(100,116,139,0.18)',
          shadowColor: color,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: mine ? 6 : 0,
        },
        st,
      ]}>
      <Text
        style={{
          color: mine ? '#fff' : '#475569',
          fontWeight: '900',
          fontSize: 15,
          textAlign: 'center',
        }}>
        {text}
      </Text>
    </Animated.View>
  );
}

/** Kazanan hücrelerin üstünde yanıp sönen parıltı. */
export function WinGlow({ radius = 12, color = '#22c55e' }: { radius?: number; color?: string }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0.2, { duration: 450 })), -1);
  }, [v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: radius,
          borderWidth: 4,
          borderColor: color,
          backgroundColor: `${color}33`,
        },
        st,
      ]}
    />
  );
}

/** Yukarıdan düşüp zıplayarak yerine oturan pul (Dörtlü Bağla). */
export function DropIn({ from, children }: { from: number; children: ReactNode }) {
  const y = useSharedValue(-from);
  useEffect(() => {
    y.value = withSpring(0, { damping: 11, stiffness: 180, mass: 0.8 });
  }, [y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Açılınca dönerek yüzünü gösteren kart (Hafıza). */
export function FlipCard({
  open,
  size,
  front,
  back,
}: {
  open: boolean;
  /** Kare kenarı ya da { width, height } (genişlik yüzde olabilir). */
  size: number | { width: DimensionValue; height: number };
  front: ReactNode;
  back: ReactNode;
}) {
  const r = useSharedValue(open ? 180 : 0);
  useEffect(() => {
    r.value = withTiming(open ? 180 : 0, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
  }, [open, r]);
  const backSt = useAnimatedStyle(() => ({
    opacity: r.value < 90 ? 1 : 0,
    transform: [{ perspective: 600 }, { rotateY: `${r.value}deg` }],
  }));
  const frontSt = useAnimatedStyle(() => ({
    opacity: r.value >= 90 ? 1 : 0,
    transform: [{ perspective: 600 }, { rotateY: `${r.value - 180}deg` }],
  }));
  const box = typeof size === 'number' ? { width: size, height: size } : size;
  const face = { position: 'absolute' as const, width: '100%' as const, height: box.height };
  return (
    <View style={box}>
      <Animated.View style={[face, backSt]}>{back}</Animated.View>
      <Animated.View style={[face, frontSt]}>{front}</Animated.View>
    </View>
  );
}

/** Değeri değişince zıplayan sayı (puan). */
export function PopNumber({
  value,
  style,
}: {
  value: number | string;
  style?: StyleProp<import('react-native').TextStyle>;
}) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withSequence(withTiming(1.35, { duration: 120 }), withSpring(1, { damping: 8 }));
  }, [value, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.Text style={[style, st]}>{value}</Animated.Text>;
}

/** Hızlı eşleşmede yayılan radar halkaları. */
export function RadarRings({ color, size = 140, children }: { color: string; size?: number; children: ReactNode }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {[0, 1, 2].map((i) => (
        <Ring key={i} color={color} size={size} delay={i * 600} />
      ))}
      {children}
    </View>
  );
}

function Ring({ color, size, delay }: { color: string; size: number; delay: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1));
  }, [v, delay]);
  const st = useAnimatedStyle(() => ({
    opacity: 1 - v.value,
    transform: [{ scale: 0.35 + v.value * 0.75 }],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 3,
          borderColor: color,
        },
        st,
      ]}
    />
  );
}
