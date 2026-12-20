import Ionicons from '@expo/vector-icons/Ionicons';
import { ReactNode, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, PanResponder, Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { feel } from '@/features/games/kit';

/** Ekranın ScrollView'u, sürüklerken kaymasın diye (web'de touch-action: none). */
export const ScrollLock = createContext<(locked: boolean) => void>(() => undefined);

/** Görev listesi: öğrenci bir kez ulaştığı görev işaretli kalır (web stickyTasks). */
export function useStickyTasks(defs: { text: string; ok: boolean }[]): { text: string; done: boolean }[] {
  const [seen, setSeen] = useState<Set<number>>(() => new Set());
  const fresh = defs.map((d, i) => d.ok && !seen.has(i));
  const key = fresh.map((f) => (f ? 1 : 0)).join('');
  useEffect(() => {
    if (!key.includes('1')) return;
    feel.good();
    setSeen((s) => {
      const n = new Set(s);
      fresh.forEach((f, i) => f && n.add(i));
      return n;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return defs.map((d, i) => ({ text: d.text, done: d.ok || seen.has(i) }));
}

export function TaskList({ tasks }: { tasks: { text: string; done: boolean }[] }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>Görevler</Text>
      {tasks.map((x) => (
        <View key={x.text} style={[s.task, x.done && { backgroundColor: t.c.successSoft }]}>
          <Ionicons
            name={x.done ? 'checkmark-circle' : 'ellipse-outline'}
            size={18}
            color={x.done ? t.c.success : t.c.textFaint}
          />
          <Text style={s.taskText}>{x.text}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * SVG sahnesi: viewBox koordinatlarında dokunma verir. Dokunmayı üstteki View yakalar, SVG
 * pointerEvents="none" (beyaz tahtadaki gibi), böylece locationX hep sahneye göredir.
 */
export function SimStage({
  vw,
  vh,
  children,
  onTouch,
  onRelease,
  bg,
}: {
  vw: number;
  vh: number;
  children: ReactNode;
  onTouch?: (p: { x: number; y: number }, first: boolean) => void;
  onRelease?: () => void;
  bg?: string;
}) {
  const t = useTheme();
  const lock = useContext(ScrollLock);
  const [w, setW] = useState(0);
  const ref = useRef({ w: 0, onTouch, onRelease, lock });
  ref.current = { w, onTouch, onRelease, lock };
  const toVb = (e: GestureResponderEvent) => {
    const k = vw / (ref.current.w || vw);
    return { x: e.nativeEvent.locationX * k, y: e.nativeEvent.locationY * k };
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !!ref.current.onTouch,
        onMoveShouldSetPanResponder: () => !!ref.current.onTouch,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          ref.current.lock(true);
          ref.current.onTouch?.(toVb(e), true);
        },
        onPanResponderMove: (e) => ref.current.onTouch?.(toVb(e), false),
        onPanResponderRelease: () => {
          ref.current.lock(false);
          ref.current.onRelease?.();
        },
        onPanResponderTerminate: () => {
          ref.current.lock(false);
          ref.current.onRelease?.();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const h = w ? (w * vh) / vw : 0;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ width: '100%', borderRadius: radius.md, overflow: 'hidden', backgroundColor: bg ?? t.c.background }}
      {...pan.panHandlers}>
      {w ? (
        <Svg width={w} height={h} viewBox={`0 0 ${vw} ${vh}`} pointerEvents="none">
          {children}
        </Svg>
      ) : (
        <View style={{ aspectRatio: vw / vh }} />
      )}
    </View>
  );
}

/** Kaydırıcı (web input[type=range]). */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const lock = useContext(ScrollLock);
  const [w, setW] = useState(0);
  const ref = useRef({ w, onChange, lock });
  ref.current = { w, onChange, lock };
  const set = (x: number) => {
    const W = ref.current.w;
    if (!W) return;
    const raw = min + Math.max(0, Math.min(1, (x - 12) / Math.max(1, W - 24))) * (max - min);
    ref.current.onChange(Math.round(raw / step) * step);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          ref.current.lock(true);
          set(e.nativeEvent.locationX);
        },
        onPanResponderMove: (e) => set(e.nativeEvent.locationX),
        onPanResponderRelease: () => ref.current.lock(false),
        onPanResponderTerminate: () => ref.current.lock(false),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max, step]
  );
  const pct = (value - min) / (max - min || 1);
  return (
    <View style={{ gap: 2 }}>
      <Text style={s.label}>{label}</Text>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          onChange(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))
        }
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{ height: 36, justifyContent: 'center' }}
        {...pan.panHandlers}>
        <View
          pointerEvents="none"
          style={{ marginHorizontal: 12, height: 6, borderRadius: 3, backgroundColor: t.c.track }}>
          <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.c.primary }} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 12 + pct * Math.max(0, w - 24) - 12,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: t.c.primary,
            borderWidth: 3,
            borderColor: t.c.surface,
          }}
        />
      </View>
    </View>
  );
}

export function Readout({ children, sub }: { children: ReactNode; sub?: string }) {
  const s = useStyles();
  return (
    <Text style={s.readout}>
      {children}
      {sub ? <Text style={s.readoutSub}> {sub}</Text> : null}
    </Text>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <Text style={s.hint}>{children}</Text>;
}

export const useStyles = makeStyles((t) => ({
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: t.c.background,
  },
  taskText: { flex: 1, fontSize: font.small, color: t.c.text, fontWeight: '600' },
  readout: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  readoutSub: { fontSize: font.body, fontWeight: '700', color: t.c.textMuted },
  hint: { fontSize: font.small, color: t.c.textMuted, lineHeight: 19 },
}));
