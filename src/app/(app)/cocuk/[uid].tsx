import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { loadChildOverview, type ChildOverview } from '@/lib/parent';
import { levelForXp } from '@/shared/games/scoring';
import { colors, font, radius, space } from '@/theme';
import { Button, Card, Muted, ProgressBar } from '@/ui';
import { openWeb } from '@/ui/section-list';

const DAY_NAMES = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];

/** Son 7 günün kısa adları, en eski önce (weekSummary.activeDays ile aynı sıra). */
function lastSevenDays(now = new Date()): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return DAY_NAMES[d.getDay()];
  });
}

export default function ChildScreen() {
  const { uid, name } = useLocalSearchParams<{ uid: string; name?: string }>();
  const [data, setData] = useState<ChildOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      setData(await loadChildOverview(uid));
    } catch (err) {
      console.warn('[child] overview', err);
      setError('Bilgiler yüklenemedi.');
    }
  }, [uid]);

  useEffect(() => {
    load();
  }, [load]);

  const w = data?.week;
  const days = lastSevenDays();
  const activeCount = w ? w.activeDays.filter(Boolean).length : 0;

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
      <Stack.Screen options={{ title: data?.user?.displayName ?? name ?? 'Çocuğum' }} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!data && !error ? <ActivityIndicator color={colors.primary} /> : null}

      {data && w ? (
        <>
          <Card>
            <Text style={styles.cardTitle}>Bu hafta {activeCount} gün çalıştı</Text>
            <View style={styles.days}>
              {w.activeDays.map((on, i) => (
                <View key={i} style={styles.day} accessibilityLabel={`${days[i]}: ${on ? 'çalıştı' : 'çalışmadı'}`}>
                  <View style={[styles.dot, on && styles.dotOn]} />
                  <Text style={styles.dayName}>{days[i]}</Text>
                </View>
              ))}
            </View>
          </Card>

          <View style={styles.stats}>
            <Card style={styles.stat}>
              <Text style={styles.statValue}>{w.tests}</Text>
              <Muted>test · {w.questions} soru</Muted>
            </Card>
            <Card style={styles.stat}>
              <Text style={styles.statValue}>{w.pct === null ? '–' : `%${w.pct}`}</Text>
              <Muted>
                başarı
                {w.trend !== null ? ` (${w.trend >= 0 ? '+' : ''}${w.trend})` : ''}
              </Muted>
            </Card>
            <Card style={styles.stat}>
              <Text style={styles.statValue}>{data.user?.streakDays ?? 0}</Text>
              <Muted>gün seri · {levelForXp(data.user?.xp ?? 0)}. seviye</Muted>
            </Card>
          </View>

          {data.tips.length ? (
            <Card>
              <Text style={styles.cardTitle}>Öneriler</Text>
              {data.tips.map((t, i) => (
                <Text key={i} style={styles.tip}>
                  • {t}
                </Text>
              ))}
            </Card>
          ) : null}

          {w.subjects.length ? (
            <Card>
              <Text style={styles.cardTitle}>Derslere göre</Text>
              {w.subjects.map((s) => (
                <View key={s.subject} style={{ gap: space.xs }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subject}>{s.subject}</Text>
                    <Muted>
                      {s.tests} test · %{s.pct}
                    </Muted>
                  </View>
                  <ProgressBar pct={s.pct} color={s.pct < 50 ? colors.danger : s.pct < 70 ? colors.warning : colors.success} />
                </View>
              ))}
            </Card>
          ) : null}

          <Card>
            <Text style={styles.cardTitle}>Akıllı tekrar</Text>
            <Muted>{data.due ? `${data.due} soru tekrar bekliyor.` : 'Bekleyen tekrar yok.'}</Muted>
          </Card>

          <Button variant="ghost" label="Ayrıntılı rapor (web)" onPress={() => openWeb('/veli', 'Veli paneli')} />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  error: { color: colors.danger, fontWeight: '600' },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs },
  day: { alignItems: 'center', gap: space.xs },
  dot: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.success },
  dayName: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, padding: space.md, gap: 2 },
  statValue: { fontSize: font.title, fontWeight: '800', color: colors.primary },
  tip: { fontSize: font.body, color: colors.text, lineHeight: 22 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  subject: { fontSize: font.body, fontWeight: '600', color: colors.text },
});
