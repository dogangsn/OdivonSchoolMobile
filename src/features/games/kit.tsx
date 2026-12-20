/**
 * Oyun ekranlarının ortak parçaları: geri bildirim (titreşim), giriş kartı,
 * üst bilgi şeridi ve sonuç ekranı (web features/games/game-result).
 */
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GameMistake, GameOutcome, GameReward } from '@/shared/games/game-models';
import { InteractiveRound, type RoundMeta } from '@/shared/games/interactive-round';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { useAuth } from '@/lib/auth';
import { completeGame } from '@/lib/study';
import { Appear, Button, Card, Muted, PressableScale, ProgressBar } from '@/ui';

export const feel = {
  tap: () => Haptics.selectionAsync().catch(() => {}),
  good: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  bad: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
  combo: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}),
};

/** Ekrandan çıkınca temizlenen zamanlayıcılar. */
export function useTimers() {
  const list = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ticks = useRef<ReturnType<typeof setInterval>[]>([]);
  useEffect(
    () => () => {
      list.current.forEach(clearTimeout);
      ticks.current.forEach(clearInterval);
    },
    []
  );
  return {
    later(fn: () => void, ms: number) {
      list.current.push(setTimeout(fn, ms));
    },
    every(fn: () => void, ms: number) {
      const id = setInterval(fn, ms);
      ticks.current.push(id);
      return () => clearInterval(id);
    },
    clearAll() {
      list.current.forEach(clearTimeout);
      ticks.current.forEach(clearInterval);
      list.current = [];
      ticks.current = [];
    },
  };
}

/** Bitince sonucu kaydeder (XP, seri, rozet, sınıf ilerlemesi); web GameProgressService.complete ile aynı. */
export function useGameFinish() {
  const { profile } = useAuth();
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [reward, setReward] = useState<GameReward | null>(null);
  return {
    outcome,
    reward,
    finish(o: GameOutcome) {
      setOutcome(o);
      setReward(null);
      if (profile)
        completeGame(profile, o)
          .then(setReward)
          .catch(() => undefined);
    },
    reset() {
      setOutcome(null);
      setReward(null);
    },
  };
}

/**
 * Etkileşimli Matematik turu (Saat, Sayı Doğrusu, Kesir): web'deki InteractiveRound
 * sınıfı aynen kullanılır, her değişiklikten sonra ekran yenilenir.
 */
