/**
 * Düello arenası görsel kiti: renk geçişli sahne, VS lobi, zıplayan geri sayım,
 * süre halkası, renkli şık kutucukları, açıklama rozeti ve konfeti.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { RoomPlayerView } from '@/shared/models/duel-live';
import { UserAvatar } from '@/ui/user-avatar';

export const ARENA: [string, string, string] = ['#4f46e5', '#7c3aed', '#db2777'];
export const ARENA_DARK: [string, string, string] = ['#1e1b4b', '#3b0764', '#500724'];

/** Kahoot tarzı ama kendi paletimiz: her şıkkın sabit rengi ve şekli. */
export const OPTION_COLORS = [
  { bg: '#ef4444', edge: '#b91c1c', icon: 'triangle' },
  { bg: '#3b82f6', edge: '#1d4ed8', icon: 'ellipse' },
  { bg: '#f59e0b', edge: '#b45309', icon: 'square' },
  { bg: '#10b981', edge: '#047857', icon: 'star' },
  { bg: '#a855f7', edge: '#7e22ce', icon: 'heart' },
] as const;

export function ArenaBackdrop({
  dark,
  children,
  style,
  fill = true,
}: {
  dark: boolean;
  children: ReactNode;
  style?: ViewStyle;
  /** Ekranı doldur (kart içinde false). */
  fill?: boolean;
}) {
  return (
    <LinearGradient
      colors={dark ? ARENA_DARK : ARENA}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[fill && { flex: 1 }, style]}>
      <Sparkles />
      {children}
    </LinearGradient>
  );
}

/** Arka planda yavaşça yanıp sönen yıldızcıklar. */
function Sparkles() {
  const dots = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${(i * 37) % 100}%` as const,
        top: `${(i * 53 + 11) % 100}%` as const,
        size: 3 + (i % 3) * 2,
        delay: (i * 230) % 2000,
      })),
    []
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dots.map((d, i) => (
        <Twinkle key={i} {...d} />
      ))}
    </View>
  );
}

function Twinkle({ left, top, size, delay }: { left: `${number}%`; top: `${number}%`; size: number; delay: number }) {
  const o = useSharedValue(0.15);
  useEffect(() => {
    o.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(0.7, { duration: 1400 }), withTiming(0.15, { duration: 1400 })), -1)
    );
  }, [delay, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left, top, width: size, height: size, borderRadius: size, backgroundColor: '#fff' },
        st,
      ]}
    />
  );
}

export function PlayerAvatar({ player, size = 56 }: { player: Pick<RoomPlayerView, 'avatar'>; size?: number }) {
  return <UserAvatar user={null} choice={player.avatar} size={size} trusted />;
}

/** Lobi: iki oyuncu karşı karşıya, ortada nabız gibi atan VS şimşeği. */
export function VsStage({
  left,
  right,
  leftLabel,
  rightLabel,
}: {
  left: RoomPlayerView | null;
  right: RoomPlayerView | null;
  leftLabel?: string;
  rightLabel?: string;
}) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [pulse]);
  const vs = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.12 }, { rotate: `${-8 + pulse.value * 4}deg` }],
  }));
  return (
    <View style={st.vsRow}>
      <Fighter player={left} label={leftLabel} side="left" />
      <Animated.View style={[st.vsBadge, vs]}>
        <Ionicons name="flash" size={22} color="#fde047" />
        <Text style={st.vsText}>VS</Text>
      </Animated.View>
      <Fighter player={right} label={rightLabel} side="right" />
    </View>
  );
}

function Fighter({ player, label, side }: { player: RoomPlayerView | null; label?: string; side: 'left' | 'right' }) {
  const wait = useSharedValue(0);
  useEffect(() => {
    if (player) return;
    wait.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1);
  }, [player, wait]);
  const ghost = useAnimatedStyle(() => ({
    opacity: 0.35 + wait.value * 0.4,
    transform: [{ scale: 0.95 + wait.value * 0.05 }],
  }));
  return (
    <View style={st.fighter}>
      {player ? (
        <Animated.View entering={ZoomIn.springify().damping(12)} style={st.ring}>
          <PlayerAvatar player={player} size={76} />
        </Animated.View>
      ) : (
        <Animated.View style={[st.ring, st.ghost, ghost]}>
          <Text style={{ fontSize: 34, color: '#fff', fontWeight: '900' }}>?</Text>
        </Animated.View>
      )}
      <Text style={st.fName} numberOfLines={1}>
        {player ? player.name : side === 'right' ? 'Rakip bekleniyor' : '—'}
      </Text>
      {label ? <Text style={st.fLabel}>{label}</Text> : null}
    </View>
  );
}

/** Soru öncesi geri sayım: her sayı büyüyerek gelir, telefon titrer. */
export function Countdown({ n }: { n: number }) {
  useEffect(() => {
    if (n > 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, [n]);
  return (
    <View style={st.countWrap}>
      <Animated.View key={n} entering={ZoomIn.springify().damping(9)} style={st.countCircle}>
        <Text style={st.countNum}>{n > 0 ? n : '⚡'}</Text>
      </Animated.View>
      <Text style={st.countHint}>{n > 0 ? 'Hazır ol!' : 'Başla!'}</Text>
    </View>
  );
}

/** Kalan süre halkası. */
export function TimerRing({ left, total, size = 58 }: { left: number; total: number; size?: number }) {
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, total ? left / total : 0));
  const color = left <= 5 ? '#f43f5e' : left <= 10 ? '#f59e0b' : '#22c55e';
  const shake = useSharedValue(0);
  useEffect(() => {
    if (left > 0 && left <= 5) {
      shake.value = withSequence(withTiming(1.15, { duration: 120 }), withSpring(1));
      Haptics.selectionAsync().catch(() => {});
    }
  }, [left, shake]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: shake.value || 1 }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, pop]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255,255,255,0.25)"
          strokeWidth={6}
          fill="rgba(0,0,0,0.18)"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${len} ${len}`}
          strokeDashoffset={len * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={st.timerText}>{left}</Text>
      </View>
    </Animated.View>
  );
}

