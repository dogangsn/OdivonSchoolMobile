import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { DuelHomeCard } from '@/features/duel/home-card';
import { LiveJoinBanner } from '@/features/live/join-banner';
import { useAuth } from '@/lib/auth';
import { dueReviewCount } from '@/lib/review';
import { currentStreak, goalProgress } from '@/shared/core/daily-goal';
import { isUnlimited } from '@/shared/core/entitlements';
import { levelForXp, levelProgress } from '@/shared/games/scoring';
import { isStudent } from '@/shared/models/user';
import { font, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import {
  Button,
  Card,
  Hero,
  IconBadge,
  Overlap,
  Pill,
  PressableScale,
  ProgressBar,
  SectionTitle,
  StatTile,
} from '@/ui';
import { NotifBell } from '@/ui/notif-bell';

export function StudentHome() {
  const { profile, firebaseUser } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [due, setDue] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const uid = firebaseUser?.uid;

  const loadDue = useCallback(async () => {
    if (!uid) return;
    try {
      setDue(await dueReviewCount(uid));
    } catch (err) {
      console.warn('[home] due count', err);
      setDue(null);
    }
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      loadDue();
    }, [loadDue])
  );

  const name = profile?.displayName?.split(' ')[0] || '';
  const xp = profile?.xp ?? 0;
  const level = levelForXp(xp);
  const goal = profile ? goalProgress(profile) : null;
  const streak = profile ? currentStreak(profile) : 0;
  const student = isStudent(profile);
  const pro = isUnlimited(profile);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ paddingBottom: space.xxl }}
      refreshControl={
        <RefreshControl
          tintColor={t.c.primary}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadDue();
            setRefreshing(false);
          }}
        />
      }>
      <Hero
        title={`Merhaba ${name}`.trim()}
        subtitle={profile?.grade ? `${profile.grade}. sınıf` : 'Bugün ne öğreniyoruz?'}
        right={
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <NotifBell />
            <Pill label={pro ? 'PRO' : 'ÜCRETSİZ'} fg="#fff" bg="rgba(255,255,255,0.22)" />
          </View>
        }
      />
      <Overlap>
        {student && profile?.classIds?.length ? <LiveJoinBanner classIds={profile.classIds} /> : null}
        {student ? <DuelHomeCard uid={uid} /> : null}
        {student ? (
          <View style={s.row}>
            <StatTile index={0} value={streak} label="günlük seri" icon="flame" fg={t.c.warning} bg={t.c.warningSoft} />
            <StatTile
              index={1}
              value={level}
              label={`seviye · ${xp} XP`}
              icon="trophy"
              fg={t.c.accent}
              bg={t.c.accentSoft}>
              <ProgressBar pct={levelProgress(xp)} color={t.c.accent} height={6} />
            </StatTile>
          </View>
        ) : null}

        {student && goal ? (
          <Card index={2}>
            <View style={s.head}>
              <IconBadge name="flag" fg={t.c.success} bg={t.c.successSoft} />
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Bugünkü hedef</Text>
                <Text style={s.sub}>
                  {goal.done} / {goal.goal} soru
                </Text>
              </View>
              <Text style={[s.pct, { color: t.c.success }]}>%{Math.round(goal.pct)}</Text>
            </View>
            <ProgressBar pct={goal.pct} color={t.c.success} />
            <Button label="Soru çöz" icon="play" onPress={() => router.push('/test')} />
          </Card>
        ) : null}

        <Card index={3}>
          <View style={s.head}>
            <IconBadge name="repeat" fg={t.c.info} bg={t.c.infoSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Günün tekrarı</Text>
              <Text style={s.sub}>
                {due === null
                  ? 'Tekrar kartların yükleniyor.'
                  : due === 0
                    ? 'Bugün tekrar edecek kartın yok. Harika!'
                    : `${due} kartın tekrar zamanı geldi.`}
              </Text>
            </View>
          </View>
          <Button variant="ghost" label="Tekrara başla" icon="arrow-forward" onPress={() => router.push('/tekrar')} />
        </Card>

        <SectionTitle>Hızlı başla</SectionTitle>
        <View style={s.row}>
          <Quick
            index={4}
            icon="game-controller"
            label="Oyunlar"
            fg={t.c.accent}
            bg={t.c.accentSoft}
            onPress={() => router.push('/oyunlar')}
          />
          <Quick
            index={5}
            icon="document-text"
            label="Deneme"
            fg={t.c.primary}
            bg={t.c.primarySoft}
            onPress={() => router.push('/deneme')}
          />
          <Quick
            index={6}
            icon="locate"
            label="Radar"
            fg={t.c.danger}
            bg={t.c.dangerSoft}
            onPress={() => router.push('/radar')}
          />
        </View>
        <View style={s.row}>
          <Quick
            index={7}
            icon="trophy"
            label="Lig"
            fg={t.c.warning}
            bg={t.c.warningSoft}
            onPress={() => router.push('/lig')}
          />
          <Quick
            index={8}
            icon="people"
            label="Arkadaşlar"
            fg={t.c.info}
            bg={t.c.infoSoft}
            onPress={() => router.push('/arkadaslar')}
          />
          <Quick
            index={9}
            icon="repeat"
            label="Tekrar"
            fg={t.c.success}
            bg={t.c.successSoft}
            onPress={() => router.push('/tekrar')}
          />
        </View>
      </Overlap>
    </ScrollView>
  );
}

function Quick(p: {
  index: number;
  icon: 'game-controller' | 'document-text' | 'locate' | 'trophy' | 'people' | 'repeat';
  label: string;
  fg: string;
  bg: string;
  onPress: () => void;
}) {
  const s = useStyles();
  return (
    <View style={{ flex: 1 }}>
      <PressableScale accessibilityRole="button" accessibilityLabel={p.label} onPress={p.onPress}>
        <Card index={p.index} style={s.quick}>
          <IconBadge name={p.icon} fg={p.fg} bg={p.bg} />
          <Text style={s.quickLabel}>{p.label}</Text>
        </Card>
      </PressableScale>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  sub: { fontSize: font.small, color: t.c.textMuted, marginTop: 2 },
  pct: { fontSize: font.h2, fontWeight: '900' },
  quick: { alignItems: 'center', paddingVertical: space.lg },
  quickLabel: { fontSize: font.small, fontWeight: '800', color: t.c.text },
}));