export function useRound<P>(meta: RoundMeta | null, onShow?: (problem: P | null) => void) {
  const show = useRef(onShow);
  show.current = onShow;
  const round = useRef(new InteractiveRound<P>()).current;
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<'intro' | 'playing' | 'feedback' | 'done'>('intro');
  const [ok, setOk] = useState(false);
  const [, render] = useState(0);
  const phaseRef = useRef(phase);
  const go = (p: typeof phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  function next() {
    if (phaseRef.current !== 'feedback') return;
    timers.clearAll();
    if (!round.advance()) {
      go('done');
      if (meta) game.finish(round.outcome(meta));
      return;
    }
    show.current?.(round.current());
    go('playing');
  }
  return {
    round,
    phase,
    ok,
    current: round.current(),
    index: round.index(),
    total: round.total(),
    outcome: game.outcome,
    reward: game.reward,
    start(problems: P[]) {
      timers.clearAll();
      round.start(problems);
      show.current?.(round.current());
      game.reset();
      go('playing');
      render((n) => n + 1);
    },
    settle(correct: boolean, mistake?: GameMistake) {
      if (phaseRef.current !== 'playing') return;
      round.answer(correct, correct ? undefined : mistake);
      setOk(correct);
      go('feedback');
      if (correct) {
        round.streak() > 0 && round.streak() % 3 === 0 ? feel.combo() : feel.good();
        timers.later(next, 1100);
      } else feel.bad();
    },
    next,
  };
}

/** Etkileşimli tur için üst şerit. */
export function RoundHud({
  index,
  total,
  score,
  streak,
  feedback,
}: {
  index: number;
  total: number;
  score: number;
  streak: number;
  feedback: boolean;
}) {
  return (
    <HudBar
      items={[
        { label: 'Soru', value: `${index + 1}/${total}` },
        { label: 'Puan', value: score },
        { label: 'Seri', value: streak ? `🔥 ${streak}` : '—' },
      ]}
      pct={((index + (feedback ? 1 : 0)) / Math.max(1, total)) * 100}
    />
  );
}

/** Cevaptan sonra: doğruysa puan, yanlışsa açıklama ve "Sonraki". */
export function RoundFeedback({
  ok,
  points,
  title,
  explanation,
  last,
  onNext,
}: {
  ok: boolean;
  points: number;
  title: string;
  explanation: string;
  last: boolean;
  onNext: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  if (ok)
    return (
      <Appear>
        <Text style={[s.cardTitle, { color: t.c.success, textAlign: 'center' }]}>✓ Doğru! +{points}</Text>
      </Appear>
    );
  return (
    <Card>
      <Text style={[s.cardTitle, { color: t.c.danger }]}>{title}</Text>
      <Text style={s.rule}>{explanation}</Text>
      <Button label={last ? 'Sonuçları gör' : 'Sonraki'} icon="arrow-forward" onPress={onNext} />
    </Card>
  );
}

/** Büyük şık düğmesi; durum rengi: right / wrong / dim. */
export function Choice({
  label,
  sub,
  onPress,
  state,
  disabled,
  big,
}: {
  label: string;
  sub?: string;
  onPress: () => void;
  state?: 'right' | 'wrong' | 'dim' | 'picked' | null;
  disabled?: boolean;
  big?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  const look =
    state === 'right'
      ? { backgroundColor: t.c.successSoft, borderColor: t.c.success }
      : state === 'wrong'
        ? { backgroundColor: t.c.dangerSoft, borderColor: t.c.danger }
        : state === 'picked'
          ? { backgroundColor: t.c.primarySoft, borderColor: t.c.primary }
          : state === 'dim'
            ? { opacity: 0.45 }
            : null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[s.choice, big && s.choiceBig, look]}>
      {sub ? <Text style={s.choiceSub}>{sub}</Text> : null}
      <Text style={[s.choiceText, big && { fontSize: 28 }]}>{label}</Text>
    </PressableScale>
  );
}

export function GameScreen({ children }: { children: ReactNode }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      {children}
    </ScrollView>
  );
}

export function GameIntro({
  emoji,
  title,
  desc,
  rules,
  onStart,
}: {
  emoji: string;
  title: string;
  desc?: string;
  rules: string[];
  onStart: () => void;
}) {
  const s = useStyles();
  return (
    <GameScreen>
      <Card>
        <Text style={s.bigEmoji}>{emoji}</Text>
        <Text style={s.title}>{title}</Text>
        {desc ? <Muted>{desc}</Muted> : null}
        <View style={{ gap: 6, marginTop: space.sm }}>
          {rules.map((r) => (
            <Text key={r} style={s.rule}>
              • {r}
            </Text>
          ))}
        </View>
      </Card>
      <Button label="Başla" icon="play" onPress={onStart} />
    </GameScreen>
  );
}

export function NotFound() {
  const s = useStyles();
  return (
    <GameScreen>
      <Card>
        <Text style={s.bigEmoji}>🤔</Text>
        <Text style={s.title}>Bu oyunu bulamadık</Text>
        <Muted>Oyun listesinden yeni bir oyun seçebilirsin.</Muted>
      </Card>
      <Button label="Oyunlara dön" icon="arrow-back" onPress={() => router.back()} />
    </GameScreen>
  );
}

/** Üst şerit: puan, ilerleme, süre. */
export function HudBar({
  items,
  pct,
  danger,
}: {
  items: { label: string; value: string | number }[];
  pct?: number;
  danger?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={{ gap: space.sm }}>
      <View style={s.hud}>
        {items.map((it) => (
          <View key={it.label} style={s.hudItem}>
            <Text style={s.hudValue}>{it.value}</Text>
            <Text style={s.hudLabel}>{it.label}</Text>
          </View>
        ))}
      </View>
      {pct != null ? <ProgressBar pct={pct} color={danger ? t.c.danger : t.c.primary} height={8} /> : null}
    </View>
  );
}

const CHEER = [
  'Bir tur daha deneyelim! 💪',
  'Güzel başlangıç, bir tur daha? 💪',
  'Harika iş çıkardın! 🎉',
  'Muhteşem! Tam bir şampiyonsun! 🏆',
];

