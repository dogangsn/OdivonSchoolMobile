import { GLView } from 'expo-gl';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

import { ScrollLock } from '@/features/sims/kit';

import { Stage, type GLContext, type ScreenLabel } from './stage';

export interface ViewportApi {
  /** Sahne kurulunca çağrılır; dönen fonksiyon her karede çalışır. */
  setup(stage: Stage): (dt: number, t: number) => void;
  /** Dokunulan nesne (varsa). */
  onPick?(stage: Stage, x: number, y: number): void;
}

const dist = (e: GestureResponderEvent) => {
  const [a, b] = e.nativeEvent.touches;
  if (!a || !b) return 0;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
};

/**
 * expo-gl üzerinde three.js sahnesi: tek parmakla döndür, iki parmakla
 * yakınlaştır, dokunarak seç. Etiketler sahnenin üstünde RN metni olarak çizilir.
 */
export function Viewport({
  api,
  style,
  onError,
}: {
  api: ViewportApi;
  style?: ViewStyle;
  onError?: (e: unknown) => void;
}) {
  const stage = useRef<Stage | null>(null);
  const size = useRef({ w: 1, h: 1 });
  const lock = useContext(ScrollLock);
  const [labels, setLabels] = useState<ScreenLabel[]>([]);
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => () => stage.current?.dispose(), []);

  const pan = useMemo(() => {
    let last = { x: 0, y: 0, d: 0, moved: 0, start: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        lock(true);
        last = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, d: dist(e), moved: 0, start: Date.now() };
      },
      onPanResponderMove: (e) => {
        const st = stage.current;
        if (!st) return;
        const touches = e.nativeEvent.touches.length;
        if (touches >= 2) {
          const d = dist(e);
          if (last.d > 0 && d > 0) st.zoomBy(last.d / d);
          last.d = d;
          last.moved += 10;
          return;
        }
        const { pageX, pageY } = e.nativeEvent;
        const dx = (pageX - last.x) / size.current.w;
        const dy = (pageY - last.y) / size.current.h;
        last.moved += Math.abs(pageX - last.x) + Math.abs(pageY - last.y);
        last.x = pageX;
        last.y = pageY;
        last.d = 0;
        st.rotateBy(dx, dy);
      },
      onPanResponderRelease: (e) => {
        lock(false);
        const st = stage.current;
        // Kısa, kıpırdamadan dokunuş = seçim.
        if (st && last.moved < 8 && Date.now() - last.start < 350 && apiRef.current.onPick) {
          const { locationX, locationY } = e.nativeEvent;
          apiRef.current.onPick(st, locationX / size.current.w, locationY / size.current.h);
        }
      },
      onPanResponderTerminate: () => lock(false),
    });
  }, [lock]);

  return (
    <View
      style={[styles.box, style]}
      onLayout={(e) => {
        size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
      }}
      accessible
      accessibilityLabel="3B sahne: tek parmakla döndür, iki parmakla yakınlaştır, nesneye dokunarak bilgi al"
      {...pan.panHandlers}>
      <GLView
        style={StyleSheet.absoluteFill}
        onContextCreate={(gl) => {
          try {
            const st = new Stage(gl as unknown as GLContext);
            st.onLabels = setLabels;
            stage.current = st;
            const update = apiRef.current.setup(st);
            st.start(update);
          } catch (err) {
            onError?.(err);
          }
        }}
      />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {labels.map((l) => (
          <Text
            key={l.key}
            numberOfLines={1}
            style={[
              styles.label,
              {
                left: `${l.x * 100}%`,
                top: `${l.y * 100}%`,
                color: l.color,
                fontSize: Math.max(9, Math.min(15, 11 * l.scale)),
              },
            ]}>
            {l.text}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: '#020617' },
  label: {
    position: 'absolute',
    transform: [{ translateX: '-50%' }, { translateY: '-50%' }],
    backgroundColor: 'rgba(15,23,42,0.55)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: '800',
  },
});
