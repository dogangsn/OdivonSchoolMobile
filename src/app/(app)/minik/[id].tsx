import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { feel, useTimers } from '@/features/games/kit';
import { useAuth } from '@/lib/auth';
import {
  minikAge,
  minikFinishGame,
  minikFlush,
  minikRemaining,
  minikSpeak,
  minikStopSpeaking,
  minikTick,
  useMinik,
} from '@/lib/minik';
import {
  MinikAge,
  MinikOption,
  MinikRound,
  Pt,
  ShapeId,
  TracePath,
  buildRounds,
  minikActivity,
  starsFor,
  traceDone,
  traceScore,
  tracePathsFor,
} from '@/shared/core/minik';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, PressableScale } from '@/ui';

const TICK_SECONDS = 5;
const TRACE_ROUNDS = 4;

function Shape({ shape, color, size }: { shape: ShapeId; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {shape === 'daire' ? <Circle cx={50} cy={50} r={40} fill={color} /> : null}
      {shape === 'kare' ? <Rect x={14} y={14} width={72} height={72} rx={4} fill={color} /> : null}
      {shape === 'ucgen' ? <Polygon points="50,10 92,86 8,86" fill={color} strokeLinejoin="round" /> : null}
      {shape === 'dikdortgen' ? <Rect x={6} y={28} width={88} height={44} rx={4} fill={color} /> : null}
      {shape === 'yildiz' ? (
        <Polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" fill={color} />
      ) : null}
      {shape === 'kalp' ? (
        <Path d="M50 88 C10 60 4 34 22 20 C36 9 48 18 50 28 C52 18 64 9 78 20 C96 34 90 60 50 88 Z" fill={color} />
      ) : null}
    </Svg>
  );
}

