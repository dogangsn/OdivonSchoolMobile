import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { elevation, font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { CONTENT_MAX } from './layout';

type IonName = ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** Basınca hafifçe küçülen, bırakınca yaylanarak geri gelen dokunma alanı. */
export function PressableScale({
  children,
  style,
  onPress,
  disabled,
  haptic = true,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
}) {
  const scale = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={() => (scale.value = withSpring(0.97, { damping: 20, stiffness: 400 }))}
      onPressOut={() => (scale.value = withSpring(1, { damping: 14, stiffness: 260 }))}
      onPress={(e) => {
        if (haptic) tap();
        onPress?.(e);
      }}>
      <Animated.View style={[style, a]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Sırayla aşağıdan süzülerek gelen içerik (index ile kademeli). */
export function Appear({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 10) * 60)
        .duration(420)
        .easing(Easing.out(Easing.cubic))}
      style={style}>
      {children}
    </Animated.View>
  );
}

export function Card({
  children,
  style,
  index,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  index?: number;
}) {
  const s = useStyles();
  return (
    <Appear index={index}>
      <View style={[s.card, style]}>{children}</View>
    </Appear>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <Text style={s.title}>{children}</Text>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{children}</Text>
      {action}
    </View>
  );
}

export function Muted({ children, numberOfLines }: { children: ReactNode; numberOfLines?: number }) {
  const s = useStyles();
  return (
    <Text style={s.muted} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  busy,
  variant = 'primary',
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  icon?: IonName;
}) {
  const t = useTheme();
  const s = useStyles();
  const off = disabled || busy;
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? t.c.danger : t.c.primary;
  const inner = (
    <View style={s.buttonInner}>
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={[s.buttonLabel, { color: fg }]}>{label}</Text>
        </>
      )}
    </View>
  );
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      onPress={onPress}
      disabled={off}
      style={[
        s.button,
        variant !== 'primary' && { backgroundColor: variant === 'danger' ? t.c.dangerSoft : t.c.primarySoft },
        off && { opacity: 0.55 },
      ]}>
      {variant === 'primary' ? (
        <LinearGradient
          colors={[t.c.hero[0], t.c.hero[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.gradientFill}>
          {inner}
        </LinearGradient>
      ) : (
        inner
      )}
    </PressableScale>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  const s = useStyles();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor={t.c.textFaint}
        style={[s.input, focus && { borderColor: t.c.primary }]}
        onFocus={(e) => {
          setFocus(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          props.onBlur?.(e);
        }}
        {...props}
      />
    </View>
  );
}

/** Açılışta soldan dolarak gelen ilerleme çubuğu. */
export function ProgressBar({ pct, color, height = 10 }: { pct: number; color?: string; height?: number }) {
  const t = useTheme();
  const w = Math.max(0, Math.min(100, pct));
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(w, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [w, v]);
  const a = useAnimatedStyle(() => ({ width: `${v.value}%` }));
  return (
    <View
      style={{ height, borderRadius: radius.pill, backgroundColor: t.c.track, overflow: 'hidden' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: w }}>
      <Animated.View
        style={[{ height: '100%', borderRadius: radius.pill, backgroundColor: color ?? t.c.primary }, a]}
      />
    </View>
  );
}

/** Renkli ikon kutusu. */
export function IconBadge({ name, fg, bg, size = 40 }: { name: IonName; fg: string; bg: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name={name} size={size * 0.5} color={fg} />
    </View>
  );
}

/** Küçük sayı kutucuğu (seri, seviye, öğrenci sayısı...). */
export function StatTile({
  value,
  label,
  icon,
  fg,
  bg,
  index,
  children,
}: {
  value: string | number;
  label: string;
  icon: IonName;
  fg: string;
  bg: string;
  index?: number;
  children?: ReactNode;
}) {
  const s = useStyles();
  return (
    <Appear index={index} style={{ flex: 1 }}>
      <View style={s.stat}>
        <IconBadge name={icon} fg={fg} bg={bg} size={34} />
        <Text style={[s.statValue, { color: fg }]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={s.statLabel} numberOfLines={2}>
          {label}
        </Text>
        {children}
      </View>
    </Appear>
  );
}

/** Ekranın üstündeki geçişli karşılama alanı. */
export function Hero({
  title,
  subtitle,
  children,
  right,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  right?: ReactNode;
}) {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={t.c.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[s.hero, { paddingTop: insets.top + space.lg }]}>
      <View style={s.heroBlobA} />
      <View style={s.heroBlobB} />
      <Animated.View
        entering={FadeInDown.duration(500)}
        style={{ gap: space.xs, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.heroTitle}>{title}</Text>
            {subtitle ? <Text style={s.heroSub}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
        {children}
      </Animated.View>
    </LinearGradient>
  );
}

export function Pill({ label, fg, bg }: { label: string; fg: string; bg: string }) {
  return (
    <Text
      style={{
        fontSize: font.tiny,
        fontWeight: '800',
        color: fg,
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 3,
        overflow: 'hidden',
      }}>
      {label}
    </Text>
  );
}

/** Seçeneklerden biri seçilen düğme grubu (tema seçimi vb.). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; icon?: IonName }[];
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.segment} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            style={[s.segmentItem, on && { backgroundColor: t.c.surfaceRaised, ...elevation(t) }]}>
            {o.icon ? <Ionicons name={o.icon} size={16} color={on ? t.c.primary : t.c.textMuted} /> : null}
            <Text style={[s.segmentLabel, { color: on ? t.c.text : t.c.textMuted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Yuvarlak ya da köşeli harf/sayı rozeti (sınıf, çocuk). */
export function Avatar({
  text,
  fg,
  bg,
  round = false,
  size = 46,
}: {
  text: string;
  fg: string;
  bg: string;
  round?: boolean;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: round ? size / 2 : size * 0.32,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ color: fg, fontWeight: '900', fontSize: size * 0.4 }}>{text}</Text>
    </View>
  );
}

/** Dokunulabilir kart satırı: solda rozet, ortada başlık, sağda ok. */
export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  index,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  index?: number;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <Appear index={index}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        onPress={onPress}
        style={s.row}>
        {leading}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.rowTitle} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={s.muted} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {trailing ?? (
          <View style={s.chevron}>
            <Ionicons name="chevron-forward" size={16} color={t.c.textMuted} />
          </View>
        )}
      </PressableScale>
    </Appear>
  );
}

