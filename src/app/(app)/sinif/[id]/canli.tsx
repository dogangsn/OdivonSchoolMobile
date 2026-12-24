import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { createLive, watchActiveSessions } from '@/lib/live';
import { categoriesByLevel, questionsForCategory } from '@/lib/study';
import { watchClass } from '@/lib/teacher';
import { watchMyContent } from '@/lib/teacher-content';
import { poolToLive, quizItemToLive } from '@/shared/core/live-scoring';
import type { Classroom, TeacherContent } from '@/shared/models/classroom';
import type { LiveQuestion, LiveSession } from '@/shared/models/live';
import { levelForGrade, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

const DURATIONS = [10, 20, 30];
const COUNTS = [5, 10, 15];

/** /sinif/:id/canli (web sınıf detayı "Canlı yarışma" çekmecesi): soruları seç, yarışmayı aç. */
export default function LiveSetup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [content, setContent] = useState<TeacherContent[]>([]);
  const [cats, setCats] = useState<TestCategory[]>([]);
  const [active, setActive] = useState<LiveSession[]>([]);
  const [source, setSource] = useState<'content' | 'pool'>('pool');
  const [ref, setRef] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(20);
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchActiveSessions(id, setActive), [id]);
  useEffect(() => {
    if (!profile) return;
    return watchMyContent(
      profile.uid,
      (l) => setContent(l.filter((c) => c.type === 'quiz')),
      () => setContent([])
    );
  }, [profile]);
  useEffect(() => {
    if (!cls) return;
    categoriesByLevel(levelForGrade(cls.grade || 4))
      .then((l) => setCats(l.filter((c) => !cls.grade || !c.grades?.length || c.grades.includes(cls.grade))))
      .catch(() => setCats([]));
  }, [cls]);

  const picks =
    source === 'content'
      ? content.map((c) => ({ id: c.id, title: c.title, sub: `${c.subject} · ${c.quizItems?.length ?? 0} soru` }))
      : cats.map((c) => ({ id: c.id, title: c.topic, sub: c.subject }));

  const start = async () => {
    if (!ref || !cls) return setError('Yarışmanın sorularını seçin.');
    setBusy(true);
    setError(null);
    try {
      let questions: LiveQuestion[];
      let subject = '';
      let categoryId: string | null = null;
      if (source === 'content') {
        const c = content.find((x) => x.id === ref);
        questions = (c?.quizItems ?? []).slice(0, 20).map(quizItemToLive);
        subject = c?.subject ?? '';
      } else {
        const cat = cats.find((c) => c.id === ref);
        questions = (await questionsForCategory(ref, count)).map(poolToLive);
        subject = cat?.subject ?? '';
        categoryId = ref;
      }
      if (!questions.length) {
        setError('Bu konuda henüz onaylı soru yok. Başka bir konu ya da kendi testinizi seçin.');
        return;
      }
      const sid = await createLive(id, cls.teacherId, {
        title: title.trim() || 'Canlı yarışma',
        subject,
        categoryId,
        durationSec: duration,
        questions,
      });
      router.replace({ pathname: '/ogretmen/canli/[classId]/[sessionId]', params: { classId: id, sessionId: sid } });
    } catch (err) {
      setError(`Yarışma başlatılamadı: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Soruları telefonunuzdan tahtaya yansıtın ya da okuyun; öğrenciler kendi cihazlarından cevaplar. Hızlı ve doğru
        olan kazanır.
      </Muted>
      {active.map((a) => (
        <Card key={a.id} style={{ backgroundColor: t.c.primarySoft }}>
          <Text style={s.name}>⚡ Devam eden: {a.title}</Text>
          <Button
            label="Yarışmaya dön"
            onPress={() =>
              router.push({
                pathname: '/ogretmen/canli/[classId]/[sessionId]',
                params: { classId: id, sessionId: a.id },
              })
            }
          />
        </Card>
      ))}
      <Text style={s.label}>Sorular</Text>
      <View style={s.pair}>
        {(
          [
            ['content', '✍️ Kendi testim', 'İçeriklerimdeki testler'],
            ['pool', '🏆 Havuzdan konu', 'Onaylı MEB soruları'],
          ] as const
        ).map(([k, a, b]) => (
          <View key={k} style={{ flex: 1 }}>
            <PressableScale
              onPress={() => {
                setSource(k);
                setRef(null);
              }}
              style={[s.kind, source === k ? { borderColor: t.c.primary, backgroundColor: t.c.primarySoft } : null]}>
              <Text style={s.name}>{a}</Text>
              <Text style={s.small}>{b}</Text>
            </PressableScale>
          </View>
        ))}
      </View>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {picks.length ? (
          picks.map((p, i) => (
            <PressableScale
              key={p.id}
              onPress={() => {
                setRef(p.id);
                setTitle(p.title);
              }}
              style={[
                s.pick,
                i ? { borderTopWidth: 1, borderColor: t.c.border } : null,
                ref === p.id ? { backgroundColor: t.c.primarySoft } : null,
              ]}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{p.title}</Text>
                <Text style={s.small}>{p.sub}</Text>
              </View>
              <View
                style={[s.radio, ref === p.id ? { borderColor: t.c.primary, backgroundColor: t.c.primary } : null]}
              />
            </PressableScale>
          ))
        ) : (
          <View style={{ padding: space.lg }}>
            <Muted>{source === 'content' ? 'Henüz testiniz yok.' : 'Bu sınıf seviyesi için konu bulunamadı.'}</Muted>
          </View>
        )}
      </Card>
      {source === 'pool' ? (
        <>
          <Text style={s.label}>Soru sayısı</Text>
          <View style={s.wrap}>
            {COUNTS.map((n) => (
              <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />
            ))}
          </View>
        </>
      ) : null}
      <Text style={s.label}>Her soru için süre</Text>
      <View style={s.wrap}>
        {DURATIONS.map((d) => (
          <Chip key={d} label={`${d} sn`} on={duration === d} onPress={() => setDuration(d)} />
        ))}
      </View>
      <Text style={s.label}>Başlık</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        placeholder="Canlı yarışma"
        placeholderTextColor={t.c.textFaint}
        style={s.input}
      />
      {error ? <Text style={s.err}>{error}</Text> : null}
      <Button label="Yarışmayı aç" icon="flash" busy={busy} disabled={!ref} onPress={start} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  label: { fontSize: font.small, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: 12, color: t.c.textMuted },
  err: { fontSize: font.small, color: t.c.danger, fontWeight: '700' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pair: { flexDirection: 'row', gap: space.sm },
  kind: {
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    gap: 4,
  },
  pick: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.c.border },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
