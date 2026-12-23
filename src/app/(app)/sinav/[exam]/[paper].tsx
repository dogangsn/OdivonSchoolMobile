import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  addHistory,
  clearAttempt,
  emptyAttempt,
  examHistory,
  examKey,
  loadAttempt,
  loadDiploma,
  saveAttempt,
  saveDiploma,
  type AttemptState,
} from '@/lib/central-exam';
import {
  EXAMS,
  KPSS_SCORE_LABELS,
  ORIGINAL_PAPERS,
  allTests,
  aytNets,
  formatClock,
  isExamId,
  keyOfPaper,
  keyedTests,
  kpssScores,
  lgsPercentile,
  lgsScore,
  loadPaper,
  nets,
  obpBonus,
  parseExamKey,
  pastPaper,
  prepareTest,
  roundNet,
  scoreExam,
  yksRank,
  yksScores,
  type ExamKey,
  type ExamTest,
  type KpssScoreType,
  type OriginalPaper,
  type ScoreType,
  type ShownQuestion,
  type TestResult,
} from '@/shared/core/central-exam';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, SectionTitle, Segmented, tap } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Phase = 'loading' | 'missing' | 'intro' | 'running' | 'break' | 'done';

/** **kalın** ve __altı çizili__ biçimini RN metnine çevirir. */
function Rich({ text, style }: { text?: string; style?: object }) {
  if (!text) return null;
  const parts = text.split(/(\*\*.+?\*\*|__.+?__)/g).filter(Boolean);
  return (
    <Text style={style} selectable>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <Text key={i} style={{ fontWeight: '800' }}>
            {p.slice(2, -2)}
          </Text>
        ) : p.startsWith('__') ? (
          <Text key={i} style={{ textDecorationLine: 'underline' }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        )
      )}
    </Text>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** LGS / YKS / KPSS simülasyonu (web /sinav/:exam/:paper): gerçek süre, oturumlar, kitapçık ve optik form. */
export default function ExamSimRoute() {
  const params = useLocalSearchParams<{ exam: string; paper: string }>();
  // Başka kağıda geçilince durum sıfırdan kurulsun.
  return <ExamSim key={`${params.exam}/${params.paper}`} exam={params.exam ?? ''} paperId={params.paper ?? ''} />;
}

