import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { contentById, saveContent } from '@/lib/teacher-content';
import { validatePairs, validateQuizItems } from '@/shared/games/teacher-games';
import { MatchPair, QuizItem, SUBJECTS, TeacherContentType } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const MAX_QUESTIONS = 30;
const MAX_PAIRS = 12;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 5;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const emptyItem = (): QuizItem => ({ prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' });

/** /ogretmen/icerik/yeni?tur=quiz|match ve /ogretmen/icerik/:id */
export default function ContentEditorScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const { profile } = useAuth();
  const params = useLocalSearchParams<{ id: string; tur?: string }>();
  const editId = params.id && params.id !== 'yeni' ? params.id : null;

  const [type, setType] = useState<TeacherContentType>(params.tur === 'match' ? 'match' : 'quiz');
  const [loading, setLoading] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Matematik');
  const [grade, setGrade] = useState(3);
  const [items, setItems] = useState<QuizItem[]>([emptyItem()]);
  const [pairs, setPairs] = useState<MatchPair[]>([
    { a: '', b: '' },
    { a: '', b: '' },
    { a: '', b: '' },
  ]);

  useEffect(() => {
    if (!editId) return;
    contentById(editId)
      .then((c) => {
        if (!c) {
          setErrors(['İçerik bulunamadı.']);
          return;
        }
        setType(c.type);
        setTitle(c.title);
        setSubject(c.subject);
        setGrade(c.grade);
        if (c.quizItems?.length) setItems(c.quizItems.map((q) => ({ ...q, options: [...q.options] })));
        if (c.pairs?.length) setPairs(c.pairs.map((p) => ({ ...p })));
      })
      .catch(() => setErrors(['İçerik yüklenemedi.']))
      .finally(() => setLoading(false));
  }, [editId]);

  const setItem = (i: number, patch: Partial<QuizItem>) =>
    setItems((list) => list.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const setOption = (i: number, j: number, v: string) =>
    setItems((list) =>
      list.map((q, k) => (k === i ? { ...q, options: q.options.map((o, m) => (m === j ? v : o)) } : q))
    );
  const removeOption = (i: number, j: number) =>
    setItems((list) =>
      list.map((q, k) => {
        if (k !== i || q.options.length <= MIN_OPTIONS) return q;
        const options = q.options.filter((_, m) => m !== j);
        const correctIndex =
          q.correctIndex >= options.length ? 0 : q.correctIndex > j ? q.correctIndex - 1 : q.correctIndex;
        return { ...q, options, correctIndex };
      })
    );
  const setPair = (i: number, patch: Partial<MatchPair>) =>
    setPairs((list) => list.map((p, k) => (k === i ? { ...p, ...patch } : p)));

  const cleanedItems = (): QuizItem[] =>
    items.map((q) => ({
      prompt: q.prompt.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim(),
    }));
  const cleanedPairs = (): MatchPair[] => pairs.map((p) => ({ a: p.a.trim(), b: p.b.trim() }));

  const save = async () => {
    const errs: string[] = [];
    if (!title.trim()) errs.push('İçeriğe bir başlık verin.');
    errs.push(...(type === 'quiz' ? validateQuizItems(cleanedItems()) : validatePairs(cleanedPairs())));
    setErrors(errs);
    if (errs.length) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!profile) return;
    setSaving(true);
    try {
      await saveContent(
        profile.uid,
        {
          type,
          title: title.trim(),
          subject,
          grade,
          quizItems: type === 'quiz' ? cleanedItems() : undefined,
          pairs: type === 'match' ? cleanedPairs() : undefined,
        },
        editId ?? undefined
      );
      router.back();
    } catch (e) {
      setErrors([`Kaydedilemedi: ${e instanceof Error ? e.message : String(e)}`]);
      scroll.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setSaving(false);
    }
  };

  const input = (
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    max: number,
    multiline = false,
    extra?: object
  ) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={t.c.textFaint}
      maxLength={max}
      multiline={multiline}
      style={[s.input, multiline && { minHeight: 64, textAlignVertical: 'top' }, extra]}
    />
  );

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{ title: `${editId ? 'Düzenle' : 'Yeni'} ${type === 'quiz' ? 'test' : 'eşleştirme seti'}` }}
      />
      <Muted>
        {type === 'quiz'
          ? 'Çoktan seçmeli sorular yazın. Öğrenciler bunu süreli, puanlı bir yarışma olarak oynar; yanlışta açıklamanızı görür.'
          : 'Birbirine uyan ikilileri yazın (ör. kelime – anlamı). Öğrenciler hafıza kartı oyunu olarak oynar.'}
      </Muted>

      {errors.length ? (
        <Card style={{ backgroundColor: t.c.dangerSoft, gap: 4 }}>
          {errors.map((e, i) => (
            <Text key={i} style={{ color: t.c.danger, fontWeight: '700' }}>
              • {e}
            </Text>
          ))}
        </Card>
      ) : null}

      {loading ? (
        <ActivityIndicator color={t.c.primary} />
      ) : (
        <>
          <Card style={{ gap: space.md }}>
            <Text style={s.label}>Başlık</Text>
            {input(title, setTitle, type === 'quiz' ? 'ör. Kesirler tekrar testi' : 'ör. Zıt anlamlı kelimeler', 120)}
            <Text style={s.label}>Ders</Text>
            <Chips>
              {SUBJECTS.map((x) => (
                <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} />
              ))}
            </Chips>
            <Text style={s.label}>Sınıf</Text>
            <Chips>
              {GRADES.map((g) => (
                <Chip key={g} label={String(g)} on={grade === g} onPress={() => setGrade(g)} />
              ))}
            </Chips>
          </Card>

          {type === 'quiz' ? (
            <>
              {items.map((item, i) => (
                <Card key={i} style={{ gap: space.sm }}>
                  <View style={s.qHead}>
                    <Text style={s.qNum}>{i + 1}</Text>
                    <Text style={[s.label, { flex: 1 }]}>Soru {i + 1}</Text>
                    {items.length > 1 ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setItems((l) => l.filter((_, k) => k !== i))}
                        hitSlop={8}>
                        <Text style={{ color: t.c.danger, fontWeight: '800' }}>Sil</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {input(item.prompt, (v) => setItem(i, { prompt: v }), 'Soru metni', 500, true)}
                  {item.options.map((o, j) => {
                    const ok = item.correctIndex === j;
                    return (
                      <View key={j} style={s.optRow}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Doğru cevap ${LETTERS[j]} olsun`}
                          accessibilityState={{ selected: ok }}
                          onPress={() => setItem(i, { correctIndex: j })}
                          style={[s.mark, ok && { backgroundColor: t.c.success, borderColor: t.c.success }]}>
                          <Text style={[s.markText, ok && { color: '#fff' }]}>{ok ? '✓' : LETTERS[j]}</Text>
                        </Pressable>
                        {input(o, (v) => setOption(i, j, v), `${LETTERS[j]} şıkkı`, 200, false, {
                          flex: 1,
                          minWidth: 0,
                          borderColor: ok ? t.c.success : t.c.border,
                        })}
                        {item.options.length > MIN_OPTIONS ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Şıkkı sil"
                            onPress={() => removeOption(i, j)}
                            hitSlop={8}>
                            <Ionicons name="close-circle" size={22} color={t.c.textMuted} />
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                  <View style={s.between}>
                    <Text style={s.hint}>Doğru şıkkı işaretlemek için harfe dokunun.</Text>
                    {item.options.length < MAX_OPTIONS ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setItem(i, { options: [...item.options, ''] })}
                        hitSlop={8}>
                        <Text style={s.link}>+ Şık ekle</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {input(
                    item.explanation,
                    (v) => setItem(i, { explanation: v }),
                    'Açıklama (isteğe bağlı): öğrenci yanlış yapınca ne görsün?',
                    600,
                    true
                  )}
                </Card>
              ))}
              {items.length < MAX_QUESTIONS ? (
                <Button
                  label="Soru ekle"
                  icon="add"
                  variant="ghost"
                  onPress={() => setItems((l) => [...l, emptyItem()])}
                />
              ) : null}
            </>
          ) : (
            <Card style={{ gap: space.sm }}>
              <View style={s.optRow}>
                <Text style={[s.label, { flex: 1 }]}>Kart 1</Text>
                <Text style={[s.label, { flex: 1 }]}>Eşi (kart 2)</Text>
              </View>
              {pairs.map((p, i) => (
                <View key={i} style={s.optRow}>
                  {input(p.a, (v) => setPair(i, { a: v }), 'ör. büyük', 40, false, { flex: 1, minWidth: 0 })}
                  <Text style={{ color: t.c.textMuted }}>↔</Text>
                  {input(p.b, (v) => setPair(i, { b: v }), 'ör. küçük', 40, false, { flex: 1, minWidth: 0 })}
                  {pairs.length > 3 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Eşleşmeyi sil"
                      onPress={() => setPairs((l) => l.filter((_, k) => k !== i))}
                      hitSlop={8}>
                      <Ionicons name="close-circle" size={22} color={t.c.textMuted} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
              <Text style={s.hint}>
                Oyunda her seferinde en fazla 6 eşleşme rastgele seçilir. Kısa yazılar kartlarda daha iyi görünür.
              </Text>
              {pairs.length < MAX_PAIRS ? (
                <Button
                  label="Eşleşme ekle"
                  icon="add"
                  variant="ghost"
                  onPress={() => setPairs((l) => [...l, { a: '', b: '' }])}
                />
              ) : null}
            </Card>
          )}
          <Button
            label={saving ? 'Kaydediliyor…' : 'Kaydet'}
            icon="save-outline"
            busy={saving}
            onPress={() => void save()}
          />
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  hint: { flex: 1, fontSize: font.tiny, color: t.c.textMuted },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small },
  between: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  qHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  qNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    overflow: 'hidden',
    backgroundColor: t.c.primarySoft,
    color: t.c.primary,
    fontWeight: '900',
  },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { fontWeight: '900', color: t.c.text },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
}));
