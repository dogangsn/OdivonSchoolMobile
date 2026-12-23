import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { buildDeneme, createDeneme, denemeHistory, removeDeneme, type DenemeRow } from '@/lib/deneme';
import { MIN_FILL, questionTotal, templatesFor, type DenemeTemplate } from '@/shared/core/deneme';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Card, ListRow, Muted, PressableScale, SectionTitle } from '@/ui';
import { cellWidth, useLayout } from '@/ui/layout';
import { showDialog } from '@/ui/dialog';

const GRADES = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => ({ value: g, label: `${g}. sınıf` })),
  { value: 0, label: 'KPSS' },
];

/** Deneme Merkezi (web /deneme): kişisel denemeler, devam edenler, geçmiş ve net grafiği. */
export default function DenemeHub() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const own = profile?.gradeLevel === 'kpss' ? 0 : (profile?.grade ?? -1);
  const [grade, setGrade] = useState<number>(own >= 0 && own <= 12 ? own : -1);
  const [history, setHistory] = useState<DenemeRow[] | null>(null);
  const [building, setBuilding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uid = profile?.uid;

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      denemeHistory(uid)
        .then(setHistory)
        .catch(() => setHistory([]));
    }, [uid])
  );

  const templates = grade < 0 ? [] : templatesFor(grade);
  const main = templates.filter((x) => x.kind === 'tam' || x.kind === 'yarim' || x.kind === 'mini');
  const brans = templates.filter((x) => x.kind === 'brans');
  const active = (history ?? []).filter((h) => h.status !== 'done');
  const done = (history ?? []).filter((h) => h.status === 'done');
  const trend = useMemo(
    () =>
      done
        .filter((h) => h.kind === 'tam' && h.result)
        .slice(0, 8)
        .reverse(),
    [done]
  );
  const trendMax = Math.max(1, ...trend.map((h) => h.result!.total));

  async function start(tp: DenemeTemplate) {
    if (!uid || building) return;
    setBuilding(tp.id);
    setError(null);
    try {
      const a = await buildDeneme(tp, uid);
      if (a.total < Math.max(5, Math.ceil(a.expected * MIN_FILL))) {
        setError(`“${tp.title}” için havuzda henüz yeterli soru yok (${a.total}/${a.expected}). Başka bir deneme seç.`);
        return;
      }
      const id = await createDeneme(uid, tp, a);
      router.push({ pathname: '/deneme/[id]', params: { id } });
    } catch (err) {
      console.warn('[deneme] build', err);
      setError('Deneme hazırlanamadı. İnternet bağlantını kontrol edip tekrar dene.');
    } finally {
      setBuilding(null);
    }
  }

  function remove(row: DenemeRow) {
    if (!uid) return;
    showDialog('Deneme silinsin mi?', row.title, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await removeDeneme(uid, row.id).catch(() => undefined);
          setHistory((l) => (l ?? []).filter((h) => h.id !== row.id));
        },
      },
    ]);
  }

  const date = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const { cols } = useLayout();
  let n = 0;

  const TemplateTile = ({ tp }: { tp: DenemeTemplate }) => (
    <Appear index={n++} style={[s.cell, { width: cellWidth(cols) }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={tp.title}
        onPress={() => start(tp)}
        disabled={!!building}
        style={s.tile}>
        <Text style={{ fontSize: 28 }}>{tp.icon}</Text>
        <Text style={s.tileTitle} numberOfLines={2}>
          {tp.title}
        </Text>
        <Text style={s.tileSub} numberOfLines={3}>
          {questionTotal(tp.sessions)} soru · {tp.sessions.reduce((m, x) => m + x.minutes, 0)} dk
        </Text>
        {building === tp.id ? <ActivityIndicator color={t.c.primary} /> : null}
      </PressableScale>
    </Appear>
  );

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <Muted>Havuzdan sana özel deneme hazırlanır. Optik formla çöz, net ve konu analizini gör.</Muted>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {GRADES.map((g) => {
          const on = g.value === grade;
          return (
            <PressableScale
              key={g.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setGrade(g.value);
                setError(null);
              }}
              style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
              <Text style={[s.chipText, on && { color: '#fff' }]}>{g.label}</Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      {grade < 0 ? <Muted>Denemeleri görmek için sınıfını seç.</Muted> : null}
      {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}

      {active.length ? (
        <>
          <SectionTitle>Devam eden</SectionTitle>
          {active.map((h, i) => (
            <ListRow
              key={h.id}
              index={i}
              title={h.title}
              subtitle={
                h.status === 'ready'
                  ? 'Başlanmadı'
                  : h.status === 'break'
                    ? `Ara · ${h.current + 1}. oturum bekliyor`
                    : 'Devam ediyor'
              }
              leading={<Text style={{ fontSize: 26 }}>{h.icon}</Text>}
              onPress={() => router.push({ pathname: '/deneme/[id]', params: { id: h.id } })}
            />
          ))}
        </>
      ) : null}

      {main.length ? <SectionTitle>Genel denemeler</SectionTitle> : null}
      <View style={s.grid}>
        {main.map((tp) => (
          <TemplateTile key={tp.id} tp={tp} />
        ))}
      </View>
      {brans.length ? <SectionTitle>Branş denemeleri</SectionTitle> : null}
      <View style={s.grid}>
        {brans.map((tp) => (
          <TemplateTile key={tp.id} tp={tp} />
        ))}
      </View>

      {trend.length >= 2 ? (
        <Card>
          <Text style={s.cardTitle}>Net gelişimin</Text>
          <View style={s.trend}>
            {trend.map((h) => (
              <View key={h.id} style={s.trendCol}>
                <Text style={s.trendVal}>{h.result!.net}</Text>
                <View style={[s.trendBar, { height: Math.max(6, (Math.max(0, h.result!.net) / trendMax) * 110) }]} />
                <Text style={s.tileSub}>{date(h.createdAt)}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {done.length ? (
        <>
          <SectionTitle>Geçmiş</SectionTitle>
          {done.map((h, i) => (
            <ListRow
              key={h.id}
              index={i}
              title={h.title}
              subtitle={`${date(h.createdAt)} · ${h.result ? `${h.result.net} net · ${h.result.correct}D ${h.result.wrong}Y ${h.result.empty}B` : ''}`}
              leading={<Text style={{ fontSize: 26 }}>{h.icon}</Text>}
              trailing={
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Sil"
                  onPress={() => remove(h)}
                  style={{ padding: 6 }}>
                  <Ionicons name="trash-outline" size={18} color={t.c.textFaint} />
                </PressableScale>
              }
              onPress={() => router.push({ pathname: '/deneme/[id]', params: { id: h.id } })}
            />
          ))}
        </>
      ) : null}
      {history === null ? <ActivityIndicator color={t.c.primary} /> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  cell: { width: '50%', padding: space.xs },
  tile: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.md,
    gap: 6,
    minHeight: 130,
  },
  tileTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  tileSub: { fontSize: 12, color: t.c.textMuted, fontWeight: '600' },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  trend: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 160 },
  trendCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  trendBar: { width: '70%', borderRadius: 6, backgroundColor: t.c.primary },
  trendVal: { fontSize: 11, fontWeight: '900', color: t.c.text },
}));
