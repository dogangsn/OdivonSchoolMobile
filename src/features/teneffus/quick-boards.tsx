/**
 * Hız ve bilgi tahtaları (web features/teneffus/games/*-board.ts karşılıkları):
 * Türkiye Haritası, Doğru mu Uydurma mı?, Reaksiyon Düellosu, Renk Tuzağı (Stroop), Hedef Sayı.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, {
  BounceIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import type {
  ReactionView,
  StroopView,
  TargetNumView,
  TriviaTfView,
  TurkeyMapView,
} from '@/shared/models/teneffus/games';
import type { TeneffusPlayerView } from '@/shared/models/teneffus/protocol';
import { font, radius } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { PopNumber } from './fx';
import { Chip, GameButton, Hint, nameOf, PlayerPill, Row, tapLight, useBoardWidth, type BoardProps } from './kit';

function ScoreRow({
  players,
  myUid,
  scores,
}: {
  players: TeneffusPlayerView[];
  myUid: string | null;
  scores: Record<string, number>;
}) {
  const list = players.filter((p) => !p.left).sort((a, b) => (scores[b.uid] ?? 0) - (scores[a.uid] ?? 0));
  if (!list.length) return null;
  return (
    <Row>
      {list.map((p) => (
        <PlayerPill
          key={p.uid}
          label={nameOf(players, p.uid, myUid)}
          score={scores[p.uid] ?? 0}
          active={p.uid === myUid}
        />
      ))}
    </Row>
  );
}

// ---------------------------------------------------------------- Türkiye Haritası

const TR_PATH =
  'M 55,105 L 145,85 L 210,100 L 320,82 L 460,72 L 600,82 L 760,92 L 895,112 L 945,165 L 930,275 L 870,320 L 760,335 L 650,355 L 550,355 L 480,380 L 360,365 L 260,360 L 155,345 L 95,295 L 75,215 L 48,155 Z';
const REGIONS: [string, number, number, number][] = [
  ['MARMARA', 150, 135, 18],
  ['EGE', 115, 255, 18],
  ['İÇ ANADOLU', 380, 220, 18],
  ['KARADENİZ', 560, 125, 18],
  ['AKDENİZ', 300, 340, 18],
  ['DOĞU ANADOLU', 760, 205, 18],
  ['G.DOĞU', 680, 315, 16],
];

export function TurkeyMapBoard({ view: v, myUid, players, isBoard, act }: BoardProps<TurkeyMapView>) {
  const s = useStyles();
  const width = useBoardWidth(720);
  const height = width * 0.45;
  const guessing = v.phase === 'guessing';
  const onPress = (e: { nativeEvent: { locationX: number; locationY: number } }) => {
    if (isBoard || !guessing) return;
    const x = Math.max(0, Math.min(1, e.nativeEvent.locationX / width));
    const y = Math.max(0, Math.min(1, e.nativeEvent.locationY / height));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    act({ kind: 'pin', x, y });
  };
  return (
    <View style={s.wrap}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Chip label={`🗺️ Tur ${v.round} / ${v.maxRounds}`} />
        <Animated.Text key={v.cityName} entering={BounceIn} style={s.tmCity}>
          📍 {v.cityName}
        </Animated.Text>
        {v.hint ? <Hint>{v.hint}</Hint> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Haritaya işaret koy"
        onPress={onPress}
        style={[s.tmMap, { width, height }]}>
        <Svg width={width} height={height} viewBox="0 0 1000 450" pointerEvents="none">
          <Defs>
            <SvgGradient id="sea" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#0284c7" />
              <Stop offset="1" stopColor="#0c4a6e" />
            </SvgGradient>
            <SvgGradient id="land" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#fef3c7" />
              <Stop offset="1" stopColor="#fde68a" />
            </SvgGradient>
          </Defs>
          <Rect x={0} y={0} width={1000} height={450} fill="url(#sea)" />
          <Path d={TR_PATH} fill="url(#land)" stroke="#b45309" strokeWidth={4} />
          {REGIONS.map(([label, x, y, size]) => (
            <SvgText key={label} x={x} y={y} fill="#78350f" opacity={0.32} fontSize={size} fontWeight="800">
              {label}
            </SvgText>
          ))}
          {v.target
            ? v.pins.map((p) => (
                <Line
                  key={`l${p.uid}`}
                  x1={p.x * 1000}
                  y1={p.y * 450}
                  x2={v.target!.x * 1000}
                  y2={v.target!.y * 450}
                  stroke="#0f172a"
                  strokeDasharray="6,5"
                  strokeWidth={2.5}
                />
              ))
            : null}
          {v.target
            ? v.pins.map((p) => (
                <Circle
                  key={`p${p.uid}`}
                  cx={p.x * 1000}
                  cy={p.y * 450}
                  r={9}
                  fill={p.uid === myUid ? '#2563eb' : '#4f46e5'}
                  stroke="#fff"
                  strokeWidth={2.5}
                />
              ))
            : null}
          {!v.target && v.myPin ? (
            <Circle cx={v.myPin.x * 1000} cy={v.myPin.y * 450} r={12} fill="#2563eb" stroke="#fff" strokeWidth={3} />
          ) : null}
          {v.target ? (
            <Circle cx={v.target.x * 1000} cy={v.target.y * 450} r={14} fill="#dc2626" stroke="#fff" strokeWidth={3} />
          ) : null}
        </Svg>
        {!v.target && v.myPin ? <Ping x={v.myPin.x * width} y={v.myPin.y * height} color="#38bdf8" /> : null}
        {v.target ? <Ping x={v.target.x * width} y={v.target.y * height} color="#ef4444" /> : null}
      </Pressable>
      {guessing ? (
        <Hint strong>
          {isBoard
            ? `🎯 Öğrenciler işaretliyor... (${v.submittedCount} kişi)`
            : v.myPin
              ? `✅ İşaretlendi! İstersen değiştirebilirsin. (${v.submittedCount} kişi)`
              : `🎯 Şehrin yerine dokun! (${v.submittedCount} kişi)`}
        </Hint>
      ) : (
        <View style={s.list}>
          {[...v.pins]
            .sort((a, b) => a.km - b.km)
            .map((p, i) => (
              <Animated.View key={p.uid} entering={FadeInDown.delay(i * 80)} style={s.listRow}>
                <Text style={s.listName} numberOfLines={1}>
                  📍 {p.uid === myUid ? 'Sen' : p.name}
                </Text>
                <Text style={s.listSub}>{p.km} km</Text>
                <Text style={s.listPts}>+{p.points}</Text>
              </Animated.View>
            ))}
        </View>
      )}
      <ScoreRow players={players} myUid={myUid} scores={v.scores} />
    </View>
  );
}

/** Haritada yayılan halka. */
function Ping({ x, y, color }: { x: number; y: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1100 }), -1);
  }, [p]);
  const st = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ scale: 0.5 + p.value * 1.6 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: x - 16, top: y - 16, width: 32, height: 32, borderRadius: 16 },
        { borderWidth: 3, borderColor: color },
        st,
      ]}
    />
  );
}

