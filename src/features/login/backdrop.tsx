import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme/provider';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const SYMBOLS = ['π', '✦', 'A', '∑', '√', '+', '★', '÷', 'x²', '✎'];

/** Hareketli giriş arka planı: yavaşça kayan renk lekeleri ve yukarı süzülen ders simgeleri. */
export function LoginBackdrop() {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const dark = useTheme().mode === 'dark';
  const pal = dark
    ? {
        bg: ['#0f172a', '#1e1b4b', '#2e1065'] as const,
        blobs: ['#4338ca', '#9d174d', '#0e7490'],
        op: 0.22,
        ink: '#c7d2fe',
      }
    : {
        bg: ['#eef2ff', '#f5f3ff', '#fdf2f8'] as const,
        blobs: ['#c7d2fe', '#fbcfe8', '#a5f3fc'],
        op: 0.6,
        ink: '#6366f1',
      };
  const floaters = useMemo(
    () =>
      SYMBOLS.map((ch, i) => ({
        ch,
        x: ((i * 61) % 100) / 100,
        size: 16 + ((i * 7) % 14),
        duration: 14000 + ((i * 1733) % 10000),
        delay: (i * 937) % 7000,
        turn: i % 2 ? 1 : -1,
      })),
    []
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={pal.bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Blob
        op={pal.op}
        color={pal.blobs[0]}
        size={width * 1.1}
        from={[-0.4 * width, -0.2 * height]}
        to={[0.1 * width, 0.05 * height]}
        ms={9000}
        still={reduce}
      />
      <Blob
        op={pal.op}
        color={pal.blobs[1]}
        size={width * 0.9}
        from={[0.5 * width, 0.25 * height]}
        to={[0.1 * width, 0.45 * height]}
        ms={11000}
        still={reduce}
      />
      <Blob
        op={pal.op}
        color={pal.blobs[2]}
        size={width * 0.8}
        from={[-0.2 * width, 0.7 * height]}
        to={[0.4 * width, 0.55 * height]}
        ms={13000}
        still={reduce}
      />
      {reduce ? null : floaters.map((f, i) => <Floater key={i} {...f} ink={pal.ink} width={width} height={height} />)}
    </View>
  );
}

function Blob({
  op,
  color,
  size,
  from,
  to,
  ms,
  still,
}: {
  op: number;
  color: string;
  size: number;
  from: [number, number];
  to: [number, number];
  ms: number;
  still: boolean;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (!still) p.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [p, ms, still]);
  const st = useAnimatedStyle(() => ({
    transform: [
      { translateX: from[0] + (to[0] - from[0]) * p.value },
      { translateY: from[1] + (to[1] - from[1]) * p.value },
      { scale: 1 + p.value * 0.15 },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.32,
        },
        st,
      ]}
    />
  );
}

function Floater({
  ink,
  ch,
  x,
  size,
  duration,
  delay,
  turn,
  width,
  height,
}: {
  ink: string;
  ch: string;
  x: number;
  size: number;
  duration: number;
  delay: number;
  turn: number;
  width: number;
  height: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1));
  }, [p, delay, duration]);
  const st = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : 0.22 * Math.sin(Math.PI * p.value),
    transform: [
      { translateX: x * (width - 40) + Math.sin(p.value * Math.PI * 4) * 18 },
      { translateY: height + 40 - p.value * (height + 120) },
      { rotate: `${turn * p.value * 220}deg` },
    ],
  }));
  return (
    <Animated.Text
      style={[{ position: 'absolute', left: 0, top: 0, fontSize: size, color: ink, fontWeight: '800' }, st]}>
      {ch}
    </Animated.Text>
  );
}