/** /minik/:id: bir Minik etkinliği; 5 tur soru ya da çizgi takibi (web'in 3B'siz hâli). */
export default function MinikPlay() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const timers = useTimers();
  const { id } = useLocalSearchParams<{ id: string }>();
  const act = minikActivity(String(id ?? ''));
  const { profile } = useAuth();
  const { loading } = useMinik(profile);
  const age: MinikAge = minikAge(profile) ?? 5;
  const tracing = act?.id === 'cizgi';

  const [rounds, setRounds] = useState<MinikRound[]>([]);
  const [paths, setPaths] = useState<TracePath[]>([]);
  const [index, setIndex] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [missed, setMissed] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [wrong, setWrong] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [stars, setStars] = useState<1 | 2 | 3>(1);
  const [timeUp, setTimeUp] = useState(false);
  const [stroke, setStroke] = useState<Pt[]>([]);
  const [traceOk, setTraceOk] = useState(false);
  const [box, setBox] = useState(0);

  const round = rounds[index] ?? null;
  const total = tracing ? paths.length : rounds.length;

  const start = () => {
    timers.clearAll();
    setIndex(0);
    setFirstTry(0);
    setFinished(false);
    setFeedback(null);
    setMissed(false);
    setLocked(false);
    setStroke([]);
    setTraceOk(false);
    if (tracing) {
      setPaths(tracePathsFor(age).slice(0, TRACE_ROUNDS));
      minikSpeak('Parmağınla yıldızdan başla, yolu takip ederek bayrağa ulaş.');
    } else if (act) {
      const r = buildRounds(act.id, age);
      setRounds(r);
      if (r[0]) minikSpeak(r[0].speech);
    }
  };

  useEffect(() => {
    if (loading || !act) return;
    if (minikRemaining() <= 0) {
      setTimeUp(true);
      return;
    }
    start();
    return () => {
      minikStopSpeaking();
      void minikFlush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, act?.id]);

  // Oyun süresi sayacı (uygulama öndeyken).
  const finishedRef = useRef(false);
  finishedRef.current = finished || timeUp;
  useEffect(() => {
    if (loading || !act) return;
    const iv = setInterval(() => {
      if (AppState.currentState !== 'active' || finishedRef.current) return;
      minikTick(TICK_SECONDS);
      if (minikRemaining() <= 0) {
        setTimeUp(true);
        minikSpeak('Bugünlük oyun süresi bitti. Çok güzel oynadın!');
        void minikFlush();
      }
    }, TICK_SECONDS * 1000);
    return () => clearInterval(iv);
  }, [loading, act]);

  const sayPrompt = () => {
    if (round) minikSpeak(round.speech);
    else if (tracing) minikSpeak('Yıldızdan başla, yolu takip ederek bayrağa ulaş.');
  };

  const finish = async (ft: number) => {
    const st = starsFor(ft, total);
    setStars(st);
    setFinished(true);
    feel.combo();
    minikSpeak(
      st === 3
        ? 'Muhteşem! Üç yıldız kazandın!'
        : st === 2
          ? 'Çok güzel! İki yıldız kazandın!'
          : 'Bitirdin! Bir yıldız kazandın!'
    );
    await minikFinishGame(act!.id, st);
  };

  const next = (ft: number) => {
    setLocked(false);
    setFeedback(null);
    setMissed(false);
    setStroke([]);
    setTraceOk(false);
    if (index + 1 >= total) {
      void finish(ft);
      return;
    }
    const n = index + 1;
    setIndex(n);
    if (!tracing && rounds[n]) minikSpeak(rounds[n].speech);
  };

  const choose = (i: number) => {
    if (!round || locked) return;
    if (i === round.correct) {
      const ft = firstTry + (missed ? 0 : 1);
      setFirstTry(ft);
      setLocked(true);
      setWrong(null);
      setFeedback({ ok: true, text: round.praise ?? 'Aferin!' });
      feel.good();
      minikSpeak(round.praise ?? 'Aferin!');
      timers.later(() => next(ft), 1500);
    } else {
      setMissed(true);
      setWrong(i);
      setFeedback({ ok: false, text: 'Bir daha dene!' });
      feel.bad();
      minikSpeak('Bir daha dene!');
      timers.later(() => setWrong(null), 700);
    }
  };

  // ------------------------------------------------ çizgi takibi
  const traceRef = useRef({ box, stroke: [] as Pt[], locked, done: (_: Pt[]) => {} });
  const traceUp = (pts: Pt[]) => {
    const path = paths[index];
    if (!path || !pts.length) return;
    const score = traceScore(path.points, pts);
    if (traceDone(score)) {
      const ft = firstTry + (missed ? 0 : 1);
      setFirstTry(ft);
      setLocked(true);
      setTraceOk(true);
      setFeedback({ ok: true, text: 'Yolu buldun!' });
      feel.good();
      minikSpeak('Harika! Yolu takip ettin.');
      timers.later(() => next(ft), 1400);
    } else {
      setMissed(true);
      const text = score.coverage < 0.85 ? 'Yolun sonuna kadar git!' : 'Yolun içinde kalmaya çalış!';
      setFeedback({ ok: false, text });
      feel.bad();
      minikSpeak(text);
      timers.later(() => {
        setStroke([]);
        setFeedback(null);
      }, 1200);
    }
  };
  traceRef.current.box = box;
  traceRef.current.locked = locked;
  traceRef.current.done = traceUp;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !traceRef.current.locked,
        onMoveShouldSetPanResponder: () => !traceRef.current.locked,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const k = 100 / (traceRef.current.box || 100);
          traceRef.current.stroke = [{ x: e.nativeEvent.locationX * k, y: e.nativeEvent.locationY * k }];
          setStroke(traceRef.current.stroke);
        },
        onPanResponderMove: (e) => {
          const k = 100 / (traceRef.current.box || 100);
          traceRef.current.stroke = [
            ...traceRef.current.stroke,
            { x: e.nativeEvent.locationX * k, y: e.nativeEvent.locationY * k },
          ];
          setStroke(traceRef.current.stroke);
        },
        onPanResponderRelease: () => traceRef.current.done(traceRef.current.stroke),
        onPanResponderTerminate: () => traceRef.current.done(traceRef.current.stroke),
      }),
    []
  );

  const color = act?.color ?? t.c.primary;
  const pct = finished ? 100 : total ? (index / total) * 100 : 0;

  const option = (o: MinikOption, i: number) => {
    const n = round!.options.length;
    const right = locked && i === round!.correct;
    return (
      <View key={i} style={{ width: n === 2 ? '48%' : n === 4 ? '48%' : '31%' }}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={
            o.kind === 'number' ? String(o.value) : o.kind === 'emoji' ? (o.label ?? o.value) : `seçenek ${i + 1}`
          }
          onPress={() => choose(i)}
          style={[
            s.opt,
            right && { borderColor: t.c.success, backgroundColor: t.c.successSoft },
            wrong === i && { borderColor: t.c.danger, backgroundColor: t.c.dangerSoft },
          ]}>
          {o.kind === 'number' ? (
            <>
              <Text style={[s.num, { color }]}>{o.value}</Text>
              <View style={s.dots}>
                {Array.from({ length: o.value }, (_, k) => (
                  <View key={k} style={[s.dot, { backgroundColor: color }]} />
                ))}
              </View>
            </>
          ) : o.kind === 'emoji' ? (
            <>
              <Text style={{ fontSize: 48 }}>{o.value}</Text>
              {o.label && locked ? <Text style={s.small}>{o.label}</Text> : null}
            </>
          ) : o.kind === 'shape' ? (
            <Shape shape={o.shape} color={o.color} size={72} />
          ) : (
            <View style={s.group}>
              {o.items.map((e, k) => (
                <Text key={k} style={{ fontSize: 24 }}>
                  {e}
                </Text>
              ))}
            </View>
          )}
        </PressableScale>
      </View>
    );
  };

  const tracePath = paths[index];
  const X = (p: Pt) => (p.x / 100) * box;
  const Y = (v: number) => (v / 100) * box;
  const unit = box / 100;

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <Stack.Screen options={{ title: act ? `${act.emoji} ${act.title}` : 'Minik' }} />
      <View style={s.top}>
        <View style={s.bar}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: 8 }} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Soruyu tekrar dinle" onPress={sayPrompt} hitSlop={8}>
          <Ionicons name="volume-high" size={28} color={color} />
        </Pressable>
      </View>
      <ScrollView
        scrollEnabled={!tracing}
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: insets.bottom + space.xxl }}>
        {!act ? (
          <View style={s.center}>
            <Text style={s.h2}>Bu oyun bulunamadı.</Text>
            <Button label="Oyunlara dön" onPress={() => router.back()} />
          </View>
        ) : timeUp ? (
          <View style={s.center}>
            <Text style={{ fontSize: 72 }}>🌙</Text>
            <Text style={s.h2}>Bugünlük bu kadar!</Text>
            <Text style={s.small}>Çok güzel oynadın. Yarın yine bekleriz!</Text>
            <Button label="Tamam" onPress={() => router.back()} />
          </View>
        ) : finished ? (
          <View style={s.center}>
            <Text style={{ fontSize: 56, letterSpacing: 6 }}>
              {[1, 2, 3].map((i) => (
                <Text key={i} style={{ color: stars >= i ? '#facc15' : t.c.track }}>
                  ★
                </Text>
              ))}
            </Text>
            <Text style={s.h2}>{stars === 3 ? 'Muhteşem!' : stars === 2 ? 'Çok güzel!' : 'Bitirdin!'}</Text>
            <View style={{ alignSelf: 'stretch', gap: space.sm }}>
              <Button label="Tekrar oyna" icon="refresh" onPress={start} />
              <Button label="Başka oyun" icon="balloon" variant="ghost" onPress={() => router.back()} />
            </View>
            <View style={s.tip}>
              <Text style={{ color: t.c.text }}>
                <Text style={{ fontWeight: '800' }}>👪 Evde birlikte yapın:</Text> {act.home}
              </Text>
            </View>
          </View>
        ) : tracing ? (
          <View style={{ gap: space.md }}>
            <Text style={s.prompt}>Yıldızdan başla, bayrağa kadar yolu izle!</Text>
            <View
              onLayout={(e) => setBox(e.nativeEvent.layout.width)}
              style={[s.trace, { height: box || undefined }]}
              accessibilityLabel={tracePath ? `${tracePath.name}: yıldızdan bayrağa kadar yolu izle` : undefined}
              {...pan.panHandlers}>
              {box && tracePath ? (
                <Svg width={box} height={box} pointerEvents="none">
                  <Polyline
                    points={tracePath.points.map((p) => `${X(p)},${Y(p.y)}`).join(' ')}
                    fill="none"
                    stroke={traceOk ? '#bbf7d0' : '#e0e7ff'}
                    strokeWidth={14 * unit}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Polyline
                    points={tracePath.points.map((p) => `${X(p)},${Y(p.y)}`).join(' ')}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={1.2 * unit}
                    strokeDasharray={`${3 * unit} ${3 * unit}`}
                  />
                  <SvgText
                    x={X(tracePath.points[0])}
                    y={Y(tracePath.points[0].y) + 4 * unit}
                    fontSize={10 * unit}
                    textAnchor="middle">
                    ⭐
                  </SvgText>
                  <SvgText
                    x={X(tracePath.points[tracePath.points.length - 1]) + (tracePath.id === 'daire' ? 9 * unit : 0)}
                    y={Y(tracePath.points[tracePath.points.length - 1].y) + 4 * unit}
                    fontSize={10 * unit}
                    textAnchor="middle">
                    🏁
                  </SvgText>
                  {stroke.length > 1 ? (
                    <Polyline
                      points={stroke.map((p) => `${X(p)},${Y(p.y)}`).join(' ')}
                      fill="none"
                      stroke={traceOk ? '#16a34a' : '#f97316'}
                      strokeWidth={3.5 * unit}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : null}
                </Svg>
              ) : (
                <View style={{ aspectRatio: 1 }} />
              )}
            </View>
          </View>
        ) : round ? (
          <View style={{ gap: space.lg }}>
            <Text style={s.prompt}>{round.prompt}</Text>
            {round.visual ? (
              <View style={s.visual}>
                {round.visual.items.map((e, k) => (
                  <Text key={k} style={{ fontSize: 40 }}>
                    {e}
                  </Text>
                ))}
                {round.visual.kind === 'pattern' ? <Text style={[s.qmark, { color }]}>?</Text> : null}
              </View>
            ) : null}
            <View style={s.options}>{round.options.map(option)}</View>
          </View>
        ) : null}
      </ScrollView>
      {feedback ? (
        <View
          style={[s.fb, { bottom: insets.bottom + space.lg, backgroundColor: feedback.ok ? t.c.success : t.c.warning }]}
          accessibilityLiveRegion="polite">
          <Text style={s.fbText}>
            {feedback.ok ? '🎉' : '🤔'} {feedback.text}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md },
  bar: { flex: 1, height: 14, borderRadius: 8, backgroundColor: t.c.track, overflow: 'hidden' },
  center: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
  h2: { fontSize: font.title, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  small: { fontSize: font.small, color: t.c.textMuted, textAlign: 'center' },
  prompt: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  visual: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: 24,
    backgroundColor: t.c.surface,
  },
  qmark: { fontSize: 40, fontWeight: '900' },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md },
  opt: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: space.sm,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  num: { fontSize: 48, fontWeight: '900' },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, maxWidth: 90 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  group: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2 },
  trace: { width: '100%', borderRadius: 24, backgroundColor: '#fff', overflow: 'hidden' },
  tip: { padding: space.md, borderRadius: radius.lg, backgroundColor: t.c.surface, alignSelf: 'stretch' },
  fb: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    padding: space.md,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  fbText: { color: '#fff', fontSize: font.h2, fontWeight: '900' },
}));
