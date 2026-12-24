/**
 * Açılış ekranı: yerel splash (app.json, aynı koyu zemin) gizlenince bu
 * animasyon devralır. Yerel ekrandaki halka aynı yerde durur; üstünde bir
 * ışık şeridi döner, etrafında üç renkli yörünge belirir, yazı harf harf
 * yükselir. Uygulama hazır olunca (en az bir tur
 * gösterildikten sonra) halka büyüyüp ekranı açar.
 */
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

const BG = '#0b1020';
const SIZE = 132;
const R = 44;
const STROKE = 20;
const C = 2 * Math.PI * R;
const MIN_MS = 1700;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const WORD = 'Odivon';
const ORBITS = [
  { color: '#fbbf24', radius: 84, size: 10, speed: 2600, start: 0 },
  { color: '#34d399', radius: 98, size: 8, speed: 3400, start: 0.33 },
  { color: '#38bdf8', radius: 72, size: 7, speed: 2100, start: 0.66 },
];

function Orbit({ o, spin }: { o: (typeof ORBITS)[number]; spin: SharedValue<number> }) {
  const st = useAnimatedStyle(() => {
    const a = (spin.value * (3000 / o.speed) + o.start) * Math.PI * 2;
    return {
      transform: [{ translateX: Math.cos(a) * o.radius }, { translateY: Math.sin(a) * o.radius * 0.42 }],
      opacity: 0.35 + 0.65 * ((Math.sin(a) + 1) / 2),
    };
  });
  return (
    <Animated.View
      style={[
        styles.dot,
        { width: o.size, height: o.size, borderRadius: o.size / 2, backgroundColor: o.color, shadowColor: o.color },
        st,
      ]}
    />
  );
}

function Letter({ ch, i, show }: { ch: string; i: number; show: SharedValue<number> }) {
  const st = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, show.value * (WORD.length + 2) - i));
    return { opacity: p, transform: [{ translateY: (1 - p) * 14 }] };
  });
  return <Animated.Text style={[styles.word, st]}>{ch}</Animated.Text>;
}

export function BootSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const draw = useSharedValue(0);
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);
  const show = useSharedValue(0);
  const exit = useSharedValue(0);
  const [shownAt] = useState(() => Date.now());
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    draw.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    spin.value = withRepeat(withTiming(1, { duration: 3000, easing: Easing.linear }), -1, false);
    pulse.value = withRepeat(
      withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })),
      -1,
      false
    );
    show.value = withDelay(350, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    const t = setTimeout(() => setMinDone(true), Math.max(0, MIN_MS - (Date.now() - shownAt)));
    return () => {
      clearTimeout(t);
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [draw, spin, pulse, show, shownAt]);

  useEffect(() => {
    if (!ready || !minDone) return;
    exit.value = withTiming(1, { duration: 520, easing: Easing.in(Easing.cubic) }, (fin) => {
      if (fin) runOnJS(onDone)();
    });
  }, [ready, minDone, exit, onDone]);

  // Halkanın üstünde dönen parlak şerit (kuyruklu yıldız gibi).
  const sweep = useAnimatedProps(() => ({
    strokeDashoffset: -C * ((spin.value * 2) % 1),
    opacity: draw.value,
  }));
  const logo = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(exit.value, [0, 1], [1 + pulse.value * 0.04, 7]) }],
    opacity: interpolate(exit.value, [0, 0.7, 1], [1, 0.6, 0]),
  }));
  const glow = useAnimatedStyle(() => ({
    opacity: (0.55 + pulse.value * 0.45) * draw.value,
    transform: [{ scale: 1 + pulse.value * 0.15 }],
  }));
  const fadeOut = useAnimatedStyle(() => ({ opacity: (1 - exit.value) * draw.value }));
  const bg = useAnimatedStyle(() => ({ opacity: interpolate(exit.value, [0, 0.6, 1], [1, 1, 0]) }));
  const tag = useAnimatedStyle(() => ({ opacity: Math.max(0, show.value * 2 - 1) }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.root, bg]}
      onLayout={() => void SplashScreen.hideAsync().catch(() => undefined)}
      accessibilityLabel="Odivon açılıyor">
      <View style={styles.center}>
        <Animated.View style={[styles.glow, glow]}>
          <Svg width={260} height={260}>
            <Defs>
              <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#8b5cf6" stopOpacity={0.9} />
                <Stop offset="0.45" stopColor="#7c3aed" stopOpacity={0.35} />
                <Stop offset="1" stopColor="#7c3aed" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={130} cy={130} r={130} fill="url(#glow)" />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.orbits, fadeOut]}>
          {ORBITS.map((o) => (
            <Orbit key={o.color} o={o} spin={spin} />
          ))}
        </Animated.View>
        <Animated.View style={logo}>
          <Svg width={SIZE} height={SIZE} viewBox="0 0 132 132">
            <Defs>
              <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#c4b5fd" />
                <Stop offset="0.55" stopColor="#8b5cf6" />
                <Stop offset="1" stopColor="#6366f1" />
              </LinearGradient>
            </Defs>
            <Circle cx={66} cy={66} r={R} stroke="url(#ring)" strokeWidth={STROKE} fill="none" />
            <AnimatedCircle
              cx={66}
              cy={66}
              r={R}
              stroke="#ffffff"
              strokeOpacity={0.55}
              strokeWidth={STROKE - 8}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${C * 0.16} ${C * 0.84}`}
              animatedProps={sweep}
              transform="rotate(-90 66 66)"
            />
          </Svg>
        </Animated.View>
      </View>
      <Animated.View style={[styles.words, fadeOut]}>
        <View style={{ flexDirection: 'row' }}>
          {WORD.split('').map((ch, i) => (
            <Letter key={i} ch={ch} i={i} show={show} />
          ))}
        </View>
        <Animated.View style={tag}>
          <Text style={styles.tag}>Öğrenmek oyuna dönüşünce.</Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 },
  center: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 260, height: 260 },
  orbits: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  // Halka ekranın tam ortasında kalsın (yerel splash ile aynı yer); yazı altında.
  words: { position: 'absolute', top: '50%', marginTop: 104, alignItems: 'center', gap: 6 },
  word: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: 1 },
  tag: { color: '#a5b4fc', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
});
