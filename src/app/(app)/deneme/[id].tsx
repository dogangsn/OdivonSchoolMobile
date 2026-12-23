import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Modal, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { buildDeneme, createDeneme, denemeRanks, getDeneme, publishScore, updateDeneme } from '@/lib/deneme';
import { answeredPool, questionsByIds, recordLearning, recordStudy } from '@/lib/study';
import {
  MIN_FILL,
  denemeQuestionIds,
  isRanked,
  rankPlaceOf,
  remainingSec,
  scoreDeneme,
  sessionQuestionIds,
  successPct,
  telafiTemplate,
  type DenemeDoc,
  type RankRow,
} from '@/shared/core/deneme';
import type { Question } from '@/shared/models/question';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, SectionTitle, Segmented, StatTile, tap } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Mode = 'loading' | 'missing' | 'intro' | 'play' | 'break' | 'saving' | 'result';
type ReviewFilter = 'wrong' | 'empty' | 'flag' | 'all';
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function clock(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Deneme (web /deneme/:id): kitapçık + optik form, oturumlar, süre, sonuç ve analiz. */
export default function DenemePlay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const uid = profile?.uid;

  const [mode, setMode] = useState<Mode>('loading');
  const [d, setD] = useState<DenemeDoc | null>(null);
  const [qs, setQs] = useState<Map<string, Question>>(new Map());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [times, setTimes] = useState<Record<string, number>>({});
  const [sectionIndex, setSectionIndex] = useState(0);
  const [qIndex, setQIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [optik, setOptik] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ranks, setRanks] = useState<RankRow[] | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>('wrong');
  const [telafiBusy, setTelafiBusy] = useState(false);

  // Zamanlayıcı ve kayıt geri çağrıları en güncel durumu buradan okur.
  const live = useRef({ d, answers, flags, times, mode, sectionIndex, qIndex });
  live.current = { d, answers, flags, times, mode, sectionIndex, qIndex };
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (!dirty.current || !uid) return;
    dirty.current = false;
    const { answers: a, flags: f, times: tm } = live.current;
    try {
      await updateDeneme(uid, id, { answers: a, flags: [...f], times: tm });
    } catch {
      dirty.current = true;
    }
  }, [uid, id]);

  const scheduleSave = useCallback(() => {
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void flush(), 1200);
  }, [flush]);

  const loadQuestions = useCallback(async (doc: DenemeDoc) => {
    const list = await questionsByIds(denemeQuestionIds(doc));
    for (const q of list) q.options = [...q.options].sort((a, b) => a.id.localeCompare(b.id));
    const m = new Map(list.map((q) => [q.id, q]));
    setQs(m);
    return m;
  }, []);

  const loadRanks = useCallback(
    async (doc: DenemeDoc) => {
      if (!profile || !doc.result || !isRanked(doc)) return;
      setRanks(await denemeRanks(doc.templateId, doc.result.net, rankPlaceOf(profile)).catch(() => null));
    },
    [profile]
  );

  const endSession = useCallback(
    async (timeUp: boolean) => {
      const { d: cur, answers: a, flags: f, times: tm, mode: md } = live.current;
      if (!profile || !cur || md === 'saving') return;
      setMode('saving');
      const sess = cur.sessions[cur.current];
      const used = cur.startedAt ? Math.min(sess.minutes * 60, Math.round((Date.now() - cur.startedAt) / 1000)) : 0;
      const usedSec = [...(cur.usedSec ?? []), used];
      const base = { answers: a, flags: [...f], times: tm, usedSec };
      if (timeUp) setError(`${sess.name} için süre doldu; cevapların teslim edildi.`);
      if (cur.current < cur.sessions.length - 1) {
        const patch: Partial<DenemeDoc> = { ...base, status: 'break', current: cur.current + 1, startedAt: null };
        await updateDeneme(profile.uid, id, patch).catch(() => undefined);
        dirty.current = false;
        setD({ ...cur, ...patch });
        setMode('break');
        return;
      }
      const map = qs.size ? qs : await loadQuestions(cur);
      const result = scoreDeneme({ ...cur, usedSec }, a, map, tm);
      const patch: Partial<DenemeDoc> = { ...base, status: 'done', startedAt: null, finishedAt: Date.now(), result };
      try {
        await updateDeneme(profile.uid, id, patch);
        dirty.current = false;
      } catch {
        setError('Sonuç kaydedilemedi ama netini aşağıda görebilirsin.');
      }
      const done = { ...cur, ...patch } as DenemeDoc;
      setD(done);
      const answered = denemeQuestionIds(cur).filter((qid) => a[qid] && map.get(qid));
      void recordLearning(
        profile,
        answered.map((qid) => answeredPool(map.get(qid)!, a[qid] === map.get(qid)!.correctOptionId, a[qid])),
        'deneme'
      );
      void recordStudy(profile, answered.length, result.correct);
      if (isRanked(cur)) {
        void publishScore({
          uid: profile.uid,
          templateId: cur.templateId,
          grade: cur.grade,
          net: result.net,
          score: result.score,
          total: result.total,
          createdAt: Date.now(),
          ...rankPlaceOf(profile),
        })
          .then(() => loadRanks(done))
          .catch(() => undefined);
      }
      setMode('result');
    },
    [profile, id, qs, loadQuestions, loadRanks]
  );

  // İlk yükleme
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      try {
        const doc = await getDeneme(uid, id);
        if (!alive) return;
        if (!doc) {
          setMode('missing');
          return;
        }
        setD(doc);
        setAnswers({ ...(doc.answers ?? {}) });
        setFlags(new Set(doc.flags ?? []));
        setTimes({ ...(doc.times ?? {}) });
        live.current.d = doc;
        if (doc.status === 'done') {
          await loadQuestions(doc);
          setMode('result');
          void loadRanks(doc);
          return;
        }
        if (doc.status === 'active') {
          await loadQuestions(doc);
          if (remainingSec(doc, Date.now()) <= 0) {
            await endSession(true);
            return;
          }
          setMode('play');
          return;
        }
        setMode(doc.status === 'break' ? 'break' : 'intro');
      } catch {
        if (alive) {
          setError('Deneme yüklenemedi. İnternet bağlantını kontrol et.');
          setMode('missing');
        }
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, id]);

  // Saat: kalan süre, soru başına süre, süre bitince teslim
  useEffect(() => {
    if (mode !== 'play') return;
    const tick = () => {
      const { d: cur, sectionIndex: si, qIndex: qi } = live.current;
      if (!cur) return;
      const left = remainingSec(cur, Date.now());
      setRemaining(left);
      const qid = cur.sessions[cur.current]?.sections[si]?.questionIds[qi];
      if (qid && left > 0 && AppState.currentState === 'active') {
        setTimes((tm) => {
          const n = (tm[qid] ?? 0) + 1;
          if (n % 15 === 0) scheduleSave();
          return { ...tm, [qid]: n };
        });
      }
      if (left <= 0) void endSession(true);
    };
    tick();
    const h = setInterval(tick, 1000);
    return () => clearInterval(h);
  }, [mode, endSession, scheduleSave]);

  // Uygulama arka plana geçince kaydet; ekrandan çıkınca kaydet
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && void flush());
    return () => {
      sub.remove();
      void flush();
    };
  }, [flush]);

  async function startSession() {
    if (!uid || !d) return;
    setMode('loading');
    try {
      if (!qs.size) await loadQuestions(d);
      const patch: Partial<DenemeDoc> = { status: 'active', startedAt: Date.now() };
      await updateDeneme(uid, id, patch);
      setD({ ...d, ...patch });
      setSectionIndex(0);
      setQIndex(0);
      setMode('play');
    } catch {
      setError('Oturum başlatılamadı. Tekrar dene.');
      setMode(d.status === 'break' ? 'break' : 'intro');
    }
  }

  const session = d ? d.sessions[d.current] : null;
  const section = session?.sections[sectionIndex] ?? null;
  const currentId = section?.questionIds[qIndex] ?? null;
  const current = currentId ? qs.get(currentId) : undefined;
  const sessionIds = session ? sessionQuestionIds(session) : [];
  const sessionAnswered = sessionIds.filter((x) => !!answers[x]).length;
  const isLastSession = !!d && d.current >= d.sessions.length - 1;
  const atEnd =
    !!session && sectionIndex === session.sections.length - 1 && qIndex === (section?.questionIds.length ?? 1) - 1;
  const atStart = sectionIndex === 0 && qIndex === 0;

  function pick(qid: string, optionId: string) {
    tap();
    setAnswers((a) => {
      const next = { ...a };
      if (next[qid] === optionId) delete next[qid];
      else next[qid] = optionId;
      return next;
    });
    scheduleSave();
  }

  function toggleFlag(qid: string) {
    tap();
    setFlags((f) => {
      const n = new Set(f);
      if (n.has(qid)) n.delete(qid);
      else n.add(qid);
      return n;
    });
    scheduleSave();
  }

  function next() {
    if (!session || !section) return;
    if (qIndex < section.questionIds.length - 1) setQIndex(qIndex + 1);
    else if (sectionIndex < session.sections.length - 1) {
      setSectionIndex(sectionIndex + 1);
      setQIndex(0);
    }
  }

  function prev() {
    if (!session) return;
    if (qIndex > 0) setQIndex(qIndex - 1);
    else if (sectionIndex > 0) {
      const si = sectionIndex - 1;
      setSectionIndex(si);
      setQIndex(session.sections[si].questionIds.length - 1);
    }
  }

  function finishSession() {
    const left = sessionIds.length - sessionAnswered;
    const what = isLastSession ? 'Denemeyi' : 'Bu oturumu';
    showDialog(
      `${what} bitir`,
      left ? `${left} soru boş. ${what} bitirmek istiyor musun?` : `${what} bitirmek istiyor musun?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Bitir', style: 'destructive', onPress: () => void endSession(false) },
      ]
    );
  }

  async function startTelafi() {
    if (!uid || !d?.result || telafiBusy) return;
    const tp = telafiTemplate(d, d.result);
    if (!tp) return;
    setTelafiBusy(true);
    try {
      const a = await buildDeneme(tp, uid);
      if (a.total < Math.max(3, Math.ceil(a.expected * MIN_FILL))) {
        setError('Bu konularda havuzda yeterli soru yok. Konu testlerini çözebilirsin.');
        return;
      }
      const nid = await createDeneme(uid, tp, a);
      router.replace({ pathname: '/deneme/[id]', params: { id: nid } });
    } catch {
      setError('Telafi denemesi hazırlanamadı.');
    } finally {
      setTelafiBusy(false);
    }
  }

  const review = useMemo(() => {
    if (!d) return [];
    const out: { q: Question; given: string | null; section: string; no: number; flagged: boolean }[] = [];
    for (const ss of d.sessions)
      for (const x of ss.sections)
        x.questionIds.forEach((qid, i) => {
          const q = qs.get(qid);
          if (!q) return;
          const given = d.answers?.[qid] ?? null;
          const flagged = (d.flags ?? []).includes(qid);
          const ok =
            filter === 'all' ||
            (filter === 'wrong' && !!given && given !== q.correctOptionId) ||
            (filter === 'empty' && !given) ||
            (filter === 'flag' && flagged);
          if (ok) out.push({ q, given, section: x.name, no: i + 1, flagged });
        });
    return out;
  }, [d, qs, filter]);

  const title = d?.title ?? 'Deneme';

  if (mode === 'loading' || mode === 'saving') {
    return (
      <View style={s.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>{mode === 'saving' ? 'Cevapların kaydediliyor...' : 'Deneme hazırlanıyor...'}</Muted>
      </View>
    );
  }

  if (mode === 'missing' || !d) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Stack.Screen options={{ title: 'Deneme' }} />
        <Text style={s.bigTitle}>Deneme bulunamadı</Text>
        {error ? <Muted>{error}</Muted> : null}
        <Button variant="ghost" label="Deneme Merkezi" onPress={() => router.back()} />
      </View>
    );
  }

  if (mode === 'intro' || mode === 'break') {
    const sess = d.sessions[d.current];
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title }} />
        <Animated.Text entering={ZoomIn} style={{ fontSize: 56, textAlign: 'center' }}>
          {mode === 'break' ? '☕' : d.icon}
        </Animated.Text>
        <Text style={[s.bigTitle, { textAlign: 'center' }]}>{mode === 'break' ? 'Ara' : d.title}</Text>
        {error ? <Text style={{ color: t.c.warning, fontWeight: '700', textAlign: 'center' }}>{error}</Text> : null}
        {d.sessions.map((ss, i) => (
          <Card
            key={ss.id}
            index={i}
            style={
              i === d.current
                ? { borderWidth: 2, borderColor: t.c.primary }
                : i < d.current
                  ? { opacity: 0.55 }
                  : undefined
            }>
            <View style={s.between}>
              <Text style={s.cardTitle}>{ss.name}</Text>
              <Text style={s.small}>
                {sessionQuestionIds(ss).length} soru · {ss.minutes} dk
              </Text>
            </View>
            <Muted>{ss.sections.map((x) => `${x.name} (${x.questionIds.length})`).join(' · ')}</Muted>
          </Card>
        ))}
        <Muted>
          {d.wrongPerCorrect ? `${d.wrongPerCorrect} yanlış 1 doğruyu götürür.` : 'Yanlışlar doğruyu götürmez.'} Süre
          başladıktan sonra uygulamadan çıksan da işlemeye devam eder.
        </Muted>
        <Button label={`${sess.name} oturumunu başlat`} icon="play" onPress={startSession} />
      </ScrollView>
    );
  }

  if (mode === 'play' && session && section) {
    const lowTime = remaining <= 300;
    return (
      <View style={{ flex: 1, backgroundColor: t.c.background }}>
        <Stack.Screen
          options={{
            title: session.name,
            headerRight: () => (
              <View style={[s.timer, lowTime && { backgroundColor: t.c.dangerSoft }]}>
                <Ionicons name="time-outline" size={16} color={lowTime ? t.c.danger : t.c.primary} />
                <Text style={[s.timerText, lowTime && { color: t.c.danger }]}>{clock(remaining)}</Text>
              </View>
            ),
          }}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={s.tabs}>
          {session.sections.map((x, i) => {
            const on = i === sectionIndex;
            const filled = x.questionIds.filter((q) => answers[q]).length;
            return (
              <PressableScale
                key={x.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setSectionIndex(i);
                  setQIndex(0);
                }}
                style={[s.tab, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                <Text style={[s.tabText, on && { color: '#fff' }]}>
                  {x.name} {filled}/{x.questionIds.length}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
        <ScrollView contentContainerStyle={s.content}>
          {current ? (
            <Animated.View key={current.id} entering={FadeIn.duration(220)} style={{ gap: space.md }}>
              <View style={s.between}>
                <Text style={s.qNo}>
                  {section.name} · {qIndex + 1}. soru
                </Text>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="İşaretle"
                  onPress={() => toggleFlag(current.id)}
                  style={s.flagBtn}>
                  <Ionicons
                    name={flags.has(current.id) ? 'flag' : 'flag-outline'}
                    size={18}
                    color={flags.has(current.id) ? t.c.warning : t.c.textMuted}
                  />
                  <Text style={s.small}>{flags.has(current.id) ? 'İşaretli' : 'Sonra bak'}</Text>
                </PressableScale>
              </View>
              <Card>
                <Text style={s.prompt} selectable>
                  {current.prompt}
                </Text>
              </Card>
              {current.options.map((o, i) => {
                const on = answers[current.id] === o.id;
                return (
                  <PressableScale
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => pick(current.id, o.id)}
                    style={[s.option, on && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
                    <View style={[s.letter, on && { backgroundColor: t.c.primary }]}>
                      <Text style={[s.letterText, on && { color: '#fff' }]}>{LETTERS[i]}</Text>
                    </View>
                    <Text style={s.optionText}>{o.text}</Text>
                  </PressableScale>
                );
              })}
              <Muted>Seçtiğin şıkka tekrar dokunursan cevabı silersin.</Muted>
            </Animated.View>
          ) : (
            <ActivityIndicator color={t.c.primary} />
          )}
        </ScrollView>
        <View style={[s.bar, { paddingBottom: insets.bottom + space.sm }]}>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" icon="chevron-back" label="Önceki" onPress={prev} disabled={atStart} />
            </View>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" icon="grid-outline" label="Optik" onPress={() => setOptik(true)} />
            </View>
            <View style={{ flex: 1 }}>
              {atEnd ? (
                <Button variant="danger" label="Bitir" icon="flag" onPress={finishSession} />
              ) : (
                <Button label="Sonraki" icon="chevron-forward" onPress={next} />
              )}
            </View>
          </View>
        </View>

        <Modal visible={optik} animationType="slide" transparent onRequestClose={() => setOptik(false)}>
          <View style={s.sheetBack}>
            <View style={[s.sheet, { paddingBottom: insets.bottom + space.lg }]}>
              <View style={s.between}>
                <Text style={s.bigTitle}>Optik form</Text>
                <PressableScale accessibilityRole="button" accessibilityLabel="Kapat" onPress={() => setOptik(false)}>
                  <Ionicons name="close" size={26} color={t.c.text} />
                </PressableScale>
              </View>
              <Muted>
                {sessionAnswered}/{sessionIds.length} soru işaretlendi. Soruya gitmek için numaraya dokun.
              </Muted>
              <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: space.md }}>
                {session.sections.map((x, si) => (
                  <View key={x.id} style={{ gap: space.sm }}>
                    <Text style={s.cardTitle}>{x.name}</Text>
                    <View style={s.optikGrid}>
                      {x.questionIds.map((qid, qi) => {
                        const q = qs.get(qid);
                        const a = answers[qid];
                        const letter = q && a ? LETTERS[q.options.findIndex((o) => o.id === a)] : null;
                        const here = si === sectionIndex && qi === qIndex;
                        return (
                          <PressableScale
                            key={qid}
                            accessibilityRole="button"
                            accessibilityLabel={`${x.name} ${qi + 1}. soru${letter ? `, ${letter}` : ', boş'}`}
                            onPress={() => {
                              setSectionIndex(si);
                              setQIndex(qi);
                              setOptik(false);
                            }}
                            style={[
                              s.optikCell,
                              letter && { backgroundColor: t.c.primary, borderColor: t.c.primary },
                              here && { borderColor: t.c.accent, borderWidth: 2.5 },
                              flags.has(qid) && !letter && { borderColor: t.c.warning },
                            ]}>
                            <Text style={[s.optikNo, letter && { color: 'rgba(255,255,255,0.8)' }]}>{qi + 1}</Text>
                            <Text style={[s.optikLetter, letter && { color: '#fff' }]}>{letter ?? '·'}</Text>
                          </PressableScale>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </ScrollView>
              <Button
                variant="danger"
                icon="flag"
                label={isLastSession ? 'Denemeyi bitir' : 'Oturumu bitir'}
                onPress={() => {
                  setOptik(false);
                  finishSession();
                }}
              />
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // sonuç
  const r = d.result;
  if (!r) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  }
  const pct = successPct(r);
  const weakTopics = r.topics.filter((x) => x.correct < x.total).slice(0, 8);
  const scoreLabel =
    d.scoreKind === 'lgs'
      ? 'LGS puanı (tahmini)'
      : d.scoreKind === 'kpss'
        ? 'KPSS P3 (tahmini)'
        : 'TYT puanı (tahmini)';
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: 'Sonuç' }} />
      {error ? <Text style={{ color: t.c.warning, fontWeight: '700' }}>{error}</Text> : null}
      <Text style={s.small}>{d.title}</Text>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={[s.ring, { borderColor: pctColor(t, pct) }]}>
        <Text style={[s.ringNet, { color: pctColor(t, pct) }]}>{r.net}</Text>
        <Text style={s.small}>net · %{pct}</Text>
      </Animated.View>
      {r.score !== null && d.scoreKind ? (
        <Card index={1}>
          <View style={s.between}>
            <Text style={s.cardTitle}>{scoreLabel}</Text>
            <Text style={[s.bigTitle, { color: t.c.primary }]}>{r.score}</Text>
          </View>
          {r.percentile !== null ? <Muted>Yüzdelik dilim: %{r.percentile}</Muted> : null}
          {r.rank !== null ? <Muted>Tahmini başarı sırası: {r.rank.toLocaleString('tr-TR')}</Muted> : null}
          {r.scaled ? <Muted>Havuz yetmediği için eksik testler tam teste ölçeklenerek tahmin edildi.</Muted> : null}
        </Card>
      ) : null}
      <View style={s.row}>
        <StatTile
          index={2}
          value={r.correct}
          label="doğru"
          icon="checkmark-circle"
          fg={t.c.success}
          bg={t.c.successSoft}
        />
        <StatTile index={3} value={r.wrong} label="yanlış" icon="close-circle" fg={t.c.danger} bg={t.c.dangerSoft} />
        <StatTile index={4} value={r.empty} label="boş" icon="remove-circle" fg={t.c.textMuted} bg={t.c.track} />
      </View>

      <SectionTitle>Testler</SectionTitle>
      <Card index={5} style={{ gap: 0, padding: 0 }}>
        {r.sections.map((x, i) => (
          <View key={x.id} style={[s.secRow, i > 0 && { borderTopWidth: 1, borderTopColor: t.c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{x.name}</Text>
              <Text style={s.small}>
                {x.correct}D · {x.wrong}Y · {x.empty}B
              </Text>
            </View>
            <Text style={[s.secNet, { color: pctColor(t, successPct(x)) }]}>{x.net}</Text>
          </View>
        ))}
      </Card>

      {ranks?.length ? (
        <>
          <SectionTitle>Sıralaman</SectionTitle>
          <Card index={6}>
            {ranks.map((rr) => (
              <View key={rr.scope.id} style={s.between}>
                <Text style={s.cardTitle}>{rr.scope.label}</Text>
                <Text style={s.small}>
                  {rr.rank}. / {rr.of}
                </Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {weakTopics.length ? (
        <>
          <SectionTitle>Çalışman gereken konular</SectionTitle>
          <Card index={7}>
            {weakTopics.map((x) => (
              <View key={x.categoryId + x.section} style={s.between}>
                <Text style={[s.optionText, { fontSize: font.small }]} numberOfLines={2}>
                  {x.topic}
                </Text>
                <Text style={[s.small, { color: pctColor(t, successPct(x)) }]}>
                  {x.correct}/{x.total}
                </Text>
              </View>
            ))}
            <Button label="Telafi denemesi oluştur" icon="medkit-outline" busy={telafiBusy} onPress={startTelafi} />
          </Card>
        </>
      ) : null}

      <SectionTitle>Soruları incele</SectionTitle>
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'wrong', label: 'Yanlış' },
          { value: 'empty', label: 'Boş' },
          { value: 'flag', label: 'İşaretli' },
          { value: 'all', label: 'Tümü' },
        ]}
      />
      {review.length === 0 ? <Muted>Bu filtrede soru yok.</Muted> : null}
      {review.slice(0, 60).map((rv) => {
        const gi = rv.given ? rv.q.options.findIndex((o) => o.id === rv.given) : -1;
        const ci = rv.q.options.findIndex((o) => o.id === rv.q.correctOptionId);
        return (
          <Card key={rv.q.id}>
            <Text style={s.small}>
              {rv.section} · {rv.no}. soru {rv.flagged ? '· 🚩' : ''}
            </Text>
            <Text style={s.prompt}>{rv.q.prompt}</Text>
            <Text style={{ color: rv.given === rv.q.correctOptionId ? t.c.success : t.c.danger, fontWeight: '700' }}>
              Senin cevabın: {gi >= 0 ? `${LETTERS[gi]}) ${rv.q.options[gi].text}` : 'Boş'}
            </Text>
            <Text style={{ color: t.c.success, fontWeight: '700' }}>
              Doğru cevap: {LETTERS[ci]}) {rv.q.options[ci]?.text}
            </Text>
            {rv.q.explanation ? <Muted>{rv.q.explanation}</Muted> : null}
          </Card>
        );
      })}
      <Button variant="ghost" label="Deneme Merkezi" icon="arrow-back" onPress={() => router.back()} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  bigTitle: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  cardTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: t.c.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginRight: 8,
  },
  timerText: { fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] },
  tabs: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  tabText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  qNo: { fontSize: font.tiny, fontWeight: '900', color: t.c.primary, letterSpacing: 0.8, textTransform: 'uppercase' },
  flagBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4 },
  prompt: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: t.c.text },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 2,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    backgroundColor: t.c.surface,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.c.track,
  },
  letterText: { fontWeight: '900', fontSize: font.small, color: t.c.textMuted },
  optionText: { flex: 1, fontSize: font.body, lineHeight: 21, color: t.c.text, fontWeight: '600' },
  bar: {
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    backgroundColor: t.c.surface,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  sheetBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: t.c.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
  },
  optikGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  optikCell: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optikNo: { fontSize: 10, fontWeight: '700', color: t.c.textMuted },
  optikLetter: { fontSize: 14, fontWeight: '900', color: t.c.text },
  ring: {
    alignSelf: 'center',
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.c.surface,
  },
  ringNet: { fontSize: 42, fontWeight: '900' },
  secRow: { flexDirection: 'row', alignItems: 'center', padding: space.md, gap: space.md },
  secNet: { fontSize: font.h2, fontWeight: '900' },
}));
