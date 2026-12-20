import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { answeredPool, categoriesByLevel, markCard, poolFor, questionsByIds, recordLearning, watchReviewCards } from '@/lib/study';
import { outcomeTexts } from '@/shared/core/learning';
import {
  REASON_LABELS,
  REASONS,
  SOURCE_LABELS,
  TRACE_QUESTIONS_PER_STEP,
  filterCards,
  prerequisiteSteps,
  radarCounts,
  shouldGoDeeper,
  subjectLoads,
  traceRoot,
  type RadarFilter,
  type StepResult,
  type TraceStep,
} from '@/shared/core/radar';
import type { RadarStatus, ReviewCard, WrongReason } from '@/shared/models/learning';
import type { Question } from '@/shared/models/question';
import { levelForGrade, type EducationLevel, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, IconBadge, Muted, PressableScale, ProgressBar, SectionTitle, Segmented, StatTile } from '@/ui';
import { QuickQuiz, type QuizLogEntry } from '@/ui/question';

const PAGE = 15;
const REMEDY_SIZE = 5;

/** Ters iz sürme için gereken kademeler: öğrencinin kendi sınıfı ve bir alt sınıf. */
function radarLevels(grade: number): EducationLevel[] {
  if (grade === 0) return ['kpss'];
  if (grade < 1) return [];
  const own = levelForGrade(grade);
  const lower = grade > 1 ? levelForGrade(grade - 1) : own;
  return own === lower ? [own] : [own, lower];
}

const KIND_LABELS: Record<TraceStep['kind'], string> = {
  onceki: 'Önceki kazanım',
  'alt-sinif': 'Bir alt sınıf',
  'onceki-konu': 'Önceki konu',
};

type Session =
  | { kind: 'trace'; card: ReviewCard; target: string; steps: TraceStep[]; results: StepResult[]; stepIndex: number; questions: Question[]; log: QuizLogEntry[] }
  | { kind: 'traceDone'; card: ReviewCard; target: string; steps: TraceStep[]; results: StepResult[]; root: TraceStep | null }
  | { kind: 'remedy'; title: string; questions: Question[] }
  | { kind: 'remedyDone'; title: string; correct: number; total: number };