function ExamSim({ exam: examId, paperId }: { exam: string; paperId: string }) {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();

  const def = isExamId(examId) ? EXAMS[examId] : null;
  const year = /^\d{4}$/.test(paperId) ? Number(paperId) : null;
  const past = def && year ? pastPaper(def.id, year) : undefined;
  const meta = ORIGINAL_PAPERS.find((p) => p.exam === examId && p.id === paperId);
  const title = !def ? 'Sınav' : meta ? meta.title : `${year} ${def.name}`;
  const letters = [...(def?.letters ?? 'ABCD')];

  const [loaded, setLoaded] = useState(false);
  const [paper, setPaper] = useState<OriginalPaper | null>(null);
  const [key, setKey] = useState<ExamKey | null>(null);
  const [st, setSt] = useState<AttemptState>(emptyAttempt());
  const [now, setNow] = useState(Date.now());
  const [active, setActive] = useState('');
  const [sheet, setSheet] = useState(false);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filter, setFilter] = useState<'wrong' | 'all'>('wrong');
  const [diploma, setDiploma] = useState<number | null>(null);
  const [diplomaText, setDiplomaText] = useState('');
  const [lastTyt, setLastTyt] = useState<Record<string, number> | null>(null);
  const warned = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const qY = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!def) {
      setLoaded(true);
      return;
    }
    (async () => {
      try {
        if (meta) setPaper(await loadPaper(def.id, paperId));
        else if (past && year) setKey(await examKey(def.id, year).catch(() => null));
        setSt(await loadAttempt(def.id, paperId));
        const d = await loadDiploma();
        setDiploma(d);
        setDiplomaText(d ? String(d) : '');
        setLastTyt((await examHistory((h) => h.exam === 'tyt')).find((h) => h.nets)?.nets ?? null);
      } finally {
        setLoaded(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId, paperId]);

  const shown = useMemo<Record<string, ShownQuestion[]>>(() => {
    if (!paper || !def) return {};
    return Object.fromEntries(
      allTests(def).map((x) => [x.id, prepareTest(paper.id, x.id, def.letters, paper.tests[x.id] ?? [])])
    );
  }, [paper, def]);

  const sessionIndex = def ? def.sessions.findIndex((x) => !st.endedAt[x.id]) : -1;
  const session = def && sessionIndex >= 0 ? def.sessions[sessionIndex] : null;
  const phase: Phase = !loaded
    ? 'loading'
    : !def || (!past && !paper)
      ? 'missing'
      : st.finished || sessionIndex < 0
        ? 'done'
        : !st.startedAt[session!.id]
          ? sessionIndex === 0
            ? 'intro'
            : 'break'
          : 'running';
  const remaining = session
    ? st.startedAt[session.id]
      ? Math.max(0, session.minutes * 60 - (now - st.startedAt[session.id]) / 1000)
      : session.minutes * 60
    : 0;
  const breakLeft = def && st.breakStartedAt ? Math.max(0, def.breakMin * 60 - (now - st.breakStartedAt) / 1000) : 0;
  const tests = session?.tests ?? [];
  const current = tests.find((x) => x.id === active) ?? tests[0] ?? null;
  const effectiveKey = paper ? keyOfPaper(paper) : key;
  const results = useMemo<TestResult[]>(
    () => (def ? scoreExam(def, effectiveKey, st.answers) : []),
    [def, effectiveKey, st.answers]
  );
  const keyedCount = def ? keyedTests(def, effectiveKey).length : 0;
  const all = def ? allTests(def) : [];

  const answeredIn = (list: ExamTest[]) =>
    list.reduce((n, x) => n + (st.answers[x.id] ?? []).filter(Boolean).length, 0);
  const totalIn = (list: ExamTest[]) => list.reduce((n, x) => n + x.count, 0);

  const persist = useCallback(
    (next: AttemptState) => {
      setSt(next);
      if (def) saveAttempt(def.id, paperId, next);
    },
    [def, paperId]
  );

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 6000);
  };

  function estimateOf(r: TestResult[]) {
    if (!def || !r.length) return null;
    const complete = r.length === all.length;
    if (def.id === 'lgs') {
      const score = lgsScore(nets(r));
      return { kind: 'lgs' as const, complete, score, percentile: lgsPercentile(score) };
    }
    if (def.id === 'kpss') {
      const n = nets(r);
      const sc = kpssScores(n['gy'] ?? 0, n['gk'] ?? 0);
      return {
        kind: 'kpss' as const,
        complete,
        rows: (Object.keys(sc) as KpssScoreType[]).map((k) => ({ type: k, label: KPSS_SCORE_LABELS[k], score: sc[k] })),
      };
    }
    const tyt = def.id === 'tyt' ? nets(r) : lastTyt;
    const ayt = def.id === 'ayt' ? aytNets(r) : null;
    const ydt = def.id === 'ydt' ? (r[0]?.net ?? 0) : null;
    if (!tyt)
      return {
        kind: 'yks' as const,
        needTyt: true,
        tytLow: false,
        rows: [] as { type: ScoreType; raw: number; withObp: number; rank: number }[],
      };
    const sc = yksScores(tyt, ayt, ydt);
    const types: ScoreType[] = def.id === 'tyt' ? ['TYT'] : def.id === 'ayt' ? ['SAY', 'EA', 'SÖZ'] : ['DİL'];
    const bonus = obpBonus(diploma);
    const rows = types
      .filter((k) => sc[k] !== undefined)
      .map((k) => {
        const raw = sc[k]!;
        const withObp = Math.round((raw + bonus) * 100) / 100;
        return { type: k, raw, withObp, rank: yksRank(k, withObp) };
      });
    return { kind: 'yks' as const, needTyt: false, tytLow: (sc.TYT ?? 0) < 150 && def.id !== 'tyt', rows };
  }
  const estimate = estimateOf(results);

  const endSession = useCallback(
    (timeUp: boolean, cur: AttemptState) => {
      if (!def || !session) return;
      const endedAt = { ...cur.endedAt, [session.id]: Date.now() };
      const isLast = def.sessions.every((x) => endedAt[x.id]);
      const next: AttemptState = {
        ...cur,
        endedAt,
        breakStartedAt: isLast ? undefined : Date.now(),
        finished: isLast ? Date.now() : undefined,
      };
      persist(next);
      setSheet(false);
      if (timeUp) flash(`Süre doldu. ${session.name} sona erdi.`);
      if (isLast) {
        const r = scoreExam(def, effectiveKey, next.answers);
        const e = estimateOf(r);
        let score: number | undefined;
        let scoreLabel: string | undefined;
        if (e?.kind === 'lgs') [score, scoreLabel] = [e.score, 'LGS puanı (tahmini)'];
        else if (e?.kind === 'kpss') [score, scoreLabel] = [e.rows[0].score, 'KPSS P3 puanı (tahmini)'];
        else if (e?.kind === 'yks' && e.rows.length)
          [score, scoreLabel] = [e.rows[0].raw, `${e.rows[0].type} puanı (tahmini)`];
        void addHistory({
          exam: def.id,
          paper: paperId,
          title,
          at: next.finished ?? Date.now(),
          totalNet: roundNet(r.reduce((a, x) => a + x.net, 0)),
          score,
          scoreLabel,
          nets: r.length ? nets(r) : undefined,
        });
      }
      scroll.current?.scrollTo({ y: 0, animated: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def, session, persist, effectiveKey, paperId, title, diploma, lastTyt]
  );

  // Saat: süre uygulama kapalıyken de işler (başlama zamanına göre).
  const live = useRef({ phase, remaining, st, endSession });
  live.current = { phase, remaining, st, endSession };
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      const l = live.current;
      if (l.phase !== 'running' || !def) return;
      if (l.remaining <= 1) l.endSession(true, l.st);
      else if (l.remaining <= def.noExitLastMin * 60 && !warned.current) {
        warned.current = true;
        flash(`Son ${def.noExitLastMin} dakika! Cevaplarını optik forma işaretlediğinden emin ol.`);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [def]);

  function start() {
    if (!session) return;
    warned.current = false;
    persist({ ...st, startedAt: { ...st.startedAt, [session.id]: Date.now() }, breakStartedAt: undefined });
    setActive(session.tests[0]?.id ?? '');
  }

  function askEnd() {
    if (!def || !session) return;
    const blanks = totalIn(session.tests) - answeredIn(session.tests);
    const early = session.minutes - remaining / 60 < def.noExitFirstMin;
    const msg = [
      blanks ? `${blanks} soru boş.` : '',
      early ? `Gerçek sınavda ilk ${def.noExitFirstMin} dakika salondan çıkılamaz.` : '',
    ]
      .filter(Boolean)
      .join('\n');
    showDialog(`${session.name} bitirilsin mi?`, msg, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Bitir', style: 'destructive', onPress: () => endSession(false, live.current.st) },
    ]);
  }

  function mark(test: string, i: number, letter: string) {
    if (phase !== 'running' || !tests.some((x) => x.id === test)) return;
    tap();
    const list = [...(st.answers[test] ?? [])];
    for (let k = 0; k < i; k++) list[k] = list[k] ?? '';
    list[i] = list[i] === letter ? '' : letter;
    const struck = { ...st.struck };
    const k = `${test}:${i}`;
    if (list[i] && struck[k]?.includes(letter)) struck[k] = struck[k].replace(letter, '');
    persist({ ...st, answers: { ...st.answers, [test]: list }, struck });
  }

  function strike(test: string, i: number, letter: string) {
    if (phase !== 'running') return;
    const k = `${test}:${i}`;
    const cur = st.struck[k] ?? '';
    persist({ ...st, struck: { ...st.struck, [k]: cur.includes(letter) ? cur.replace(letter, '') : cur + letter } });
  }

  function toggleFlag(test: string, i: number) {
    if (phase !== 'running') return;
    const flags = { ...st.flags };
    const k = `${test}:${i}`;
    if (flags[k]) delete flags[k];
    else flags[k] = true;
    persist({ ...st, flags });
  }

  function goTo(test: string, i: number) {
    setActive(test);
    setSheet(false);
    setTimeout(() => {
      const y = qY.current[`${test}:${i}`];
      if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
    }, 60);
  }

  function restart() {
    if (!def) return;
    showDialog('Deneme sıfırlansın mı?', 'İşaretlerin ve süre silinir.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: async () => {
          await clearAttempt(def.id, paperId);
          setSt(emptyAttempt());
          setReady(false);
          warned.current = false;
          setActive(def.sessions[0].tests[0].id);
        },
      },
    ]);
  }

  const right = (test: string, i: number) => {
    const k = effectiveKey?.[test];
    const x = all.find((y) => y.id === test);
    if (!k || !x || !def) return '';
    return parseExamKey(k, x.count, def.letters)?.[i] ?? '';
  };

  const pdfLinks = past?.links ?? [];
  const sessionPdf = pdfLinks.filter((l) => l.pdf && (!l.session || l.session === session?.id));
  const openLinks = sessionPdf.length ? sessionPdf : pdfLinks;

  /** Optik form: bir testin numara + şık balonları. */
  const Optik = ({ list, done }: { list: ExamTest[]; done?: boolean }) => (
    <View style={{ gap: space.md }}>
      {list.map((x) => (
        <View key={x.id} style={{ gap: 4 }}>
          <Text style={s.optikHead}>
            {x.name} <Text style={s.small}>({x.count})</Text>
          </Text>
          {range(x.count).map((i) => {
            const m = st.answers[x.id]?.[i] ?? '';
            const ok = done ? right(x.id, i) : '';
            return (
              <View key={i} style={s.optikRow}>
                <PressableScale
                  onPress={() => (paper && !done ? goTo(x.id, i) : undefined)}
                  disabled={!paper || done}
                  style={s.optikNum}>
                  <Text style={[s.small, st.flags[`${x.id}:${i}`] && { color: t.c.warning }]}>{i + 1}</Text>
                </PressableScale>
                {letters.map((l) => {
                  const on = m === l;
                  const isRight = done && ok === l;
                  const isWrong = done && on && ok && ok !== l;
                  return (
                    <PressableScale
                      key={l}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`${x.name} ${i + 1}. soru ${l}`}
                      disabled={done}
                      onPress={() => mark(x.id, i, l)}
                      style={[
                        s.bubble,
                        on && { backgroundColor: t.c.text, borderColor: t.c.text },
                        isRight && { borderColor: t.c.success, borderWidth: 2.5 },
                        isWrong && { backgroundColor: t.c.danger, borderColor: t.c.danger },
                      ]}>
                      <Text style={[s.bubbleText, on && { color: t.c.background }]}>{l}</Text>
                    </PressableScale>
                  );
                })}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );

  if (phase === 'loading') {
    return (
      <View style={s.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator size="large" color={t.c.primary} />
      </View>
    );
  }

  if (phase === 'missing' || !def) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Stack.Screen options={{ title: 'Sınav' }} />
        <Text style={s.bigTitle}>Sınav bulunamadı</Text>
        <Button variant="ghost" label="Geri dön" onPress={() => router.back()} />
      </View>
    );
  }

  const owner = def.id === 'lgs' ? 'MEB' : 'ÖSYM';

  if (phase === 'intro' || phase === 'break') {
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title }} />
        {toast ? <Text style={s.toastInline}>{toast}</Text> : null}
        {phase === 'break' ? (
          <Card>
            <Text style={[s.bigTitle, { textAlign: 'center' }]}>☕ Ara</Text>
            {breakLeft > 0 ? <Text style={[s.clockBig, { textAlign: 'center' }]}>{formatClock(breakLeft)}</Text> : null}
            <Muted>
              Gerçek sınavda oturumlar arasında {def.breakMin} dakika ara vardır. Hazır olduğunda sonraki oturuma
              başlayabilirsin.
            </Muted>
          </Card>
        ) : (
          <View style={s.paperHead}>
            <Text style={s.small}>{def.long}</Text>
            <Text style={s.bigTitle}>{title}</Text>
          </View>
        )}
        {def.sessions.map((x, i) => (
          <Card
            key={x.id}
            style={
              i === sessionIndex
                ? { borderWidth: 2, borderColor: t.c.primary }
                : i < sessionIndex
                  ? { opacity: 0.55 }
                  : undefined
            }>
            <View style={s.between}>
              <Text style={s.cardTitle}>{x.name}</Text>
              <Text style={s.small}>
                {totalIn(x.tests)} soru · {x.minutes} dk
              </Text>
            </View>
            <Muted>{x.tests.map((y) => `${y.name} (${y.count})`).join(' · ')}</Muted>
          </Card>
        ))}
        {phase === 'intro' ? (
          <>
            <SectionTitle>Sınav kuralları</SectionTitle>
            {def.rules.map((r) => (
              <Text key={r} style={s.rule}>
                • {r}
              </Text>
            ))}
            {past ? (
              <Card>
                <Text style={s.cardTitle}>Çıkmış sınav modu</Text>
                <Muted>
                  Soru kitapçığı {owner}’nin resmî sitesinden açılır; soruların telif hakkı {owner}’ye aittir, Odivon
                  soruları kopyalamaz. Kitapçıktan çözüp cevaplarını buradaki optik forma işaretlersin.
                </Muted>
                <Text style={[s.small, { color: keyedCount === all.length ? t.c.success : t.c.warning }]}>
                  {keyedCount === all.length
                    ? 'Cevap anahtarı hazır.'
                    : keyedCount
                      ? `${keyedCount}/${all.length} testin anahtarı hazır; diğerleri girilince puanın tamamlanır.`
                      : 'Cevap anahtarı henüz girilmedi; çözebilirsin, puanın anahtar girilince hesaplanır.'}
                </Text>
                {pdfLinks.map((l) => (
                  <PressableScale key={l.url} onPress={() => WebBrowser.openBrowserAsync(l.url)} style={s.linkRow}>
                    <Ionicons name="document-text-outline" size={18} color={t.c.primary} />
                    <Text style={s.link}>{l.label}</Text>
                  </PressableScale>
                ))}
              </Card>
            ) : (
              <Card>
                <Text style={s.cardTitle}>Odivon kitapçıklı deneme</Text>
                <Muted>
                  Sorular Odivon ekibinin {def.name} biçimine göre yazdığı özgün sorulardır. Şıkka dokununca optik forma
                  işlenir. Bir şıkkı elemek için basılı tut, soruya sonra dönmek için bayrağa dokun.
                </Muted>
              </Card>
            )}
            <PressableScale
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ready }}
              onPress={() => setReady(!ready)}
              style={s.linkRow}>
              <Ionicons
                name={ready ? 'checkbox' : 'square-outline'}
                size={22}
                color={ready ? t.c.primary : t.c.textFaint}
              />
              <Text style={[s.rule, { flex: 1 }]}>
                Bildirimlerimi kapattım; kalem, silgi ve müsvedde kâğıdım hazır.
              </Text>
            </PressableScale>
          </>
        ) : null}
        <Button label={`${session!.name} başlat`} icon="play" disabled={phase === 'intro' && !ready} onPress={start} />
      </ScrollView>
    );
  }

  if (phase === 'running' && session) {
    const low = remaining <= def.noExitLastMin * 60;
    const qs = current ? (shown[current.id] ?? []) : [];
    const idx = current ? tests.indexOf(current) : -1;
    let partAt = 0;
    const partStarts = new Map<number, string>();
    for (const p of current?.parts ?? []) {
      partStarts.set(partAt, p.name);
      partAt += p.count;
    }
    return (
      <View style={{ flex: 1, backgroundColor: t.c.background }}>
        <Stack.Screen options={{ title: session.name }} />
        <View style={s.bar}>
          <View style={[s.clock, low && { backgroundColor: t.c.dangerSoft }]}>
            <Ionicons name="time-outline" size={16} color={low ? t.c.danger : t.c.text} />
            <Text style={[s.clockText, low && { color: t.c.danger }]}>{formatClock(remaining)}</Text>
          </View>
          <Text style={s.small}>
            {answeredIn(tests)}/{totalIn(tests)}
          </Text>
          {paper ? (
            <PressableScale accessibilityRole="button" onPress={() => setSheet(true)} style={s.barBtn}>
              <Ionicons name="grid-outline" size={16} color={t.c.primary} />
              <Text style={s.barBtnText}>Optik</Text>
            </PressableScale>
          ) : null}
          <PressableScale
            accessibilityRole="button"
            onPress={askEnd}
            style={[s.barBtn, { backgroundColor: t.c.primary }]}>
            <Text style={[s.barBtnText, { color: '#fff' }]}>Bitir</Text>
          </PressableScale>
        </View>
        {tests.length > 1 ? (
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
              {tests.map((x) => {
                const on = x.id === current?.id;
                return (
                  <PressableScale
                    key={x.id}
                    onPress={() => {
                      setActive(x.id);
                      scroll.current?.scrollTo({ y: 0, animated: false });
                    }}
                    style={[s.tab, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                    <Text style={[s.tabText, on && { color: '#fff' }]}>
                      {x.name} {answeredIn([x])}/{x.count}
                    </Text>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
        {toast ? (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={s.toast}>
            <Text style={s.toastText}>{toast}</Text>
          </Animated.View>
        ) : null}
        <ScrollView ref={scroll} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
          {paper && current ? (
            <>
              {qs.map((q, i) => {
                const k = `${current.id}:${i}`;
                const m = st.answers[current.id]?.[i] ?? '';
                return (
                  <View key={k} onLayout={(e) => (qY.current[k] = e.nativeEvent.layout.y)} style={{ gap: space.sm }}>
                    {partStarts.has(i) ? <Text style={s.part}>{partStarts.get(i)}</Text> : null}
                    <Card>
                      <View style={s.between}>
                        <Text style={s.qNo}>{i + 1}.</Text>
                        <PressableScale
                          accessibilityRole="button"
                          accessibilityLabel="Sonra bak"
                          onPress={() => toggleFlag(current.id, i)}
                          style={{ padding: 4 }}>
                          <Ionicons
                            name={st.flags[k] ? 'flag' : 'flag-outline'}
                            size={18}
                            color={st.flags[k] ? t.c.warning : t.c.textFaint}
                          />
                        </PressableScale>
                      </View>
                      {q.text ? <Rich text={q.text} style={s.qText} /> : null}
                      <Rich text={q.q} style={s.prompt} />
                      {q.options.map((o, oi) => {
                        const l = letters[oi];
                        const on = m === l;
                        const struck = st.struck[k]?.includes(l);
                        return (
                          <PressableScale
                            key={oi}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: on }}
                            accessibilityLabel={`${l} şıkkı: ${o}`}
                            accessibilityHint="Elemek için basılı tut"
                            onPress={() => mark(current.id, i, l)}
                            onLongPress={() => strike(current.id, i, l)}
                            style={[
                              s.option,
                              on && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft },
                              struck && { opacity: 0.4 },
                            ]}>
                            <View style={[s.letter, on && { backgroundColor: t.c.primary }]}>
                              <Text style={[s.letterText, on && { color: '#fff' }]}>{l}</Text>
                            </View>
                            <Rich text={o} style={[s.optionText, struck && { textDecorationLine: 'line-through' }]} />
                          </PressableScale>
                        );
                      })}
                    </Card>
                  </View>
                );
              })}
              {idx >= 0 && idx < tests.length - 1 ? (
                <Button
                  variant="ghost"
                  label={`Sonraki test: ${tests[idx + 1].name}`}
                  icon="arrow-forward"
                  onPress={() => {
                    setActive(tests[idx + 1].id);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : (
                <Button label={`${session.name} bitir`} icon="checkmark-done" onPress={askEnd} />
              )}
            </>
          ) : (
            <>
              <Card>
                <Text style={s.cardTitle}>Kitapçık</Text>
                <Muted>
                  Kitapçığı aç, soruları kâğıt üzerinde çöz ve cevaplarını aşağıdaki optik forma işaretle. Süre arka
                  planda işlemeye devam eder.
                </Muted>
                {openLinks.map((l) => (
                  <PressableScale key={l.url} onPress={() => WebBrowser.openBrowserAsync(l.url)} style={s.linkRow}>
                    <Ionicons name="document-text-outline" size={18} color={t.c.primary} />
                    <Text style={s.link}>{l.label}</Text>
                  </PressableScale>
                ))}
              </Card>
              <Card>{current ? <Optik list={[current]} /> : null}</Card>
              {idx >= 0 && idx < tests.length - 1 ? (
                <Button
                  variant="ghost"
                  label={`Sonraki test: ${tests[idx + 1].name}`}
                  icon="arrow-forward"
                  onPress={() => {
                    setActive(tests[idx + 1].id);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : (
                <Button label={`${session.name} bitir`} icon="checkmark-done" onPress={askEnd} />
              )}
            </>
          )}
        </ScrollView>
        <Modal visible={sheet} animationType="slide" transparent onRequestClose={() => setSheet(false)}>
          <View style={s.sheetWrap}>
            <View style={[s.sheet, { paddingBottom: insets.bottom + space.md }]}>
              <View style={s.between}>
                <Text style={s.cardTitle}>Optik form</Text>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Kapat"
                  onPress={() => setSheet(false)}
                  style={{ padding: 6 }}>
                  <Ionicons name="close" size={22} color={t.c.text} />
                </PressableScale>
              </View>
              <Muted>Numaraya dokununca o soruya gidersin.</Muted>
              <ScrollView contentContainerStyle={{ paddingVertical: space.sm }}>
                <Optik list={tests} />
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // done
  const sum = (f: (x: TestResult) => number) => results.reduce((a, x) => a + f(x), 0);
  const totals = {
    correct: sum((x) => x.correct),
    wrong: sum((x) => x.wrong),
    blank: sum((x) => x.blank),
    net: roundNet(sum((x) => x.net)),
  };
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title }} />
      {toast ? <Text style={s.toastInline}>{toast}</Text> : null}
      <View style={s.paperHead}>
        <Text style={s.small}>Sonuç belgesi</Text>
        <Text style={s.bigTitle}>{title}</Text>
      </View>
      {!results.length ? (
        <Card>
          <Text style={s.cardTitle}>Cevap anahtarı bekleniyor</Text>
          <Muted>
            İşaretlerin kaydedildi. Cevap anahtarı girildiğinde bu sayfayı açınca netin ve puan tahminin görünecek.
          </Muted>
        </Card>
      ) : (
        <>
          <Card>
            <View style={s.totals}>
              {[
                { v: totals.net, l: 'toplam net', c: t.c.primary },
                { v: totals.correct, l: 'doğru', c: t.c.success },
                { v: totals.wrong, l: 'yanlış', c: t.c.danger },
                { v: totals.blank, l: 'boş', c: t.c.textMuted },
              ].map((x) => (
                <View key={x.l} style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={[s.totalVal, { color: x.c }]}>{x.v}</Text>
                  <Text style={s.small}>{x.l}</Text>
                </View>
              ))}
            </View>
          </Card>
          {estimate ? (
            <Card>
              {estimate.kind === 'lgs' ? (
                <View style={s.scoreRow}>
                  <View style={s.scoreBox}>
                    <Text style={s.small}>Tahmini LGS puanı</Text>
                    <Text style={s.scoreVal}>{estimate.score}</Text>
                  </View>
                  <View style={s.scoreBox}>
                    <Text style={s.small}>Yüzdelik dilim</Text>
                    <Text style={s.scoreVal}>%{estimate.percentile}</Text>
                  </View>
                </View>
              ) : estimate.kind === 'kpss' ? (
                <View style={s.scoreRow}>
                  {estimate.rows.map((r) => (
                    <View key={r.type} style={s.scoreBox}>
                      <Text style={s.small}>{r.label}</Text>
                      <Text style={s.scoreVal}>{r.score}</Text>
                    </View>
                  ))}
                </View>
              ) : estimate.needTyt ? (
                <Muted>
                  Puanını hesaplamak için TYT netlerin de gerekir. Önce bir TYT denemesi çöz; son TYT netlerin buraya
                  otomatik eklenir.
                </Muted>
              ) : (
                <>
                  {estimate.tytLow ? (
                    <Muted>Son TYT puanın 150’nin altında; ÖSYM bu durumda {def.name} puanı hesaplamaz.</Muted>
                  ) : null}
                  {estimate.rows.map((r) => (
                    <View key={r.type} style={s.scoreBox}>
                      <Text style={s.small}>{r.type} puanı (tahmini)</Text>
                      <Text style={s.scoreVal}>{r.raw}</Text>
                      <Text style={s.small}>
                        OBP ile {r.withObp} · sıralama ≈ {r.rank.toLocaleString('tr-TR')}
                      </Text>
                    </View>
                  ))}
                  <View style={s.linkRow}>
                    <Text style={[s.small, { flex: 1 }]}>Diploma notun (50-100)</Text>
                    <TextInput
                      value={diplomaText}
                      onChangeText={(v) => {
                        setDiplomaText(v);
                        const n = Number(v.replace(',', '.'));
                        const d = Number.isFinite(n) && n >= 50 && n <= 100 ? n : null;
                        setDiploma(d);
                        saveDiploma(d);
                      }}
                      keyboardType="decimal-pad"
                      style={s.diploma}
                      placeholder="—"
                      placeholderTextColor={t.c.textFaint}
                    />
                  </View>
                </>
              )}
              {'complete' in estimate && !estimate.complete ? (
                <Muted>Bazı testlerin anahtarı olmadığı için puan eksik hesaplandı.</Muted>
              ) : null}
              <Text style={s.tiny}>
                Puan ve sıralama tahminidir: {owner} gerçek puanı o yılki tüm adayların ortalaması ve standart
                sapmasıyla hesaplar.
              </Text>
            </Card>
          ) : null}
          <Card>
            <View style={s.tRow}>
              {['Test', 'D', 'Y', 'B', 'Net'].map((h, i) => (
                <Text key={h} style={[s.th, i === 0 && { flex: 3, textAlign: 'left' }]}>
                  {h}
                </Text>
              ))}
            </View>
            {results.map((r) => (
              <View key={r.id}>
                <View style={s.tRow}>
                  <Text style={[s.td, { flex: 3, textAlign: 'left', fontWeight: '800' }]}>{r.name}</Text>
                  <Text style={[s.td, { color: t.c.success }]}>{r.correct}</Text>
                  <Text style={[s.td, { color: t.c.danger }]}>{r.wrong}</Text>
                  <Text style={s.td}>{r.blank}</Text>
                  <Text style={[s.td, { fontWeight: '900' }]}>{r.net}</Text>
                </View>
                {r.parts.map((p) => (
                  <View key={p.name} style={s.tRow}>
                    <Text style={[s.td, s.sub, { flex: 3, textAlign: 'left' }]}>↳ {p.name}</Text>
                    <Text style={[s.td, s.sub]}>{p.correct}</Text>
                    <Text style={[s.td, s.sub]}>{p.wrong}</Text>
                    <Text style={[s.td, s.sub]}>{p.blank}</Text>
                    <Text style={[s.td, s.sub]}>{p.net}</Text>
                  </View>
                ))}
              </View>
            ))}
          </Card>
        </>
      )}

      {paper && results.length ? (
        <>
          <SectionTitle>Soruların çözümü</SectionTitle>
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'wrong', label: 'Yanlış ve boşlar' },
              { value: 'all', label: 'Tümü' },
            ]}
          />
          {all.map((x) => {
            const items = (shown[x.id] ?? [])
              .map((q, i) => ({ q, i, given: st.answers[x.id]?.[i] ?? '' }))
              .filter((it) => filter === 'all' || it.given !== it.q.answer);
            if (!items.length) return null;
            return (
              <View key={x.id} style={{ gap: space.sm }}>
                <Text style={s.part}>{x.name}</Text>
                {items.map(({ q, i, given }) => (
                  <Card key={i}>
                    <View style={s.between}>
                      <Text style={s.qNo}>{i + 1}.</Text>
                      <Text
                        style={[
                          s.small,
                          { color: given === q.answer ? t.c.success : given ? t.c.danger : t.c.textMuted },
                        ]}>
                        {given === q.answer ? 'Doğru' : given ? `Yanlış (${given})` : 'Boş'} · Cevap {q.answer}
                      </Text>
                    </View>
                    {q.text ? <Rich text={q.text} style={s.qText} /> : null}
                    <Rich text={q.q} style={s.prompt} />
                    {q.options.map((o, oi) => {
                      const l = letters[oi];
                      const ok = l === q.answer;
                      const bad = l === given && !ok;
                      return (
                        <View
                          key={oi}
                          style={[
                            s.option,
                            ok && { borderColor: t.c.success, backgroundColor: t.c.successSoft },
                            bad && { borderColor: t.c.danger, backgroundColor: t.c.dangerSoft },
                          ]}>
                          <View
                            style={[
                              s.letter,
                              ok && { backgroundColor: t.c.success },
                              bad && { backgroundColor: t.c.danger },
                            ]}>
                            <Text style={[s.letterText, (ok || bad) && { color: '#fff' }]}>{l}</Text>
                          </View>
                          <Rich text={o} style={s.optionText} />
                        </View>
                      );
                    })}
                    {q.ex ? <Rich text={`**Çözüm:** ${q.ex}`} style={s.ex} /> : null}
                  </Card>
                ))}
              </View>
            );
          })}
        </>
      ) : null}

      {!paper ? (
        <>
          <SectionTitle>Cevap kâğıdın</SectionTitle>
          <Card>
            <Optik list={all} done />
          </Card>
        </>
      ) : null}
      <Button variant="ghost" label="Denemeyi sıfırla ve yeniden çöz" icon="refresh" onPress={restart} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  bigTitle: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  paperHead: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    padding: space.md,
    gap: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: t.c.border,
  },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted },
  tiny: { fontSize: 11, color: t.c.textFaint, lineHeight: 15 },
  rule: { fontSize: font.small, color: t.c.text, lineHeight: 20 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small, flex: 1 },
  clockBig: { fontSize: 40, fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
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
    marginRight: 'auto',
  },
  clockText: { fontSize: font.body, fontWeight: '900', color: t.c.text, fontVariant: ['tabular-nums'] },
  barBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: t.c.primarySoft,
  },
  barBtnText: { fontWeight: '900', color: t.c.primary, fontSize: font.small },
  tabs: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  tabText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  toast: {
    position: 'absolute',
    top: 60,
    left: space.lg,
    right: space.lg,
    zIndex: 10,
    backgroundColor: t.c.text,
    borderRadius: radius.md,
    padding: space.md,
  },
  toastText: { color: t.c.background, fontWeight: '800' },
  toastInline: { color: t.c.warning, fontWeight: '800' },
  part: { fontSize: font.h3, fontWeight: '900', color: t.c.primary },
  qNo: { fontSize: font.body, fontWeight: '900', color: t.c.primary },
  qText: {
    fontSize: font.body,
    color: t.c.text,
    lineHeight: 22,
    backgroundColor: t.c.track,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  prompt: { fontSize: font.body, color: t.c.text, lineHeight: 22, fontWeight: '600' },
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
  ex: {
    fontSize: font.small,
    color: t.c.text,
    lineHeight: 20,
    backgroundColor: t.c.infoSoft,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  optikHead: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  optikRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  optikNum: { width: 32, alignItems: 'flex-end', paddingRight: 4 },
  bubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleText: { fontSize: 12, fontWeight: '800', color: t.c.textMuted },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '85%',
    backgroundColor: t.c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    gap: space.sm,
  },
  totals: { flexDirection: 'row' },
  totalVal: { fontSize: 26, fontWeight: '900' },
  scoreRow: { flexDirection: 'row', gap: space.sm },
  scoreBox: { flex: 1, backgroundColor: t.c.primarySoft, borderRadius: radius.md, padding: space.md, gap: 2 },
  scoreVal: { fontSize: 28, fontWeight: '900', color: t.c.primary },
  diploma: {
    width: 90,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.sm,
    padding: 8,
    color: t.c.text,
    fontWeight: '800',
    textAlign: 'center',
  },
  tRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  th: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '900', color: t.c.textMuted },
  td: { flex: 1, textAlign: 'center', fontSize: font.small, color: t.c.text, fontWeight: '600' },
  sub: { fontSize: 12, color: t.c.textMuted },
}));
