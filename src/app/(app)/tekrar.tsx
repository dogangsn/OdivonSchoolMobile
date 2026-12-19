import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { answeredPool, completeGame, questionsByIds, questionsForCategory, recordLearning, shuffle, watchOutcomeStats, watchReviewCards } from '@/lib/study';
import { FREE_DAILY_REVIEW_CARDS, isUnlimited, startOfToday } from '@/shared/core/entitlements';
import { dueCards, MASTERY_LABELS, outcomeMastery, weakestOutcomes } from '@/shared/core/learning';
import type { GameMistake, GameReward } from '@/shared/games/game-models';
import { quizStars } from '@/shared/games/scoring';
import type { OutcomeStat, ReviewCard } from '@/shared/models/learning';
import type { Question } from '@/shared/models/question';
import { font, pctColor, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, IconBadge, Muted, ProgressBar, SectionTitle, StatTile } from '@/ui';
import { Explanation, QuestionCard } from '@/ui/question';

const PRACTICE_SIZE = 5;
const USED_KEY = 'odivon_review_used_v1';

/** Ücretsiz pakette bugün tekrar edilen kart sayısı (web ile aynı anahtar). */
function usedToday(uid: string): number {
  try {
    const raw = JSON.parse(localStorage.getItem(USED_KEY) ?? '{}');
    return raw.uid === uid && raw.day === startOfToday() ? Number(raw.n) || 0 : 0;
  } catch {
    return 0;
  }
}

function addUsed(uid: string, n: number) {
  try {
    localStorage.setItem(USED_KEY, JSON.stringify({ uid, day: startOfToday(), n: usedToday(uid) + n }));
  } catch {
    /* depolama yok */
  }
}

type Mode = 'home' | 'loading' | 'play' | 'done';

