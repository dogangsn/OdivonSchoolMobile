import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { feel } from '@/features/games/kit';
import { LIVE_COLORS, LIVE_SHAPES } from '@/features/live/kit';
import {
  finishLive,
  liveAnswers,
  liveQuestions,
  openQuestion,
  questionStartedAt,
  revealLive,
  watchAnswerCount,
  watchPlayers,
  watchSession,
} from '@/lib/live';
import { LIVE_GRACE_SEC, rankPlayers, scoreQuestion, toMillis } from '@/shared/core/live-scoring';
import type { LivePlayer, LiveQuestion, LiveSession } from '@/shared/models/live';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar } from '@/ui';
import { showDialog } from '@/ui/dialog';

/**
 * /ogretmen/canli/:classId/:sessionId (web LiveHost): öğretmenin ekranı yarışmayı yönetir;
 * soruyu açar, süre dolunca ya da herkes cevaplayınca kapatır, puanlar ve ilerler.
 */
export default function LiveHost() {
  const { classId, sessionId } = useLocalSearchParams<{ classId: string; sessionId: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<LiveSession | null | undefined>(undefined);
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [answered, setAnswered] = useState(0);
  const [questions, setQuestions] = useState<LiveQuestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [deadline, setDeadline] = useState<number | null>(null);
  const revealing = useRef(false);
  const failedAt = useRef(-1);

  useEffect(() => watchSession(classId, sessionId, setSession), [classId, sessionId]);
  useEffect(() => watchPlayers(classId, sessionId, setPlayers), [classId, sessionId]);
  const qIndex = session?.status === 'question' ? session.questionIndex : -1;
  useEffect(() => {
    if (qIndex < 0) return setAnswered(0);
    return watchAnswerCount(classId, sessionId, qIndex, setAnswered);
  }, [classId, sessionId, qIndex]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    liveQuestions(classId, sessionId)
      .then(setQuestions)
      .catch((err) => setError(`Sorular yüklenemedi: ${(err as Error)?.message ?? err}`));
    return () => clearInterval(timer);
  }, [classId, sessionId]);
  // Yeniden açılışta geri sayımı sunucu başlangıç saatinden kur.
  useEffect(() => {
    if (session?.status === 'question' && deadline === null) {
      const started = toMillis(session.question?.startedAt);
      if (started) setDeadline(started + session.durationSec * 1000);
    }
    if (session && session.status !== 'question' && deadline !== null) setDeadline(null);
  }, [session, deadline]);

  const current = session && session.questionIndex >= 0 ? (questions[session.questionIndex] ?? null) : null;
  const remaining = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
  const isLast = !!session && session.questionIndex + 1 >= session.questionCount;
  const ranked = rankPlayers(Object.fromEntries(players.map((p) => [p.uid, { ...p }])));

  const reveal = async () => {
    if (!session || !current || revealing.current) return;
    revealing.current = true;
    try {
      const startedAt = toMillis(session.question?.startedAt) ?? (await questionStartedAt(classId, sessionId));
      const answers = await liveAnswers(classId, sessionId, session.questionIndex);
      const result = scoreQuestion(
        Object.fromEntries(players.map((p) => [p.uid, p])),
        answers,
        current,
        startedAt ?? 0,
        session.durationSec
      );
      await revealLive(
        classId,
        sessionId,
        { correctIndex: current.correctIndex, counts: result.counts, explanation: current.explanation },
        result.leaderboard,
        rankPlayers(result.players)
      );
      setDeadline(null);
      feel.good();
    } catch (err) {
      failedAt.current = session.questionIndex;
      setError(`Cevaplar puanlanamadı: ${(err as Error)?.message ?? err}. Tekrar denemek için "Cevabı göster"e basın.`);
    } finally {
      revealing.current = false;
    }
  };

  // Süre (+ tolerans) dolunca ya da herkes cevaplayınca soruyu kapat.
  useEffect(() => {
    if (!session || session.status !== 'question' || deadline === null || session.questionIndex === failedAt.current)
      return;
    const allIn = players.length > 0 && answered >= players.length;
    if (allIn || now >= deadline + LIVE_GRACE_SEC * 1000) void reveal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, answered, deadline, session, players.length]);

  const open = async (index: number) => {
    const q = questions[index];
    if (!session || !q || busy) return;
    setBusy(true);
    setError(null);
    try {
      await openQuestion(classId, sessionId, index, q, session.durationSec, players.length);
      setDeadline(Date.now() + session.durationSec * 1000);
      feel.tap();
    } catch (err) {
      setError(`Soru açılamadı: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  };

  const finish = async (ask: boolean) => {
    if (!session || busy) return;
    const go = async () => {
      setBusy(true);
      try {
        const top = ranked
          .slice(0, 10)
          .map((p) => ({ uid: p.uid, name: p.displayName, score: p.score, correct: p.correct, gained: p.lastGained }));
        await finishLive(classId, sessionId, top);
        feel.combo();
      } catch (err) {
        setError(`Yarışma bitirilemedi: ${(err as Error)?.message ?? err}`);
      } finally {
        setBusy(false);
      }
    };
    if (!ask) return go();
    showDialog('Yarışma şimdi bitirilsin mi?', undefined, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Bitir', style: 'destructive', onPress: () => void go() },
    ]);
  };

  const next = () => (isLast ? finish(false) : open((session?.questionIndex ?? -1) + 1));
  const revealNow = () => {
    failedAt.current = -1;
    void reveal();
  };

  if (session === undefined)
    return (
      <View style={[s.stage, { padding: space.xl }]}>
        <Text style={s.muted}>Yükleniyor…</Text>
      </View>
    );
  if (session === null)
    return (
      <View style={[s.stage, { padding: space.xl, gap: space.md }]}>
        <Text style={s.h1}>🔎 Yarışma bulunamadı</Text>
        <Button label="Sınıfa dön" variant="ghost" onPress={() => router.back()} />
      </View>
    );

  const reveal_ = session.reveal;
  const maxCount = Math.max(1, ...(reveal_?.counts ?? [0]));

  return (
    <ScrollView style={s.stage} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: session.title }} />
      <View style={s.top}>
        <Text style={[s.badge, session.status !== 'finished' ? { backgroundColor: '#e11d48' } : null]}>
          {session.status === 'finished' ? 'Bitti' : 'CANLI'}
        </Text>
        <Text style={s.muted}>👥 {players.length} öğrenci</Text>
      </View>
      {error ? <Text style={s.err}>{error}</Text> : null}

      {session.status === 'lobby' ? (
        <View style={s.center}>
          <Text style={{ fontSize: 56 }}>🏁</Text>
          <Text style={s.h1}>{session.title}</Text>
          <Text style={s.muted}>
            Öğrenciler panellerinde çıkan "Canlı yarışmaya katıl" düğmesine bassın. {session.questionCount} soru, her
            biri {session.durationSec} saniye.
          </Text>
          <View style={s.chips}>
            {players.length ? (
              [...players]
                .sort((a, b) => a.joinedAt - b.joinedAt)
                .map((p) => (
                  <Text key={p.uid} style={s.chip}>
                    {p.displayName}
                  </Text>
                ))
            ) : (
              <Text style={s.muted}>Öğrenciler bekleniyor…</Text>
            )}
          </View>
          <Button
            label="Yarışmayı başlat"
            icon="play"
            busy={busy}
            disabled={!players.length || !questions.length}
            onPress={() => open(0)}
          />
        </View>
      ) : null}

      {session.status === 'question' && current ? (
        <>
          <View style={s.qHead}>
            <Text style={s.badge}>
              Soru {session.questionIndex + 1}/{session.questionCount}
            </Text>
            <Text style={[s.timer, remaining <= 5 ? { color: '#f87171' } : null]}>{remaining}</Text>
            <Text style={s.badge}>
              ✋ {answered}/{players.length}
            </Text>
          </View>
          <ProgressBar pct={(remaining / session.durationSec) * 100} />
          <Text style={s.prompt}>{current.prompt}</Text>
          {current.options.map((o, i) => (
            <View key={i} style={[s.opt, { backgroundColor: LIVE_COLORS[i] }]}>
              <Text style={s.shape}>{LIVE_SHAPES[i]}</Text>
              <Text style={s.optText}>{o}</Text>
            </View>
          ))}
          <Button label="Cevabı göster" variant="ghost" onPress={revealNow} />
        </>
      ) : null}

      {session.status === 'reveal' && current ? (
        <>
          <Text style={s.badge}>
            Soru {session.questionIndex + 1}/{session.questionCount}
          </Text>
          <Text style={[s.prompt, { fontSize: 18 }]}>{current.prompt}</Text>
          {current.options.map((o, i) => {
            const right = i === current.correctIndex;
            const n = reveal_?.counts[i] ?? 0;
            return (
              <View key={i} style={[s.opt, { backgroundColor: right ? '#16a34a' : 'rgba(255,255,255,0.08)' }]}>
                <Text style={s.shape}>{right ? '✓' : LIVE_SHAPES[i]}</Text>
                <Text style={[s.optText, { flex: 1 }]}>{o}</Text>
                <View style={[s.countBar, { width: 16 + (n / maxCount) * 50 }]} />
                <Text style={s.count}>{n}</Text>
              </View>
            );
          })}
          {current.explanation ? <Text style={s.muted}>💡 {current.explanation}</Text> : null}
          <Card style={s.board}>
            <Text style={s.boardTitle}>🏆 İlk 5</Text>
            {session.leaderboard.slice(0, 5).map((e, i) => (
              <View key={e.uid} style={s.row}>
                <Text style={s.rank}>{i + 1}</Text>
                <Text style={s.name} numberOfLines={1}>
                  {e.name}
                </Text>
                {e.gained ? <Text style={s.gain}>+{e.gained}</Text> : null}
                <Text style={s.score}>{e.score}</Text>
              </View>
            ))}
          </Card>
          {players.length ? (
            <Card style={s.board}>
              <Text style={s.boardTitle}>🏁 Sınıf Koşusu</Text>
              {ranked.slice(0, 10).map((p) => (
                <View key={p.uid} style={{ gap: 2 }}>
                  <Text style={s.muted} numberOfLines={1}>
                    {p.displayName}
                  </Text>
                  <View style={s.lane}>
                    <View
                      style={[
                        s.runner,
                        { width: `${Math.max(4, (p.correct / Math.max(1, session.questionCount)) * 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}
          <Button label={isLast ? '🏁 Sonuçları göster' : 'Sonraki soru →'} busy={busy} onPress={next} />
        </>
      ) : null}

      {session.status === 'finished' ? (
        <View style={s.center}>
          <Text style={s.h1}>🎉 Tebrikler!</Text>
          <View style={s.podium}>
            {[1, 0, 2].map((i) => {
              const p = ranked[i];
              if (!p) return <View key={i} style={{ flex: 1 }} />;
              const h = [120, 90, 70][i];
              return (
                <View key={p.uid} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <Text style={s.name} numberOfLines={1}>
                    {p.displayName}
                  </Text>
                  <View style={[s.step, { height: h, backgroundColor: ['#f59e0b', '#94a3b8', '#b45309'][i] }]}>
                    <Text style={s.stepN}>{i + 1}</Text>
                    <Text style={s.muted}>{p.score} puan</Text>
                  </View>
                </View>
              );
            })}
          </View>
          <Card style={[s.board, { alignSelf: 'stretch' }]}>
            {ranked.map((p) => (
              <View key={p.uid} style={s.row}>
                <Text style={s.rank}>{p.rank}</Text>
                <Text style={s.name} numberOfLines={1}>
                  {p.displayName}
                </Text>
                <Text style={s.muted}>
                  {p.correct}/{session.questionCount}
                </Text>
                <Text style={s.score}>{p.score}</Text>
              </View>
            ))}
          </Card>
          <Button label="Sınıfa dön" onPress={() => router.back()} />
        </View>
      ) : null}

      {session.status === 'question' || session.status === 'reveal' ? (
        <Button label="Yarışmayı bitir" variant="danger" onPress={() => finish(true)} />
      ) : null}
      {questions.length === 0 && !error ? <Muted>Sorular yükleniyor…</Muted> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  stage: { flex: 1, backgroundColor: '#0b1020' },
  content: { padding: space.lg, gap: space.md },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  muted: { color: 'rgba(255,255,255,0.7)', fontSize: font.small, textAlign: 'center' },
  err: { color: '#fca5a5', fontWeight: '700', fontSize: font.small },
  h1: { color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  center: { alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  chip: {
    color: '#fff',
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(99,102,241,0.35)',
    overflow: 'hidden',
  },
  qHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { color: '#fff', fontSize: 40, fontWeight: '900' },
  prompt: { color: '#fff', fontSize: 22, fontWeight: '900', textAlign: 'center', marginVertical: space.sm },
  opt: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg },
  shape: { color: '#fff', fontSize: 22, fontWeight: '900', width: 26, textAlign: 'center' },
  optText: { color: '#fff', fontSize: font.body, fontWeight: '800', flexShrink: 1 },
  countBar: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.6)' },
  count: { color: '#fff', fontWeight: '900', width: 28, textAlign: 'right' },
  board: { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.1)' },
  boardTitle: { color: '#fff', fontWeight: '900', fontSize: font.body },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  rank: { color: '#fbbf24', fontWeight: '900', width: 22 },
  name: { color: '#fff', fontWeight: '800', flex: 1 },
  gain: { color: '#4ade80', fontWeight: '900' },
  score: { color: '#fff', fontWeight: '900', minWidth: 48, textAlign: 'right' },
  lane: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  runner: { height: 10, borderRadius: 5, backgroundColor: '#818cf8' },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, alignSelf: 'stretch' },
  step: {
    alignSelf: 'stretch',
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepN: { color: '#fff', fontSize: 28, fontWeight: '900' },
}));
