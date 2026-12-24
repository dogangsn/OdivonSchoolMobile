import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { watchMembers } from '@/lib/class-admin';
import { gradeWritten, sendBackWritten, watchAssignment, watchWrittenAnswers } from '@/lib/class-records';
import { WRITTEN_FEEDBACK_MAX, clampMarks, totalPoints } from '@/shared/core/written';
import type { Assignment, ClassMember, WrittenAnswer } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, Segmented } from '@/ui';

const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const ORDER = { submitted: 0, returned: 1, graded: 2 } as const;

/** /sinif/:id/yazili/:aid (web WrittenReview): yazılı cevapları okuyup puanlama, düzeltmeye gönderme. */
export default function WrittenReview() {
  const { id, aid } = useLocalSearchParams<{ id: string; aid: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [asg, setAsg] = useState<Assignment | null | undefined>(undefined);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [answers, setAnswers] = useState<WrittenAnswer[]>([]);
  const [filter, setFilter] = useState<'bekleyen' | 'hepsi'>('bekleyen');
  const [openUid, setOpenUid] = useState<string | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => watchAssignment(id, aid, setAsg), [id, aid]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchWrittenAnswers(id, aid, setAnswers), [id, aid]);

  const prompts = asg?.writtenPrompts ?? [];
  const total = totalPoints(prompts);
  const waiting = answers.filter((a) => a.status === 'submitted').length;
  const sorted = [...answers]
    .filter((a) => filter === 'hepsi' || a.status === 'submitted')
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.displayName.localeCompare(b.displayName, 'tr'));
  const done = new Set(answers.map((a) => a.uid));
  const notStarted = members.filter((m) => !done.has(m.uid));
  const draftSum = clampMarks(prompts, scores).reduce((a, b) => a + b, 0);

  const open = (a: WrittenAnswer) => {
    if (openUid === a.uid) return setOpenUid(null);
    setOpenUid(a.uid);
    setScores(prompts.map((_, i) => a.scores?.[i] ?? 0));
    setFeedback(a.feedback ?? '');
    setError(null);
  };
  const openNext = (doneUid: string) => {
    const next = answers.find((x) => x.status === 'submitted' && x.uid !== doneUid);
    if (next) {
      setOpenUid(null);
      open(next);
    } else setOpenUid(null);
  };
  const setScore = (i: number, v: number) => setScores((l) => l.map((x, j) => (j === i ? v : x)));

  const grade = async (a: WrittenAnswer) => {
    if (!asg || busy) return;
    setBusy(true);
    setError(null);
    try {
      await gradeWritten(id, asg, a, scores, feedback);
      openNext(a.uid);
    } catch (err) {
      setError(`Puan kaydedilemedi: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  };
  const sendBack = async (a: WrittenAnswer) => {
    if (!feedback.trim()) return setError('Geri göndermeden önce öğrenciye ne düzeltmesi gerektiğini yazın.');
    setBusy(true);
    try {
      await sendBackWritten(id, aid, a.uid, feedback);
      openNext(a.uid);
    } catch (err) {
      setError(`Gönderilemedi: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  };

  const pill = (a: WrittenAnswer) =>
    a.status === 'submitted'
      ? { text: 'Bekliyor', fg: t.c.warning, bg: t.c.warningSoft }
      : a.status === 'returned'
        ? { text: 'Düzeltmede', fg: t.c.danger, bg: t.c.dangerSoft }
        : { text: `${(a.scores ?? []).reduce((x, y) => x + y, 0)} / ${total}`, fg: t.c.success, bg: t.c.successSoft };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: asg?.title || 'Yazılı cevaplar' }} />
      {asg === null ? (
        <Muted>Bu ödev bulunamadı.</Muted>
      ) : (
        <>
          <Muted>
            {prompts.length} soru · {total} puan · {answers.length}/{members.length} öğrenci gönderdi · {waiting}{' '}
            puanlanmayı bekliyor
          </Muted>
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'bekleyen', label: `Bekleyenler (${waiting})` },
              { value: 'hepsi', label: `Hepsi (${answers.length})` },
            ]}
          />
          {sorted.length ? (
            sorted.map((a) => {
              const p = pill(a);
              const isOpen = openUid === a.uid;
              return (
                <Card key={a.uid}>
                  <Pressable onPress={() => open(a)} style={s.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.name}>{a.displayName}</Text>
                      <Text style={s.small}>{when(a.updatedAt)}</Text>
                    </View>
                    <Text style={[s.pill, { color: p.fg, backgroundColor: p.bg }]}>{p.text}</Text>
                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={t.c.textMuted} />
                  </Pressable>
                  {isOpen ? (
                    <View style={{ gap: space.md }}>
                      {prompts.map((q, i) => (
                        <View key={i} style={{ gap: 6 }}>
                          <Text style={s.q}>
                            {i + 1}. {q.prompt} <Text style={s.small}>({q.points} puan)</Text>
                          </Text>
                          <View style={s.quote}>
                            <Text style={s.answer} selectable>
                              {a.answers[i] || '— boş bırakılmış —'}
                            </Text>
                          </View>
                          <View style={s.row}>
                            <TextInput
                              value={String(scores[i] ?? 0)}
                              onChangeText={(v) => setScore(i, Number(v.replace(/\D/g, '')) || 0)}
                              keyboardType="number-pad"
                              maxLength={3}
                              accessibilityLabel={`${i + 1}. soru puanı`}
                              style={[s.input, { width: 64, textAlign: 'center' }]}
                            />
                            <Text style={s.small}>/ {q.points}</Text>
                            <Button label="Tam" variant="ghost" onPress={() => setScore(i, q.points)} />
                            <Button label="0" variant="ghost" onPress={() => setScore(i, 0)} />
                          </View>
                        </View>
                      ))}
                      <Text style={s.small}>Öğrenciye not</Text>
                      <TextInput
                        value={feedback}
                        onChangeText={setFeedback}
                        maxLength={WRITTEN_FEEDBACK_MAX}
                        multiline
                        placeholder="Örn. Çok güzel anlatmışsın; ikinci soruda örnek vermeyi unutma."
                        placeholderTextColor={t.c.textFaint}
                        style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
                      />
                      {error ? <Text style={s.err}>{error}</Text> : null}
                      <Text style={s.name}>
                        Toplam: {draftSum} / {total}
                      </Text>
                      <View style={s.wrap}>
                        <Button
                          label="Düzeltmeye gönder"
                          icon="arrow-undo"
                          variant="ghost"
                          busy={busy}
                          onPress={() => sendBack(a)}
                        />
                        <Button label="Puanı kaydet" icon="checkmark" busy={busy} onPress={() => grade(a)} />
                      </View>
                    </View>
                  ) : null}
                </Card>
              );
            })
          ) : (
            <Muted>{filter === 'bekleyen' ? 'Puanlanmayı bekleyen cevap yok. 🎉' : 'Henüz cevap gelmedi.'}</Muted>
          )}
          {notStarted.length ? (
            <Muted>Henüz göndermeyenler: {notStarted.map((m) => m.displayName).join(', ')}</Muted>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  name: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  err: { fontSize: font.small, color: t.c.danger, fontWeight: '700' },
  q: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  quote: {
    borderLeftWidth: 3,
    borderColor: t.c.primary,
    backgroundColor: t.c.track,
    padding: space.md,
    borderRadius: radius.sm,
  },
  answer: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
  pill: {
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
