import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Toggle } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { teacherPool } from '@/lib/deneme';
import { setPaperDraft } from '@/lib/paper-draft';
import {
  approvedForCategory,
  bankItem,
  createExam,
  poolItem,
  watchMyQuestions,
  type ExamItem,
} from '@/lib/question-bank';
import { allCategories } from '@/lib/read-cache';
import { watchMyClasses } from '@/lib/teacher';
import { assemble, questionTotal, scaleSessions, templatesFor } from '@/shared/core/deneme';
import { categoriesForGrade, subjectsOf } from '@/shared/core/question-criteria';
import type { Classroom } from '@/shared/models/classroom';
import {
  EXAM_DURATIONS,
  EXAM_MAX_QUESTIONS,
  OPTION_LETTERS,
  type TeacherQuestion,
} from '@/shared/models/teacher-question';
import type { TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Source = 'bank' | 'pool' | 'auto';
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DUE: { days: number | null; label: string }[] = [
  { days: null, label: 'Süresiz' },
  { days: 1, label: 'Yarın' },
  { days: 3, label: '3 gün' },
  { days: 7, label: '1 hafta' },
  { days: 14, label: '2 hafta' },
];

/** /ogretmen/sinav/yeni?sinif=<classId>: soru bankası, ortak havuz ya da otomatik deneme ile sınav. */
export default function ExamBuilderScreen() {
  const { sinif } = useLocalSearchParams<{ sinif?: string }>();
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);

  const [classes, setClasses] = useState<Classroom[] | null>(null);
  const [bank, setBank] = useState<TeacherQuestion[]>([]);
  const [cats, setCats] = useState<TestCategory[]>([]);
  const [classIds, setClassIds] = useState<Set<string>>(new Set(sinif ? [String(sinif)] : []));
  const [title, setTitle] = useState('');
  const [dueDays, setDueDays] = useState<number | null>(null);
  const [timeLimit, setTimeLimit] = useState(40);
  const [showAnswers, setShowAnswers] = useState(true);
  const [shuffle, setShuffle] = useState(false);
  const [source, setSource] = useState<Source>('bank');
  const [grade, setGrade] = useState(3);
  const [subject, setSubject] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [poolItems, setPoolItems] = useState<ExamItem[] | null>(null);
  const [poolLoading, setPoolLoading] = useState(false);
  const [items, setItems] = useState<ExamItem[]>([]);
  const [autoBusy, setAutoBusy] = useState<string | null>(null);
  const [autoInfo, setAutoInfo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const defaults = useRef(false);

  useEffect(() => {
    if (!user?.uid) return;
    const a = watchMyClasses(user.uid, setClasses, () => setClasses([]));
    const b = watchMyQuestions(user.uid, setBank);
    allCategories()
      .then(setCats)
      .catch(() => setCats([]));
    return () => {
      a();
      b();
    };
  }, [user?.uid]);

  // Sınıflar gelince: tek sınıf varsa seç, seviyeyi sınıfa eşitle.
  useEffect(() => {
    if (!classes || defaults.current) return;
    defaults.current = true;
    const active = classes.filter((c) => !c.archived);
    let ids = classIds;
    if (ids.size === 0 && active.length === 1) {
      ids = new Set([active[0].id]);
      setClassIds(ids);
    }
    const first = classes.find((c) => ids.has(c.id)) ?? active[0];
    if (first?.grade) setGrade(first.grade);
  }, [classes, classIds]);

  const active = (classes ?? []).filter((c) => !c.archived);
  const gradeCats = useMemo(() => categoriesForGrade(cats, grade), [cats, grade]);
  const subjects = useMemo(() => subjectsOf(gradeCats), [gradeCats]);
  const topics = gradeCats.filter((c) => c.subject === subject);
  const bankSubjects = [...new Set(bank.filter((q) => q.grade === grade).map((q) => q.subject))];
  const bankFiltered = bank.filter(
    (q) =>
      q.grade === grade && (subject === null || q.subject === subject) && (!categoryId || q.categoryId === categoryId)
  );
  const selected = new Set(items.map((i) => i.ref));
  const mainSubject = (() => {
    const set = new Set(items.map((i) => i.question.subject));
    return set.size === 0 ? '' : set.size > 1 ? 'Karma' : [...set][0];
  })();
  const autoTemplates = useMemo(
    () =>
      templatesFor(grade).map((tp) => {
        const full = questionTotal(tp.sessions);
        const sessions = scaleSessions(tp.sessions, EXAM_MAX_QUESTIONS);
        const n = questionTotal(sessions);
        const min = sessions.reduce((m, x) => m + x.minutes, 0);
        const dist = sessions
          .flatMap((x) => x.sections.map((y) => `${y.name} ${y.parts.reduce((k, p) => k + p.count, 0)}`))
          .join(', ');
        const scaled = n < full ? ` (asıl sınav ${full} soru, oranı korunarak kısaltıldı)` : '';
        return { ...tp, sessions, summary: `${n} soru · ${min} dk · ${dist}${scaled}` };
      }),
    [grade]
  );

  function chooseGrade(g: number) {
    setGrade(g);
    setSubject(null);
    setCategoryId('');
    setPoolItems(null);
  }

  async function loadPool(id: string) {
    setCategoryId(id);
    if (source !== 'pool') return;
    const topic = cats.find((c) => c.id === id)?.topic ?? null;
    setPoolLoading(true);
    try {
      const list = await approvedForCategory(id);
      setPoolItems(list.map((q) => poolItem(q, topic)));
    } catch {
      setPoolItems([]);
    } finally {
      setPoolLoading(false);
    }
  }

  function add(item: ExamItem) {
    setItems((list) =>
      list.some((i) => i.ref === item.ref) || list.length >= EXAM_MAX_QUESTIONS ? list : [...list, item]
    );
  }

  function addAll() {
    const list = source === 'bank' ? bankFiltered.map(bankItem) : (poolItems ?? []);
    setItems((cur) => {
      const out = [...cur];
      for (const it of list) if (out.length < EXAM_MAX_QUESTIONS && !out.some((x) => x.ref === it.ref)) out.push(it);
      return out;
    });
  }

  function move(i: number, d: number) {
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const c = [...list];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  }

  async function runAuto(tp: (typeof autoTemplates)[number]) {
    setAutoBusy(tp.id);
    setAutoInfo(null);
    try {
      const { pool, questions } = await teacherPool(tp.sessions, tp.grade);
      const a = assemble(tp.sessions, pool);
      const list = a.sessions.flatMap((x) =>
        x.sections.flatMap((y) =>
          y.questionIds
            .map((id) => questions.get(id))
            .filter((q) => !!q)
            .map((q) => poolItem(q!, a.topicNames[q!.categoryId] ?? null))
        )
      );
      if (!list.length) {
        setAutoInfo('Bu sınıf için havuzda henüz yeterli onaylı soru yok.');
        return;
      }
      setItems(list.slice(0, EXAM_MAX_QUESTIONS));
      const minutes = tp.sessions.reduce((m, x) => m + x.minutes, 0);
      setTimeLimit(EXAM_DURATIONS.find((d) => d >= minutes) ?? EXAM_DURATIONS[EXAM_DURATIONS.length - 1]);
      if (!title.trim()) setTitle(tp.title);
      const short = a.expected - a.total;
      setAutoInfo(
        `${list.length} soru eklendi.` +
          (short > 0
            ? ` Havuzda yeterli soru olmadığı için ${short} soru eksik kaldı; bankanızdan ekleyebilirsiniz.`
            : '')
      );
    } catch {
      setAutoInfo('Sorular seçilemedi. Tekrar deneyin.');
    } finally {
      setAutoBusy(null);
    }
  }

  function autoFill(tp: (typeof autoTemplates)[number]) {
    if (autoBusy) return;
    if (!items.length) return void runAuto(tp);
    showDialog('Otomatik doldur', 'Listedeki sorular kaldırılıp yerine otomatik seçilenler gelsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Doldur', onPress: () => void runAuto(tp) },
    ]);
  }

  async function printPaper() {
    if (!items.length) return;
    await setPaperDraft({
      title: title.trim(),
      subject: mainSubject,
      grade,
      items: items.map((i) => ({
        prompt: i.question.prompt,
        options: i.question.options,
        correct: i.correct,
        topic: i.question.topic,
      })),
    });
    router.push('/ogretmen/yazili');
  }

  async function save() {
    if (!user) return;
    const errs: string[] = [];
    if (classIds.size === 0) errs.push('Sınavı vereceğiniz en az bir sınıf seçin.');
    if (!title.trim()) errs.push('Sınava bir başlık verin.');
    if (!items.length) errs.push('Sınava en az bir soru ekleyin.');
    setErrors(errs);
    if (errs.length) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const ids = [...classIds];
    const dueAt =
      dueDays === null
        ? null
        : (() => {
            const d = new Date();
            d.setDate(d.getDate() + dueDays);
            d.setHours(23, 59, 0, 0);
            return d.getTime();
          })();
    setSaving(true);
    try {
      await createExam(user, ids, {
        title: title.trim(),
        subject: mainSubject,
        dueAt,
        timeLimitMin: timeLimit,
        showAnswers,
        shuffle,
        items,
      });
      showDialog('Sınav gönderildi', `${items.length} soruluk sınav ${ids.length} sınıfa verildi.`, undefined, {
        tone: 'success',
        icon: 'checkmark-circle',
      });
      if (ids.length === 1) router.replace({ pathname: '/sinif/[id]', params: { id: ids[0] } });
      else router.back();
    } catch (err) {
      setErrors([`Sınav kaydedilemedi: ${(err as Error)?.message ?? err}`]);
    } finally {
      setSaving(false);
    }
  }

  const candidates: { item: ExamItem; meta: string }[] =
    source === 'bank'
      ? bankFiltered.map((q) => ({ item: bankItem(q), meta: q.topic }))
      : (poolItems ?? []).map((i) => ({ item: i, meta: i.question.topic ?? '' }));

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      {errors.length ? (
        <View style={[s.errBox, { backgroundColor: t.c.dangerSoft }]}>
          {errors.map((e) => (
            <Text key={e} style={[s.bold, { color: t.c.danger }]}>
              • {e}
            </Text>
          ))}
        </View>
      ) : null}

      <Card>
        <Text style={s.label}>Sınıflar</Text>
        {classes === null ? (
          <ActivityIndicator color={t.c.primary} />
        ) : active.length === 0 ? (
          <Muted>Önce bir sınıf açın; sınav sınıflara verilir.</Muted>
        ) : (
          <View style={s.wrap}>
            {active.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                on={classIds.has(c.id)}
                onPress={() =>
                  setClassIds((cur) => {
                    const n = new Set(cur);
                    if (n.has(c.id)) n.delete(c.id);
                    else n.add(c.id);
                    return n;
                  })
                }
              />
            ))}
          </View>
        )}
        <Text style={s.label}>Başlık</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="ör. Kesirler ünite sınavı"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
          maxLength={120}
          accessibilityLabel="Sınav başlığı"
        />
        <Text style={s.label}>Son gün</Text>
        <View style={s.wrap}>
          {DUE.map((d) => (
            <Chip key={d.label} label={d.label} on={dueDays === d.days} onPress={() => setDueDays(d.days)} />
          ))}
        </View>
        <Text style={s.label}>Süre</Text>
        <View style={s.wrap}>
          {EXAM_DURATIONS.map((d) => (
            <Chip key={d} label={d ? `${d} dk` : 'Süresiz'} on={timeLimit === d} onPress={() => setTimeLimit(d)} />
          ))}
        </View>
        <Toggle label="Bitince doğru cevapları göster" value={showAnswers} onChange={setShowAnswers} />
        <Toggle label="Soruları her öğrenciye karışık sırayla ver" value={shuffle} onChange={setShuffle} />
      </Card>

      <Card>
        <View style={s.wrap}>
          <Chip label={`🗂️ Soru bankam (${bank.length})`} on={source === 'bank'} onPress={() => setSource('bank')} />
          <Chip
            label="🌐 Ortak havuz"
            on={source === 'pool'}
            onPress={() => {
              setSource('pool');
              setPoolItems(null);
              setCategoryId('');
            }}
          />
          <Chip label="⚡ Otomatik deneme" on={source === 'auto'} onPress={() => setSource('auto')} />
        </View>
        <Text style={s.label}>Sınıf seviyesi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {GRADES.map((g) => (
            <Chip key={g} label={`${g}`} on={grade === g} onPress={() => chooseGrade(g)} />
          ))}
        </ScrollView>

        {source === 'auto' ? (
          <>
            <Muted>
              Sınıfın deneme düzenine göre ortak havuzdan soruları seçer: dersler gerçek sınavdaki oranla, her ders
              konulara eşit dağıtılır. Sonra listeden soru çıkarıp ekleyebilirsiniz.
            </Muted>
            {autoTemplates.map((tp) => (
              <View key={tp.id} style={s.cand}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.candTitle}>
                    {tp.icon} {tp.title}
                  </Text>
                  <Text style={s.meta}>{tp.summary}</Text>
                </View>
                <SmallButton label={autoBusy === tp.id ? 'Seçiliyor…' : 'Doldur'} onPress={() => autoFill(tp)} />
              </View>
            ))}
            {!autoTemplates.length ? <Muted>Bu sınıf için deneme düzeni yok.</Muted> : null}
            {autoInfo ? <Text style={[s.bold, { color: t.c.primary }]}>{autoInfo}</Text> : null}
          </>
        ) : (
          <>
            <Text style={s.label}>Ders</Text>
            <View style={s.wrap}>
              <Chip
                label="Tümü"
                on={subject === null}
                onPress={() => {
                  setSubject(null);
                  setCategoryId('');
                  setPoolItems(null);
                }}
              />
              {(source === 'bank' ? bankSubjects : subjects).map((x) => (
                <Chip
                  key={x}
                  label={x}
                  on={subject === x}
                  onPress={() => {
                    setSubject(x);
                    setCategoryId('');
                    setPoolItems(null);
                  }}
                />
              ))}
            </View>
            {subject && topics.length ? (
              <>
                <Text style={s.label}>Konu</Text>
                <View style={s.wrap}>
                  {source === 'bank' ? <Chip label="Tümü" on={!categoryId} onPress={() => setCategoryId('')} /> : null}
                  {topics.map((c) => (
                    <Chip key={c.id} label={c.topic} on={categoryId === c.id} onPress={() => void loadPool(c.id)} />
                  ))}
                </View>
              </>
            ) : null}
            {source === 'pool' && !categoryId ? (
              <Muted>Havuzdaki onaylı soruları görmek için ders ve konu seçin.</Muted>
            ) : null}
            {poolLoading ? <ActivityIndicator color={t.c.primary} /> : null}
            {source === 'bank' && !bankFiltered.length ? (
              <Muted>
                {bank.length ? 'Bu seviyede bankanızda soru yok.' : 'Bankanızda henüz soru yok.'} “Yeni soru yaz” ile
                ekleyebilir ya da ortak havuzdan seçebilirsiniz.
              </Muted>
            ) : null}
            {source === 'pool' && poolItems && !poolItems.length && !poolLoading ? (
              <Muted>Bu konuda havuzda onaylı soru yok.</Muted>
            ) : null}
            {candidates.length ? (
              <SmallButton label={`Görünenlerin hepsini ekle (${candidates.length})`} onPress={addAll} />
            ) : null}
            {candidates.map(({ item, meta }) => {
              const on = selected.has(item.ref);
              return (
                <PressableScale
                  key={item.ref}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  disabled={on}
                  onPress={() => add(item)}
                  style={[s.cand, on && { opacity: 0.55 }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.candTitle} numberOfLines={3}>
                      {item.question.prompt}
                    </Text>
                    {meta ? <Text style={s.meta}>{meta}</Text> : null}
                  </View>
                  <Ionicons
                    name={on ? 'checkmark-circle' : 'add-circle'}
                    size={26}
                    color={on ? t.c.success : t.c.primary}
                  />
                </PressableScale>
              );
            })}
            {source === 'bank' ? (
              <SmallButton label="+ Yeni soru yaz" onPress={() => router.push('/ogretmen/sorular/yeni')} />
            ) : null}
          </>
        )}
      </Card>

      <Card>
        <View style={s.rowBetween}>
          <Text style={s.h3}>Sınavdaki sorular</Text>
          <Text style={[s.bold, { color: t.c.primary }]}>
            {items.length}/{EXAM_MAX_QUESTIONS}
          </Text>
        </View>
        {!items.length ? <Muted>Yukarıdan soru ekleyin.</Muted> : null}
        {items.map((it, i) => (
          <View key={it.ref} style={s.item}>
            <Text style={s.num}>{i + 1}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.itemText} numberOfLines={3}>
                {it.question.prompt}
              </Text>
              <Text style={s.meta}>
                Doğru: {OPTION_LETTERS[it.correct]} · {it.ref.startsWith('b:') ? 'Bankam' : 'Havuz'}
              </Text>
            </View>
            <View style={s.itemActions}>
              <IconBtn icon="chevron-up" label="Yukarı" onPress={() => move(i, -1)} />
              <IconBtn icon="chevron-down" label="Aşağı" onPress={() => move(i, 1)} />
              <IconBtn icon="close" label="Çıkar" danger onPress={() => setItems((l) => l.filter((_, j) => j !== i))} />
            </View>
          </View>
        ))}
      </Card>

      <Button label="Sınıflara gönder" icon="send" busy={saving} onPress={save} />
      <Button
        variant="ghost"
        label="Kağıt olarak yazdır (A/B grubu)"
        icon="print-outline"
        disabled={!items.length}
        onPress={printPaper}
      />
    </ScrollView>
  );
}

function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={[s.small, { borderColor: t.c.primary }]}>
      <Text style={[s.smallText, { color: t.c.primary }]}>{label}</Text>
    </PressableScale>
  );
}

function IconBtn({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.iconBtn}>
      <Ionicons name={icon} size={18} color={danger ? t.c.danger : t.c.textMuted} />
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bold: { fontWeight: '800', fontSize: font.small },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  errBox: { borderRadius: radius.md, padding: space.md, gap: 4 },
  input: {
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  cand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  candTitle: { fontWeight: '700', fontSize: font.small, color: t.c.text, lineHeight: 19 },
  meta: { fontWeight: '600', fontSize: 12, color: t.c.textMuted },
  small: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smallText: { fontWeight: '800', fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '900',
    color: t.c.primary,
    backgroundColor: t.c.primarySoft,
    overflow: 'hidden',
  },
  itemText: { fontWeight: '700', fontSize: font.small, color: t.c.text },
  itemActions: { flexDirection: 'row', gap: 2 },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
}));
