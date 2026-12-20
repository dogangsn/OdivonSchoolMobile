import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import {
  feel,
  GameIntro,
  GameResultView,
  GameScreen,
  HudBar,
  NotFound,
  useGameFinish,
  useStyles,
  useTimers,
} from '@/features/games/kit';
import { radarPresetById, radarScore, radarStream, tallyRadar } from '@/shared/games/attention';
import { quizStars } from '@/shared/games/scoring';
import { radius } from '@/theme';
import { useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

/** Dikkat Radarı (web /oyun/dikkat-radari/:presetId): şekiller sırayla belirir, yalnız hedefe dokun. */
export default function AttentionRadar() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const p = radarPresetById(id);
  const th = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>('intro');
  const [stream, setStream] = useState<string[]>([]);
  const [index, setIndex] = useState(-1);
  const [flash, setFlash] = useState<'hit' | 'false' | null>(null);
  const r = useRef({
    tapped: [] as boolean[],
    reactions: [] as number[],
    shownAt: 0,
    startedAt: 0,
    hits: 0,
    falses: 0,
    index: -1,
  });

  if (!p) return <NotFound />;

  function advance(list: string[]) {
    const next = r.current.index + 1;
    if (next >= list.length) return finish(list);
    r.current.index = next;
    r.current.shownAt = Date.now();
    setFlash(null);
    setIndex(next);
    timers.later(() => advance(list), p!.intervalMs);
  }

  function start() {
    timers.clearAll();
    const list = radarStream(p!);
    Object.assign(r.current, { tapped: [], reactions: [], startedAt: Date.now(), hits: 0, falses: 0, index: -1 });
    setStream(list);
    setIndex(-1);
    game.reset();
    setPhase('playing');
    timers.later(() => advance(list), 700);
  }

  function tap() {
    const i = r.current.index;
    if (phase !== 'playing' || i < 0 || r.current.tapped[i]) return;
    r.current.tapped[i] = true;
    if (stream[i] === p!.target) {
      r.current.reactions.push(Date.now() - r.current.shownAt);
      r.current.hits += 1;
      setFlash('hit');
      feel.good();
    } else {
      r.current.falses += 1;
      setFlash('false');
      feel.bad();
    }
  }

  function finish(list: string[]) {
    setPhase('done');
    const t = tallyRadar(list, r.current.tapped, p!.target);
    const rs = r.current.reactions;
    const avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0;
    const correct = t.hits + t.correctRejections;
    game.finish({
      gameType: 'attention',
      gameKey: `radar_${p!.id}`,
      title: `Dikkat Radarı · ${p!.title}`,
      subject: 'Dikkat',
      grade: p!.grades.length === 1 ? p!.grades[0] : null,
      score: radarScore(t, avg),
      stars: quizStars(correct, list.length),
      correct,
      total: list.length,
      durationMs: Date.now() - r.current.startedAt,
      mistakes: [
        ...(t.misses ? [{ prompt: `${p!.targetName} kaçırıldı`, correctAnswer: `${t.misses} kez`, given: null }] : []),
        ...(t.falseAlarms
          ? [{ prompt: 'Yanlış şekle dokunuldu', correctAnswer: 'Dokunma', given: `${t.falseAlarms} kez` }]
          : []),
      ],
    });
  }

  const header = <Stack.Screen options={{ title: `Dikkat Radarı · ${p.title}` }} />;
  if (phase === 'intro')
    return (
      <>
        {header}
        <GameIntro
          emoji={p.emoji}
          title={p.title}
          desc={p.description}
          rules={[
            `Yalnız ${p.targetName} görünce büyük alana dokun: ${p.target}`,
            'Başka bir şekle dokunursan puan kaybedersin.',
            'Ne kadar hızlı dokunursan o kadar çok puan.',
          ]}
          onStart={start}
        />
      </>
    );
  if (phase === 'done' && game.outcome)
    return (
      <>
        {header}
        <GameResultView outcome={game.outcome} reward={game.reward} onReplay={start} />
      </>
    );

  const cur = stream[index] ?? null;
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: 'Hedef', value: p.target },
          { label: 'Yakalanan', value: r.current.hits },
          { label: 'Yanlış dokunuş', value: r.current.falses },
        ]}
        pct={((index + 1) / Math.max(1, stream.length)) * 100}
      />
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Dokun"
        onPress={tap}
        style={{
          height: 380,
          borderRadius: radius.xl,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 3,
          borderColor: flash === 'hit' ? th.c.success : flash === 'false' ? th.c.danger : th.c.border,
          backgroundColor: flash === 'hit' ? th.c.successSoft : flash === 'false' ? th.c.dangerSoft : th.c.surface,
        }}>
        <Text style={{ fontSize: 150 }}>{cur ?? '…'}</Text>
      </PressableScale>
      <View>
        <Text style={[s.small, { textAlign: 'center' }]}>Hedefi görünce alana dokun · {p.target}</Text>
      </View>
    </GameScreen>
  );
}
