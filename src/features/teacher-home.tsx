import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { watchMyClasses } from '@/lib/teacher';
import type { Classroom } from '@/shared/models/classroom';
import { font, space, tint } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Avatar, Button, Card, Hero, ListRow, Muted, Overlap, SectionTitle, StatTile } from '@/ui';
import { CreateClassSheet } from '@/features/create-class';
import { NotifBell } from '@/ui/notif-bell';

function gradeLabel(c: Classroom): string {
  return c.preschool ? 'Okul öncesi' : `${c.grade}. sınıf`;
}

export function TeacherHome() {
  const { profile, firebaseUser } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [classes, setClasses] = useState<Classroom[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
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
  const levels = new Set(active.map((c) => (c.preschool ? 'oo' : c.grade))).size;

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Hero
        title={`Merhaba ${name} Öğretmenim`.replace('  ', ' ')}
        subtitle={[profile?.school, profile?.branch].filter(Boolean).join(' · ') || 'Öğretmen paneli'}
        right={<NotifBell />}
      />
      <Overlap>
        <View style={s.row}>
          <StatTile
            index={0}
            value={classes === null ? '–' : active.length}
            label="aktif sınıf"
            icon="school"
            fg={t.c.primary}
            bg={t.c.primarySoft}
          />
          <StatTile
            index={1}
            value={classes === null ? '–' : levels}
            label="farklı sınıf düzeyi"
            icon="layers"
            fg={t.c.success}
            bg={t.c.successSoft}
          />
        </View>

        {classes === null && !error ? <ActivityIndicator color={t.c.primary} style={{ marginTop: space.lg }} /> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}

        {classes !== null && active.length === 0 ? (
          <Card index={2}>
            <Text style={s.cardTitle}>Henüz sınıfınız yok</Text>
            <Muted>Sınıf açtığınızda öğrencileriniz sınıf koduyla katılır, ilerlemelerini buradan izlersiniz.</Muted>
            <Button label="Sınıf aç" icon="add" onPress={() => setCreating(true)} />
          </Card>
        ) : null}

        {active.length > 0 ? <SectionTitle>Sınıflarım</SectionTitle> : null}
        {active.map((c, i) => {
          const tn = tint(t, i);
          return (
            <ListRow
              key={c.id}
              index={i + 2}
              title={c.name}
              subtitle={`${gradeLabel(c)} · Kod: ${c.joinCode}`}
              accessibilityLabel={`${c.name}, ${gradeLabel(c)}`}
              leading={<Avatar text={c.preschool ? 'OÖ' : String(c.grade)} fg={tn.fg} bg={tn.bg} />}
              onPress={() => router.push({ pathname: '/sinif/[id]', params: { id: c.id, name: c.name } })}
            />
          );
        })}

        {archived > 0 ? <Muted>{archived} arşivlenmiş sınıfın var.</Muted> : null}

        {active.length > 0 ? (
          <Button variant="ghost" icon="add-circle-outline" label="Yeni sınıf aç" onPress={() => setCreating(true)} />
        ) : null}
      </Overlap>
      <CreateClassSheet open={creating} onClose={() => setCreating(false)} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  error: { color: t.c.danger, fontWeight: '700' },
}));