// ---------------------------------------------------------------- Doğru mu Uydurma mı?

export function TriviaTfBoard({ view: v, myUid, players, isBoard, act }: BoardProps<TriviaTfView>) {
  const s = useStyles();
  const pick = (value: boolean) => {
    tapLight();
    act({ kind: 'answer', value });
  };
  const chosen = v.myChoice !== null;
  return (
    <View style={s.wrap}>
      <Chip label={`💡 Soru ${v.round} / ${v.maxRounds}`} />
      <Animated.View key={v.statement} entering={ZoomIn.springify()} style={s.qCard}>
        <Text style={s.qText}>{v.statement}</Text>
      </Animated.View>
      {v.phase === 'question' && !isBoard ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            {[true, false].map((val) => {
              const sel = v.myChoice === val;
              const c = val ? '#16a34a' : '#dc2626';
              return (
                <View key={String(val)} style={{ flex: 1 }}>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={val ? 'Doğru' : 'Uydurma'}
                    disabled={chosen}
                    onPress={() => pick(val)}
                    style={[
                      s.tfBtn,
                      { backgroundColor: c, borderBottomColor: val ? '#14532d' : '#7f1d1d' },
                      chosen && !sel && { opacity: 0.35 },
                    ]}>
                    <Text style={{ fontSize: 34 }}>{val ? '✅' : '❌'}</Text>
                    <Text style={s.tfBtnText}>{val ? 'DOĞRU' : 'UYDURMA'}</Text>
                  </PressableScale>
                </View>
              );
            })}
          </View>
          <Hint>
            {chosen
              ? `Seçimin alındı, diğerleri bekleniyor... (${v.answeredCount})`
              : 'Hızlı doğru bilen ekstra puan alır!'}
          </Hint>
        </>
      ) : null}
      {v.phase === 'question' && isBoard ? <Hint strong>{`✋ ${v.answeredCount} kişi cevapladı`}</Hint> : null}
      {v.phase !== 'question' && v.correct !== null ? (
        <Animated.View entering={BounceIn} style={[s.factBox, { borderColor: v.correct ? '#16a34a' : '#dc2626' }]}>
          <Text style={[s.factTitle, { color: v.correct ? '#16a34a' : '#dc2626' }]}>
            Cevap: {v.correct ? '✅ DOĞRU!' : '❌ UYDURMA!'}
          </Text>
          {v.myChoice !== null ? (
            <Text style={s.factMine}>{v.myChoice === v.correct ? '🎉 Bildin!' : '😅 Bu sefer olmadı'}</Text>
          ) : null}
          {v.fact ? <Text style={s.factText}>{v.fact}</Text> : null}
        </Animated.View>
      ) : null}
      <ScoreRow players={players} myUid={myUid} scores={v.scores} />
    </View>
  );
}

