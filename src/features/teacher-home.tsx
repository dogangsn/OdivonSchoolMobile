import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { watchMyClasses } from '@/lib/teacher';
import type { Classroom } from '@/shared/models/classroom';
import { colors, font, radius, space } from '@/theme';
import { Button, Card, Muted } from '@/ui';
import { openWeb } from '@/ui/section-list';

function gradeLabel(c: Classroom): string {
  return c.preschool ? 'Okul öncesi' : `${c.grade}. sınıf`;
}

export function TeacherHome() {
  const { profile, firebaseUser } = useAuth();
  const [classes, setClasses] = useState<Classroom[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!uid) return;
    return watchMyClasses(uid, setClasses, (err) => {
      console.warn('[teacher] classes', err);
      setError('Sınıflar yüklenemedi.');
    });
  }, [uid]);

  const active = (classes ?? []).filter((c) => !c.archived);
  const archived = (classes ?? []).length - active.length;
  const name = profile?.displayName?.split(' ')[0] ?? '';

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={{ gap: space.xs }}>
        <Text style={styles.hello}>Merhaba {name} Öğretmenim</Text>
        <Muted>
          {profile?.school ? `${profile.school} · ` : ''}
          {profile?.branch ?? 'Öğretmen paneli'}
        </Muted>
      </View>

      {classes === null && !error ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {classes !== null && active.length === 0 ? (
        <Card>
          <Text style={styles.cardTitle}>Henüz sınıfınız yok</Text>
          <Muted>Sınıf açtığınızda öğrencileriniz sınıf koduyla katılır, ilerlemelerini buradan izlersiniz.</Muted>
          <Button label="Sınıf aç" onPress={() => openWeb('/ogretmen', 'Sınıf aç')} />
        </Card>
      ) : null}

      {active.map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          accessibilityLabel={`${c.name}, ${gradeLabel(c)}`}
          onPress={() => router.push({ pathname: '/sinif/[id]', params: { id: c.id, name: c.name } })}
          style={({ pressed }) => [styles.classCard, pressed && { opacity: 0.85 }]}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{c.preschool ? 'OÖ' : c.grade}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.className}>{c.name}</Text>
            <Muted>
              {gradeLabel(c)} · Kod: {c.joinCode}
            </Muted>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ))}

      {archived > 0 ? <Muted>{archived} arşivlenmiş sınıf web panelinde.</Muted> : null}

      {active.length > 0 ? (
        <Button variant="ghost" label="Yeni sınıf aç (web)" onPress={() => openWeb('/ogretmen', 'Sınıflarım')} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md },
  hello: { fontSize: font.title, fontWeight: '800', color: colors.text },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  error: { color: colors.danger, fontWeight: '600' },
  classCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.primary, fontWeight: '800', fontSize: font.h2 },
  className: { fontSize: font.body, fontWeight: '700', color: colors.text },
});
