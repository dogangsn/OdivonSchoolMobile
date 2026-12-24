import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { deleteAssignment, submissionCount, watchSubmissions } from '@/lib/class-admin';
import { isForStudent } from '@/shared/core/remedial';
import { KIND_LABELS, type Assignment, type ClassMember, type Submission } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const day = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const dayTime = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
const minutes = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} sn` : `${Math.floor(s / 60)} dk ${s % 60} sn`;
};

function Results({ classId, a, members }: { classId: string; a: Assignment; members: ClassMember[] }) {
  const s = useStyles();
  const t = useTheme();
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [showMistakes, setShowMistakes] = useState(false);
  useEffect(() => watchSubmissions(classId, a.id, setSubs), [classId, a.id]);
  if (!subs) return <Muted>Yükleniyor…</Muted>;
  const sorted = [...subs].sort((x, y) => y.bestScore - x.bestScore);
  const done = new Set(subs.map((x) => x.uid));
  const missing = members.filter((m) => !done.has(m.uid) && isForStudent(a, m.uid));
  return (
    <View style={{ gap: space.sm }}>
      {sorted.length ? (
        sorted.map((x, i) => (
          <View key={x.uid} style={s.subRow}>
            <Text style={s.rank}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.subName}>{x.displayName}</Text>
              <Muted>
                {x.correct}/{x.total} doğru · {minutes(x.durationMs)} · {x.attempts} deneme · {dayTime(x.completedAt)}
              </Muted>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.score}>{x.bestScore}</Text>
              <Text style={{ color: '#f59e0b', fontSize: 12 }}>{stars(x.bestStars)}</Text>
            </View>
          </View>
        ))
      ) : (
        <Muted>Henüz teslim eden yok.</Muted>
      )}
      {missing.length ? (
        <View style={s.pills}>
          <Text style={s.label}>Henüz yapmayanlar:</Text>
          {missing.map((m) => (
            <Text key={m.uid} style={[s.pill, { backgroundColor: t.c.warningSoft, color: t.c.warning }]}>
              {m.displayName}
            </Text>
          ))}
        </View>
      ) : null}
      {sorted.some((x) => x.mistakes?.length) ? (
        <>
          <Button
            variant="ghost"
            label={showMistakes ? 'Yanlışları gizle' : 'Öğrencilerin yanlışları'}
            onPress={() => setShowMistakes(!showMistakes)}
          />
          {showMistakes
            ? sorted.flatMap((x) =>
                (x.mistakes ?? []).map((m, k) => (
                  <Text key={`${x.uid}-${k}`} style={s.mistake}>
                    <Text style={{ fontWeight: '800' }}>{x.displayName}:</Text> {m.prompt} → doğrusu{' '}
                    <Text style={{ fontWeight: '800' }}>{m.correctAnswer}</Text>
                    {m.given ? `, cevabı ${m.given}` : ''}
                  </Text>
                ))
              )
            : null}
        </>
      ) : null}
      <View style={s.actions}>
        {a.kind === 'written' ? (
          <View style={{ flex: 1 }}>
            <Button
              label="✍️ Cevapları puanla"
              onPress={() => router.push({ pathname: '/sinif/[id]/yazili/[aid]', params: { id: classId, aid: a.id } })}
            />
          </View>
        ) : null}
        {a.kind === 'exam' ? (
          <View style={{ flex: 1 }}>
            <Button
              label="📊 Sınav raporu"
              onPress={() => router.push({ pathname: '/sinif/[id]/sinav/[aid]', params: { id: classId, aid: a.id } })}
            />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Button
            variant="danger"
            label="Ödevi sil"
            onPress={() =>
              showDialog(
                'Ödev silinsin mi?',
                `"${a.title}" ödevi silinsin mi? Öğrencilerin sonuçları da görünmez olur.`,
                [
                  { text: 'Vazgeç', style: 'cancel' },
                  { text: 'Sil', style: 'destructive', onPress: () => deleteAssignment(classId, a.id) },
                ],
                { tone: 'danger', icon: 'trash' }
              )
            }
          />
        </View>
      </View>
    </View>
  );
}

/** Ödevler sekmesi: ödev listesi, teslim sayısı, açılınca sonuçlar. */
export function AssignmentsTab({
  classId,
  assignments,
  members,
}: {
  classId: string;
  assignments: Assignment[];
  members: ClassMember[];
}) {
  const s = useStyles();
  const t = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const key = assignments.map((a) => a.id).join(',');
  useEffect(() => {
    let live = true;
    void Promise.all(
      assignments.map(async (a) => [a.id, await submissionCount(classId, a.id).catch(() => 0)] as const)
    ).then((e) => live && setCounts(Object.fromEntries(e)));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, key]);

  if (!assignments.length) {
    return (
      <Card>
        <Text style={s.emptyEmoji}>📝</Text>
        <Text style={s.h3}>Henüz ödev vermediniz</Text>
        <Muted>Kendi testinizi, eşleştirme setinizi, havuzdan bir konuyu ya da Hız Turu'nu ödev olarak verin.</Muted>
        <Button
          label="+ İlk ödevi ver"
          onPress={() => router.push({ pathname: '/sinif/[id]/odev-ver', params: { id: classId } })}
        />
      </Card>
    );
  }
  return (
    <View style={{ gap: space.sm }}>
      {assignments.map((a) => (
        <Card key={a.id} style={{ gap: space.sm }}>
          <PressableScale
            accessibilityRole="button"
            accessibilityState={{ expanded: open === a.id }}
            onPress={() => setOpen(open === a.id ? null : a.id)}
            style={s.head}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.title}>{a.title}</Text>
              <View style={s.pills}>
                <Text style={[s.pill, { backgroundColor: t.c.primarySoft, color: t.c.primary }]}>
                  {KIND_LABELS[a.kind]}
                </Text>
                {a.audience?.length ? (
                  <Text style={[s.pill, { backgroundColor: t.c.warningSoft, color: t.c.warning }]}>
                    🎯 Telafi · {a.audience.length} öğrenci
                  </Text>
                ) : null}
              </View>
              <Muted>
                {a.subject ? `${a.subject} · ` : ''}Verildi: {day(a.createdAt)}
                {a.dueAt ? ` · Son gün: ${day(a.dueAt)}` : ''}
              </Muted>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={s.count}>
                {counts[a.id] ?? 0}/{a.audience?.length || members.length}
              </Text>
              <Text style={s.countLabel}>teslim</Text>
            </View>
            <Text style={s.chev}>{open === a.id ? '▲' : '▼'}</Text>
          </PressableScale>
          {open === a.id ? <Results classId={classId} a={a} members={members} /> : null}
        </Card>
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { fontWeight: '800', fontSize: font.body, color: t.c.text },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  pill: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  label: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  count: { fontSize: font.h3, fontWeight: '900', color: t.c.primary },
  countLabel: { fontSize: 11, color: t.c.textMuted },
  chev: { color: t.c.textFaint, fontSize: 12 },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  rank: { width: 22, fontWeight: '900', color: t.c.textMuted, textAlign: 'center' },
  subName: { fontWeight: '800', color: t.c.text },
  score: { fontWeight: '900', color: t.c.text, fontSize: font.body },
  mistake: { fontSize: font.small, color: t.c.text, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: space.sm },
  emptyEmoji: { fontSize: 36, textAlign: 'center' },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text, textAlign: 'center' },
}));
