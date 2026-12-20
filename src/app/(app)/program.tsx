import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { nativeRouteFor } from '@/lib/menu';
import { currentPlan, generatePlan, setPlanDone, testedByDay, type SavedPlan } from '@/lib/study-plan';
import { hasVip } from '@/shared/core/entitlements';
import { planMinutes, type PlanDay, type PlanTask } from '@/shared/core/study-plan';
import { localDay } from '@/shared/games/scoring';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { openWeb } from '@/ui/section-list';
import { Button, Card, Muted } from '@/ui';

const ICONS: Record<PlanTask['type'], string> = {
  review: '🧠',
  weak: '🎯',
  new: '📝',
  note: '📒',
  mock: '🏆',
  reading: '📖',
};

function openTask(task: PlanTask) {
  if (task.link.startsWith('/test/')) return router.push(task.link as Href);
  const native = nativeRouteFor(task.link);
  if (native) return router.push(native as Href);
  openWeb(task.link, task.title);
}

/** Kişisel çalışma programı (web /program): zayıf kazanımlar, tekrar, yeni konular. */
export default function StudyPlanScreen() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const vip = hasVip(profile);
  const today = localDay(new Date());
  const [plan, setPlan] = useState<SavedPlan | null>(null);
  const [tested, setTested] = useState<Map<string, Set<string>>>(new Map());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let live = true;
    (async () => {
      try {
        const p = await currentPlan(profile);
        if (!live) return;
        setPlan(p);
        if (p) {
          const first = new Date(`${p.days[0]?.date ?? today}T00:00:00`).getTime();
          setTested(await testedByDay(profile.uid, first).catch(() => new Map()));
        }
      } catch {
        if (live) setError('Program yüklenemedi.');
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  const days = useMemo(() => (plan?.days ?? []).filter((d) => d.date >= today), [plan, today]);
  const isDone = (day: PlanDay, task: PlanTask) =>
    !!plan?.done.includes(task.id) || (!!task.categoryId && !!tested.get(day.date)?.has(task.categoryId));

  async function toggle(task: PlanTask) {
    if (!profile || !plan) return;
    const done = plan.done.includes(task.id) ? plan.done.filter((x) => x !== task.id) : [...plan.done, task.id];
    const prev = plan;
    setPlan({ ...plan, done });
    await setPlanDone(profile.uid, done).catch(() => setPlan(prev));
  }

  const dayLabel = (date: string) =>
    date === today
      ? 'Bugün'
      : new Date(`${date}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'short' });

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <View style={{ gap: 4 }}>
        <Text style={s.badge}>📅 Kişisel Çalışma Programı</Text>
        <Text style={s.h1}>Bu haftanın planı</Text>
        <Muted>
          Zorlandığın kazanımlara, tekrar bekleyen sorularına ve henüz çalışmadığın konulara göre senin için hazırlandı.
          Testi çözdüğünde görev kendiliğinden işaretlenir.
        </Muted>
      </View>
      {loading ? (
        <Card style={{ alignItems: 'center' }}>
          <ActivityIndicator color={t.c.primary} />
          <Muted>Program hazırlanıyor…</Muted>
        </Card>
      ) : error ? (
        <Text style={{ color: t.c.danger }}>{error}</Text>
      ) : !plan ? (
        <Card>
          <Muted>Program için önce sınıfını seçmelisin.</Muted>
          <Button label="Profil" onPress={() => router.navigate('/profil')} />
        </Card>
      ) : (
        <>
          {days.map((d, i) => {
            const locked = i > 0 && !vip;
            const isToday = d.date === today;
            const doneCount = d.tasks.filter((x) => isDone(d, x)).length;
            return (
              <Card key={d.date} style={isToday ? { borderWidth: 2, borderColor: t.c.primary } : undefined}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={s.h3}>{dayLabel(d.date)}</Text>
                  <Text style={s.small}>
                    {locked ? '' : `${doneCount}/${d.tasks.length} · `}~{planMinutes(d)} dk
                  </Text>
                </View>
                {locked ? (
                  <Text style={s.small}>🔒 Haftanın tamamı VIP'te. Bugünkü görevlerin her zaman açık.</Text>
                ) : (
                  d.tasks.map((task) => {
                    const done = isDone(d, task);
                    return (
                      <View key={task.id} style={s.task}>
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: done }}
                          accessibilityLabel={`İşaretle: ${task.title}`}
                          hitSlop={6}
                          onPress={() => toggle(task)}
                          style={[s.tick, done && { backgroundColor: t.c.success, borderColor: t.c.success }]}>
                          {done ? <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text> : null}
                        </Pressable>
                        <Pressable style={{ flex: 1 }} onPress={() => openTask(task)}>
                          <Text
                            style={[s.taskTitle, done && { color: t.c.textFaint, textDecorationLine: 'line-through' }]}>
                            {ICONS[task.type]} {task.title}
                          </Text>
                          <Text style={s.small}>
                            {task.detail} · {task.minutes} dk
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })
                )}
              </Card>
            );
          })}
          {vip ? (
            <Button
              variant="ghost"
              label={busy ? 'Hazırlanıyor…' : 'Programı yeniden oluştur'}
              icon="refresh"
              busy={busy}
              onPress={async () => {
                if (!profile) return;
                setBusy(true);
                try {
                  setPlan(await generatePlan(profile));
                  setTested(new Map());
                } finally {
                  setBusy(false);
                }
              }}
            />
          ) : (
            <Button label="VIP ile haftanın tamamını gör" onPress={() => openWeb('/fiyatlandirma', 'Fiyatlandırma')} />
          )}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  badge: { color: t.c.primary, fontWeight: '900' },
  h1: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text, textTransform: 'capitalize' },
  small: { fontSize: font.small, color: t.c.textMuted },
  task: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: t.c.border,
  },
  tick: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskTitle: { fontWeight: '800', color: t.c.text, fontSize: font.body },
}));