export function GameResultView({
  outcome,
  reward,
  onReplay,
}: {
  outcome: GameOutcome;
  reward: GameReward | null;
  onReplay: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const acc = outcome.total ? Math.round((outcome.correct / outcome.total) * 100) : 0;
  useEffect(() => {
    (outcome.stars >= 2 ? feel.good : feel.tap)();
  }, [outcome]);
  return (
    <GameScreen>
      <Card>
        <Text style={s.stars}>
          {[1, 2, 3].map((n) => (
            <Text key={n} style={{ color: outcome.stars >= n ? '#f59e0b' : t.c.track }}>
              ★
            </Text>
          ))}
        </Text>
        <Text style={[s.title, { textAlign: 'center' }]}>{CHEER[outcome.stars] ?? CHEER[0]}</Text>
        <Muted>{outcome.title}</Muted>
        <View style={s.statRow}>
          <Stat value={outcome.score} label="Puan" />
          <Stat value={`${outcome.correct}/${outcome.total}`} label="Doğru" />
          <Stat value={`%${acc}`} label="Başarı" />
        </View>
      </Card>
      {reward ? (
        <Appear>
          <Card>
            <View style={s.xpRow}>
              <Text style={[s.xp, { color: t.c.success }]}>+{reward.xpGained} XP</Text>
              <Text style={s.rule}>Seviye {reward.level}</Text>
              <Text style={s.rule}>🔥 {reward.streakDays} gün</Text>
            </View>
            <ProgressBar pct={reward.levelProgress} color={t.c.accent} height={8} />
            {reward.daily?.goalReachedNow ? <Text style={s.note}>🎯 Günlük hedefini tamamladın!</Text> : null}
            {reward.daily?.freezesUsed ? (
              <Text style={s.note}>🧊 Seri koruma kullanıldı, serin devam ediyor.</Text>
            ) : null}
            {reward.newBadges.map((b) => (
              <Text key={b.id} style={s.note}>
                {b.emoji} Yeni rozet: {b.title}
              </Text>
            ))}
          </Card>
        </Appear>
      ) : (
        <Muted>Sonuç kaydediliyor…</Muted>
      )}
      {outcome.mistakes.length ? (
        <Card>
          <Text style={s.cardTitle}>Tekrar bakalım</Text>
          {outcome.mistakes.slice(0, 10).map((m, i) => (
            <View key={i} style={s.mistake}>
              <Text style={s.rule}>{m.prompt}</Text>
              <Text style={[s.small, { color: t.c.success }]}>Doğrusu: {m.correctAnswer}</Text>
              <Text style={[s.small, { color: t.c.danger }]}>
                {m.given == null ? 'Süre doldu' : `Senin cevabın: ${m.given}`}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
      <Button label="Tekrar oyna" icon="refresh" onPress={onReplay} />
      <Button variant="ghost" label="Oyunlara dön" icon="arrow-back" onPress={() => router.back()} />
    </GameScreen>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  const s = useStyles();
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.small}>{label}</Text>
    </View>
  );
}

export const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  bigEmoji: { fontSize: 56, textAlign: 'center' },
  title: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  rule: { fontSize: font.body, color: t.c.text, fontWeight: '600' },
  small: { fontSize: 12, color: t.c.textMuted, fontWeight: '700' },
  note: { fontSize: font.small, color: t.c.success, fontWeight: '800' },
  hud: { flexDirection: 'row', gap: space.sm },
  hudItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: t.c.surface,
    borderRadius: radius.md,
    paddingVertical: 8,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  hudValue: { fontSize: font.h3, fontWeight: '900', color: t.c.primary },
  hudLabel: { fontSize: 11, fontWeight: '700', color: t.c.textMuted },
  stars: { fontSize: 44, textAlign: 'center', letterSpacing: 6 },
  statRow: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  stat: {
    flex: 1,
    alignItems: 'center',
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: t.c.primarySoft,
  },
  statValue: { fontSize: font.h2, fontWeight: '900', color: t.c.primary },
  xpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  xp: { fontSize: font.h2, fontWeight: '900' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    minHeight: 58,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  choiceBig: { justifyContent: 'center', minHeight: 76 },
  choiceSub: { fontWeight: '900', color: t.c.primary, width: 22 },
  choiceText: {
    flexShrink: 1,
    fontSize: font.h3,
    fontWeight: '800',
    color: t.c.text,
  },
  mistake: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
    gap: 2,
  },
}));
