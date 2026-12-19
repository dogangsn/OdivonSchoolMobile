import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Share, Text, View } from 'react-native';

import { FLAG_LABELS, loadTracking, watchClass } from '@/lib/teacher';
import type { ClassTracking, StudentRow } from '@/shared/core/tracking';
import type { Classroom } from '@/shared/models/classroom';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, StatTile } from '@/ui';
import { openWeb } from '@/ui/section-list';

function lastSeen(r: StudentRow): string {
  if (r.daysInactive === null) return 'Hiç girmedi';
  if (r.daysInactive === 0) return 'Bugün';
  if (r.daysInactive === 1) return 'Dün';
  return `${r.daysInactive} gün önce`;
}

export default function ClassScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [tracking, setTracking] = useState<ClassTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const t = useTheme();
  const styles = useStyles();
  const pc = (p: number | null) => pctColor(t, p);

  useEffect(() => watchClass(id, setCls), [id]);

  const load = useCallback(async () => {
    try {
      setError(null);
      setTracking(await loadTracking(id));
    } catch (err) {
      console.warn('[class] tracking', err);
      setError('Öğrenci bilgileri yüklenemedi.');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const s = tracking?.summary;
  const rows = tracking ? [...tracking.rows].sort((a, b) => b.flags.length - a.flags.length || a.name.localeCompare(b.name, 'tr')) : [];

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          tintColor={t.c.primary}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }>
      <Stack.Screen options={{ title: cls?.name ?? name ?? 'Sınıf' }} />

      {cls ? (
        <Card index={0}>
          <Text style={styles.cardTitle}>Sınıf kodu: {cls.joinCode}</Text>
          <Muted>Öğrenciler uygulamada ya da sitede bu kodla sınıfa katılır.</Muted>
          <Button
            variant="ghost"
            icon="share-outline"
            label="Kodu paylaş"
            onPress={() =>
              Share.share({ message: `${cls.name} sınıfına katılmak için Odivon School'da bu kodu gir: ${cls.joinCode}` })
            }
          />
        </Card>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!tracking && !error ? <ActivityIndicator color={t.c.primary} /> : null}

      {s ? (
        <View style={styles.stats}>
          <StatTile index={1} value={s.students} label="öğrenci" icon="people" fg={t.c.primary} bg={t.c.primarySoft} />
          <StatTile index={2} value={s.active7} label="son 7 günde aktif" icon="pulse" fg={t.c.info} bg={t.c.infoSoft} />
          <StatTile
            index={3}
            value={s.avgSuccess === null ? '–' : `%${s.avgSuccess}`}
            label="ortalama başarı"
            icon="stats-chart"
            fg={pc(s.avgSuccess)}
            bg={t.c.track}
          />
        </View>
      ) : null}

      {tracking && tracking.weakTopics.length > 0 ? (
        <Card>
          <Text style={styles.cardTitle}>Sınıfın zorlandığı konular</Text>
          {tracking.weakTopics.slice(0, 4).map((wt) => (
            <View key={wt.key} style={{ gap: space.xs }}>
              <View style={styles.rowBetween}>
                <Text style={styles.topic} numberOfLines={1}>
                  {wt.label}
                </Text>
                <Text style={[styles.topicPct, { color: pc(wt.pct) }]}>%{wt.pct ?? 0}</Text>
              </View>
              <ProgressBar pct={wt.pct ?? 0} color={pc(wt.pct)} />
            </View>
          ))}
        </Card>
      ) : null}

      {tracking ? (
        <Card style={{ gap: 0, padding: 0 }}>
          <Text style={[styles.cardTitle, { padding: space.lg, paddingBottom: space.sm }]}>Öğrenciler</Text>
          {rows.length === 0 ? (
            <View style={{ padding: space.lg, paddingTop: 0 }}>
              <Muted>Henüz katılan öğrenci yok. Sınıf kodunu paylaşın.</Muted>
            </View>
          ) : null}
          {rows.map((r) => (
            <View key={r.uid} style={styles.student}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.studentName}>{r.name}</Text>
                <Muted>
                  {lastSeen(r)} · {r.answered} soru{r.streak > 1 ? ` · ${r.streak} gün seri` : ''}
                </Muted>
                {r.flags.length ? (
                  <View style={styles.flags}>
                    {r.flags.map((f) => (
                      <Text key={f} style={styles.flag}>
                        {FLAG_LABELS[f] ?? f}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
              <Text style={[styles.studentPct, { color: pc(r.successPct) }]}>
                {r.successPct === null ? '–' : `%${r.successPct}`}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <Button variant="ghost" icon="open-outline" label="Ödevler, mesajlar ve raporlar" onPress={() => openWeb(`/ogretmen/sinif/${id}`, cls?.name ?? 'Sınıf')} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: t.c.text },
  error: { color: t.c.danger, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, padding: space.md, gap: 2 },
  statValue: { fontSize: font.title, fontWeight: '800', color: t.c.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  topic: { flex: 1, color: t.c.text, fontSize: font.small, fontWeight: '600' },
  topicPct: { fontSize: font.small, fontWeight: '700' },
  student: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  studentName: { fontSize: font.body, fontWeight: '700', color: t.c.text },
  studentPct: { fontSize: font.h2, fontWeight: '800' },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: 2 },
  flag: {
    fontSize: 11,
    fontWeight: '700',
    color: t.c.danger,
    backgroundColor: t.c.dangerSoft,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
}));