// ---------------------------------------------------------------- Reaksiyon

export function ReactionBoard({ view: v, myUid, players, act }: BoardProps<ReactionView>) {
  const s = useStyles();
  const canTap = (v.phase === 'wait' || v.phase === 'go') && v.players.includes(myUid ?? '');
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (v.phase === 'go') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 180 }), withTiming(0, { duration: 180 })), -1);
    } else {
      pulse.value = withTiming(0, { duration: 150 });
    }
  }, [v.phase, pulse]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.03 }] }));
  const tap = () => {
    if (!canTap) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    act({ kind: 'tap' });
  };
  const colors: [string, string] =
    v.phase === 'go' ? ['#22c55e', '#15803d'] : v.phase === 'wait' ? ['#ef4444', '#991b1b'] : ['#475569', '#1e293b'];
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill label={nameOf(players, v.players[0], myUid)} score={v.scores[0]} color="#16a34a" />
        <Chip label={`TUR ${v.round} / ${v.maxRounds}`} />
        <PlayerPill label={nameOf(players, v.players[1], myUid)} score={v.scores[1]} color="#16a34a" />
      </Row>
      <Animated.View style={[{ alignSelf: 'stretch' }, st]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bas"
          disabled={!canTap}
          onPressIn={tap}
          style={s.rxPad}>
          <LinearGradient colors={colors} style={s.rxGrad}>
            {v.phase === 'wait' ? (
              <>
                <Text style={s.rxIcon}>🔴</Text>
                <Text style={s.rxText}>BEKLE...</Text>
                <Text style={s.rxSub}>Erken basma!</Text>
              </>
            ) : v.phase === 'go' ? (
              <>
                <Text style={s.rxIcon}>⚡</Text>
                <Text style={[s.rxText, { fontSize: 40 }]}>ŞİMDİ BAS!</Text>
              </>
            ) : (
              <>
                <Text style={s.rxIcon}>⏱️</Text>
                <Text style={[s.rxText, { fontSize: font.h2 }]}>{v.lastSummary || 'Sonraki tur hazırlanıyor...'}</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </Animated.View>
      {v.lastMs.some((x) => x !== null) ? (
        <Row>
          {[0, 1].map((i) => (
            <Chip
              key={i}
              tone={v.lastMs[i] !== null ? 'ok' : 'muted'}
              label={`${nameOf(players, v.players[i], myUid)}: ${v.lastMs[i] !== null ? `${v.lastMs[i]} ms` : '—'}`}
            />
          ))}
        </Row>
      ) : null}
      <Hint>Kırmızıda bekle, yeşil olunca en hızlı sen bas!</Hint>
    </View>
  );
}

// ---------------------------------------------------------------- Renk Tuzağı

export function StroopBoard({ view: v, myUid, players, isBoard, act }: BoardProps<StroopView>) {
  const t = useTheme();
  const s = useStyles();
  const answered = v.myAnswer !== null;
  return (
    <View style={s.wrap}>
      <Chip label={`🌈 Tur ${v.round} / ${v.maxRounds}`} />
      <Hint strong>Kelimeye kanma, YAZININ RENGİNİ seç!</Hint>
      <View style={s.stStage}>
        <Animated.Text
          key={`${v.round}-${v.wordText}-${v.inkHex}`}
          entering={ZoomIn.springify()}
          style={[s.stWord, { color: v.inkHex }]}>
          {v.wordText}
        </Animated.Text>
      </View>
      {!isBoard ? (
        <View style={s.stOpts}>
          {v.options.map((o) => {
            const sel = v.myAnswer === o.id;
            const ok = v.correctId === o.id;
            const wrong = sel && v.correctId !== null && !ok;
            return (
              <View key={o.id} style={s.stCell}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={o.label}
                  disabled={v.phase !== 'question' || answered}
                  onPress={() => {
                    tapLight();
                    act({ kind: 'pick', colorId: o.id });
                  }}
                  style={[
                    s.stOpt,
                    sel && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft },
                    ok && { borderColor: t.c.success, backgroundColor: t.c.successSoft },
                    wrong && { borderColor: t.c.danger, backgroundColor: t.c.dangerSoft },
                    answered && !sel && !ok && { opacity: 0.45 },
                  ]}>
                  <View style={[s.stSwatch, { backgroundColor: o.hex }]} />
                  <Text style={s.stLabel}>{o.label}</Text>
                  {ok ? <Ionicons name="checkmark-circle" size={20} color={t.c.success} /> : null}
                </PressableScale>
              </View>
            );
          })}
        </View>
      ) : null}
      <ScoreRow players={players} myUid={myUid} scores={v.scores} />
    </View>
  );
}

