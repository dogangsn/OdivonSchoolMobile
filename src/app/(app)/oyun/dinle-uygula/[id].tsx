import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';

import { speakLine, stopSpeaking } from '@/features/adv3d/kit';
import {
  GameIntro,
  GameResultView,
  GameScreen,
  HudBar,
  NotFound,
  feel,
  useGameFinish,
  useTimers,
} from '@/features/games/kit';
import {
  commandLength,
  commandText,
  listenBoard,
  listenPresetById,
  listenSequence,
  type ShapeChip,
} from '@/shared/games/attention';
import type { GameMistake } from '@/shared/games/game-models';
import { quizStars } from '@/shared/games/scoring';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

type Phase = 'intro' | 'listen' | 'act' | 'feedback' | 'done';

function Shape({ chip }: { chip: ShapeChip }) {
  return (
    <Svg viewBox="0 0 100 100" width="70%" height="70%" fill={chip.color}>
      {chip.shape === 'daire' ? <Circle cx={50} cy={50} r={38} /> : null}
      {chip.shape === 'kare' ? <Rect x={14} y={14} width={72} height={72} rx={8} /> : null}
      {chip.shape === 'üçgen' ? <Polygon points="50,10 92,88 8,88" /> : null}
      {chip.shape === 'yıldız' ? <Polygon points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38" /> : null}
    </Svg>
  );
}

/** /oyun/dinle-uygula/:presetId: komutu dinle, şekillere söylenen sırayla dokun (web ListenDo). */
export default function ListenDoScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const preset = listenPresetById(id);
  const t = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<ShapeChip[]>([]);
  const [round, setRound] = useState(0);
  const [seq, setSeq] = useState<string[]>([]);
  const [taps, setTaps] = useState<string[]>([]);
  const [lastOk, setLastOk] = useState(false);
  const [correct, setCorrect] = useState(0);
  const run = useRef({ mistakes: [] as GameMistake[], score: 0, startedAt: 0 });

  if (!preset) return <NotFound />;
  const command = commandText(seq);

  const newRound = (b: ShapeChip[], r: number) => {
    const next = listenSequence(b, commandLength(preset, r));
    setSeq(next);
    setTaps([]);
    setPhase('listen');
    timers.later(() => void speakLine(commandText(next), 0.9), 400);
  };

  const start = () => {
    const b = listenBoard(preset.chips);
    setBoard(b);
    setRound(0);
    setCorrect(0);
    run.current = { mistakes: [], score: 0, startedAt: Date.now() };
    game.reset();
    newRound(b, 0);
  };

  const endRound = (ok: boolean) => {
    stopSpeaking();
    setLastOk(ok);
    if (ok) {
      setCorrect((n) => n + 1);
      run.current.score += 100 * seq.length;
    }
    setPhase('feedback');
  };

  const tap = (chipId: string) => {
    if (phase !== 'act') return;
    const list = [...taps, chipId];
    setTaps(list);
    if (seq[list.length - 1] !== chipId) {
      feel.bad();
      run.current.mistakes.push({ prompt: command, correctAnswer: seq.join(' → '), given: list.join(' → ') });
      return endRound(false);
    }
    feel.good();
    if (list.length === seq.length) endRound(true);
  };

  const next = () => {
    if (round + 1 >= preset.rounds) {
      setPhase('done');
      game.finish({
        gameType: 'attention',
        gameKey: `dinle_${preset.id}`,
        title: `Dinle ve Uygula · ${preset.title}`,
        subject: 'Dikkat',
        grade: preset.grades.length === 1 ? preset.grades[0] : null,
        score: run.current.score,
        stars: quizStars(correct, preset.rounds),
        correct,
        total: preset.rounds,
        durationMs: Date.now() - run.current.startedAt,
        mistakes: run.current.mistakes,
      });
      return;
    }
    setRound(round + 1);
    newRound(board, round + 1);
  };

  if (phase === 'intro') {
    return (
      <>
        <Stack.Screen options={{ title: preset.title }} />
        <GameIntro
          emoji={preset.emoji}
          title={preset.title}
          desc="Komutu dikkatle dinle, sonra şekillere söylenen sırayla dokun. Komutlar gittikçe uzayacak!"
          rules={[`🎯 ${preset.rounds} tur`, `🧩 ${preset.chips} şekil`, '🔊 Sesli komut']}
          onStart={start}
        />
      </>
    );
  }
  if (phase === 'done' && game.outcome) {
    return <GameResultView outcome={game.outcome} reward={game.reward} onReplay={start} />;
  }

  return (
    <GameScreen>
      <Stack.Screen options={{ title: preset.title }} />
      <HudBar
        pct={(round / preset.rounds) * 100}
        items={[
          { label: 'Tur', value: `${round + 1}/${preset.rounds}` },
          { label: 'Doğru', value: correct },
          { label: 'Adım', value: seq.length },
        ]}
      />
      {phase === 'listen' ? (
        <Card>
          <Text style={s.ear}>👂</Text>
          <Muted>Dinle… Sonra “Hazırım”a bas ve sırayla dokun.</Muted>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Button label="🔁 Tekrar dinle" variant="ghost" onPress={() => void speakLine(command, 0.9)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="Hazırım →"
                onPress={() => {
                  stopSpeaking();
                  setPhase('act');
                }}
              />
            </View>
          </View>
        </Card>
      ) : null}
      {phase === 'feedback' ? (
        <Card style={{ borderColor: lastOk ? t.c.success : t.c.danger, borderWidth: 2 }}>
          <Text style={s.fb}>{lastOk ? 'Harika! 🎉' : 'Olmadı 😅'}</Text>
          {!lastOk ? <Muted>{command}</Muted> : null}
          <Button label="Devam →" onPress={next} />
        </Card>
      ) : null}
      <View style={[s.board, phase !== 'act' && { opacity: 0.6 }]}>
        {board.map((c) => (
          <View key={c.id} style={s.cell}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`${c.colorName} ${c.shape}`}
              disabled={phase !== 'act'}
              onPress={() => tap(c.id)}
              style={[s.chip, taps.includes(c.id) && s.chipDone]}>
              <Shape chip={c} />
            </PressableScale>
          </View>
        ))}
      </View>
    </GameScreen>
  );
}

const useStyles = makeStyles((t) => ({
  ear: { fontSize: 44, textAlign: 'center' },
  row: { flexDirection: 'row', gap: space.sm },
  fb: { fontSize: font.h3, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  board: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
  cell: { width: '30%' },
  chip: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  chipDone: { borderColor: t.c.success, backgroundColor: t.c.successSoft },
}));