/** Hero altında, üste hafifçe binen içerik alanı. */
export function Overlap({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        marginTop: -space.xxl,
        paddingHorizontal: space.lg,
        gap: space.md,
        width: '100%',
        maxWidth: CONTENT_MAX + 2 * space.lg,
        alignSelf: 'center',
      }}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.lg,
    gap: space.sm,
    ...elevation(t),
  },
  title: { fontSize: font.title, fontWeight: '800', color: t.c.text, letterSpacing: -0.4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm },
  sectionTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text, letterSpacing: -0.2 },
  muted: { fontSize: font.small, color: t.c.textMuted, lineHeight: 19 },
  label: { fontSize: font.small, fontWeight: '700', color: t.c.text },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.mode === 'dark' ? t.c.surfaceRaised : '#f8f9fc',
  },
  button: { minHeight: 52, borderRadius: radius.md, overflow: 'hidden', justifyContent: 'center' },
  gradientFill: { flex: 1, justifyContent: 'center', minHeight: 52 },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  buttonLabel: { fontSize: font.body, fontWeight: '800' },
  stat: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.md,
    gap: 6,
    minHeight: 120,
    flexGrow: 1,
    ...elevation(t),
  },
  statValue: { fontSize: font.title, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  hero: { paddingHorizontal: space.xl, paddingBottom: space.xxl + space.lg, overflow: 'hidden' },
  heroBlobA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -80,
    right: -60,
  },
  heroBlobB: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: -50,
    left: -30,
  },
  heroTitle: { color: '#fff', fontSize: font.title, fontWeight: '900', letterSpacing: -0.5 },
  heroSub: { color: 'rgba(255,255,255,0.82)', fontSize: font.small, fontWeight: '600' },
  segment: { flexDirection: 'row', backgroundColor: t.c.track, borderRadius: radius.md, padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  segmentLabel: { fontSize: font.small, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.md,
    paddingRight: space.lg,
    ...elevation(t),
  },
  rowTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