export type OptionState = 'idle' | 'pending' | 'picked' | 'right' | 'wrong' | 'dim';

/** Renkli, 3B kenarlı şık kutucuğu. */
export function OptionTile({
  index,
  text,
  state,
  disabled,
  onPress,
}: {
  index: number;
  text: string;
  state: OptionState;
  disabled: boolean;
  onPress: () => void;
}) {
  const c = OPTION_COLORS[index % OPTION_COLORS.length]!;
  const press = useSharedValue(0);
  const shake = useSharedValue(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (state === 'wrong')
      shake.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 70 }),
        withTiming(-5, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    if (state === 'right')
      glow.value = withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0.3, { duration: 450 })), 3);
    if (state === 'pending')
      glow.value = withRepeat(withTiming(1, { duration: 500, easing: Easing.inOut(Easing.quad) }), -1, true);
    if (state === 'idle' || state === 'dim' || state === 'picked') glow.value = withTiming(0);
  }, [state, shake, glow]);
  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake.value },
      { translateY: press.value * 4 },
      { scale: 1 + glow.value * (state === 'right' ? 0.03 : 0.015) },
    ],
    borderBottomWidth: 6 - press.value * 4,
  }));
  const dim = state === 'dim' || state === 'wrong';
  return (
    <Animated.View
      entering={FadeInDown.delay(80 * index)
        .springify()
        .damping(14)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${'ABCDE'[index]} şıkkı: ${text}`}
        accessibilityState={{ disabled, selected: state === 'picked' || state === 'pending' }}
        disabled={disabled}
        onPressIn={() => (press.value = withTiming(1, { duration: 70 }))}
        onPressOut={() => (press.value = withSpring(0))}
        onPress={onPress}>
        <Animated.View
          style={[
            st.option,
            { backgroundColor: c.bg, borderBottomColor: c.edge },
            state === 'right' && { backgroundColor: '#16a34a', borderBottomColor: '#14532d' },
            (state === 'picked' || state === 'pending') && st.optionPicked,
            dim && { opacity: 0.45 },
            anim,
          ]}>
          <View style={st.optionIcon}>
            <Ionicons name={c.icon} size={16} color="#fff" />
          </View>
          <Text style={st.optionText}>{text}</Text>
          {state === 'right' ? (
            <Animated.View entering={ZoomIn.springify()}>
              <Ionicons name="checkmark-circle" size={28} color="#fff" />
            </Animated.View>
          ) : state === 'wrong' ? (
            <Ionicons name="close-circle" size={28} color="#fff" />
          ) : state === 'pending' ? (
            <Ionicons name="hourglass-outline" size={22} color="#fff" />
          ) : state === 'picked' ? (
            <Ionicons name="lock-closed" size={22} color="#fff" />
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Açıklama anında büyüyerek gelen sonuç rozeti. */
export function RevealBadge({
  emoji,
  title,
  sub,
  tone,
}: {
  emoji: string;
  title: string;
  sub?: string;
  tone: 'win' | 'lose' | 'info';
}) {
  const bg = tone === 'win' ? '#16a34a' : tone === 'lose' ? '#e11d48' : 'rgba(255,255,255,0.2)';
  return (
    <Animated.View entering={ZoomIn.springify().damping(10)} style={[st.reveal, { backgroundColor: bg }]}>
      <Text style={{ fontSize: 34 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={st.revealTitle}>{title}</Text>
        {sub ? <Text style={st.revealSub}>{sub}</Text> : null}
      </View>
    </Animated.View>
  );
}

const CONFETTI = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#fde047', '#ec4899'];

/** Kazanınca yağan konfeti. */
export function Confetti({ count = 36 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (i * 97) % 100,
        delay: (i * 83) % 900,
        color: CONFETTI[i % CONFETTI.length]!,
        spin: (i % 2 ? 1 : -1) * (360 + ((i * 47) % 360)),
        w: 6 + (i % 3) * 3,
        drift: ((i * 29) % 60) - 30,
      })),
    [count]
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Piece key={i} {...p} />
      ))}
    </View>
  );
}

function Piece({
  x,
  delay,
  color,
  spin,
  w,
  drift,
}: {
  x: number;
  delay: number;
  color: string;
  spin: number;
  w: number;
  drift: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }));
  }, [delay, t]);
  const a = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateY: -40 + t.value * 760 },
      { translateX: drift * t.value },
      { rotate: `${spin * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${x}%`,
          width: w,
          height: w * 1.6,
          borderRadius: 2,
          backgroundColor: color,
        },
        a,
      ]}
    />
  );
}

/** Basamaklı kürsü (ilk 3). */
export function Podium({
  rows,
  myUid,
  players,
}: {
  rows: { uid: string; name: string; score: number; place: number }[];
  myUid: string | null;
  players: RoomPlayerView[];
}) {
  const order = [rows[1], rows[0], rows[2]];
  const heights = [86, 118, 64];
  const medals = ['🥈', '🥇', '🥉'];
  return (
    <View style={st.podium}>
      {order.map((r, i) =>
        r ? (
          <Animated.View key={r.uid} entering={FadeInDown.delay(200 + i * 180).springify()} style={st.podCol}>
            <PlayerAvatar player={players.find((p) => p.uid === r.uid) ?? { avatar: null }} size={i === 1 ? 64 : 50} />
            <Text style={st.podName} numberOfLines={1}>
              {r.uid === myUid ? 'Sen' : r.name}
            </Text>
            <View
              style={[
                st.podStep,
                { height: heights[i] },
                r.uid === myUid && { backgroundColor: 'rgba(253,224,71,0.35)' },
              ]}>
              <Text style={{ fontSize: 26 }}>{medals[i]}</Text>
              <Text style={st.podScore}>{r.score}</Text>
            </View>
          </Animated.View>
        ) : (
          <View key={i} style={st.podCol} />
        )
      )}
    </View>
  );
}

const st = StyleSheet.create({
  vsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  vsBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#111827',
    borderWidth: 3,
    borderColor: '#fde047',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: { color: '#fff', fontWeight: '900', fontSize: 16, marginTop: -4 },
  fighter: { flex: 1, alignItems: 'center', gap: 6 },
  ring: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: { borderStyle: 'dashed', backgroundColor: 'rgba(255,255,255,0.12)' },
  fName: { color: '#fff', fontWeight: '900', fontSize: 15, maxWidth: 130, textAlign: 'center' },
  fLabel: { color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 12 },
  countWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 16 },
  countCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countNum: { color: '#fff', fontSize: 84, fontWeight: '900' },
  countHint: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  timerText: { color: '#fff', fontWeight: '900', fontSize: 20 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 62,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderBottomWidth: 6,
  },
  optionPicked: { borderWidth: 3, borderColor: '#fff' },
  optionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { flex: 1, color: '#fff', fontWeight: '800', fontSize: 16 },
  reveal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20 },
  revealTitle: { color: '#fff', fontWeight: '900', fontSize: 18 },
  revealSub: { color: 'rgba(255,255,255,0.9)', fontWeight: '600', fontSize: 13, marginTop: 2 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, paddingTop: 8 },
  podCol: { flex: 1, alignItems: 'center', gap: 4, maxWidth: 130 },
  podName: { color: '#fff', fontWeight: '800', fontSize: 13 },
  podStep: {
    width: '100%',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    paddingTop: 8,
  },
  podScore: { color: '#fff', fontWeight: '900', fontSize: 18 },
});
