import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { answeredPool, questionsByIds, recordLearning, recordStudy } from '@/lib/study';
import { getYazili, updateYazili } from '@/lib/yazili';
import {
  KLASIK_MAX_CHARS,
  autoMarks,
  correctText,
  gradeBand,
  markPoints,
  pendingMarks,
  remainingSec,
  scoreYazili,
  type YaziliDoc,
  type YaziliItem,
  type YaziliMark,
} from '@/shared/core/yazili';
import type { Question } from '@/shared/models/question';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, ProgressBar, SectionTitle, StatTile, tap } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Mode = 'loading' | 'missing' | 'intro' | 'play' | 'saving' | 'grade' | 'result';
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const SAVE_DELAY_MS = 1200;
const MARKS: { value: YaziliMark; label: string }[] = [
  { value: 'tam', label: 'Tam' },
  { value: 'yarim', label: 'Yarım' },
  { value: 'yok', label: 'Puan yok' },
];

function clean(a: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(a)) if (v && v.trim()) out[k] = v;
  return out;
}

function duration(sec: number): string {
  const m = Math.floor(sec / 60);
  return m ? `${m} dk ${sec % 60} sn` : `${sec} sn`;
}

/** Okul Yazılısı kağıdı (web /yazili/:id): süreli test + klasik, öz değerlendirme ve not. */
export default function YaziliPlay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const uid = profile?.uid;

  const [mode, setMode] = useState<Mode>('loading');
  const [d, setD] = useState<YaziliDoc | null>(null);
  const [qs, setQs] = useState<Map<string, Question>>(new Map());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marks, setMarks] = useState<Record<string, YaziliMark>>({});
  const [autoSet, setAutoSet] = useState<Set<string>>(new Set());
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const live = useRef({ d, answers, mode, qs });
  live.current = { d, answers, mode, qs };
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (!dirty.current || !uid || live.current.d?.status !== 'active') return;
    dirty.current = false;
    try {
      await updateYazili(uid, id, { answers: clean(live.current.answers) });
    } catch {
      dirty.current = true;
    }
  }, [uid, id]);

  const scheduleSave = useCallback(() => {
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [flush]);

  const loadQuestions = useCallback(async (doc: YaziliDoc) => {
    if (live.current.qs.size) return live.current.qs;
    const list = await questionsByIds(doc.items.map((i) => i.id));
    for (const q of list) q.options = [...q.options].sort((a, b) => a.id.localeCompare(b.id));
    const m = new Map(list.map((q) => [q.id, q]));
    setQs(m);
    live.current.qs = m;
    return m;
  }, []);

  const finalize = useCallback(
    async (doc: YaziliDoc, a: Record<string, string>, mk: Record<string, YaziliMark>, map: Map<string, Question>) => {
      if (!profile || pendingMarks(doc.items, mk).length) return;
      setMode('saving');
      const usedSec =
        doc.startedAt && doc.finishedAt
          ? Math.min(doc.minutes * 60, Math.round((doc.finishedAt - doc.startedAt) / 1000))
          : 0;
      const result = scoreYazili(doc, a, mk, map, usedSec);
      const patch: Partial<YaziliDoc> = { status: 'graded', marks: mk, result };
      try {
        await updateYazili(profile.uid, id, patch);
      } catch {
        setError('Not kaydedilemedi ama aşağıda görebilirsin.');
      }
      setD({ ...doc, ...patch });
      // Yanlışlar Akıllı Tekrar'a gider, çözülen sorular rotasyonda işaretlenir, günlük hedef ilerler.
      const done = doc.items.filter((i) => (a[i.id] ?? '').trim() && map.get(i.id));
      const ok = (i: YaziliItem) =>
        i.type === 'test' ? a[i.id] === map.get(i.id)!.correctOptionId : mk[i.id] === 'tam';
      void recordLearning(
        profile,
        done.map((i) => answeredPool(map.get(i.id)!, ok(i), i.type === 'test' ? a[i.id] : null))
      );
      void recordStudy(profile, done.length, done.filter(ok).length);
      setMode('result');
    },
    [profile, id]
  );

  const enterGrade = useCallback(
    (
      doc: YaziliDoc,
      a: Record<string, string>,
      mk: Record<string, YaziliMark>,
      map: Map<string, Question>,
      auto?: Set<string>
    ) => {
      setAutoSet(auto ?? new Set(Object.keys(autoMarks(doc.items, a, map))));
      if (!pendingMarks(doc.items, mk).length) {
        void finalize(doc, a, mk, map);
        return;
      }
      setMode('grade');
    },
    [finalize]
  );

  const submit = useCallback(
    async (timeUp: boolean) => {
      const { d: cur, mode: md } = live.current;
      if (!uid || !cur || md === 'saving') return;
      setMode('saving');
      if (timeUp) setInfo('Süre doldu, kağıdın toplandı.');
      const map = await loadQuestions(cur);
      const a = clean(live.current.answers);
      const auto = autoMarks(cur.items, a, map);
      const patch: Partial<YaziliDoc> = { status: 'done', answers: a, marks: auto, finishedAt: Date.now() };
      try {
        await updateYazili(uid, id, patch);
        dirty.current = false;
      } catch {
        setError('Kağıt kaydedilemedi ama değerlendirmeye devam edebilirsin.');
      }
      const next = { ...cur, ...patch } as YaziliDoc;
      setD(next);
      setAnswers(a);
      setMarks(auto);
      enterGrade(next, a, auto, map, new Set(Object.keys(auto)));
    },
    [uid, id, loadQuestions, enterGrade]
  );

  // İlk yükleme.
  useEffect(() => {
    if (!uid) return;
    let off = false;
    (async () => {
      try {
        const doc = await getYazili(uid, id);
        if (off) return;
        if (!doc) {
          setMode('missing');
          return;
        }
        setD(doc);
        live.current.d = doc;
        const a = { ...(doc.answers ?? {}) };
        const mk = { ...(doc.marks ?? {}) };
        setAnswers(a);
        live.current.answers = a;
        setMarks(mk);
        if (doc.status === 'ready') {
          setMode('intro');
          return;
        }
        const map = await loadQuestions(doc);
        if (off) return;
        if (doc.status === 'graded') setMode('result');
        else if (doc.status === 'done') enterGrade(doc, a, mk, map);
        else if (remainingSec(doc, Date.now()) <= 0) await submit(true);
        else setMode('play');
      } catch {
        if (!off) {
          setError('Yazılı yüklenemedi. İnternet bağlantını kontrol et.');
          setMode('missing');
        }
      }
    })();
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, id]);

  // Süre: uygulamadan çıkılsa da işler (startedAt'e göre hesaplanır).
  useEffect(() => {
    if (mode !== 'play' || !d) return;
    const tick = () => {
      const left = remainingSec(d, Date.now());
      setRemaining(left);
      if (left <= 0) void submit(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') void flush();
      else tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [mode, d, submit, flush]);

  useEffect(
    () => () => {
      void flush();
    },
    [flush]
  );

  async function begin() {
    if (!uid || !d) return;
    setMode('loading');
    try {
      await loadQuestions(d);
      const patch: Partial<YaziliDoc> = { status: 'active', startedAt: Date.now() };
      await updateYazili(uid, id, patch);
      const next = { ...d, ...patch };
      setD(next);
      live.current.d = next;
      setMode('play');
    } catch {
      setError('Sınav başlatılamadı. Tekrar dene.');
      setMode('intro');
    }
  }

  function pick(qid: string, optionId: string) {
    if (mode !== 'play') return;
    tap();
    setAnswers((a) => {
      const next = { ...a };
      if (next[qid] === optionId) delete next[qid];
      else next[qid] = optionId;
      live.current.answers = next;
      return next;
    });
    scheduleSave();
  }

  function write(qid: string, text: string) {
    if (mode !== 'play') return;
    setAnswers((a) => {
      const next = { ...a, [qid]: text.slice(0, KLASIK_MAX_CHARS) };
      live.current.answers = next;
      return next;
    });
    scheduleSave();
  }

  function finish() {
    const total = d?.items.length ?? 0;
    const left = total - answeredCount;
    showDialog(left ? `${left} soru boş` : 'Kağıdı teslim et', 'Kağıdı teslim etmek istiyor musun?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Teslim et', onPress: () => void submit(false) },
    ]);
  }

  const testItems = d?.items.filter((i) => i.type === 'test') ?? [];
  const klasikItems = d?.items.filter((i) => i.type === 'klasik') ?? [];
  const answeredCount = (d?.items ?? []).filter((i) => (answers[i.id] ?? '').trim()).length;
  const pending = d ? pendingMarks(d.items, marks) : [];
  const liveScore = useMemo(
    () => (d && qs.size ? scoreYazili(d, answers, marks, qs, 0).score : 0),
    [d, answers, marks, qs]
  );
  const title = d?.title ?? 'Yazılı';

  if (mode === 'loading' || mode === 'saving') {
    return (
      <View style={s.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>{mode === 'saving' ? 'Kağıdın kaydediliyor...' : 'Sınav kağıdı hazırlanıyor...'}</Muted>
      </View>
    );
  }

  if (mode === 'missing' || !d) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Stack.Screen options={{ title: 'Yazılı' }} />
        <Text style={s.bigTitle}>Yazılı bulunamadı</Text>
        {error ? <Muted>{error}</Muted> : null}
        <Button variant="ghost" label="Okul Yazılısı" onPress={() => router.back()} />
      </View>
    );
  }

  const header = (
    <View style={s.paperHead}>
      {d.school ? <Text style={s.headSmall}>{d.school}</Text> : null}
      <Text style={s.headSmall}>{d.term}</Text>
      <Text style={s.headTitle}>
        {d.grade}. Sınıf {d.subject} Dersi
      </Text>
      <Muted>{d.units.map((u) => u.name).join(' · ')}</Muted>
      <Text style={s.headSmall}>Öğrenci: {profile?.displayName ?? ''}</Text>
    </View>
  );

  if (mode === 'intro') {
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title }} />
        <Animated.Text entering={ZoomIn} style={{ fontSize: 56, textAlign: 'center' }}>
          📝
        </Animated.Text>
        {header}
        <Card>
          {testItems.length ? <Text style={s.line}>{testItems.length} test sorusu</Text> : null}
          {klasikItems.length ? <Text style={s.line}>{klasikItems.length} klasik (açık uçlu) soru</Text> : null}
          <Text style={s.line}>{d.minutes} dakika · 100 puan</Text>
        </Card>
        <Muted>
          Test sorularında bir şıkkı seç, tekrar dokunursan seçim kalkar. Klasik soruların cevabını yaz. Süre
          başladıktan sonra uygulamadan çıksan da işlemeye devam eder; cevapların otomatik kaydedilir. Teslimden sonra
          klasikleri cevap anahtarıyla kendin puanlarsın.
        </Muted>
        {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
        <Button label="Sınava başla" icon="play" onPress={begin} />
      </ScrollView>
    );
  }

  if (mode === 'play') {
    const low = remaining <= 300;
    return (
      <View style={{ flex: 1, backgroundColor: t.c.background }}>
        <Stack.Screen options={{ title }} />
        <View style={s.bar}>
          <View style={[s.clock, low && { backgroundColor: t.c.dangerSoft }]}>
            <Ionicons name="time-outline" size={16} color={low ? t.c.danger : t.c.text} />
            <Text style={[s.clockText, low && { color: t.c.danger }]}>
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
            </Text>
          </View>
          <Text style={s.small}>
            {answeredCount}/{d.items.length} cevaplandı
          </Text>
        </View>
        <ScrollView
          contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
          keyboardShouldPersistTaps="handled">
          {header}
          {testItems.length ? <SectionTitle>A. Test soruları</SectionTitle> : null}
          {testItems.map((it, i) => {
            const q = qs.get(it.id);
            if (!q) return null;
            return (
              <Card key={it.id}>
                <View style={s.between}>
                  <Text style={s.qNo}>{i + 1}. soru</Text>
                  <Text style={s.small}>{it.points} puan</Text>
                </View>
                <Text style={s.prompt} selectable>
                  {q.prompt}
                </Text>
                {q.options.map((o, k) => {
                  const on = answers[it.id] === o.id;
                  return (
                    <PressableScale
                      key={o.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`${LETTERS[k]} şıkkı: ${o.text}`}
                      onPress={() => pick(it.id, o.id)}
                      style={[s.option, on && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
                      <View style={[s.letter, on && { backgroundColor: t.c.primary }]}>
                        <Text style={[s.letterText, on && { color: '#fff' }]}>{LETTERS[k]}</Text>
                      </View>
                      <Text style={s.optionText}>{o.text}</Text>
                    </PressableScale>
                  );
                })}
              </Card>
            );
          })}
          {klasikItems.length ? <SectionTitle>B. Klasik sorular</SectionTitle> : null}
          {klasikItems.map((it, i) => {
            const q = qs.get(it.id);
            if (!q) return null;
            const v = answers[it.id] ?? '';
            return (
              <Card key={it.id}>
                <View style={s.between}>
                  <Text style={s.qNo}>{testItems.length + i + 1}. soru</Text>
                  <Text style={s.small}>{it.points} puan</Text>
                </View>
                <Text style={s.prompt} selectable>
                  {q.prompt}
                </Text>
                <TextInput
                  value={v}
                  onChangeText={(x) => write(it.id, x)}
                  multiline
                  maxLength={KLASIK_MAX_CHARS}
                  placeholder="Cevabını buraya yaz"
                  placeholderTextColor={t.c.textFaint}
                  style={s.answer}
                  accessibilityLabel={`${testItems.length + i + 1}. sorunun cevabı`}
                />
              </Card>
            );
          })}
          <Button label="Kağıdı teslim et" icon="checkmark-done" onPress={finish} />
        </ScrollView>
      </View>
    );
  }

  if (mode === 'grade') {
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title: 'Klasikleri puanla' }} />
        {info ? <Text style={{ color: t.c.warning, fontWeight: '800' }}>{info}</Text> : null}
        {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
        <Card>
          <Text style={s.cardTitle}>Klasik sorularını puanla</Text>
          <Muted>
            Cevabını anahtarla karşılaştır ve dürüstçe puan ver. Boş bırakılanlar ve birebir tutanlar otomatik
            puanlandı.
          </Muted>
          <Text style={s.line}>Şu anki puan: {liveScore}</Text>
        </Card>
        {klasikItems.map((it, i) => {
          const q = qs.get(it.id);
          const given = (answers[it.id] ?? '').trim();
          const m = marks[it.id];
          return (
            <Card key={it.id} index={i}>
              <View style={s.between}>
                <Text style={s.qNo}>{testItems.length + i + 1}. soru</Text>
                <Text style={s.small}>{it.points} puan</Text>
              </View>
              <Text style={s.prompt}>{q?.prompt}</Text>
              <Text style={s.label}>Senin cevabın</Text>
              <Text style={[s.given, !given && { color: t.c.textFaint }]}>{given || 'Boş bırakıldı'}</Text>
              <Text style={s.label}>Cevap anahtarı</Text>
              <Text style={[s.given, { backgroundColor: t.c.successSoft }]}>{q ? correctText(q) : ''}</Text>
              {q?.explanation ? <Muted>{q.explanation}</Muted> : null}
              {autoSet.has(it.id) ? (
                <Text style={s.small}>{m === 'tam' ? 'Otomatik: tam puan' : 'Otomatik: puan yok'}</Text>
              ) : (
                <View style={s.marks}>
                  {MARKS.map((x) => {
                    const on = m === x.value;
                    const pts = markPoints(it.points, x.value);
                    return (
                      <View key={x.value} style={{ flex: 1 }}>
                        <PressableScale
                          accessibilityRole="radio"
                          accessibilityState={{ checked: on }}
                          onPress={() => setMarks((cur) => ({ ...cur, [it.id]: x.value }))}
                          style={[s.markBtn, on && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
                          <Text style={[s.markText, on && { color: t.c.primary }]}>{x.label}</Text>
                          <Text style={s.small}>{pts} p</Text>
                        </PressableScale>
                      </View>
                    );
                  })}
                </View>
              )}
            </Card>
          );
        })}
        <Button
          label={pending.length ? `${pending.length} soru puan bekliyor` : 'Notumu hesapla'}
          icon="calculator"
          disabled={!!pending.length}
          onPress={() => void finalize(d, answers, marks, qs)}
        />
      </ScrollView>
    );
  }

  // result
  const r = d.result;
  const band = r ? gradeBand(r.score, d.grade) : null;
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title }} />
      {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
      {r ? (
        <>
          <Card>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Animated.Text entering={ZoomIn.springify()} style={[s.bigScore, { color: pctColor(t, r.score) }]}>
                {r.score}
              </Animated.Text>
              <Text style={s.small}>100 üzerinden</Text>
              {band ? (
                <Text style={s.cardTitle}>
                  {band.note} · {band.label}
                </Text>
              ) : null}
              {r.usedSec ? <Muted>Süre: {duration(r.usedSec)}</Muted> : null}
            </View>
          </Card>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <StatTile
              value={`${r.testPoints}/${r.testMax}`}
              label={`Test · ${r.testCorrect}D ${r.testWrong}Y ${r.testEmpty}B`}
              icon="list"
              fg={t.c.primary}
              bg={t.c.primarySoft}
              index={0}
            />
            <StatTile
              value={`${r.klasikPoints}/${r.klasikMax}`}
              label={`Klasik · ${r.klasikFull} tam ${r.klasikHalf} yarım`}
              icon="create"
              fg={t.c.accent}
              bg={t.c.accentSoft}
              index={1}
            />
          </View>
          {r.topics.length ? (
            <Card>
              <Text style={s.cardTitle}>Ünitelere göre</Text>
              {r.topics.map((tp) => {
                const pct = tp.max ? Math.round((tp.earned / tp.max) * 100) : 0;
                return (
                  <View key={tp.id} style={{ gap: 4 }}>
                    <View style={s.between}>
                      <Text style={[s.small, { flex: 1 }]} numberOfLines={2}>
                        {tp.name}
                      </Text>
                      <Text style={s.small}>
                        {tp.earned}/{tp.max}
                      </Text>
                    </View>
                    <ProgressBar pct={pct} color={pctColor(t, pct)} height={8} />
                  </View>
                );
              })}
            </Card>
          ) : null}
        </>
      ) : null}

      <SectionTitle>Cevap anahtarı</SectionTitle>
      {d.items.map((it, i) => {
        const q = qs.get(it.id);
        if (!q) return null;
        const given = answers[it.id];
        const earned =
          it.type === 'test'
            ? given && given === q.correctOptionId
              ? it.points
              : 0
            : markPoints(it.points, marks[it.id]);
        const ok = earned === it.points;
        const letter = (oid?: string) => (oid ? (LETTERS[q.options.findIndex((o) => o.id === oid)] ?? '?') : '—');
        return (
          <Card key={it.id}>
            <View style={s.between}>
              <Text style={s.qNo}>
                {i + 1}. soru · {it.type === 'test' ? 'test' : 'klasik'}
              </Text>
              <Text style={[s.small, { color: ok ? t.c.success : earned ? t.c.warning : t.c.danger }]}>
                {earned}/{it.points} puan
              </Text>
            </View>
            <Text style={s.prompt}>{q.prompt}</Text>
            {it.type === 'test' ? (
              <Text style={s.small}>
                Senin: {letter(given)} · Doğru: {letter(q.correctOptionId)}) {correctText(q)}
              </Text>
            ) : (
              <>
                <Text style={s.small}>Senin: {(given ?? '').trim() || 'Boş'}</Text>
                <Text style={[s.small, { color: t.c.success }]}>Anahtar: {correctText(q)}</Text>
              </>
            )}
            {!ok && q.explanation ? <Muted>{q.explanation}</Muted> : null}
          </Card>
        );
      })}
      <Button label="Yeni yazılı hazırla" icon="add" onPress={() => router.back()} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  bigTitle: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  bigScore: { fontSize: 64, fontWeight: '900' },
  paperHead: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    padding: space.md,
    gap: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: t.c.border,
  },
  headSmall: { fontSize: 12, fontWeight: '700', color: t.c.textMuted, textAlign: 'center' },
  headTitle: { fontSize: font.h3, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  line: { fontSize: font.body, fontWeight: '700', color: t.c.text },
  small: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted },
  label: { fontSize: 12, fontWeight: '800', color: t.c.textMuted, textTransform: 'uppercase' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: t.c.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  clock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: t.c.track,
  },
  clockText: { fontSize: font.body, fontWeight: '900', color: t.c.text, fontVariant: ['tabular-nums'] },
  qNo: { fontSize: font.small, fontWeight: '900', color: t.c.primary },
  prompt: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
  },
  letter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '900', color: t.c.textMuted },
  optionText: { flex: 1, fontSize: font.body, color: t.c.text },
  answer: {
    minHeight: 90,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.sm,
    fontSize: font.body,
    color: t.c.text,
    textAlignVertical: 'top',
    backgroundColor: t.c.background,
  },
  given: {
    fontSize: font.body,
    color: t.c.text,
    padding: space.sm,
    borderRadius: radius.sm,
    backgroundColor: t.c.track,
  },
  marks: { flexDirection: 'row', gap: space.sm },
  markBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
  },
  markText: { fontWeight: '900', color: t.c.text },
}));
