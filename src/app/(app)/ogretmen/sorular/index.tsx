import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  approvedForCategory,
  deleteQuestion,
  poolState,
  submitToPool,
  watchMyPoolCopies,
  watchMyQuestions,
  withdrawFromPool,
} from '@/lib/question-bank';
import { categoryById } from '@/lib/study';
import { findDuplicate, passesPool, poolCriteria } from '@/shared/core/question-criteria';
import type { Question } from '@/shared/models/question';
import {
  OPTION_LETTERS,
  POOL_STATE_LABELS,
  poolIdFor,
  type PoolState,
  type TeacherQuestion,
} from '@/shared/models/teacher-question';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

/** /ogretmen/sorular: öğretmenin kendi soruları ve havuz durumları (web ile aynı veri). */
export default function QuestionListScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<TeacherQuestion[] | null>(null);
  const [copies, setCopies] = useState<Question[]>([]);
  const [grade, setGrade] = useState<number | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [state, setState] = useState<PoolState | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    const a = watchMyQuestions(user.uid, setList);
    const b = watchMyPoolCopies(user.uid, setCopies);
    return () => {
      a();
      b();
    };
  }, [user?.uid]);

  const byId = useMemo(() => new Map(copies.map((q) => [q.id, q])), [copies]);
  const all = list ?? [];
  const grades = [...new Set(all.map((q) => q.grade))].sort((a, b) => a - b);
  const subjects = [...new Set(all.map((q) => q.subject))].sort();
  const shown = all.filter(
    (q) =>
      (grade === null || q.grade === grade) &&
      (subject === null || q.subject === subject) &&
      (state === null || poolState(q, byId) === state)
  );
  const pending = all.filter((q) => poolState(q, byId) === 'pending').length;
  const approved = all.filter((q) => poolState(q, byId) === 'approved').length;

  async function offer(q: TeacherQuestion) {
    setNotice(null);
    setBusy(q.id);
    try {
      const [category, pool] = await Promise.all([
        categoryById(q.categoryId),
        approvedForCategory(q.categoryId).catch(() => [] as Question[]),
      ]);
      const results = poolCriteria(q, category, findDuplicate(q.prompt, pool));
      if (!passesPool(results)) {
        const missing = results.filter((r) => !r.ok).map((r) => r.label.toLocaleLowerCase('tr'));
        setNotice({
          ok: false,
          text: `Havuz kriterleri eksik: ${missing.join(', ')}. Soruyu düzenleyip tekrar deneyin.`,
        });
        return;
      }
      await submitToPool(q);
      setNotice({ ok: true, text: 'Soru onay için havuza gönderildi.' });
    } catch (err) {
      setNotice({ ok: false, text: `Gönderilemedi: ${(err as Error)?.message ?? err}` });
    } finally {
      setBusy(null);
    }
  }

  function withdraw(q: TeacherQuestion) {
    showDialog('Öneriyi geri çek', 'Havuza önerinizi geri çekmek istiyor musunuz? Soru bankanızda kalır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Geri çek',
        style: 'destructive',
        onPress: async () => {
          await withdrawFromPool(q).catch((e) => setNotice({ ok: false, text: `Geri çekilemedi: ${e?.message ?? e}` }));
        },
      },
    ]);
  }

  function remove(q: TeacherQuestion) {
    const st = poolState(q, byId);
    showDialog(
      'Soruyu sil',
      `Bu soru bankanızdan silinecek.${st === 'approved' ? ' Ortak havuzdaki onaylı kopyası yerinde kalır.' : ''}`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Sil', style: 'destructive', onPress: () => deleteQuestion(q, st).catch(() => undefined) },
      ]
    );
  }

  const tone = (st: PoolState) =>
    st === 'approved'
      ? { fg: t.c.success, bg: t.c.successSoft }
      : st === 'pending'
        ? { fg: t.c.warning, bg: t.c.warningSoft }
        : st === 'removed'
          ? { fg: t.c.danger, bg: t.c.dangerSoft }
          : { fg: t.c.textMuted, bg: t.c.border };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <View style={s.stats}>
        <Stat value={all.length} label="soru" />
        <Stat value={pending} label="onay bekliyor" />
        <Stat value={approved} label="ortak havuzda" />
      </View>
      <Button label="Yeni soru yaz" icon="add" onPress={() => router.push('/ogretmen/sorular/yeni')} />
      {notice ? <Text style={[s.notice, { color: notice.ok ? t.c.success : t.c.danger }]}>{notice.text}</Text> : null}

      {all.length ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            <Chip label="Tüm sınıflar" on={grade === null} onPress={() => setGrade(null)} />
            {grades.map((g) => (
              <Chip key={g} label={`${g}. sınıf`} on={grade === g} onPress={() => setGrade(g)} />
            ))}
          </ScrollView>
          {subjects.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              <Chip label="Tüm dersler" on={subject === null} onPress={() => setSubject(null)} />
              {subjects.map((x) => (
                <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} />
              ))}
            </ScrollView>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            <Chip label="Tüm durumlar" on={state === null} onPress={() => setState(null)} />
            {(Object.keys(POOL_STATE_LABELS) as PoolState[]).map((k) => (
              <Chip key={k} label={POOL_STATE_LABELS[k]} on={state === k} onPress={() => setState(k)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {list === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : all.length === 0 ? (
        <Muted>Henüz soru yazmadınız. Yazdığınız soruları sınavlarda kullanabilir, ortak havuza önerebilirsiniz.</Muted>
      ) : shown.length === 0 ? (
        <Muted>Bu filtreye uyan soru yok.</Muted>
      ) : null}

      {shown.map((q) => {
        const st = poolState(q, byId);
        const c = tone(st);
        const isOpen = open === q.id;
        return (
          <View key={q.id} style={s.card}>
            <PressableScale accessibilityRole="button" onPress={() => setOpen(isOpen ? null : q.id)} style={{ gap: 6 }}>
              <View style={s.metaRow}>
                <Text style={s.meta}>
                  {q.grade}. sınıf · {q.subject} · {q.topic}
                </Text>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.textFaint} />
              </View>
              <Text style={s.prompt} numberOfLines={isOpen ? undefined : 3}>
                {q.prompt}
              </Text>
              <Text style={[s.badge, { color: c.fg, backgroundColor: c.bg }]}>{POOL_STATE_LABELS[st]}</Text>
            </PressableScale>
            {isOpen ? (
              <View style={{ gap: 6 }}>
                {q.options.map((o, i) => (
                  <Text key={i} style={[s.opt, i === q.correctIndex && { color: t.c.success, fontWeight: '900' }]}>
                    {OPTION_LETTERS[i]}) {o} {i === q.correctIndex ? '✓' : ''}
                  </Text>
                ))}
                {q.explanation ? <Text style={s.meta}>Açıklama: {q.explanation}</Text> : null}
                {q.outcomeCode ? <Text style={s.meta}>Kazanım: {q.outcomeCode}</Text> : null}
                <View style={s.actions}>
                  <Action
                    icon="create-outline"
                    label="Düzenle"
                    onPress={() => router.push({ pathname: '/ogretmen/sorular/[id]', params: { id: q.id } })}
                  />
                  {st === 'none' || st === 'removed' ? (
                    <Action
                      icon="cloud-upload-outline"
                      label="Havuza öner"
                      busy={busy === q.id}
                      onPress={() => offer(q)}
                    />
                  ) : null}
                  {st === 'pending' ? (
                    <Action icon="arrow-undo-outline" label="Geri çek" onPress={() => withdraw(q)} />
                  ) : null}
                  <Action icon="trash-outline" label="Sil" danger onPress={() => remove(q)} />
                </View>
                {byId.get(poolIdFor(q.id))?.reviewStatus === 'approved' ? (
                  <Muted>Onaylı kopya öğrencilerin testlerinde çıkıyor.</Muted>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const s = useStyles();
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function Action({
  icon,
  label,
  onPress,
  danger,
  busy,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
  busy?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  const color = danger ? t.c.danger : t.c.primary;
  return (
    <PressableScale
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={[s.action, { borderColor: color }]}>
      {busy ? <ActivityIndicator size="small" color={color} /> : <Ionicons name={icon} size={16} color={color} />}
      <Text style={[s.actionText, { color }]}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, alignItems: 'center', padding: space.md, borderRadius: radius.lg, backgroundColor: t.c.surface },
  statValue: { fontWeight: '900', fontSize: font.h2, color: t.c.primary },
  statLabel: { fontWeight: '700', fontSize: 11, color: t.c.textMuted, textAlign: 'center' },
  notice: { fontWeight: '800', fontSize: font.small },
  card: {
    padding: space.md,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  meta: { flex: 1, fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  prompt: { fontWeight: '700', fontSize: font.body, color: t.c.text, lineHeight: 21 },
  badge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '900',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  opt: { fontSize: font.small, color: t.c.text, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: 4 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  actionText: { fontWeight: '800', fontSize: 12 },
}));
