import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { guestQuota, useGuestTest, type GuestQuota } from '@/lib/guest';
import { removeBookmark, saveBookmark, watchBookmarks } from '@/lib/panel';
import {
  answeredPool,
  attemptsCountSince,
  categoryById,
  pickQuestions,
  recordLearning,
  recordProgress,
  recordStudy,
  saveAttempt,
} from '@/lib/study';
import { FREE_DAILY_TESTS, isUnlimited, startOfToday } from '@/shared/core/entitlements';
import { rotationNote } from '@/shared/core/question-rotation';
import { categoryEntry } from '@/shared/core/tracking';
import type { Question } from '@/shared/models/question';
import type { AnsweredQuestion } from '@/shared/models/test-attempt';
import type { TestCategory } from '@/shared/models/test-category';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, IconBadge, Muted, PressableScale, ProgressBar, StatTile } from '@/ui';
import { Explanation, QuestionCard } from '@/ui/question';

type Phase = 'loading' | 'limit' | 'empty' | 'play' | 'saving' | 'done' | 'error';

function feedback(ok: boolean) {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(
    ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
  ).catch(() => {});
}

/** Konu testi (web /test/:id): 10 soru, cevap kontrolü, açıklama, sonuç. */
export default function SolveScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { profile, firebaseUser } = useAuth();
  const guest = !firebaseUser;
  const [guestLeft, setGuestLeft] = useState<GuestQuota | null>(null);
  const [starred, setStarred] = useState<Set<string>>(new Set());
  useEffect(
    () =>
      profile?.uid ? watchBookmarks(profile.uid, (l) => setStarred(new Set(l.map((b) => b.questionId)))) : undefined,
    [profile?.uid]
  );
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>('loading');
  const [category, setCategory] = useState<TestCategory | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<AnsweredQuestion[]>([]);
  const [xp, setXp] = useState<number | null>(null);
  const [showWrong, setShowWrong] = useState(false);
  const [round, setRound] = useState(0);
  const startedAt = useRef(Date.now());
  const qStartedAt = useRef(Date.now());
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (!profile && !guest) return;
    let live = true;
    (async () => {
      setPhase('loading');
      try {
        categoryById(id)
          .then((c) => live && setCategory(c))
          .catch(() => undefined);
        if (guest) {
          // Misafir: web'deki gibi günlük hak (telefon + sunucu sayacı).
          const quota = await guestQuota();
          if (live) setGuestLeft(quota);
          if (quota.remaining <= 0) {
            if (live) setPhase('limit');
            return;
          }
        } else if (profile && !isUnlimited(profile)) {
          const used = await attemptsCountSince(profile.uid, startOfToday()).catch(() => 0);
          if (used >= FREE_DAILY_TESTS) {
            if (live) setPhase('limit');
            return;
          }
        }
        const pick = await pickQuestions(profile?.uid ?? '', id);
        if (!live) return;
        setQuestions(pick.questions);
        setNote(rotationNote(pick));
        setIndex(0);
        setPicked(null);
        setChecked(false);
        setAnswers([]);
        setXp(null);
        setShowWrong(false);
        startedAt.current = Date.now();
        qStartedAt.current = Date.now();
        setPhase(pick.questions.length ? 'play' : 'empty');
      } catch (err) {
        console.warn('[solve] load', err);
        if (live) setPhase('error');
      }
    })();
    return () => {
      live = false;
    };
    // profile.uid değişmedikçe yeniden yükleme (profil her XP yazımında güncellenir).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, profile?.uid, guest, round]);

  const q = questions[index];
  const last = index === questions.length - 1;

  function answer(optionId: string | null) {
    if (!q) return null;
    const ok = optionId !== null && optionId === q.correctOptionId;
    const entry: AnsweredQuestion = {
      questionId: q.id,
      selectedOptionId: optionId,
      isCorrect: ok,
      timeSpentSeconds: Math.round((Date.now() - qStartedAt.current) / 1000),
    };
    const next = [...answers, entry];
    setAnswers(next);
    return next;
  }

  function check() {
    if (!picked || checked) return;
    answer(picked);
    setChecked(true);
    feedback(picked === q.correctOptionId);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250);
  }

  function skip() {
    if (checked) return;
    const next = answer(null);
    if (next) advance(next);
  }

  function advance(list = answers) {
    if (last) {
      finish(list);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setChecked(false);
    qStartedAt.current = Date.now();
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  async function finish(list: AnsweredQuestion[]) {
    if (guest) {
      setPhase('saving');
      setGuestLeft(await useGuestTest());
      setPhase('done');
      return;
    }
    if (!profile) return;
    setPhase('saving');
    const total = questions.length;
    const correct = list.filter((a) => a.isCorrect).length;
    const level = category?.level ?? questions[0]?.level ?? '';
    const subject = category ? `${category.subject} - ${category.topic}` : (questions[0]?.subject ?? '');
    try {
      await saveAttempt({
        userId: profile.uid,
        categoryId: id,
        level,
        subject,
        startedAt: startedAt.current,
        completedAt: Date.now(),
        answers: list,
        correctCount: correct,
        totalCount: total,
        successRate: total ? Math.round((correct / total) * 100) : 0,
      });
    } catch (err) {
      console.warn('[solve] attempt', err);
    }
    const study = await recordStudy(profile, total, correct);
    setXp(study?.xpGained ?? null);
    void recordProgress(
      profile,
      categoryEntry(id, category?.topic ?? subject, category?.subject ?? '', correct, total),
      study?.daily.update.streakDays ?? profile.streakDays ?? 0
    );
    const byId = new Map(questions.map((x) => [x.id, x]));
    void recordLearning(
      profile,
      list
        .filter((a) => byId.has(a.questionId))
        .map((a) => answeredPool(byId.get(a.questionId)!, a.isCorrect, a.selectedOptionId ?? null)),
      'test'
    );
    setPhase('done');
  }

  const headerTitle = category?.topic ?? title ?? 'Test';

  if (phase === 'loading' || phase === 'saving') {
    return (
      <View style={s.center}>
        <Stack.Screen options={{ title: headerTitle }} />
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>{phase === 'loading' ? 'Sorular hazırlanıyor...' : 'Sonuçların kaydediliyor...'}</Muted>
      </View>
    );
  }

  if (phase === 'limit' || phase === 'empty' || phase === 'error') {
    const info =
      phase === 'limit' && guest
        ? {
            icon: 'lock-closed' as const,
            title: 'Bugünkü ücretsiz testlerin bitti',
            text: `Misafir olarak günde ${guestLeft?.limit ?? 5} test çözebilirsin. Ücretsiz üye olunca kaldığın yerden devam edersin; sonuçların, XP ve serin kaydedilir.`,
          }
        : phase === 'limit'
          ? {
              icon: 'hourglass' as const,
              title: 'Bugünkü ücretsiz testlerin bitti',
              text: `Ücretsiz pakette günde ${FREE_DAILY_TESTS} konu testi çözebilirsin. Yarın yeni hakların açılır. Öğretmeninin verdiği ödev ve sınavlar her zaman ücretsiz.`,
            }
          : phase === 'empty'
            ? {
                icon: 'file-tray' as const,
                title: 'Bu konuda henüz soru yok',
                text: 'Sorular eklendikçe burada çözebileceksin. Başka bir konu seç.',
              }
            : {
                icon: 'cloud-offline' as const,
                title: 'Sorular yüklenemedi',
                text: 'İnternet bağlantını kontrol edip tekrar dene.',
              };
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Stack.Screen options={{ title: headerTitle }} />
        <IconBadge name={info.icon} fg={t.c.primary} bg={t.c.primarySoft} size={64} />
        <Text style={s.bigTitle}>{info.title}</Text>
        <Muted>{info.text}</Muted>
        <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.md }}>
          {phase === 'error' ? (
            <Button label="Tekrar dene" icon="refresh" onPress={() => setRound((r) => r + 1)} />
          ) : null}
          {phase === 'limit' && guest ? (
            <>
              <Button label="Ücretsiz üye ol" icon="person-add" onPress={() => router.push('/kayit')} />
              <Button variant="ghost" label="Giriş yap" icon="log-in-outline" onPress={() => router.push('/giris')} />
            </>
          ) : null}
          <Button variant="ghost" label="Konulara dön" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  if (phase === 'done') {
    const total = questions.length;
    const correct = answers.filter((a) => a.isCorrect).length;
    const empty = answers.filter((a) => a.selectedOptionId === null).length;
    const wrong = total - correct - empty;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const verdict = pct >= 80 ? 'Mükemmel sonuç!' : pct >= 50 ? 'Tebrikler, gayet iyi!' : 'Pratik yapmaya devam!';
    const byId = new Map(questions.map((x) => [x.id, x]));
    const misses = answers.filter((a) => !a.isCorrect);
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title: 'Sonuç' }} />
        <Animated.View entering={ZoomIn.springify().damping(12)} style={[s.ring, { borderColor: pctColor(t, pct) }]}>
          <Text style={[s.ringPct, { color: pctColor(t, pct) }]}>%{pct}</Text>
          <Text style={s.ringSub}>
            {correct}/{total} doğru
          </Text>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(150)} style={s.verdict}>
          {verdict}
        </Animated.Text>
        <View style={s.row}>
          <StatTile
            index={1}
            value={correct}
            label="doğru"
            icon="checkmark-circle"
            fg={t.c.success}
            bg={t.c.successSoft}
          />
          <StatTile index={2} value={wrong} label="yanlış" icon="close-circle" fg={t.c.danger} bg={t.c.dangerSoft} />
          <StatTile index={3} value={empty} label="boş" icon="remove-circle" fg={t.c.textMuted} bg={t.c.track} />
        </View>
        {xp !== null ? (
          <Card index={4}>
            <View style={s.head}>
              <IconBadge name="star" fg={t.c.warning} bg={t.c.warningSoft} />
              <Text style={[s.cardTitle, { flex: 1 }]}>+{xp} XP kazandın</Text>
            </View>
            {misses.length ? <Muted>Yanlış ve boş bıraktığın sorular akıllı tekrara eklendi.</Muted> : null}
          </Card>
        ) : null}
        {guest ? (
          <Card index={4}>
            <View style={s.head}>
              <IconBadge name="person-add" fg={t.c.accent} bg={t.c.accentSoft} />
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>
                  {guestLeft && guestLeft.remaining > 0
                    ? `Bugün ${guestLeft.remaining} ücretsiz testin kaldı`
                    : 'Bugünkü ücretsiz testlerin bitti'}
                </Text>
                <Muted>Üye olursan bu sonuç kaydedilir, XP kazanır ve yanlışlarını akıllı tekrarda çalışırsın.</Muted>
              </View>
            </View>
            <Button label="Ücretsiz üye ol" icon="person-add-outline" onPress={() => router.push('/kayit')} />
          </Card>
        ) : null}
        {note ? <Muted>{note}</Muted> : null}

        {misses.length ? (
          <Button
            variant="ghost"
            icon={showWrong ? 'chevron-up' : 'list'}
            label={showWrong ? 'Yanlışları gizle' : 'Yanlışlarımı gör'}
            onPress={() => setShowWrong((v) => !v)}
          />
        ) : null}
        {showWrong
          ? misses.map((a, i) => {
              const mq = byId.get(a.questionId);
              if (!mq) return null;
              const given = mq.options.find((o) => o.id === a.selectedOptionId)?.text;
              const right = mq.options.find((o) => o.id === mq.correctOptionId)?.text;
              return (
                <Card key={a.questionId} index={i}>
                  <Text style={s.missPrompt}>{mq.prompt}</Text>
                  <Text style={{ color: t.c.danger, fontWeight: '700' }}>Senin cevabın: {given ?? 'Boş'}</Text>
                  <Text style={{ color: t.c.success, fontWeight: '700' }}>Doğru cevap: {right}</Text>
                  {mq.explanation ? <Muted>{mq.explanation}</Muted> : null}
                </Card>
              );
            })
          : null}

        {!guest || (guestLeft?.remaining ?? 0) > 0 ? (
          <Button label="Yeni test çöz" icon="refresh" onPress={() => setRound((r) => r + 1)} />
        ) : null}
        <Button variant="ghost" label="Konulara dön" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  // play
  const wasRight = checked && picked === q.correctOptionId;
  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <Stack.Screen options={{ title: headerTitle }} />
      <View style={s.progressWrap}>
        <View style={{ flex: 1 }}>
          <ProgressBar pct={((index + (checked ? 1 : 0)) / questions.length) * 100} height={8} />
        </View>
        <Text style={s.counter}>
          {index + 1}/{questions.length}
        </Text>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={starred.has(q.id) ? 'Favoriden çıkar' : 'Favorilere ekle'}
          onPress={() => {
            if (!profile) {
              router.push('/kayit'); // favoriler üyelere
              return;
            }
            Haptics.selectionAsync().catch(() => {});
            (starred.has(q.id) ? removeBookmark(profile.uid, q.id) : saveBookmark(profile.uid, q)).catch(
              () => undefined
            );
          }}
          style={{ padding: 4 }}>
          <Ionicons
            name={starred.has(q.id) ? 'star' : 'star-outline'}
            size={22}
            color={starred.has(q.id) ? t.c.warning : t.c.textMuted}
          />
        </PressableScale>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={s.content}>
        <QuestionCard
          q={q}
          number={index + 1}
          picked={picked}
          revealed={checked}
          onPick={(o) => !checked && setPicked(o)}
        />
        {checked && (!wasRight || q.explanation) ? <Explanation q={q} correct={wasRight} /> : null}
      </ScrollView>
      <View style={[s.bar, { paddingBottom: insets.bottom + space.md }]}>
        {checked ? (
          <Button
            label={last ? 'Testi bitir' : 'Sonraki soru'}
            icon={last ? 'flag' : 'arrow-forward'}
            onPress={() => advance()}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" label="Boş bırak" onPress={skip} />
            </View>
            <View style={{ flex: 2 }}>
              <Button label="Kontrol et" icon="checkmark" onPress={check} disabled={!picked} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  bigTitle: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
  },
  counter: { fontSize: font.small, fontWeight: '900', color: t.c.textMuted },
  bar: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: t.c.surface,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  ring: {
    alignSelf: 'center',
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.c.surface,
    marginTop: space.md,
  },
  ringPct: { fontSize: 40, fontWeight: '900' },
  ringSub: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted },
  verdict: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  row: { flexDirection: 'row', gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  missPrompt: { fontSize: font.body, fontWeight: '700', color: t.c.text, lineHeight: 21 },
}));
