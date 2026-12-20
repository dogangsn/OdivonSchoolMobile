import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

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
  fractionLabel,
  fractionPresetById,
  generateFractionRound,
  isShadeCorrect,
  mistakePrompt,
  shapeSlices,
  type Fraction,
  type FractionProblem,
  type FractionShape,
} from '@/shared/games/fraction-game';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card } from '@/ui';

const FILL = { circle: '#f59e0b', rect: '#8b5a2b' };

/** Dilimlere bölünmüş pizza ya da çikolata; dokunulan dilim boyanır. */
function Shape({
  shape,
  parts,
  shaded,
  onToggle,
  size = 220,
}: {
  shape: FractionShape;
  parts: number;
  shaded: boolean[];
  onToggle?: (i: number) => void;
  size?: number;
}) {
  const t = useTheme();
  const geo = shapeSlices(shape, parts);
  const [, , w, h] = geo.viewBox.split(' ').map(Number);
  return (
    <Svg width={size} height={(size * h) / w} viewBox={geo.viewBox}>
      <G>
        {geo.slices.map((d, i) => (
          <Path
            key={i}
            d={d}
            fill={shaded[i] ? FILL[shape] : t.c.surfaceRaised}
            stroke={t.c.text}
            strokeWidth={2}
            onPress={onToggle ? () => onToggle(i) : undefined}
          />
        ))}
        <Path d={geo.outline} fill="none" stroke={t.c.text} strokeWidth={4} />
      </G>
    </Svg>
  );
}

const shadedOf = (f: Fraction) => Array.from({ length: f.d }, (_, i) => i < f.n);

/** Kesir Pizzası (web /oyun/kesir/:presetId): istenen kesri boya ya da iki kesri karşılaştır. */
export default function FractionGame() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const preset = fractionPresetById(id);
  const th = useTheme();
  const s = useStyles();
  const [shaded, setShaded] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const g = useRound<FractionProblem>(
    preset
      ? {
          gameType: 'fraction',
          gameKey: preset.id,
          title: `Kesir Pizzası · ${preset.title}`,
          grade: preset.grades.length === 1 ? preset.grades[0] : null,
        }
      : null,
    (q) => {
      setShaded(q && q.kind === 'shade' ? Array(q.parts).fill(false) : []);
      setPicked(null);
    }
  );

  if (!preset) return <NotFound />;
  const p = g.current;
  const header = <Stack.Screen options={{ title: `Kesir Pizzası · ${preset.title}` }} />;

  const start = () => g.start(generateFractionRound(preset!));
  const next = () => g.next();

  if (g.phase === 'intro')
    return (
      <>
        {header}
        <GameIntro
          emoji={preset.emoji}
          title={preset.title}
          desc={preset.description}
          rules={[
            'İstenen kesir kadar dilimi boya ya da hangi kesrin büyük olduğunu bul.',
            'Dilime dokununca boyanır, tekrar dokununca silinir.',
            'Üst üste doğrular bonus puan getirir.',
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

  const count = shaded.filter(Boolean).length;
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
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>{p.prompt}</Text>
        {p.kind === 'shade' ? (
          <View style={{ alignItems: 'center', gap: space.sm, marginTop: space.sm }}>
            <Shape
              shape={p.shape}
              parts={p.parts}
              shaded={
                g.phase === 'feedback' && !g.ok ? Array.from({ length: p.parts }, (_, i) => i < p.answer) : shaded
              }
              onToggle={
                g.phase === 'playing'
                  ? (i) => {
                      feel.tap();
                      setShaded((l) => l.map((v, j) => (j === i ? !v : v)));
                    }
                  : undefined
              }
            />
            <Text style={s.small}>
              {p.parts} dilimden{' '}
              {g.phase === 'feedback' && !g.ok ? `${p.answer} tanesi olmalı` : `${count} tanesi boyalı`}
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: space.sm }}>
            {[p.left, p.right].map((f, i) => (
              <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                <Shape shape={p.shape} parts={f.d} shaded={shadedOf(f)} size={140} />
                <Text style={{ fontSize: 22, fontWeight: '900', color: th.c.text }}>{fractionLabel(f)}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      {p.kind === 'shade' && g.phase === 'playing' ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="ghost"
              label="Temizle"
              icon="refresh"
              onPress={() => setShaded((l) => l.map(() => false))}
              disabled={!count}
            />
          </View>
          <View style={{ flex: 2 }}>
            <Button
              label="Kontrol et"
              icon="checkmark"
              disabled={!count}
              onPress={() =>
                g.settle(isShadeCorrect(p, count), {
                  prompt: mistakePrompt(p),
                  correctAnswer: `${p.parts} dilimden ${p.answer} tanesi (${p.answerLabel})`,
                  given: `${p.parts} dilimden ${count} tanesi`,
                })
              }
            />
          </View>
        </View>
      ) : null}

      {p.kind === 'compare' ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {p.options.map((o) => (
            <View key={o} style={{ flex: 1 }}>
              <Choice
                big
                label={o}
                disabled={g.phase !== 'playing'}
                state={g.phase !== 'feedback' ? null : o === p.answer ? 'right' : o === picked ? 'wrong' : 'dim'}
                onPress={() => {
                  setPicked(o);
                  g.settle(o === p.answer, { prompt: mistakePrompt(p), correctAnswer: p.answer, given: o });
                }}
              />
            </View>
          ))}
        </View>
      ) : null}

      {g.phase === 'feedback' ? (
        <RoundFeedback
          ok={g.ok}
          points={g.round.lastPoints()}
          title={p.kind === 'shade' ? `Doğrusu: ${p.answerLabel}` : `Doğrusu: ${p.answer}`}
          explanation={p.explanation}
          last={g.index >= g.total - 1}
          onNext={next}
        />
      ) : null}
    </GameScreen>
  );
}
