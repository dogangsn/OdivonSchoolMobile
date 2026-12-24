import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';

import { router } from 'expo-router';

import { ChildFriends } from '@/features/parent/child-friends';
import { ChildSchool } from '@/features/parent/child-school';
import { loadChildDetails, loadChildOverview, type ChildDetails, type ChildOverview } from '@/lib/parent';
import { levelForXp } from '@/shared/games/scoring';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, StatTile } from '@/ui';

const dateLabel = (at: number) => new Date(at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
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
  const [more, setMore] = useState<ChildDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const t = useTheme();
  const styles = useStyles();

  const load = useCallback(async () => {
    try {
      setError(null);
      const o = await loadChildOverview(uid);
      setData(o);
      setMore(await loadChildDetails(uid, o.user, o.weak));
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

      {data && more ? (
        <Muted>
          {more.minik ? 'Okul öncesi (Minik)' : data.user?.gradeLevel ? `${data.user.gradeLevel}. sınıf` : 'Öğrenci'} ·{' '}
          {more.premium ? 'Pro üye' : 'Ücretsiz paket'}
        </Muted>
      ) : null}

      {more?.minik ? (
        <>
          <View style={styles.stats}>
            <StatTile
              index={1}
              value={more.minik.stars}
              label="yıldız"
              icon="star"
              fg={t.c.warning}
              bg={t.c.warningSoft}
            />
            <StatTile
              index={2}
              value={more.minik.minutes}
              label="dakika (7 gün)"
              icon="time"
              fg={t.c.primary}
              bg={t.c.primarySoft}
            />
            <StatTile
              index={3}
              value={more.minik.activeDays}
              label="gün oynadı"
              icon="calendar"
              fg={t.c.success}
              bg={t.c.successSoft}
            />
          </View>
          <Card>
            <Text style={styles.cardTitle}>Minik etkinlikleri</Text>
            {more.minik.acts.map((x) => (
              <View key={x.a.id} style={styles.rowBetween}>
                <Text style={styles.subject}>
                  {x.a.emoji} {x.a.title} <Text style={styles.faint}>{x.a.area}</Text>
                </Text>
                <Muted>
                  {x.played} kez · {'★'.repeat(Math.min(3, x.best))}
                  {'☆'.repeat(Math.max(0, 3 - x.best))}
                </Muted>
              </View>
            ))}
          </Card>
          <Card>
            <Text style={styles.cardTitle}>
              💡 Bu hafta evde: {more.minik.suggest.emoji} {more.minik.suggest.title}
            </Text>
            <Text style={styles.tip}>{more.minik.suggest.home}</Text>
            <Muted>
              Günlük oyun süresini ve sesi, çocuğunuzun cihazında Minik ekranındaki “Veli köşesi”nden
              ayarlayabilirsiniz.
            </Muted>
          </Card>
        </>
      ) : null}

      {data && w && !more?.minik ? (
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
            <StatTile
              index={1}
              value={w.tests}
              label={`test · ${w.questions} soru`}
              icon="document-text"
              fg={t.c.primary}
              bg={t.c.primarySoft}
            />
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

          {more ? (
            <Card>
              <Text style={styles.cardTitle}>Zorlandığı kazanımlar</Text>
              {more.premium ? (
                more.weak.length ? (
                  more.weak.map((k) => (
                    <View key={k.code} style={styles.weak}>
                      <Text style={[styles.weakPct, { color: pctColor(t, k.pct) }]}>%{k.pct}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.subject}>{k.text}</Text>
                        <Text style={styles.faint}>
                          {k.topic ? `${k.topic} · ` : ''}
                          {k.code}
                        </Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Muted>Şu an zayıf kazanım görünmüyor. 🎉</Muted>
                )
              ) : (
                <>
                  <Muted>
                    🔒 {more.weak.length ? `${more.weak.length} kazanımda zorlanıyor.` : 'Kazanım bazında analiz'}{' '}
                    Ayrıntılar Pro pakette. Paketi çocuğunuzun hesabıyla giriş yaparak alabilirsiniz.
                  </Muted>
                  <Button
                    label="Pro'yu incele"
                    icon="sparkles-outline"
                    variant="ghost"
                    onPress={() => router.push('/fiyatlandirma')}
                  />
                </>
              )}
            </Card>
          ) : null}

          <Card>
            <Text style={styles.cardTitle}>Akıllı tekrar</Text>
            <Muted>{data.due ? `🧠 ${data.due} soru tekrar bekliyor.` : 'Bekleyen tekrar yok.'}</Muted>
          </Card>

          {more && (more.denemeler.length || more.weekly.length) ? (
            <Card>
              <Text style={styles.cardTitle}>
                📝 Deneme sonuçları
                {more.denemeler.some((d) => d.isNew) ? `  · ${more.denemeler.filter((d) => d.isNew).length} yeni` : ''}
              </Text>
              {more.denemeler.map((d) => (
                <View key={d.id} style={[styles.deneme, d.isNew && { borderColor: t.c.primary }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.subject, { flex: 1 }]} numberOfLines={1}>
                      {d.icon} {d.title}
                    </Text>
                    <Text style={styles.faint}>{dateLabel(d.finishedAt)}</Text>
                  </View>
                  <Text style={styles.subject}>
                    <Text style={{ color: t.c.primary, fontWeight: '900' }}>{d.net} net</Text>{' '}
                    <Text style={styles.faint}>
                      {d.correct}D {d.wrong}Y {d.empty}B / {d.total}
                      {d.score
                        ? ` · ${d.scoreKind === 'lgs' ? 'LGS puanı' : d.scoreKind === 'kpss' ? 'KPSS P3' : 'TYT puanı'} ${d.score}`
                        : ''}
                    </Text>
                    {d.delta !== null ? (
                      <Text
                        style={{
                          color: d.delta > 0 ? t.c.success : d.delta < 0 ? t.c.danger : t.c.textMuted,
                          fontWeight: '800',
                        }}>
                        {'  '}
                        {d.delta > 0 ? '▲ +' : d.delta < 0 ? '▼ ' : ''}
                        {d.delta} net
                      </Text>
                    ) : null}
                  </Text>
                  {d.weak.length ? <Text style={styles.faint}>Çalışması gereken: {d.weak.join(', ')}</Text> : null}
                  {d.rushed >= 3 ? (
                    <Text style={styles.faint}>
                      ⚡ {d.rushed} soruyu acele edip yanlış yapmış; soruyu sonuna kadar okumasını hatırlatabilirsiniz.
                    </Text>
                  ) : null}
                </View>
              ))}
              {more.weekly.map((m) => (
                <View key={m.examId} style={styles.deneme}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subject}>🏆 Haftalık deneme · {m.week}</Text>
                    <Text style={styles.faint}>{dateLabel(m.createdAt)}</Text>
                  </View>
                  <Text style={styles.subject}>
                    <Text style={{ color: t.c.primary, fontWeight: '900' }}>{m.net} net</Text>{' '}
                    <Text style={styles.faint}>
                      {m.correct}D {m.wrong}Y {m.empty}B
                    </Text>
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          <ChildSchool
            childUid={uid}
            childName={data.user?.displayName ?? name ?? ''}
            classIds={data.user?.classIds ?? []}
          />
          <ChildFriends childUid={uid} childName={data.user?.displayName ?? name ?? ''} />

          {more?.lastTests.length ? (
            <Card>
              <Text style={styles.cardTitle}>Son testler</Text>
              {more.lastTests.map((a) => (
                <View key={a.id} style={styles.rowBetween}>
                  <Text style={styles.faint}>{dateLabel(a.startedAt)}</Text>
                  <Text style={[styles.subject, { flex: 1 }]} numberOfLines={1}>
                    {a.subject}
                  </Text>
                  <Text style={{ fontWeight: '900', color: pctColor(t, a.successRate) }}>
                    {a.correctCount}/{a.totalCount}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}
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
  faint: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  weak: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 4 },
  weakPct: { fontSize: font.h3, fontWeight: '900', width: 52 },
  deneme: { gap: 2, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: t.c.border },
}));
