import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { feel } from '@/features/games/kit';
import { LIVE_COLORS, LIVE_SHAPES } from '@/features/live/kit';
import { useAuth } from '@/lib/auth';
import { answerLive, joinLive, watchMe, watchSession } from '@/lib/live';
import { completeGame } from '@/lib/study';
import type { GameMistake, GameReward } from '@/shared/games/game-models';
import { quizStars } from '@/shared/games/scoring';
import type { LivePlayer, LiveSession } from '@/shared/models/live';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { Button, PressableScale, ProgressBar } from '@/ui';

/** /canli/:classId/:sessionId (web LivePlay): öğrencinin telefonu, canlı yarışmada cevap verir. */
export default function LivePlay() {
  'use no memo';
  const { classId, sessionId } = useLocalSearchParams<{ classId: string; sessionId: string }>();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [session, setSession] = useState<LiveSession | null | undefined>(undefined);
  const [me, setMe] = useState<LivePlayer | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<number, number>>({});
  const [sending, setSending] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [reward, setReward] = useState<GameReward | null>(null);
  const shownAt = useRef(new Map<number, number>());
  const mistakes = useRef(new Map<number, GameMistake>());
  const saved = useRef(false);
  const lastFeelFor = useRef(-1);

  useEffect(() => watchSession(classId, sessionId, setSession), [classId, sessionId]);
  useEffect(() => {
    if (!profile) return;
    joinLive(classId, sessionId, profile).catch((err) =>
      setJoinError(
        (err as { code?: string })?.code === 'permission-denied'
          ? 'Bu yarışmaya katılamadın. Sınıfta olduğundan ve yarışmanın bitmediğinden emin ol.'
          : 'Yarışmaya bağlanırken bir sorun oldu.'
      )
    );
    return watchMe(classId, sessionId, profile.uid, setMe);
  }, [classId, sessionId, profile]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const qi = session?.questionIndex ?? -1;
  if (session?.status === 'question' && !shownAt.current.has(qi)) shownAt.current.set(qi, now);
  const myChoice = session ? (choices[qi] ?? null) : null;
  const remaining =
    session?.status === 'question'
      ? Math.max(0, Math.ceil(((shownAt.current.get(qi) ?? now) + session.durationSec * 1000 - now) / 1000))
      : 0;

  // Cevap açıklanınca bir kez titreşim ve yanlışı sakla.
  useEffect(() => {
    if (session?.status !== 'reveal' || !session.reveal || !me || lastFeelFor.current === qi) return;
    lastFeelFor.current = qi;
    const choice = choices[qi];
    const right = choice === session.reveal.correctIndex;
    if (choice !== undefined) (right ? feel.good : feel.bad)();
    if (!right && session.question)
      mistakes.current.set(qi, {
        prompt: session.question.prompt,
        correctAnswer: session.question.options[session.reveal.correctIndex] ?? '',
        given: choice !== undefined ? (session.question.options[choice] ?? null) : null,
      });
  }, [session, me, qi, choices]);

  // Bitince XP, seri, lig ve sınıf takibi bir kez kaydedilir.
  useEffect(() => {
    if (session?.status !== 'finished' || !me || !profile || saved.current) return;
    saved.current = true;
    feel.combo();
    completeGame(profile, {
      gameType: 'quiz',
      gameKey: `canli-${sessionId}`,
      title: `Canlı Yarışma · ${session.title}`,
      subject: session.subject,
      grade: null,
      categoryId: session.categoryId ?? undefined,
      score: me.score,
      stars: quizStars(me.correct, session.questionCount),
      correct: me.correct,
      total: session.questionCount,
      durationMs: 0,
      mistakes: [...mistakes.current.values()],
    })
      .then(setReward)
      .catch(() => undefined);
  }, [session, me, profile, sessionId]);

  const choose = async (index: number) => {
    if (!session || !me || session.status !== 'question' || myChoice !== null || sending) return;
    feel.tap();
    setSending(true);
    setAnswerError(null);
    setChoices((c) => ({ ...c, [qi]: index }));
    try {
      await answerLive(classId, sessionId, qi, index, me.uid);
    } catch {
      setAnswerError('Cevabın yetişmedi, süre dolmuş olabilir.');
      setChoices((c) => {
        const n = { ...c };
        delete n[qi];
        return n;
      });
    } finally {
      setSending(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <ScrollView style={s.stage} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: session?.title ?? 'Canlı yarışma' }} />
      {session === undefined ? (
        <Text style={s.muted}>Bağlanıyor…</Text>
      ) : session === null ? (
        <View style={s.center}>
          <Text style={s.emoji}>🔎</Text>
          <Text style={s.h2}>Yarışma bulunamadı</Text>
          <Text style={s.muted}>Yarışma bitmiş ya da bu sınıfta değilsin.</Text>
          <Button label="Geri dön" variant="ghost" onPress={back} />
        </View>
      ) : joinError ? (
        <View style={s.center}>
          <Text style={s.emoji}>🚪</Text>
          <Text style={s.muted}>{joinError}</Text>
          <Button label="Geri dön" variant="ghost" onPress={back} />
        </View>
      ) : (
        <>
          {me ? <Text style={s.badge}>⭐ {me.score} puan</Text> : null}
          {session.status === 'lobby' ? (
            <View style={s.center}>
              <Text style={s.emoji}>🎮</Text>
              <Text style={s.h2}>Hazırsın{me ? `, ${me.displayName}` : ''}!</Text>
              <Text style={s.muted}>Öğretmenin yarışmayı başlatınca soru burada görünecek.</Text>
              <Text style={s.muted}>
                {session.questionCount} soru · her biri {session.durationSec} saniye · hızlı ve doğru olan kazanır
              </Text>
            </View>
          ) : null}

          {session.status === 'question' && session.question ? (
            <>
              <View style={s.qHead}>
                <Text style={s.badge}>
                  Soru {qi + 1}/{session.questionCount}
                </Text>
                <Text style={[s.timer, remaining <= 5 ? { color: '#f87171' } : null]}>{remaining}</Text>
              </View>
              <ProgressBar pct={(remaining / session.durationSec) * 100} />
              <Text style={s.prompt}>{session.question.prompt}</Text>
              {myChoice === null ? (
                <View style={s.grid}>
                  {session.question.options.map((o, i) => (
                    <View key={i} style={{ width: '48.5%' }}>
                      <PressableScale
                        onPress={() => choose(i)}
                        disabled={sending}
                        style={[s.opt, { backgroundColor: LIVE_COLORS[i] }]}>
                        <Text style={s.shape}>{LIVE_SHAPES[i]}</Text>
                        <Text style={s.optText}>{o}</Text>
                      </PressableScale>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={s.center}>
                  <Text style={s.emoji}>⏳</Text>
                  <Text style={s.h2}>Cevabın gönderildi!</Text>
                  <Text style={s.muted}>
                    Seçtiğin: {LIVE_SHAPES[myChoice]} {session.question.options[myChoice]}
                  </Text>
                </View>
              )}
              {answerError ? <Text style={s.err}>{answerError}</Text> : null}
            </>
          ) : null}

          {session.status === 'reveal'
            ? (() => {
                const choice = choices[qi];
                const right = choice === session.reveal?.correctIndex;
                return (
                  <View
                    style={[
                      s.center,
                      s.result,
                      { backgroundColor: right ? 'rgba(22,163,74,0.25)' : 'rgba(225,29,72,0.18)' },
                    ]}>
                    <Text style={s.emoji}>{choice === undefined ? '⌛' : right ? '🎉' : '💪'}</Text>
                    <Text style={s.h2}>
                      {choice === undefined ? 'Bu soruda cevap vermedin' : right ? 'Doğru!' : 'Bu sefer olmadı'}
                    </Text>
                    {right && me?.lastGained ? <Text style={s.gain}>+{me.lastGained} puan</Text> : null}
                    {session.question && session.reveal ? (
                      <Text style={s.muted}>Doğru cevap: {session.question.options[session.reveal.correctIndex]}</Text>
                    ) : null}
                    {!right && session.reveal?.explanation ? (
                      <Text style={s.muted}>💡 {session.reveal.explanation}</Text>
                    ) : null}
                    {me?.rank ? (
                      <Text style={s.rank}>
                        Sıran: {me.rank}. · Toplam {me.score} puan
                      </Text>
                    ) : null}
                  </View>
                );
              })()
            : null}

          {session.status === 'finished' ? (
            <View style={s.center}>
              <Text style={s.emoji}>
                {me?.rank === 1 ? '🥇' : me?.rank === 2 ? '🥈' : me?.rank === 3 ? '🥉' : '🏅'}
              </Text>
              <Text style={s.h2}>Yarışma bitti!</Text>
              {me ? (
                <Text style={s.rank}>
                  {me.rank ? `${me.rank}. oldun` : 'Katıldın'} · {me.score} puan · {me.correct}/{session.questionCount}{' '}
                  doğru
                </Text>
              ) : null}
              {reward ? (
                <Text style={s.gain}>
                  +{reward.xpGained} XP{reward.streakDays > 1 ? ` · 🔥 ${reward.streakDays} gün seri` : ''}
                </Text>
              ) : null}
              <View style={{ alignSelf: 'stretch', gap: 4 }}>
                {session.leaderboard.slice(0, 5).map((e, i) => (
                  <View
                    key={e.uid}
                    style={[s.row, e.uid === me?.uid ? { backgroundColor: 'rgba(129,140,248,0.3)' } : null]}>
                    <Text style={s.rankN}>{i + 1}</Text>
                    <Text style={s.name} numberOfLines={1}>
                      {e.name}
                    </Text>
                    <Text style={s.score}>{e.score}</Text>
                  </View>
                ))}
              </View>
              <Button label="Panele dön" onPress={back} />
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  stage: { flex: 1, backgroundColor: '#0b1020' },
  content: { padding: space.lg, gap: space.md, flexGrow: 1 },
  center: { alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  emoji: { fontSize: 56 },
  h2: { color: '#fff', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  muted: { color: 'rgba(255,255,255,0.75)', fontSize: font.small, textAlign: 'center' },
  err: { color: '#fca5a5', fontWeight: '700', textAlign: 'center' },
  badge: {
    alignSelf: 'flex-start',
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  qHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { color: '#fff', fontSize: 40, fontWeight: '900' },
  prompt: { color: '#fff', fontSize: 22, fontWeight: '900', textAlign: 'center', marginVertical: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  opt: {
    minHeight: 110,
    padding: space.md,
    borderRadius: radius.lg,
    gap: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shape: { color: '#fff', fontSize: 28, fontWeight: '900' },
  optText: { color: '#fff', fontSize: font.body, fontWeight: '800', textAlign: 'center' },
  result: { borderRadius: radius.lg, padding: space.lg },
  gain: { color: '#4ade80', fontSize: 20, fontWeight: '900' },
  rank: { color: '#fff', fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 8, borderRadius: radius.md },
  rankN: { color: '#fbbf24', fontWeight: '900', width: 22 },
  name: { color: '#fff', fontWeight: '800', flex: 1 },
  score: { color: '#fff', fontWeight: '900' },
}));
