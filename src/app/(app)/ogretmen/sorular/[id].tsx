import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { approvedForCategory, questionById, saveQuestion, submitToPool } from '@/lib/question-bank';
import { allCategories } from '@/lib/read-cache';
import {
  categoriesForGrade,
  findDuplicate,
  passesPool,
  poolCriteria,
  subjectsOf,
  validateQuestion,
} from '@/shared/core/question-criteria';
import { OPTION_LETTERS, type TeacherQuestion, type TeacherQuestionDraft } from '@/shared/models/teacher-question';
import { levelForGrade, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

const LAST_KEY = 'odivon.soruBankasiSon';
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DIFFICULTIES: { value: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { value: 1, label: 'Çok kolay' },
  { value: 2, label: 'Kolay' },
  { value: 3, label: 'Orta' },
  { value: 4, label: 'Zor' },
  { value: 5, label: 'Çok zor' },
];

/** /ogretmen/sorular/yeni ve /ogretmen/sorular/:id: müfredata bağlı soru yazma, havuz kriterleri. */
export default function QuestionEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === 'yeni';
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);

  const [cats, setCats] = useState<TestCategory[]>([]);
  const [existing, setExisting] = useState<TeacherQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [grade, setGrade] = useState(user?.grade && user.grade >= 1 ? user.grade : 3);
  const [subject, setSubject] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [outcomeCode, setOutcomeCode] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [sendToPool, setSendToPool] = useState(true);
  const [poolInTopic, setPoolInTopic] = useState<{ id: string; prompt: string }[]>([]);

  useEffect(() => {
    allCategories()
      .then(setCats)
      .catch(() => setCats([]));
    (async () => {
      if (!isNew) {
        const q = await questionById(String(id)).catch(() => null);
        if (q) {
          setExisting(q);
          setGrade(q.grade);
          setSubject(q.subject);
          setCategoryId(q.categoryId);
          setOutcomeCode(q.outcomeCode);
          setPrompt(q.prompt);
          setOptions([...q.options]);
          setCorrectIndex(q.correctIndex);
          setExplanation(q.explanation);
          setDifficulty(q.difficulty);
          setSendToPool(false);
        }
      } else {
        const raw = await AsyncStorage.getItem(LAST_KEY).catch(() => null);
        const last = raw ? (JSON.parse(raw) as { grade: number; subject: string; categoryId: string }) : null;
        if (last) {
          setGrade(last.grade);
          setSubject(last.subject);
          setCategoryId(last.categoryId);
        }
      }
      setLoading(false);
    })();
  }, [id, isNew]);

  useEffect(() => {
    if (!categoryId) return setPoolInTopic([]);
    let live = true;
    const own = existing ? `t_${existing.id}` : '';
    approvedForCategory(categoryId)
      .then((l) => live && setPoolInTopic(l.filter((q) => q.id !== own)))
      .catch(() => live && setPoolInTopic([]));
    return () => {
      live = false;
    };
  }, [categoryId, existing]);

  const gradeCats = useMemo(() => categoriesForGrade(cats, grade), [cats, grade]);
  const subjects = useMemo(() => subjectsOf(gradeCats), [gradeCats]);
  const topics = gradeCats.filter((c) => c.subject === subject);
  const category = cats.find((c) => c.id === categoryId) ?? null;
  const outcomes = category?.outcomes ?? [];
  const outcome = outcomes.find((o) => o.code === outcomeCode) ?? null;
  const draft: TeacherQuestionDraft = {
    grade,
    level: category?.level ?? levelForGrade(grade),
    subject,
    categoryId,
    topic: category?.topic ?? '',
    outcomeCode: outcome?.code ?? null,
    outcomeText: outcome?.text ?? null,
    prompt,
    options,
    correctIndex,
    explanation,
    difficulty,
  };
  const duplicate = prompt.trim().length >= 10 ? findDuplicate(prompt, poolInTopic) : null;
  const criteria = poolCriteria(draft, category, duplicate);
  const poolReady = passesPool(criteria);
  const alreadyPooled = !!existing?.poolSubmittedAt;

  async function save(andNew: boolean) {
    if (!user) return;
    setNotice(null);
    const errs = validateQuestion(draft);
    const wantsPool = sendToPool && !alreadyPooled;
    if (wantsPool && !poolReady)
      errs.push('Ortak havuza önermek için aşağıdaki kriterlerin hepsi tamam olmalı ya da "havuza öner"i kapatın.');
    setErrors(errs);
    if (errs.length) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    setSaving(true);
    try {
      const saved = await saveQuestion(user, draft, existing?.id);
      void AsyncStorage.setItem(LAST_KEY, JSON.stringify({ grade, subject, categoryId }));
      let pooled = false;
      if (wantsPool) {
        try {
          await submitToPool(saved);
          pooled = true;
        } catch (err) {
          setErrors([`Soru bankanıza kaydedildi ama havuza gönderilemedi: ${(err as Error)?.message ?? err}`]);
          return;
        }
      }
      if (andNew) {
        setExisting(null);
        setPrompt('');
        setOptions(['', '', '', '']);
        setCorrectIndex(0);
        setExplanation('');
        setNotice(
          pooled
            ? '✓ Kaydedildi ve onay için havuza gönderildi. Aynı konuda yeni soru.'
            : '✓ Kaydedildi. Aynı konuda yeni soru.'
        );
        scroll.current?.scrollTo({ y: 0, animated: true });
      } else router.back();
    } catch (err) {
      setErrors([`Kaydedilemedi: ${(err as Error)?.message ?? err}`]);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: isNew ? 'Yeni soru' : 'Soruyu düzenle' }} />
      {notice ? <Text style={[s.notice, { color: t.c.success }]}>{notice}</Text> : null}
      {errors.length ? (
        <View style={[s.errBox, { backgroundColor: t.c.dangerSoft }]}>
          {errors.map((e) => (
            <Text key={e} style={[s.notice, { color: t.c.danger }]}>
              • {e}
            </Text>
          ))}
        </View>
      ) : null}

      <Card>
        <Text style={s.label}>Sınıf</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {GRADES.map((g) => (
            <Chip
              key={g}
              label={`${g}`}
              on={grade === g}
              onPress={() => {
                setGrade(g);
                setSubject('');
                setCategoryId('');
                setOutcomeCode(null);
              }}
            />
          ))}
        </ScrollView>
        <Text style={s.label}>Ders</Text>
        <View style={s.wrap}>
          {subjects.map((x) => (
            <Chip
              key={x}
              label={x}
              on={subject === x}
              onPress={() => {
                setSubject(x);
                setCategoryId('');
                setOutcomeCode(null);
              }}
            />
          ))}
          {!subjects.length ? <Muted>Bu sınıf için konu bulunamadı.</Muted> : null}
        </View>
        {subject ? (
          <>
            <Text style={s.label}>Konu (müfredat)</Text>
            <View style={s.wrap}>
              {topics.map((c) => (
                <Chip
                  key={c.id}
                  label={c.topic}
                  on={categoryId === c.id}
                  onPress={() => {
                    setCategoryId(c.id);
                    setOutcomeCode(null);
                  }}
                />
              ))}
            </View>
          </>
        ) : null}
        {outcomes.length ? (
          <>
            <Text style={s.label}>Kazanım</Text>
            {outcomes.map((o) => (
              <PressableScale
                key={o.code}
                accessibilityRole="radio"
                accessibilityState={{ selected: outcomeCode === o.code }}
                onPress={() => setOutcomeCode(o.code)}
                style={[
                  s.outcome,
                  outcomeCode === o.code && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft },
                ]}>
                <Text style={s.outcomeCode}>{o.code}</Text>
                <Text style={s.outcomeText}>{o.text}</Text>
              </PressableScale>
            ))}
          </>
        ) : null}
      </Card>

      <Card>
        <Text style={s.label}>Soru metni</Text>
        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          multiline
          placeholder="Soruyu yazın"
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { minHeight: 90, textAlignVertical: 'top' }]}
          accessibilityLabel="Soru metni"
        />
        {duplicate ? (
          <Text style={[s.notice, { color: t.c.warning }]}>
            ⚠️ Havuzda çok benzer bir soru var: “{duplicate.prompt}”
          </Text>
        ) : null}
        <Text style={s.label}>Şıklar (doğru olana dokunun)</Text>
        {options.map((o, i) => (
          <View key={i} style={s.optRow}>
            <PressableScale
              accessibilityRole="radio"
              accessibilityLabel={`${OPTION_LETTERS[i]} şıkkı doğru`}
              accessibilityState={{ selected: correctIndex === i }}
              onPress={() => setCorrectIndex(i)}
              style={[s.letter, correctIndex === i && { backgroundColor: t.c.success }]}>
              {correctIndex === i ? (
                <Ionicons name="checkmark" size={18} color="#fff" />
              ) : (
                <Text style={s.letterText}>{OPTION_LETTERS[i]}</Text>
              )}
            </PressableScale>
            <TextInput
              value={o}
              onChangeText={(v) => setOptions((l) => l.map((x, j) => (j === i ? v : x)))}
              placeholder={`${OPTION_LETTERS[i]} şıkkı`}
              placeholderTextColor={t.c.textFaint}
              style={[s.input, { flex: 1 }]}
              accessibilityLabel={`${OPTION_LETTERS[i]} şıkkı`}
            />
          </View>
        ))}
        <Text style={s.label}>Açıklama (çözüm)</Text>
        <TextInput
          value={explanation}
          onChangeText={setExplanation}
          multiline
          placeholder="Doğru cevabın neden doğru olduğunu kısaca açıklayın"
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
          accessibilityLabel="Açıklama"
        />
        <Text style={s.label}>Zorluk</Text>
        <View style={s.wrap}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d.value} label={d.label} on={difficulty === d.value} onPress={() => setDifficulty(d.value)} />
          ))}
        </View>
      </Card>

      <Card>
        {alreadyPooled ? (
          <Muted>Bu soru daha önce havuza önerildi. Değişiklikler yalnızca bankanızda kalır.</Muted>
        ) : (
          <PressableScale
            accessibilityRole="switch"
            accessibilityState={{ checked: sendToPool }}
            onPress={() => setSendToPool(!sendToPool)}
            style={s.toggle}>
            <Ionicons name={sendToPool ? 'checkbox' : 'square-outline'} size={22} color={t.c.primary} />
            <Text style={s.toggleText}>Kaydedince ortak havuza öner (admin onayından sonra öğrencilere çıkar)</Text>
          </PressableScale>
        )}
        <Text style={s.label}>Havuz kriterleri</Text>
        {criteria.map((c) => (
          <Text key={c.id} style={[s.crit, { color: c.ok ? t.c.success : t.c.textMuted }]}>
            {c.ok ? '✓' : '○'} {c.label}
          </Text>
        ))}
      </Card>

      <Button label="Kaydet" icon="save-outline" busy={saving} onPress={() => save(false)} />
      <Button variant="ghost" label="Kaydet ve aynı konuda yeni soru" icon="add" onPress={() => save(true)} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  notice: { fontWeight: '800', fontSize: font.small },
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
    minWidth: 0,
  },
  outcome: { borderWidth: 1.5, borderColor: t.c.border, borderRadius: radius.md, padding: space.sm, gap: 2 },
  outcomeCode: { fontWeight: '900', fontSize: 12, color: t.c.primary },
  outcomeText: { fontSize: font.small, color: t.c.text },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  letter: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '900', color: t.c.primary },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  toggleText: { flex: 1, fontWeight: '700', fontSize: font.small, color: t.c.text },
  crit: { fontWeight: '700', fontSize: font.small },
}));
