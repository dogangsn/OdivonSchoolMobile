import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { createAssignment } from '@/lib/class-admin';
import { categoriesByLevel } from '@/lib/study';
import { watchClass } from '@/lib/teacher';
import { watchMyContent } from '@/lib/teacher-content';
import { ADVENTURES, adventureSetsFor, type AdventureSet } from '@/shared/games/adventure3d';
import { SPEED_PRESETS } from '@/shared/games/math-generator';
import type { Assignment, AssignmentKind, Classroom, TeacherContent } from '@/shared/models/classroom';
import { levelForGrade, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const KINDS: { kind: AssignmentKind; title: string; hint: string }[] = [
  { kind: 'custom-quiz', title: '✍️ Kendi testim', hint: 'İçeriklerimdeki testlerden' },
  { kind: 'custom-match', title: '🧠 Eşleştirme setim', hint: 'Kendi kartlarınla Eşleştir' },
  { kind: 'pool-quiz', title: '🏆 Havuzdan konu', hint: 'MEB konusundan 10 soru' },
  { kind: 'speed', title: '⚡ Hız Turu', hint: 'Matematik, otomatik soru' },
  { kind: 'adventure', title: '🦸 3B Macera', hint: 'Kahramanlı 3B oyun' },
  { kind: 'exam', title: '📝 Sınav', hint: 'Soru bankam + havuzdan' },
  { kind: 'written', title: '✍️ Yazılı cevap', hint: 'Açık uçlu, siz puanlarsınız' },
  { kind: 'video', title: '🎬 Video ödevi', hint: 'YouTube videosu + sorular' },
];

const DUE: { label: string; days: number | null }[] = [
  { label: 'Süresiz', days: null },
  { label: 'Yarın', days: 1 },
  { label: '3 gün', days: 3 },
  { label: '1 hafta', days: 7 },
  { label: '2 hafta', days: 14 },
];
const dueAtFor = (days: number | null) => {
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.getTime();
};

interface Pick {
  id: string;
  title: string;
  sub: string;
  defaultTitle: string;
}

/** /sinif/:id/odev-ver (web sınıf detayı "Ödev ver" çekmecesi). */
export default function GiveAssignment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [content, setContent] = useState<TeacherContent[]>([]);
  const [cats, setCats] = useState<TestCategory[]>([]);
  const [kind, setKind] = useState<AssignmentKind>('pool-quiz');
  const [ref, setRef] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<number | null>(7);
  const [busy, setBusy] = useState(false);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => {
    if (!profile) return;
    return watchMyContent(
      profile.uid,
      (list) => {
        setContent(list);
        if (list.some((c) => c.type === 'quiz')) setKind((k) => (k === 'pool-quiz' ? 'custom-quiz' : k));
      },
      () => setContent([])
    );
  }, [profile]);
  const grade = cls?.grade ?? 0;
  useEffect(() => {
    if (!cls) return;
    categoriesByLevel(levelForGrade(cls.grade))
      .then((list) => setCats(list.filter((c) => !cls.grade || !c.grades?.length || c.grades.includes(cls.grade))))
      .catch(() => setCats([]));
  }, [cls]);

  const adventureChoices = (() => {
    const g = Math.min(4, Math.max(1, grade || 3));
    const seen = new Set<string>();
    const out: (AdventureSet & { key: string; gameTitle: string; label: string })[] = [];
    for (const gr of [g, 1, 2, 3, 4])
      for (const a of ADVENTURES)
        for (const st of adventureSetsFor(a.id, gr)) {
          const key = `${a.id}/${st.setId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ ...st, key, gameTitle: `${a.emoji} ${a.title}`, label: `${a.title}: ${st.title}` });
        }
    return out;
  })();
  const presets = (() => {
    const same = SPEED_PRESETS.filter((p) => p.grade === Math.min(4, Math.max(1, grade)));
    return [...same, ...SPEED_PRESETS.filter((p) => !same.includes(p))];
  })();

  const picks: Pick[] =
    kind === 'custom-quiz'
      ? content
          .filter((c) => c.type === 'quiz')
          .map((c) => ({
            id: c.id,
            title: c.title,
            sub: `${c.subject} · ${c.quizItems?.length ?? 0} soru`,
            defaultTitle: c.title,
          }))
      : kind === 'custom-match'
        ? content
            .filter((c) => c.type === 'match')
            .map((c) => ({
              id: c.id,
              title: c.title,
              sub: `${c.subject} · ${c.pairs?.length ?? 0} eşleşme`,
              defaultTitle: c.title,
            }))
        : kind === 'pool-quiz'
          ? cats.map((c) => ({ id: c.id, title: c.topic, sub: c.subject, defaultTitle: `${c.subject} – ${c.topic}` }))
          : kind === 'speed'
            ? presets.map((p) => ({
                id: p.id,
                title: `${p.emoji} ${p.title}`,
                sub: `${p.grade}. sınıf · ${p.description}`,
                defaultTitle: `Hız Turu: ${p.title}`,
              }))
            : kind === 'adventure'
              ? adventureChoices.map((a) => ({
                  id: a.key,
                  title: `${a.emoji} ${a.title}`,
                  sub: `${a.gameTitle} · ${a.subject}${a.grade ? ` · ${a.grade}. sınıf` : ''}`,
                  defaultTitle: a.label,
                }))
              : [];

  const chooseKind = (k: AssignmentKind) => {
    if (k === 'exam') return router.push({ pathname: '/ogretmen/sinav/yeni', params: { sinif: id } });
    if (k === 'written' || k === 'video')
      return router.push({
        pathname: '/ogretmen/odev/yeni',
        params: { sinif: id, tur: k === 'video' ? 'video' : 'yazili' },
      });
    setKind(k);
    setRef(null);
    setTitle('');
  };

  const save = async () => {
    const fail = (m: string) => showDialog('Eksik bilgi', m, undefined, { tone: 'warning' });
    if (!ref) return fail('Ödev olarak verilecek içeriği seçin.');
    const name = title.trim();
    if (!name) return fail('Ödeve bir başlık verin.');
    const base = { kind, title: name, dueAt: dueAtFor(due) };
    let data: Omit<Assignment, 'id' | 'classId' | 'teacherId' | 'createdAt'>;
    if (kind === 'custom-quiz' || kind === 'custom-match') {
      const c = content.find((x) => x.id === ref);
      if (!c) return;
      data = {
        ...base,
        subject: c.subject,
        contentId: c.id,
        quizItems: c.type === 'quiz' ? c.quizItems : undefined,
        pairs: c.type === 'match' ? c.pairs : undefined,
      };
    } else if (kind === 'pool-quiz') {
      data = { ...base, subject: cats.find((c) => c.id === ref)?.subject ?? '', categoryId: ref };
    } else if (kind === 'speed') {
      data = { ...base, subject: 'Matematik', presetId: ref };
    } else if (kind === 'adventure') {
      const [game, setId] = ref.split('/');
      const st = adventureChoices.find((x) => x.key === ref);
      data = { ...base, subject: st?.subject ?? '', adventureId: game as Assignment['adventureId'], presetId: setId };
    } else return;
    setBusy(true);
    try {
      await createAssignment(id, data);
      showDialog('Ödev verildi', `"${name}" öğrencilerin panelinde görünecek.`, undefined, { tone: 'success' });
      router.back();
    } catch (err) {
      showDialog('Ödev kaydedilemedi', String((err as Error)?.message ?? err), undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>{cls ? `${cls.name} · ` : ''}Öğrenciler ödevi panellerinde görür ve oyun olarak çözer.</Muted>
      <Text style={s.label}>Ödev türü</Text>
      <View style={s.kinds}>
        {KINDS.map((k) => {
          const on = kind === k.kind;
          return (
            <View key={k.kind} style={{ width: '48.5%' }}>
              <PressableScale
                onPress={() => chooseKind(k.kind)}
                accessibilityState={{ selected: on }}
                style={[s.kind, on ? { borderColor: t.c.primary, backgroundColor: t.c.primarySoft } : null]}>
                <Text style={s.kindTitle}>{k.title}</Text>
                <Text style={s.kindHint}>{k.hint}</Text>
              </PressableScale>
            </View>
          );
        })}
      </View>

      <Text style={s.label}>İçerik</Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {picks.length ? (
          picks.map((p, i) => {
            const on = ref === p.id;
            return (
              <PressableScale
                key={p.id}
                onPress={() => {
                  setRef(p.id);
                  setTitle(p.defaultTitle);
                }}
                style={[
                  s.pick,
                  i ? { borderTopWidth: 1, borderColor: t.c.border } : null,
                  on ? { backgroundColor: t.c.primarySoft } : null,
                ]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.pickTitle}>{p.title}</Text>
                  <Text style={s.kindHint}>{p.sub}</Text>
                </View>
                <View style={[s.radio, on ? { borderColor: t.c.primary, backgroundColor: t.c.primary } : null]} />
              </PressableScale>
            );
          })
        ) : (
          <View style={{ padding: space.lg, gap: space.sm }}>
            <Muted>
              {kind === 'custom-quiz'
                ? 'Henüz testiniz yok.'
                : kind === 'custom-match'
                  ? 'Henüz eşleştirme setiniz yok.'
                  : 'Bu sınıf seviyesi için içerik bulunamadı.'}
            </Muted>
            {kind === 'custom-quiz' || kind === 'custom-match' ? (
              <Button
                label={kind === 'custom-quiz' ? 'Yeni test hazırla' : 'Yeni set hazırla'}
                variant="ghost"
                onPress={() =>
                  router.push({
                    pathname: '/ogretmen/icerik/[id]',
                    params: { id: 'yeni', tur: kind === 'custom-quiz' ? 'quiz' : 'match' },
                  })
                }
              />
            ) : null}
          </View>
        )}
      </Card>
      {kind === 'pool-quiz' ? <Muted>Havuzda az soru olan konularda test kısa olabilir.</Muted> : null}

      <Text style={s.label}>Başlık</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        placeholder="ör. Çarpım tablosu tekrarı"
        placeholderTextColor={t.c.textFaint}
        style={s.input}
      />
      <Text style={s.label}>Son gün</Text>
      <View style={s.row}>
        {DUE.map((d) => (
          <Chip key={d.label} label={d.label} on={due === d.days} onPress={() => setDue(d.days)} />
        ))}
      </View>
      <Button label="Ödevi ver" icon="send" busy={busy} disabled={!ref || !title.trim()} onPress={save} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  label: { fontSize: font.small, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  kind: {
    minHeight: 72,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    gap: 4,
  },
  kindTitle: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  kindHint: { fontSize: 12, color: t.c.textMuted },
  pick: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  pickTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.c.border },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