/** Yanlış Tespit Radarı (web /radar). */
export default function RadarScreen() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const uid = profile?.uid;
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  const [categories, setCategories] = useState<TestCategory[]>([]);
  const [qs, setQs] = useState<Map<string, Question>>(new Map());
  const [filter, setFilter] = useState<RadarFilter>('all');
  const [subject, setSubject] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => (uid ? watchReviewCards(uid, setCards) : undefined), [uid]);
  useEffect(() => {
    const levels = radarLevels(profile?.grade ?? -1);
    Promise.all(levels.map((l) => categoriesByLevel(l).catch(() => [])))
      .then((ls) => setCategories(ls.flat()))
      .catch(() => undefined);
  }, [profile?.grade]);

  const texts = useMemo(() => outcomeTexts(categories), [categories]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const counts = useMemo(() => radarCounts(cards ?? []), [cards]);
  const loads = useMemo(() => subjectLoads(cards ?? []), [cards]);
  const shown = useMemo(
    () => filterCards(cards ?? [], filter).filter((c) => !subject || (c.subject || 'Diğer').split(' - ')[0].trim() === subject),
    [cards, filter, subject]
  );
  const visible = shown.slice(0, limit);
  const roots = useMemo(() => {
    const m = new Map<string, { root: string; text: string; categoryId: string; count: number }>();
    for (const c of cards ?? []) {
      if (!c.root || c.status === 'understood') continue;
      const e = m.get(c.root) ?? { root: c.root, text: c.rootText ?? '', categoryId: c.categoryId, count: 0 };
      e.count++;
      m.set(c.root, e);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  }, [cards]);

  // Görünen kartların soruları (kartta yalnız soru kimliği var).
  const visibleIds = visible.map((c) => c.questionId).join(',');
  useEffect(() => {
    const ids = visibleIds ? visibleIds.split(',').filter((id) => !qs.has(id)) : [];
    if (!ids.length) return;
    questionsByIds(ids).then((found) =>
      setQs((prev) => {
        const next = new Map(prev);
        for (const q of found) next.set(q.id, q);
        return next;
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIds]);

  function label(c: ReviewCard): string {
    if (c.outcomeCode) {
      const text = texts.get(c.outcomeCode);
      return `${c.outcomeCode}${text ? ' · ' + text : ''}`;
    }
    return catById.get(c.categoryId)?.topic ?? c.subject;
  }

  async function mark(c: ReviewCard, patch: { status?: RadarStatus; reason?: WrongReason }) {
    if (!uid) return;
    try {
      await markCard(uid, c.questionId, patch);
    } catch {
      setError('Kaydedilemedi. İnternet bağlantını kontrol et.');
    }
  }

  // ------------------------------------------------------------ ters iz sürme

  async function loadStep(base: Extract<Session, { kind: 'trace' }>) {
    setBusy(true);
    const results = [...base.results];
    let i = base.stepIndex;
    let questions: Question[] = [];
    while (i < base.steps.length) {
      questions = await poolFor(base.steps[i].categoryId, base.steps[i].code, [base.card.questionId], TRACE_QUESTIONS_PER_STEP).catch(() => []);
      if (questions.length) break;
      results.push({ step: base.steps[i], correct: 0, total: 0 });
      i++;
    }
    setBusy(false);
    if (i >= base.steps.length) {
      await finishTrace({ ...base, results, stepIndex: i });
      return;
    }
    setSession({ ...base, results, stepIndex: i, questions });
  }

  async function startTrace(c: ReviewCard) {
    const steps = prerequisiteSteps(c, categories);
    if (!steps.length) {
      setError('Bu soru için geriye gidecek önkoşul bulunamadı. Telafi sorularıyla devam edebilirsin.');
      return;
    }
    setError(null);
    await loadStep({ kind: 'trace', card: c, target: label(c), steps, results: [], stepIndex: 0, questions: [], log: [] });
  }

  async function stepDone(run: Extract<Session, { kind: 'trace' }>, stepLog: QuizLogEntry[]) {
    const result: StepResult = { step: run.steps[run.stepIndex], correct: stepLog.filter((a) => a.correct).length, total: stepLog.length };
    const next = { ...run, results: [...run.results, result], stepIndex: run.stepIndex + 1, questions: [], log: [...run.log, ...stepLog] };
    if (shouldGoDeeper(result) && next.stepIndex < run.steps.length) await loadStep(next);
    else await finishTrace(next);
  }

  async function finishTrace(run: Extract<Session, { kind: 'trace' }>) {
    const { root } = traceRoot(run.results);
    setSession({ kind: 'traceDone', card: run.card, target: run.target, steps: run.steps, results: run.results, root });
    if (!profile) return;
    if (run.log.length) void recordLearning(profile, run.log.map((a) => answeredPool(a.q, a.correct, a.chosen)), 'tekrar');
    const rootKey = root ? (root.code ?? root.categoryId) : (run.card.outcomeCode ?? run.card.categoryId);
    const rootText = root ? (root.code ? `${root.code} · ${root.text}` : root.text) : run.target;
    await markCard(profile.uid, run.card.questionId, { root: rootKey, rootText: rootText.slice(0, 200), status: 'notYet' }).catch(() => undefined);
  }

  // ------------------------------------------------------------ telafi

  async function startRemedy(key: string, categoryId: string, title: string) {
    setBusy(true);
    setError(null);
    try {
      const isCat = catById.has(key);
      const code = isCat ? null : key;
      const catId = isCat ? key : (categories.find((c) => c.outcomes?.some((o) => o.code === key))?.id ?? categoryId);
      let list = await poolFor(catId, code, [], REMEDY_SIZE);
      if (list.length < 2 && code) list = await poolFor(catId, null, [], REMEDY_SIZE);
      if (!list.length) setError('Bu konu için havuzda henüz soru yok.');
      else setSession({ kind: 'remedy', title, questions: list });
    } catch {
      setError('Sorular yüklenemedi. İnternet bağlantını kontrol et.');
    } finally {
      setBusy(false);
    }
  }

  function remedyDone(title: string, log: QuizLogEntry[]) {
    setSession({ kind: 'remedyDone', title, correct: log.filter((l) => l.correct).length, total: log.length });
    if (profile) void recordLearning(profile, log.map((a) => answeredPool(a.q, a.correct, a.chosen)), 'tekrar');
  }

  const pad = { paddingBottom: insets.bottom + space.xxl };

  if (busy) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>Sorular hazırlanıyor...</Muted>
      </View>
    );
  }

  if (session?.kind === 'trace') {
    const step = session.steps[session.stepIndex];
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, pad]}>
        <Text style={s.title}>Ters iz sürme</Text>
        <Muted>Yanlış yaptığın kazanımdan geriye doğru gidiyoruz: {session.target}</Muted>
        <StepDots steps={session.steps} results={session.results} now={session.stepIndex} />
        <Card>
          <Text style={s.small}>{KIND_LABELS[step.kind]}</Text>
          <Text style={s.cardTitle}>{step.code ? `${step.code} · ${step.text}` : step.text}</Text>
        </Card>
        <QuickQuiz key={`${session.stepIndex}`} questions={session.questions} finishLabel="Adımı bitir" onDone={(log) => stepDone(session, log)} />
      </ScrollView>
    );
  }

  if (session?.kind === 'traceDone') {
    const r = session.root;
    const rootTitle = r ? (r.code ? `${r.code} · ${r.text}` : r.text) : session.target;
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, pad]}>
        <Animated.View entering={ZoomIn.springify()} style={{ alignSelf: 'center' }}>
          <IconBadge name="locate" fg={t.c.danger} bg={t.c.dangerSoft} size={72} />
        </Animated.View>
        <Text style={[s.title, { textAlign: 'center' }]}>{r ? 'Kök eksik bulundu' : 'Eksik bu kazanımın kendisinde'}</Text>
        <StepDots steps={session.steps} results={session.results} now={-1} />
        <Card>
          <Text style={s.small}>{r ? 'Asıl çalışman gereken' : 'Önceki adımları doğru yaptın'}</Text>
          <Text style={s.cardTitle}>{rootTitle}</Text>
          <Muted>
            {r
              ? 'Bu yanlışın asıl nedeni daha önceki bir konuda görünüyor. Önce oradan 5 telafi sorusu çöz.'
              : 'Önkoşulları biliyorsun; bu kazanımı tekrar ederek eksiği kapatabilirsin.'}
          </Muted>
          <Button
            label="5 telafi sorusu çöz"
            icon="medkit-outline"
            onPress={() =>
              startRemedy(
                r ? (r.code ?? r.categoryId) : (session.card.outcomeCode ?? session.card.categoryId),
                r?.categoryId ?? session.card.categoryId,
                rootTitle
              )
            }
          />
        </Card>
        <Button variant="ghost" label="Radara dön" onPress={() => setSession(null)} />
      </ScrollView>
    );
  }

  if (session?.kind === 'remedy') {
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, pad]}>
        <Text style={s.title}>Telafi</Text>
        <QuickQuiz questions={session.questions} title={session.title} onDone={(log) => remedyDone(session.title, log)} />
      </ScrollView>
    );
  }

  if (session?.kind === 'remedyDone') {
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, pad]}>
        <Animated.View entering={ZoomIn.springify()} style={{ alignSelf: 'center' }}>
          <IconBadge name="checkmark-done" fg={t.c.success} bg={t.c.successSoft} size={72} />
        </Animated.View>
        <Text style={[s.title, { textAlign: 'center' }]}>
          {session.correct}/{session.total} doğru
        </Text>
        <Muted>{session.title}</Muted>
        <Muted>Yanlışların akıllı tekrara eklendi.</Muted>
        <Button label="Radara dön" icon="arrow-back" onPress={() => setSession(null)} />
      </ScrollView>
    );
  }

  // ------------------------------------------------------------ ana ekran
  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={[s.content, pad]}>
      <Muted>Yanlışlarını gör, nedenini işaretle, asıl eksiği bul.</Muted>
      <View style={s.row}>
        <StatTile index={0} value={counts.total} label="yanlış" icon="close-circle" fg={t.c.danger} bg={t.c.dangerSoft} />
        <StatTile index={1} value={counts.open + counts.notYet} label="açık" icon="alert-circle" fg={t.c.warning} bg={t.c.warningSoft} />
        <StatTile index={2} value={counts.understood} label="anladım" icon="checkmark-circle" fg={t.c.success} bg={t.c.successSoft} />
      </View>

      {loads.length ? (
        <Card index={3}>
          <Text style={s.cardTitle}>Derslere göre</Text>
          {loads.slice(0, 8).map((l) => (
            <PressableScale key={l.subject} onPress={() => setSubject(subject === l.subject ? null : l.subject)} style={{ gap: 4 }} accessibilityRole="button">
              <View style={s.between}>
                <Text style={[s.loadName, subject === l.subject && { color: t.c.primary }]}>{l.subject}</Text>
                <Text style={s.small}>
                  {l.open} açık / {l.total}
                </Text>
              </View>
              <ProgressBar pct={l.load * 100} height={6} color={subject === l.subject ? t.c.primary : t.c.danger} />
            </PressableScale>
          ))}
          {subject ? <Muted>Yalnız {subject} gösteriliyor. Kaldırmak için tekrar dokun.</Muted> : null}
        </Card>
      ) : null}

      {roots.length ? (
        <>
          <SectionTitle>Kök eksiklerin</SectionTitle>
          {roots.slice(0, 5).map((r, i) => (
            <Card key={r.root} index={i + 4}>
              <Text style={s.cardTitle}>{r.text || r.root}</Text>
              <Muted>{r.count} yanlışın buna bağlı</Muted>
              <Button variant="ghost" label="5 telafi sorusu" icon="medkit-outline" onPress={() => startRemedy(r.root, r.categoryId, r.text || r.root)} />
            </Card>
          ))}
        </>
      ) : null}

      {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}

      <SectionTitle>Yanlışların</SectionTitle>
      <Segmented
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setLimit(PAGE);
        }}
        options={[
          { value: 'all', label: 'Tümü' },
          { value: 'open', label: 'Yeni' },
          { value: 'notYet', label: 'Henüz' },
          { value: 'understood', label: 'Anladım' },
        ]}
      />
      {cards === null ? <ActivityIndicator color={t.c.primary} /> : null}
      {cards !== null && shown.length === 0 ? (
        <Muted>{cards.length ? 'Bu filtrede yanlış yok.' : 'Henüz yanlışın yok. Test çözdükçe yanlışların burada toplanır.'}</Muted>
      ) : null}

      {visible.map((c, i) => {
        const q = qs.get(c.questionId);
        const expanded = open === c.questionId;
        const chosenText = q ? (c.chosen ? (q.options.find((o) => o.id === c.chosen)?.text ?? '—') : 'Boş bıraktın') : '';
        const right = q?.options.find((o) => o.id === q.correctOptionId)?.text ?? '';
        const statusColor = c.status === 'understood' ? t.c.success : c.status === 'notYet' ? t.c.warning : t.c.danger;
        return (
          <Card key={c.questionId} index={Math.min(i, 8)} style={{ borderLeftWidth: 4, borderLeftColor: statusColor }}>
            <PressableScale accessibilityRole="button" onPress={() => setOpen(expanded ? null : c.questionId)} style={{ gap: 4 }}>
              <View style={s.between}>
                <Text style={s.small}>
                  {(c.subject || 'Diğer').split(' - ')[0]} · {c.source ? SOURCE_LABELS[c.source] : 'Test'} · {c.wrongCount} kez
                </Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={t.c.textMuted} />
              </View>
              <Text style={s.cardTitle} numberOfLines={expanded ? undefined : 2}>
                {q?.prompt ?? label(c)}
              </Text>
            </PressableScale>
            {expanded && q ? (
              <Animated.View entering={FadeIn} style={{ gap: space.sm }}>
                <Text style={{ color: t.c.danger, fontWeight: '700' }}>Senin cevabın: {chosenText}</Text>
                <Text style={{ color: t.c.success, fontWeight: '700' }}>Doğru cevap: {right}</Text>
                {q.explanation ? <Muted>{q.explanation}</Muted> : null}
                <Text style={s.small}>{label(c)}</Text>
                <Text style={s.loadName}>Neden yanlış yaptın?</Text>
                <View style={s.wrap}>
                  {REASONS.map((r) => {
                    const on = c.reason === r;
                    return (
                      <PressableScale
                        key={r}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => mark(c, { reason: r })}
                        style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                        <Text style={[s.chipText, on && { color: '#fff' }]}>
                          {REASON_LABELS[r].icon} {REASON_LABELS[r].label}
                        </Text>
                      </PressableScale>
                    );
                  })}
                </View>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Button variant="ghost" label="Henüz değil" onPress={() => mark(c, { status: 'notYet' })} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button label="Anladım" icon="checkmark" onPress={() => mark(c, { status: 'understood' })} />
                  </View>
                </View>
                {c.root ? <Muted>Kök eksik: {c.rootText ?? c.root}</Muted> : null}
                {prerequisiteSteps(c, categories).length ? (
                  <Button variant="ghost" icon="git-network-outline" label="Asıl eksiği bul (ters iz sürme)" onPress={() => startTrace(c)} />
                ) : null}
                <Button
                  variant="ghost"
                  icon="medkit-outline"
                  label="5 telafi sorusu"
                  onPress={() => startRemedy(c.outcomeCode ?? c.categoryId, c.categoryId, label(c))}
                />
              </Animated.View>
            ) : null}
          </Card>
        );
      })}
      {shown.length > limit ? <Button variant="ghost" label="Daha fazla göster" onPress={() => setLimit((n) => n + PAGE)} /> : null}
    </ScrollView>
  );
}

function StepDots({ steps, results, now }: { steps: TraceStep[]; results: StepResult[]; now: number }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.row}>
      {steps.map((st, i) => {
        const r = results[i];
        const state = r ? (r.total === 0 ? 'skip' : r.correct === r.total ? 'pass' : 'fail') : i === now ? 'now' : 'todo';
        const color = state === 'pass' ? t.c.success : state === 'fail' ? t.c.danger : state === 'now' ? t.c.primary : t.c.textFaint;
        const icon = state === 'pass' ? 'checkmark-circle' : state === 'fail' ? 'close-circle' : state === 'now' ? 'radio-button-on' : 'ellipse-outline';
        return (
          <View key={i} style={s.step}>
            <Ionicons name={icon} size={22} color={color} />
            <Text style={[s.small, { textAlign: 'center' }]} numberOfLines={2}>
              {KIND_LABELS[st.kind]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  title: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  cardTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text, lineHeight: 21 },
  small: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  row: { flexDirection: 'row', gap: space.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  loadName: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1.5, borderColor: t.c.border, backgroundColor: t.c.surface },
  chipText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  step: { flex: 1, alignItems: 'center', gap: 4, backgroundColor: t.c.surface, borderRadius: radius.md, padding: space.sm },
}));
