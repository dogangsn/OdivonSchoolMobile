import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View, type GestureResponderEvent } from 'react-native';

import {
  Choice,
  feel,
  GameIntro,
  GameResultView,
  GameScreen,
  NotFound,
  RoundFeedback,
  RoundHud,
  useRound,
  useStyles,
} from '@/features/games/kit';
import {
  formatLineValue,
  generateNumberLineRound,
  isPlacementCorrect,
  lineTicks,
  markerStart,
  numberLinePresetById,
  ratioToValue,
  snapValue,
  valueToRatio,
  type NumberLineProblem,
} from '@/shared/games/numberline-game';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card } from '@/ui';

/** Sayı Doğrusu (web /oyun/sayi-dogrusu/:presetId): işareti sürükle ya da çizgiye dokun, sonra kontrol et. */
export default function NumberLineGame() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const preset = numberLinePresetById(id);
  const th = useTheme();
  const s = useStyles();
  const ls = useLine();
  const [value, setValue] = useState(preset ? markerStart(preset) : 0);
  const [moved, setMoved] = useState(false);
  const g = useRound<NumberLineProblem>(
    preset
      ? {
          gameType: 'numberline',
          gameKey: preset.id,
          title: `Sayı Doğrusu · ${preset.title}`,
          grade: preset.grades.length === 1 ? preset.grades[0] : null,
        }
      : null,
    () => {
      if (preset) setValue(markerStart(preset));
      setMoved(false);
    }
  );
  const [width, setWidth] = useState(1);

  if (!preset) return <NotFound />;
  const p = g.current;
  const header = <Stack.Screen options={{ title: `Sayı Doğrusu · ${preset.title}` }} />;

  const start = () => g.start(generateNumberLineRound(preset!));
  function place(e: GestureResponderEvent) {
    if (g.phase !== 'playing') return;
    const r = Math.min(1, Math.max(0, (e.nativeEvent.locationX - PAD) / Math.max(1, width - 2 * PAD)));
    const v = ratioToValue(preset!, r);
    if (v !== value) feel.tap();
    setValue(v);
    setMoved(true);
  }
  const step = (dir: 1 | -1) => {
    if (g.phase !== 'playing') return;
    setValue((v) => snapValue(preset!, v + dir * preset!.snap));
    setMoved(true);
  };

  if (g.phase === 'intro')
    return (
      <>
        {header}
        <GameIntro
          emoji={preset.emoji}
          title={preset.title}
          desc={preset.description}
          rules={[
            'Sayıyı ya da işlemin sonucunu doğruda göster.',
            'Çizgiye dokun ya da kaydır; ince ayar için − / + düğmeleri.',
            'Yerleştirince "Kontrol et"e bas.',
          ]}
          onStart={start}
        />
      </>
    );
  if (g.phase === 'done' && g.outcome)
    return (
      <>
        {header}
        <GameResultView outcome={g.outcome} reward={g.reward} onReplay={start} />
      </>
    );
  if (!p) return null;

  const ticks = lineTicks(preset);
  const inner = width - 2 * PAD;
  const x = (v: number) => PAD + valueToRatio(preset, v) * inner;
  return (
    <GameScreen>
      {header}
      <RoundHud
        index={g.index}
        total={g.total}
        score={g.round.score()}
        streak={g.round.streak()}
        feedback={g.phase === 'feedback'}
      />
      <Card>
        <Text style={[s.small, { textAlign: 'center' }]}>Sayı doğrusunda göster</Text>
        <Text style={{ fontSize: 40, fontWeight: '900', color: th.c.text, textAlign: 'center' }}>{p.prompt}</Text>
      </Card>

      <View
        style={ls.line}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => g.phase === 'playing'}
        onMoveShouldSetResponder={() => g.phase === 'playing'}
        onResponderGrant={place}
        onResponderMove={place}>
        <View pointerEvents="none" style={[ls.axis, { left: PAD, right: PAD }]} />
        {ticks.map((tk) => (
          <View
            key={tk.value}
            pointerEvents="none"
            style={{ position: 'absolute', left: x(tk.value) - 20, width: 40, top: 46, alignItems: 'center' }}>
            <View
              style={{ width: 2, height: tk.label ? 20 : 12, backgroundColor: tk.label ? th.c.text : th.c.textFaint }}
            />
            {tk.label ? <Text style={ls.tickLabel}>{tk.label}</Text> : null}
          </View>
        ))}
        {g.phase === 'feedback' && !g.ok ? (
          <View pointerEvents="none" style={[ls.marker, { left: x(p.target) - 18, backgroundColor: th.c.success }]}>
            <Text style={ls.markerText}>✓</Text>
          </View>
        ) : null}
        {moved ? (
          <View
            pointerEvents="none"
            style={[
              ls.marker,
              {
                left: x(value) - 18,
                backgroundColor: g.phase === 'feedback' ? (g.ok ? th.c.success : th.c.danger) : th.c.primary,
              },
            ]}>
            <Text style={ls.markerText}>▼</Text>
          </View>
        ) : null}
      </View>

      {g.phase === 'playing' ? (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Choice big label="−" onPress={() => step(-1)} />
            </View>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '900', color: th.c.primary }}>
              {moved ? formatLineValue(preset, value) : '?'}
            </Text>
            <View style={{ flex: 1 }}>
              <Choice big label="+" onPress={() => step(1)} />
            </View>
          </View>
          <Button
            label={moved ? 'Kontrol et' : 'Önce işareti yerleştir'}
            icon="checkmark"
            disabled={!moved}
            onPress={() =>
              g.settle(isPlacementCorrect(preset, p.target, value), {
                prompt: `Sayı doğrusunda göster: ${p.prompt}`,
                correctAnswer: p.answerLabel,
                given: formatLineValue(preset, value),
              })
            }
          />
        </>
      ) : null}

      {g.phase === 'feedback' ? (
        <RoundFeedback
          ok={g.ok}
          points={g.round.lastPoints()}
          title={`Doğrusu: ${p.answerLabel} (sen ${formatLineValue(preset, value)} gösterdin)`}
          explanation={p.explanation}
          last={g.index >= g.total - 1}
          onNext={g.next}
        />
      ) : null}
    </GameScreen>
  );
}

const PAD = 24;

const useLine = makeStyles((t) => ({
  line: {
    height: 120,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  axis: { position: 'absolute', top: 54, height: 4, borderRadius: 2, backgroundColor: t.c.text },
  tickLabel: { fontSize: 12, fontWeight: '800', color: t.c.text, marginTop: 2 },
  marker: {
    position: 'absolute',
    top: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { color: '#fff', fontWeight: '900', fontSize: 16 },
}));
