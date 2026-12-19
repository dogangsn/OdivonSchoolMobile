import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { FLAG_LABELS, loadTracking, watchClass } from '@/lib/teacher';
import type { ClassTracking, StudentRow } from '@/shared/core/tracking';
import type { Classroom } from '@/shared/models/classroom';
import { colors, font, radius, space } from '@/theme';
import { Button, Card, Muted, ProgressBar } from '@/ui';
import { openWeb } from '@/ui/section-list';

function lastSeen(r: StudentRow): string {
  if (r.daysInactive === null) return 'Hiç girmedi';
  if (r.daysInactive === 0) return 'Bugün';
  if (r.daysInactive === 1) return 'Dün';
  return `${r.daysInactive} gün önce`;
}

function pctColor(p: number | null): string {
  if (p === null) return colors.textMuted;
  if (p < 50) return colors.danger;
  if (p < 70) return colors.warning;
  return colors.success;
}

export default function ClassScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [tracking, setTracking] = useState<ClassTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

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
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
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
        <Card>
          <Text style={styles.cardTitle}>Sınıf kodu: {cls.joinCode}</Text>
          <Muted>Öğrenciler uygulamada ya da sitede bu kodla sınıfa katılır.</Muted>
          <Button
            variant="ghost"
            label="Kodu paylaş"
            onPress={() =>
              Share.share({ message: `${cls.name} sınıfına katılmak için Odivon School'da bu kodu gir: ${cls.joinCode}` })
            }
          />
        </Card>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!tracking && !error ? <ActivityIndicator color={colors.primary} /> : null}

      {s ? (
        <View style={styles.stats}>
          <Card style={styles.stat}>
            <Text style={styles.statValue}>{s.students}</Text>
            <Muted>öğrenci</Muted>
          </Card>
          <Card style={styles.stat}>
            <Text style={styles.statValue}>{s.active7}</Text>
            <Muted>son 7 günde aktif</Muted>
          </Card>
          <Card style={styles.stat}>
            <Text style={[styles.statValue, { color: pctColor(s.avgSuccess) }]}>
              {s.avgSuccess === null ? '–' : `%${s.avgSuccess}`}
            </Text>
            <Muted>ortalama başarı</Muted>
          </Card>
        </View>
      ) : null}

      {tracking && tracking.weakTopics.length > 0 ? (
        <Card>
          <Text style={styles.cardTitle}>Sınıfın zorlandığı konular</Text>
          {tracking.weakTopics.slice(0, 4).map((t) => (
            <View key={t.key} style={{ gap: space.xs }}>
              <View style={styles.rowBetween}>
                <Text style={styles.topic} numberOfLines={1}>
                  {t.label}
                </Text>
                <Text style={[styles.topicPct, { color: pctColor(t.pct) }]}>%{t.pct ?? 0}</Text>
              </View>
              <ProgressBar pct={t.pct ?? 0} color={pctColor(t.pct)} />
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
              <Text style={[styles.studentPct, { color: pctColor(r.successPct) }]}>
                {r.successPct === null ? '–' : `%${r.successPct}`}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <Button variant="ghost" label="Ödevler, mesajlar ve raporlar (web)" onPress={() => openWeb(`/ogretmen/sinif/${id}`, cls?.name ?? 'Sınıf')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  error: { color: colors.danger, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, padding: space.md, gap: 2 },
  statValue: { fontSize: font.title, fontWeight: '800', color: colors.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  topic: { flex: 1, color: colors.text, fontSize: font.small, fontWeight: '600' },
  topicPct: { fontSize: font.small, fontWeight: '700' },
  student: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  studentName: { fontSize: font.body, fontWeight: '700', color: colors.text },
  studentPct: { fontSize: font.h2, fontWeight: '800' },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: 2 },
  flag: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
});
