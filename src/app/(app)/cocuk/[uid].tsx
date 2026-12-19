import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';

import { loadChildOverview, type ChildOverview } from '@/lib/parent';
import { levelForXp } from '@/shared/games/scoring';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, StatTile } from '@/ui';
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
  const t = useTheme();
  const styles = useStyles();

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
      <Stack.Screen options={{ title: data?.user?.displayName ?? name ?? 'Çocuğum' }} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!data && !error ? <ActivityIndicator color={t.c.primary} /> : null}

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
            <StatTile index={1} value={w.tests} label={`test · ${w.questions} soru`} icon="document-text" fg={t.c.primary} bg={t.c.primarySoft} />
            <StatTile
              index={2}
              value={w.pct === null ? '–' : `%${w.pct}`}
              label={`başarı${w.trend !== null ? ` (${w.trend >= 0 ? '+' : ''}${w.trend})` : ''}`}
              icon="stats-chart"
              fg={pctColor(t, w.pct)}
              bg={t.c.track}
            />
            <StatTile
              index={3}
              value={data.user?.streakDays ?? 0}
              label={`gün seri · ${levelForXp(data.user?.xp ?? 0)}. seviye`}
              icon="flame"
              fg={t.c.warning}
              bg={t.c.warningSoft}
            />
          </View>

          {data.tips.length ? (
            <Card>
              <Text style={styles.cardTitle}>Öneriler</Text>
              {data.tips.map((tip, i) => (
                <Text key={i} style={styles.tip}>
                  • {tip}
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
                  <ProgressBar pct={s.pct} color={pctColor(t, s.pct)} />
                </View>
              ))}
            </Card>
          ) : null}

          <Card>
            <Text style={styles.cardTitle}>Akıllı tekrar</Text>
            <Muted>{data.due ? `${data.due} soru tekrar bekliyor.` : 'Bekleyen tekrar yok.'}</Muted>
          </Card>

          <Button variant="ghost" icon="open-outline" label="Ayrıntılı rapor" onPress={() => openWeb('/veli', 'Veli paneli')} />
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: t.c.text },
  error: { color: t.c.danger, fontWeight: '600' },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs },
  day: { alignItems: 'center', gap: space.xs },
  dot: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: t.c.border },
  dotOn: { backgroundColor: t.c.success },
  dayName: { fontSize: 12, color: t.c.textMuted, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, padding: space.md, gap: 2 },
  statValue: { fontSize: font.title, fontWeight: '800', color: t.c.primary },
  tip: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  subject: { fontSize: font.body, fontWeight: '600', color: t.c.text },
}));
