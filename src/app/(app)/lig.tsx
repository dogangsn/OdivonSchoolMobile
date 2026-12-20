import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { watchLeague } from '@/lib/panel';
import {
  isoWeekId,
  LEAGUE_TIERS,
  nextTierMeta,
  tierForTotalXp,
  tierMeta,
  type LeagueTier,
  type WeeklyLeagueEntry,
} from '@/shared/core/weekly-league';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, Card, Muted, PressableScale, ProgressBar } from '@/ui';

/** Haftalık XP Ligleri (web /lig): Bronz'dan Elmas'a, her ligde haftanın ilk 30'u. */
export default function LeagueScreen() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const xp = profile?.xp ?? 0;
  const mine = tierMeta(tierForTotalXp(xp));
  const next = nextTierMeta(mine.id);
  const [tier, setTier] = useState<LeagueTier>(mine.id);
  const [entries, setEntries] = useState<WeeklyLeagueEntry[] | null>(null);

  useEffect(() => {
    setEntries(null);
    return watchLeague(tier, setEntries);
  }, [tier]);

  const pct = next
    ? Math.min(100, Math.max(0, Math.round(((xp - mine.minTotalXp) / (next.minTotalXp - mine.minTotalXp)) * 100)))
    : 100;
  const active = tierMeta(tier);

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <Muted>Haftalık Bireysel Lig · {isoWeekId()}. Test çöz, oyun oyna, XP topla; haftalık ilk 10'a gir!</Muted>
      {profile ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Text style={{ fontSize: 40 }}>{mine.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{mine.label}</Text>
              <Muted>Toplam XP: {xp}</Muted>
            </View>
          </View>
          {next ? (
            <>
              <Text style={s.small}>
                {next.label} için kalan: {Math.max(0, next.minTotalXp - xp)} XP
              </Text>
              <ProgressBar pct={pct} height={8} />
            </>
          ) : (
            <Text style={[s.small, { color: t.c.info }]}>💎 Zirvedesin: Elmas Ligi!</Text>
          )}
          <Button label="XP kazan" icon="flash" onPress={() => router.push('/test')} />
        </Card>
      ) : null}

      <View style={s.tabs}>
        {LEAGUE_TIERS.map((x) => {
          const on = x.id === tier;
          return (
            <PressableScale
              key={x.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setTier(x.id)}
              style={[s.tab, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
              <Text style={[s.tabText, on && { color: '#fff' }]}>
                {x.emoji} {x.label.replace(' Ligi', '')}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {entries === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : entries.length === 0 ? (
        <Card>
          <Muted>Bu hafta {active.label} sıralamasında henüz kayıt yok. İlk testi çözerek liderliği kap!</Muted>
        </Card>
      ) : (
        entries.map((e, i) => {
          const me = e.uid === profile?.uid;
          return (
            <Appear key={e.uid} index={i}>
              <View
                style={[
                  s.row,
                  i < 3 && { backgroundColor: t.c.warningSoft },
                  me && { borderColor: t.c.primary, borderWidth: 1.5 },
                ]}>
                <Text style={s.rank}>{['🥇', '🥈', '🥉'][i] ?? i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, me && { color: t.c.primary }]} numberOfLines={1}>
                    {e.name}
                    {me ? ' (sen)' : ''}
                  </Text>
                  {e.grade ? <Text style={s.small}>{e.grade}. Sınıf</Text> : null}
                </View>
                <Text style={s.xp}>{e.weeklyXp} XP</Text>
              </View>
            </Appear>
          );
        })
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  tabText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  rank: { width: 32, textAlign: 'center', fontSize: 18, fontWeight: '900', color: t.c.textMuted },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  xp: { fontSize: font.body, fontWeight: '900', color: t.c.primary },
}));
