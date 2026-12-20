import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { watchAttempts } from '@/lib/panel';
import type { TestAttempt } from '@/shared/models/test-attempt';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, ListRow, Muted, StatTile } from '@/ui';

/** Test Geçmişim (web /panel/gecmis): tüm testler, ortalama ve en iyi başarı. */
export default function HistoryScreen() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [list, setList] = useState<TestAttempt[] | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => (profile?.uid ? watchAttempts(profile.uid, setList) : undefined), [profile?.uid]);

  const filtered = useMemo(() => {
    const term = search.toLocaleLowerCase('tr').trim();
    return (list ?? []).filter(
      (a) =>
        !term || a.subject?.toLocaleLowerCase('tr').includes(term) || a.level?.toLocaleLowerCase('tr').includes(term)
    );
  }, [list, search]);

  if (list === null)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.background }}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );

  const avg = list.length ? Math.round(list.reduce((n, a) => n + (a.successRate || 0), 0) / list.length) : 0;
  const best = list.length ? Math.max(...list.map((a) => a.successRate || 0)) : 0;
  const date = (ms: number) =>
    new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  const tone = (r: number) => (r >= 70 ? t.c.success : r >= 40 ? t.c.warning : t.c.danger);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      {list.length === 0 ? (
        <Card>
          <Text style={s.title}>Henüz test çözmedin</Text>
          <Muted>Tamamladığın testler, başarı oranların ve gelişimin burada görünecek.</Muted>
          <Button label="Test çöz" icon="play" onPress={() => router.push('/test')} />
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <StatTile
              index={0}
              value={list.length}
              label="Toplam test"
              icon="document-text"
              fg={t.c.primary}
              bg={t.c.primarySoft}
            />
            <StatTile
              index={1}
              value={`%${avg}`}
              label="Ortalama"
              icon="analytics"
              fg={t.c.success}
              bg={t.c.successSoft}
            />
            <StatTile index={2} value={`%${best}`} label="En iyi" icon="trophy" fg={t.c.warning} bg={t.c.warningSoft} />
          </View>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Ders veya seviyeye göre ara"
            placeholderTextColor={t.c.textFaint}
            style={s.input}
            accessibilityLabel="Ara"
          />
          <Text style={s.small}>{filtered.length} kayıt</Text>
          {filtered.map((a, i) => (
            <ListRow
              key={a.id}
              index={Math.min(i, 12)}
              title={a.subject || 'Test'}
              subtitle={`${date(a.startedAt)} · ${a.correctCount}/${a.totalCount} doğru`}
              leading={
                <View style={[s.rate, { borderColor: tone(a.successRate) }]}>
                  <Text style={[s.rateText, { color: tone(a.successRate) }]}>%{a.successRate}</Text>
                </View>
              }
              trailing={<Text style={[s.small, { color: t.c.primary }]}>Tekrar çöz</Text>}
              onPress={() => router.push({ pathname: '/test/[id]', params: { id: a.categoryId } })}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  rate: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  rateText: { fontSize: 13, fontWeight: '900' },
}));
