/**
 * Çiz ve Bil tahtası (web games/draw-guess-board.ts). Çizgiler web ile aynı
 * biçimde gider: noktalar 0..1 arası, kalınlık 560 piksellik web tuvaline göre.
 * Böylece web ve uygulama birbirinin çizimini aynen görür.
 */
import { useRef, useState } from 'react';
import { ScrollView, Text, View, type GestureResponderEvent } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { splitStroke } from '@/lib/teneffus';
import type { DrawGuessView } from '@/shared/models/teneffus/games';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { Chip, Hint, nameOf, SendRow, tapLight, useBoardWidth, type BoardProps } from './kit';

const COLORS = ['#0f172a', '#ef4444', '#2563eb', '#16a34a', '#eab308', '#9333ea', '#f97316', '#ffffff'];
const WIDTHS = [3, 6, 12];
/** Web tuvalinin boyu (kalınlık bu genişliğe göre). */
const WEB_W = 560;
const RATIO = 360 / 560;
/** Bu mesafeden (0..1 ölçeğinde) yakın noktalar atlanır. */
const MIN_STEP = 0.006;

function pathOf(points: [number, number][], w: number, h: number): string {
  if (!points.length) return '';
  const [x0, y0] = points[0];
  let d = `M${(x0 * w).toFixed(1)} ${(y0 * h).toFixed(1)}`;
  if (points.length === 1) return `${d} L${(x0 * w + 0.5).toFixed(1)} ${(y0 * h + 0.5).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) d += ` L${(points[i][0] * w).toFixed(1)} ${(points[i][1] * h).toFixed(1)}`;
  return d;
}

export function DrawGuessBoard({ view: v, myUid, players, isBoard, act }: BoardProps<DrawGuessView>) {
  const t = useTheme();
  const s = useStyles();
  const w = useBoardWidth(560);
  const h = Math.round(w * RATIO);
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(WIDTHS[1]);
  const [live, setLive] = useState<[number, number][] | null>(null);
  const points = useRef<[number, number][]>([]);
  const isDrawer = v.drawerUid === myUid;
  const canDraw = isDrawer && v.phase === 'drawing';
  const guessed = v.guessedUids.includes(myUid ?? '');
  const scale = w / WEB_W;

  const rel = (e: GestureResponderEvent): [number, number] => [
    Math.max(0, Math.min(1, e.nativeEvent.locationX / w)),
    Math.max(0, Math.min(1, e.nativeEvent.locationY / h)),
  ];
  const onStart = (e: GestureResponderEvent) => {
    points.current = [rel(e)];
    setLive([...points.current]);
  };
  const onMove = (e: GestureResponderEvent) => {
    const p = rel(e);
    const last = points.current[points.current.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < MIN_STEP) return;
    points.current.push(p);
    setLive([...points.current]);
  };
  const onEnd = () => {
    const pts = points.current;
    points.current = [];
    setLive(null);
    if (!pts.length) return;
    for (const part of splitStroke({ color, width, points: pts })) act({ kind: 'stroke', stroke: part });
  };

  return (
    <View style={s.wrap}>
      <View style={s.top}>
        <Chip label={`🎨 Tur ${v.round}/${v.maxRounds}`} />
        <Text style={s.drawer} numberOfLines={1}>
          Çizer: {nameOf(players, v.drawerUid, myUid)}
        </Text>
      </View>
      <Text style={s.word}>{v.word ? `Kelime: ${v.word}` : v.wordHint}</Text>

      {v.phase === 'picking' && v.wordChoices ? (
        <View style={s.panel}>
          <Text style={s.title}>Çizeceğin kelimeyi seç:</Text>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 10,
              justifyContent: 'center',
            }}>
            {v.wordChoices.map((word, i) => (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={word}
                onPress={() => {
                  tapLight();
                  act({ kind: 'pick_word', index: i });
                }}
                style={s.pick}>
                <Text style={s.pickText}>{word}</Text>
              </PressableScale>
            ))}
          </View>
        </View>
      ) : v.phase === 'picking' ? (
        <Hint strong>{nameOf(players, v.drawerUid, myUid)} kelimesini seçiyor…</Hint>
      ) : (
        <>
          <View
            style={[s.canvas, { width: w, height: h }]}
            onStartShouldSetResponder={() => canDraw}
            onMoveShouldSetResponder={() => canDraw}
            onResponderTerminationRequest={() => false}
            onResponderGrant={onStart}
            onResponderMove={onMove}
            onResponderRelease={onEnd}
            onResponderTerminate={onEnd}>
            <Svg width={w} height={h} pointerEvents="none">
              <Rect x={0} y={0} width={w} height={h} fill="#ffffff" />
              {v.strokes.map((st, i) => (
                <Path
                  key={i}
                  d={pathOf(st.points, w, h)}
                  stroke={st.color}
                  strokeWidth={Math.max(1, st.width * scale)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ))}
              {live ? (
                <Path
                  d={pathOf(live, w, h)}
                  stroke={color}
                  strokeWidth={Math.max(1, width * scale)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ) : null}
            </Svg>
          </View>

          {canDraw ? (
            <View style={s.tools}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {COLORS.map((c) => (
                  <PressableScale
                    key={c}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: color === c }}
                    accessibilityLabel={c === '#ffffff' ? 'Silgi' : `Renk ${c}`}
                    onPress={() => setColor(c)}
                    style={[
                      s.swatch,
                      { backgroundColor: c },
                      color === c && {
                        borderColor: t.c.primary,
                        transform: [{ scale: 1.15 }],
                      },
                    ]}>
                    {c === '#ffffff' ? <Text style={{ fontSize: 12 }}>🧽</Text> : null}
                  </PressableScale>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {WIDTHS.map((x) => (
                  <PressableScale
                    key={x}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: width === x }}
                    accessibilityLabel={`Kalınlık ${x}`}
                    onPress={() => setWidth(x)}
                    style={[s.widthBtn, width === x && { borderColor: t.c.primary }]}>
                    <View
                      style={{
                        width: x + 2,
                        height: x + 2,
                        borderRadius: 99,
                        backgroundColor: t.c.text,
                      }}
                    />
                  </PressableScale>
                ))}
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Tuvali temizle"
                  onPress={() => act({ kind: 'clear_canvas' })}
                  style={s.clear}>
                  <Text style={s.clearText}>🗑️ Temizle</Text>
                </PressableScale>
              </View>
            </View>
          ) : null}

          <View style={s.panel}>
            <Text style={s.title}>💭 Tahminler</Text>
            <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled>
              {v.messages.length ? (
                v.messages.map((m) => (
                  <Animated.Text key={m.id} entering={ZoomIn} style={[s.msg, m.correct && { color: t.c.success }]}>
                    <Text style={{ fontWeight: '900' }}>{m.uid === myUid ? 'Sen' : m.name}:</Text> {m.text}
                  </Animated.Text>
                ))
              ) : (
                <Hint>İlk doğru bilen +30 puan alır!</Hint>
              )}
            </ScrollView>
            {!isDrawer && !isBoard && v.phase === 'drawing' && !guessed ? (
              <SendRow placeholder="Tahminini yaz…" maxLength={32} onSend={(text) => act({ kind: 'guess', text })} />
            ) : guessed && v.phase === 'drawing' ? (
              <Hint strong>✅ Bildin! Diğerlerini bekle.</Hint>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 12 },
  top: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  drawer: {
    color: t.c.text,
    fontWeight: '800',
    fontSize: font.small,
    flexShrink: 1,
  },
  word: {
    color: t.c.primary,
    fontWeight: '900',
    fontSize: font.h2,
    letterSpacing: 2,
    textAlign: 'center',
  },
  canvas: {
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: t.c.border,
  },
  tools: { alignSelf: 'stretch', gap: 10 },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widthBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clear: {
    marginLeft: 'auto',
    backgroundColor: t.c.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  clearText: { color: t.c.danger, fontWeight: '800', fontSize: font.small },
  panel: {
    alignSelf: 'stretch',
    gap: 8,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
  },
  title: { color: t.c.text, fontWeight: '900', fontSize: font.body },
  pick: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  pickText: { color: '#fff', fontWeight: '900', fontSize: font.h3 },
  msg: { color: t.c.text, fontSize: font.body, paddingVertical: 2 },
}));
