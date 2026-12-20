import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ClockFace } from '@/features/games/clock-face';
import {
  Choice,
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
  addMinutes,
  CLOCK_START,
  clockPresetById,
  formatDigital,
  generateClockRound,
  handSnap,
  sameTime,
  type ClockProblem,
  type ClockTime,
} from '@/shared/games/clock-game';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card } from '@/ui';

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

/** Saat Ustası (web /oyun/saat/:presetId): saati oku ya da kolları kurarak saati ayarla. */
export default function ClockGame() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const preset = clockPresetById(id);
  const th = useTheme();
  const s = useStyles();
  const [time, setTime] = useState<ClockTime>(CLOCK_START);
  const [picked, setPicked] = useState<string | null>(null);
  const [hand, setHand] = useState<'hour' | 'minute'>('minute');
  const g = useRound<ClockProblem>(
    preset
      ? {
          gameType: 'clock',
          gameKey: preset.id,
          title: `Saat Ustası · ${preset.title}`,
          grade: preset.grades.length === 1 ? preset.grades[0] : null,
        }
      : null,
    () => {
      setTime(CLOCK_START);
      setPicked(null);
      setHand('minute');
    }
  );

  if (!preset) return <NotFound />;
  const p = g.current;
  const header = <Stack.Screen options={{ title: `Saat Ustası · ${preset.title}` }} />;

  const start = () => g.start(generateClockRound(preset!));
  const next = () => g.next();
  const mistakeFor = (q: ClockProblem, given: string) => ({
    prompt: q.mode === 'read' ? 'Saat kaç?' : `Saati kur: ${cap(q.phrase)}`,
    correctAnswer: `${q.digital} (${q.phrase})`,
    given,
  });

  if (g.phase === 'intro')
    return (
      <>
        {header}
        <GameIntro
          emoji={preset.emoji}
          title={preset.title}
          desc={preset.description}
          rules={[
            '10 soru: bazen saati okursun, bazen kolları kurarsın.',
            'Akrep kısa kol, yelkovan uzun kol.',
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

  const shown = p.mode === 'read' ? p.target : g.phase === 'feedback' && !g.ok ? p.target : time;
  const step = handSnap(preset);
  const nudge = (h: 'hour' | 'minute', dir: 1 | -1) => {
    if (g.phase !== 'playing') return;
    setHand(h);
    setTime((x) => addMinutes(x, h === 'minute' ? dir * step : dir * 60));
  };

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
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>
          {p.mode === 'read' ? 'Saat kaç?' : `Saati kur: ${cap(p.phrase)}`}
        </Text>
        {p.mode === 'set' ? <Text style={[s.small, { textAlign: 'center' }]}>{p.digital}</Text> : null}
        <View style={{ alignItems: 'center', marginVertical: space.sm }}>
          <ClockFace time={shown} active={p.mode === 'set' && g.phase === 'playing' ? hand : null} />
        </View>
        {p.mode === 'set' && g.phase === 'feedback' && !g.ok ? (
          <Text style={[s.small, { textAlign: 'center' }]}>
            Senin kurduğun: {formatDigital(time)} · Doğrusu yukarıda
          </Text>
        ) : null}
      </Card>

      {p.mode === 'read' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {p.options.map((o) => (
            <View key={o} style={{ width: '48%', flexGrow: 1 }}>
              <Choice
                big
                label={o}
                disabled={g.phase !== 'playing'}
                state={g.phase !== 'feedback' ? null : o === p.digital ? 'right' : o === picked ? 'wrong' : 'dim'}
                onPress={() => {
                  setPicked(o);
                  g.settle(o === p.digital, mistakeFor(p, o));
                }}
              />
            </View>
          ))}
        </View>
      ) : g.phase === 'playing' ? (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1, gap: space.sm }}>
              <Text style={[s.small, { textAlign: 'center' }]}>Akrep (saat)</Text>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Choice big label="−" onPress={() => nudge('hour', -1)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Choice big label="+" onPress={() => nudge('hour', 1)} />
                </View>
              </View>
            </View>
            <View style={{ flex: 1, gap: space.sm }}>
              <Text style={[s.small, { textAlign: 'center' }]}>Yelkovan ({step} dk)</Text>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Choice big label="−" onPress={() => nudge('minute', -1)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Choice big label="+" onPress={() => nudge('minute', 1)} />
                </View>
              </View>
            </View>
          </View>
          <Text style={[s.rule, { textAlign: 'center', color: th.c.textMuted }]}>Şu an: {formatDigital(time)}</Text>
          <Button
            label="Kontrol et"
            icon="checkmark"
            onPress={() => {
              const given = formatDigital(time);
              setPicked(given);
              g.settle(sameTime(time, p.target), mistakeFor(p, given));
            }}
          />
        </>
      ) : null}

      {g.phase === 'feedback' ? (
        <RoundFeedback
          ok={g.ok}
          points={g.round.lastPoints()}
          title={`Doğrusu: ${p.digital} (${p.phrase})`}
          explanation={p.explanation}
          last={g.index >= g.total - 1}
          onNext={next}
        />
      ) : null}
    </GameScreen>
  );
}
