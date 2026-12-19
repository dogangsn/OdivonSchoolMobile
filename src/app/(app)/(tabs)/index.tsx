import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { dueReviewCount } from '@/lib/review';
import { SECTIONS } from '@/lib/sections';
import { currentStreak, goalProgress } from '@/shared/core/daily-goal';
import { isUnlimited } from '@/shared/core/entitlements';
import { levelForXp, levelProgress } from '@/shared/games/scoring';
import { isStudent } from '@/shared/models/user';
import { colors, font, space } from '@/theme';
import { Button, Card, Muted, ProgressBar } from '@/ui';
import { openSection } from '@/ui/section-list';

export default function HomeScreen() {
  const { profile, firebaseUser } = useAuth();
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

  const name = profile?.displayName?.split(' ')[0] || 'Merhaba';
  const xp = profile?.xp ?? 0;
  const level = levelForXp(xp);
  const goal = profile ? goalProgress(profile) : null;
  const streak = profile ? currentStreak(profile) : 0;
  const student = isStudent(profile);
  const section = (id: string) => SECTIONS.find((s) => s.id === id)!;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadDue();
            setRefreshing(false);
          }}
        />
      }>
      <View style={{ gap: space.xs }}>
        <Text style={styles.hello}>Merhaba {name}</Text>
        <Muted>
          {profile?.grade ? `${profile.grade}. sınıf · ` : ''}
          {isUnlimited(profile) ? 'Pro' : 'Ücretsiz plan'}
        </Muted>
      </View>

      {student ? (
        <View style={styles.row}>
          <Card style={styles.stat}>
            <Text style={styles.statValue}>{streak}</Text>
            <Muted>günlük seri</Muted>
          </Card>
          <Card style={styles.stat}>
            <Text style={styles.statValue}>{level}</Text>
            <Muted>seviye · {xp} XP</Muted>
            <ProgressBar pct={levelProgress(xp)} color={colors.accent} />
          </Card>
        </View>
      ) : null}

      {student && goal ? (
        <Card>
          <Text style={styles.cardTitle}>Bugünkü hedef</Text>
          <Muted>
            {goal.done} / {goal.goal} soru
          </Muted>
          <ProgressBar pct={goal.pct} color={colors.success} />
          <Button label="Soru çöz" onPress={() => openSection(section('soru-coz'))} />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.cardTitle}>Günün tekrarı</Text>
        <Muted>
          {due === null
            ? 'Tekrar kartların yükleniyor.'
            : due === 0
              ? 'Bugün tekrar edecek kartın yok. Harika!'
              : `${due} kartın tekrar zamanı geldi.`}
        </Muted>
        <Button variant="ghost" label="Tekrara başla" onPress={() => openSection(section('tekrar'))} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg },
  hello: { fontSize: font.big, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', gap: space.md },
  stat: { flex: 1 },
  statValue: { fontSize: font.big, fontWeight: '800', color: colors.primary },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
});