/** Akıllı tekrar (web /tekrar): günün tekrarı ve zayıf kazanım alıştırması. */
export default function SmartReview() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  const [stats, setStats] = useState<OutcomeStat[]>([]);
  const [mode, setMode] = useState<Mode>('home');
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [reward, setReward] = useState<GameReward | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const log = useRef<{ q: Question; correct: boolean; chosen: string }[]>([]);
  const mistakes = useRef<GameMistake[]>([]);
  const startedAt = useRef(0);
  const uid = profile?.uid;

  useEffect(() => {
    if (!uid) return;
    const a = watchReviewCards(uid, setCards);
    const b = watchOutcomeStats(uid, setStats);
    return () => {
      a();
      b();
    };
  }, [uid]);

  const now = useMemo(() => Date.now(), [tick, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const due = useMemo(() => dueCards(cards ?? [], now), [cards, now]);
  const weak = useMemo(() => weakestOutcomes(stats), [stats]);
  const unlimited = isUnlimited(profile);
  const left = !uid || unlimited ? null : Math.max(0, FREE_DAILY_REVIEW_CARDS - usedToday(uid));
  const nextDue = useMemo(() => {
    const later = (cards ?? []).filter((c) => c.dueAt > now).sort((x, y) => x.dueAt - y.dueAt);
    return later[0]?.dueAt ?? null;
  }, [cards, now]);
  const counts = useMemo(() => {
    const c = { mastered: 0, learning: 0, weak: 0, none: 0 };
    for (const st of stats) c[outcomeMastery(st)]++;
    return c;
  }, [stats]);

  async function start(name: string, load: () => Promise<Question[]>) {
    setMode('loading');
    setError(null);
    try {
      const qs = await load();
      if (!qs.length) {
        setError('Bu sorular artık havuzda yok. Başka bir kazanım seç.');
        setMode('home');
        return false;
      }
      setQuestions(qs.map((q) => ({ ...q, options: shuffle(q.options) })));
      setTitle(name);
      setIndex(0);
      setPicked(null);
      setCorrect(0);
      setReward(null);
      log.current = [];
      mistakes.current = [];
      startedAt.current = Date.now();
      setMode('play');
      return true;
    } catch {
      setError('Sorular yüklenemedi. İnternet bağlantını kontrol et.');
      setMode('home');
      return false;
    }
  }

  async function startReview() {
    let ids = due.map((c) => c.questionId);
    if (left !== null) ids = ids.slice(0, left);
    if (!ids.length || !uid) return;
    const ok = await start('Günün tekrarı', () => questionsByIds(ids));
    if (ok && left !== null) {
      addUsed(uid, ids.length);
      setTick((n) => n + 1);
    }
  }

  function practice(code: string, categoryId: string) {
    start(`Kazanım alıştırması · ${code}`, async () => {
      const pool = await questionsForCategory(categoryId, 60);
      const exact = pool.filter((q) => q.outcomeCode?.trim() === code);
      return (exact.length >= 2 ? exact : pool).slice(0, PRACTICE_SIZE);
    });
  }

  const q = questions[index];

  function choose(optionId: string) {
    if (!q || picked) return;
    setPicked(optionId);
    const right = optionId === q.correctOptionId;
    log.current.push({ q, correct: right, chosen: optionId });
    if (Platform.OS !== 'web')
      Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
    if (right) setCorrect((n) => n + 1);
    else
      mistakes.current.push({
        prompt: q.prompt,
        correctAnswer: q.options.find((o) => o.id === q.correctOptionId)?.text ?? '',
        given: q.options.find((o) => o.id === optionId)?.text ?? null,
      });
  }

  async function next() {
    if (!picked) return;
    if (index < questions.length - 1) {
      setIndex((i) => i + 1);
      setPicked(null);
      return;
    }
    setMode('done');
    if (!profile) return;
    const total = questions.length;
    const right = log.current.filter((l) => l.correct).length;
    await recordLearning(profile, log.current.map((a) => answeredPool(a.q, a.correct, a.chosen)), 'tekrar');
    try {
      setReward(
        await completeGame(profile, {
          gameType: 'quiz',
          gameKey: 'akilli-tekrar',
          title: `Akıllı Tekrar · ${title}`,
          subject: questions[0]?.subject ?? '',
          grade: profile.grade ?? null,
          score: right * 100,
          stars: quizStars(right, total),
          correct: right,
          total,
          durationMs: Date.now() - startedAt.current,
          mistakes: mistakes.current,
        })
      );
    } catch (err) {
      console.warn('[tekrar] reward', err);
    }
  }

  if (mode === 'loading') {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>Sorular hazırlanıyor...</Muted>
      </View>
    );
  }

  if (mode === 'play' && q) {
    return (
      <View style={{ flex: 1, backgroundColor: t.c.background }}>
        <View style={s.progressWrap}>
          <View style={{ flex: 1 }}>
            <ProgressBar pct={((index + (picked ? 1 : 0)) / questions.length) * 100} height={8} color={t.c.info} />
          </View>
          <Text style={s.counter}>
            {index + 1}/{questions.length}
          </Text>
        </View>
        <ScrollView contentContainerStyle={s.content}>
          <Muted>{title}</Muted>
          <QuestionCard q={q} number={index + 1} picked={picked} revealed={!!picked} onPick={choose} />
          {picked ? <Explanation q={q} correct={picked === q.correctOptionId} /> : null}
        </ScrollView>
        <View style={[s.bar, { paddingBottom: insets.bottom + space.md }]}>
          <Button
            label={index < questions.length - 1 ? 'Sonraki' : 'Bitir'}
            icon={index < questions.length - 1 ? 'arrow-forward' : 'flag'}
            onPress={next}
            disabled={!picked}
          />
        </View>
      </View>
    );
  }

  if (mode === 'done') {
    const total = questions.length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Animated.View entering={ZoomIn.springify().damping(12)} style={[s.ring, { borderColor: pctColor(t, pct) }]}>
          <Text style={[s.ringPct, { color: pctColor(t, pct) }]}>
            {correct}/{total}
          </Text>
          <Text style={s.ringSub}>doğru</Text>
        </Animated.View>
        <Text style={s.verdict}>{title} bitti</Text>
        {reward ? (
          <View style={s.row}>
            <StatTile index={1} value={`+${reward.xpGained}`} label="XP" icon="star" fg={t.c.warning} bg={t.c.warningSoft} />
            <StatTile index={2} value={reward.streakDays} label="günlük seri" icon="flame" fg={t.c.danger} bg={t.c.dangerSoft} />
            <StatTile index={3} value={reward.level} label="seviye" icon="trophy" fg={t.c.accent} bg={t.c.accentSoft} />
          </View>
        ) : (
          <ActivityIndicator color={t.c.primary} />
        )}
        {reward?.newBadges.length ? (
          <Card index={4}>
            <Text style={s.cardTitle}>Yeni rozet!</Text>
            {reward.newBadges.map((b) => (
              <Text key={b.id} style={{ color: t.c.text, fontWeight: '700' }}>
                {b.emoji} {b.title}
              </Text>
            ))}
          </Card>
        ) : null}
        <Muted>Doğru bildiğin kartlar daha ileri bir güne, yanlışların yarına planlandı.</Muted>
        <Button label="Tekrar ekranına dön" icon="arrow-back" onPress={() => setMode('home')} />
      </ScrollView>
    );
  }

  const dueShown = left === null ? due.length : Math.min(due.length, left);
  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
      <View style={s.content}>
        <Muted>Yanlış yaptığın sorular unutmadan önce geri gelir.</Muted>
        <Card index={0}>
          <View style={s.head}>
            <IconBadge name="repeat" fg={t.c.info} bg={t.c.infoSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Günün tekrarı</Text>
              <Muted>
                {cards === null
                  ? 'Kartların yükleniyor...'
                  : due.length === 0
                    ? nextDue
                      ? `Bugün kart yok. Sıradaki tekrar ${new Date(nextDue).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}.`
                      : 'Henüz tekrar kartın yok. Test çözdükçe yanlışların buraya gelir.'
                    : `${due.length} kartın tekrar zamanı geldi.`}
              </Muted>
            </View>
          </View>
          {left !== null && due.length > 0 ? (
            <Muted>
              Ücretsiz pakette günde {FREE_DAILY_REVIEW_CARDS} kart. Bugün kalan: {left}.
            </Muted>
          ) : null}
          <Button label={dueShown ? `${dueShown} kartla başla` : 'Bugünlük bitti'} icon="play" onPress={startReview} disabled={!dueShown} />
          {cards !== null && cards.length === 0 ? (
            <Button variant="ghost" label="Test çöz" icon="create-outline" onPress={() => router.push('/test')} />
          ) : null}
        </Card>

        {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}

        {stats.length ? (
          <>
            <SectionTitle>Kazanımların</SectionTitle>
            <View style={s.row}>
              <StatTile index={1} value={counts.mastered} label={MASTERY_LABELS.mastered} icon="ribbon" fg={t.c.success} bg={t.c.successSoft} />
              <StatTile index={2} value={counts.learning} label={MASTERY_LABELS.learning} icon="trending-up" fg={t.c.warning} bg={t.c.warningSoft} />
              <StatTile index={3} value={counts.weak} label={MASTERY_LABELS.weak} icon="alert-circle" fg={t.c.danger} bg={t.c.dangerSoft} />
            </View>
          </>
        ) : null}

        {weak.length ? (
          <>
            <SectionTitle>Zorlandığın kazanımlar</SectionTitle>
            {weak.map((w, i) => {
              const pct = w.total ? Math.round((w.correct / w.total) * 100) : 0;
              return (
                <Card key={`${w.categoryId}-${w.code}`} index={i + 4}>
                  <View style={s.head}>
                    <Text style={[s.cardTitle, { flex: 1 }]}>{w.code}</Text>
                    <Text style={{ color: pctColor(t, pct), fontWeight: '900' }}>%{pct}</Text>
                  </View>
                  <ProgressBar pct={pct} color={pctColor(t, pct)} height={6} />
                  <Muted>
                    {w.correct}/{w.total} doğru
                  </Muted>
                  <Button variant="ghost" label={`${PRACTICE_SIZE} soruluk alıştırma`} icon="barbell-outline" onPress={() => practice(w.code, w.categoryId)} />
                </Card>
              );
            })}
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md },
  counter: { fontSize: font.small, fontWeight: '900', color: t.c.textMuted },
  bar: { paddingHorizontal: space.lg, paddingTop: space.md, backgroundColor: t.c.surface, borderTopWidth: 1, borderTopColor: t.c.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  row: { flexDirection: 'row', gap: space.sm },
  ring: { alignSelf: 'center', width: 160, height: 160, borderRadius: 80, borderWidth: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.surface, marginTop: space.md },
  ringPct: { fontSize: 36, fontWeight: '900' },
  ringSub: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted },
  verdict: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' },
}));