// ---------------------------------------------------------------- Hedef Sayı

const OPS = ['+', '-', '×', '÷', '(', ')'];
const OP_SEND: Record<string, string> = { '×': '*', '÷': '/' };

export function TargetNumBoard({ view: v, myUid, players, isBoard, act }: BoardProps<TargetNumView>) {
  const t = useTheme();
  const s = useStyles();
  const [expr, setExpr] = useState('');
  const solving = v.phase === 'solving' && !isBoard;
  const append = (x: string) => {
    tapLight();
    setExpr((cur) => {
      const sep = cur && !cur.endsWith(' ') ? ' ' : '';
      return `${cur}${sep}${x}`.slice(0, 60);
    });
  };
  const back = () => setExpr((cur) => cur.trimEnd().replace(/\s*\S+$/, ''));
  const submit = () => {
    const e = expr
      .split(/\s+/)
      .map((x) => OP_SEND[x] ?? x)
      .join(' ')
      .trim();
    if (!e) return;
    tapLight();
    act({ kind: 'submit', expr: e });
  };
  return (
    <View style={s.wrap}>
      <Chip label={`🧮 Tur ${v.round} / ${v.maxRounds}`} />
      <Animated.View key={`${v.round}-${v.target}`} entering={BounceIn} style={s.tnTarget}>
        <Text style={s.tnTargetLbl}>HEDEF</Text>
        <Text style={s.tnTargetVal}>{v.target}</Text>
      </Animated.View>
      <Row>
        {v.numbers.map((n, i) => (
          <PressableScale
            key={`${i}-${n}`}
            accessibilityRole="button"
            accessibilityLabel={String(n)}
            disabled={!solving}
            onPress={() => append(String(n))}
            style={s.tnNum}>
            <Text style={s.tnNumText}>{n}</Text>
          </PressableScale>
        ))}
      </Row>
      {solving ? (
        <>
          <Row>
            {OPS.map((op) => (
              <PressableScale
                key={op}
                accessibilityRole="button"
                accessibilityLabel={op}
                onPress={() => append(op)}
                style={s.tnOp}>
                <Text style={s.tnOpText}>{op}</Text>
              </PressableScale>
            ))}
          </Row>
          <View style={s.tnExprRow}>
            <TextInput
              value={expr}
              onChangeText={setExpr}
              placeholder="Ör: (50 + 4) × 6 - 3"
              placeholderTextColor={t.c.textFaint}
              maxLength={60}
              autoCorrect={false}
              style={s.tnExpr}
            />
            <PressableScale accessibilityRole="button" accessibilityLabel="Sil" onPress={back} style={s.tnIcon}>
              <Ionicons name="backspace-outline" size={20} color={t.c.text} />
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Temizle"
              onPress={() => setExpr('')}
              style={s.tnIcon}>
              <Ionicons name="close" size={20} color={t.c.text} />
            </PressableScale>
          </View>
          <GameButton label="Gönder 🚀" onPress={submit} disabled={!expr.trim()} />
          {v.myBest ? (
            <Animated.View entering={FadeInDown} style={s.tnBest}>
              <Text style={s.tnBestText}>
                ✅ Son gönderimin: <Text style={{ fontWeight: '900' }}>{v.myBest.expr}</Text> = {v.myBest.value}
              </Text>
              <PopNumber value={`Fark ${v.myBest.diff}`} style={s.tnDiff} />
            </Animated.View>
          ) : null}
          <Hint>{`Her sayıyı en çok bir kez kullan. ${v.submittedCount} kişi gönderdi.`}</Hint>
        </>
      ) : null}
      {v.phase !== 'solving' ? (
        <View style={s.list}>
          {v.submissions.length === 0 ? <Hint>Bu turda geçerli işlem gönderilmedi.</Hint> : null}
          {v.submissions.map((sub, i) => (
            <Animated.View key={sub.uid} entering={FadeInDown.delay(i * 80)} style={s.tnRev}>
              <Text style={s.listName}>{sub.uid === myUid ? 'Sen' : sub.name}</Text>
              <Text style={s.tnRevExpr}>
                {sub.expr} = {sub.value}
              </Text>
              <Text style={s.listSub}>Fark {sub.diff}</Text>
              <Text style={s.listPts}>+{sub.points}</Text>
            </Animated.View>
          ))}
        </View>
      ) : null}
      <ScoreRow players={players} myUid={myUid} scores={v.scores} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 14 },
  list: { alignSelf: 'stretch', gap: 6 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  listName: { flex: 1, fontWeight: '900', color: t.c.text },
  listSub: { color: t.c.textMuted, fontWeight: '700' },
  listPts: { color: t.c.success, fontWeight: '900', fontSize: font.h3 },
  // Harita
  tmCity: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  tmMap: { borderRadius: 18, overflow: 'hidden' },
  // Doğru/Uydurma
  qCard: {
    alignSelf: 'stretch',
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
    minHeight: 120,
    justifyContent: 'center',
  },
  qText: { color: t.c.text, fontWeight: '800', fontSize: font.h2, textAlign: 'center', lineHeight: 28 },
  tfBtn: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: radius.lg,
    borderBottomWidth: 6,
    alignItems: 'center',
    gap: 4,
  },
  tfBtnText: { color: '#fff', fontWeight: '900', fontSize: font.h3 },
  factBox: {
    alignSelf: 'stretch',
    gap: 6,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 2,
    backgroundColor: t.c.surface,
    alignItems: 'center',
  },
  factTitle: { fontWeight: '900', fontSize: font.h2 },
  factMine: { fontWeight: '800', color: t.c.text },
  factText: { color: t.c.textMuted, fontWeight: '600', textAlign: 'center', lineHeight: 21 },
  // Reaksiyon
  rxPad: { borderRadius: 28, overflow: 'hidden' },
  rxGrad: { height: 260, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
  rxIcon: { fontSize: 56 },
  rxText: { color: '#fff', fontWeight: '900', fontSize: 30, textAlign: 'center' },
  rxSub: { color: '#fecaca', fontWeight: '800' },
  // Stroop
  stStage: {
    alignSelf: 'stretch',
    height: 140,
    borderRadius: radius.lg,
    backgroundColor: t.mode === 'dark' ? '#0f172a' : '#f8fafc',
    borderWidth: 2,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stWord: { fontSize: 52, fontWeight: '900', letterSpacing: 2 },
  stOpts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
  stCell: { flexGrow: 1, flexBasis: '45%' },
  stOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  stSwatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: 'rgba(0,0,0,0.15)' },
  stLabel: { flex: 1, fontWeight: '900', color: t.c.text, fontSize: font.body },
  // Hedef Sayı
  tnTarget: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: '#0f766e',
    borderBottomWidth: 5,
    borderBottomColor: '#134e4a',
    alignItems: 'center',
  },
  tnTargetLbl: { color: '#99f6e4', fontWeight: '900', fontSize: font.tiny, letterSpacing: 2 },
  tnTargetVal: { color: '#fff', fontWeight: '900', fontSize: 40 },
  tnNum: {
    minWidth: 52,
    height: 52,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#fef3c7',
    borderBottomWidth: 4,
    borderBottomColor: '#f59e0b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tnNumText: { fontWeight: '900', fontSize: font.h2, color: '#78350f' },
  tnOp: {
    width: 46,
    height: 42,
    borderRadius: 10,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tnOpText: { fontWeight: '900', fontSize: font.h2, color: t.c.text },
  tnExprRow: { flexDirection: 'row', gap: 6, alignSelf: 'stretch', alignItems: 'center' },
  tnExpr: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    color: t.c.text,
    paddingHorizontal: 12,
    fontSize: font.h3,
    fontWeight: '800',
  },
  tnIcon: {
    width: 46,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tnBest: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: t.c.successSoft,
  },
  tnBestText: { flex: 1, color: t.c.text, fontWeight: '700' },
  tnDiff: { fontWeight: '900', color: t.c.success },
  tnRev: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  tnRevExpr: { fontFamily: 'monospace', color: t.c.text, fontWeight: '700' },
}));
