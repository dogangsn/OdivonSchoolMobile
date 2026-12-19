import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { categoriesByLevel } from '@/lib/study';
import { KPSS_HIDDEN } from '@/shared/core/kpss';
import { LEVEL_GRADES, type EducationLevel, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space, tint } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Avatar, ListRow, Muted, PressableScale, Segmented } from '@/ui';

const LEVELS: { value: EducationLevel; label: string }[] = [
  { value: 'ilkokul', label: 'İlkokul' },
  { value: 'ortaokul', label: 'Ortaokul' },
  { value: 'lise', label: 'Lise' },
  { value: 'kpss', label: 'KPSS' },
];

function gradeLabel(c: TestCategory): string {
  if (!c.grades?.length) return `Konu ${c.order}`;
  if (c.grades.length === 1) return `${c.grades[0]}. sınıf`;
  return `${c.grades[0]}-${c.grades[c.grades.length - 1]}. sınıf`;
}

/** Konu seçimi (web /kategoriler): kademe, sınıf, derse göre konular. */
export default function CategorySelect() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const startLevel = (profile?.gradeLevel && LEVELS.some((l) => l.value === profile.gradeLevel) ? profile.gradeLevel : 'ortaokul') as EducationLevel;
  const [level, setLevel] = useState<EducationLevel>(startLevel);
  const [grade, setGrade] = useState<number | null>(
    profile?.grade && LEVEL_GRADES[startLevel].includes(profile.grade) ? profile.grade : null
  );
  const [list, setList] = useState<TestCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setList(null);
    setError(null);
    categoriesByLevel(level)
      .then((l) => live && setList(l))
      .catch(() => live && setError('Konular yüklenemedi. İnternet bağlantını kontrol et.'));
    return () => {
      live = false;
    };
  }, [level]);

  const groups = useMemo(() => {
    const shown = (list ?? []).filter((c) => (level === 'kpss' && !KPSS_HIDDEN.has(c.id)) || !!c.outcomes?.length);
    const byGrade = grade === null ? shown : shown.filter((c) => !c.grades || c.grades.includes(grade));
    const m = new Map<string, TestCategory[]>();
    for (const c of byGrade) m.set(c.subject, [...(m.get(c.subject) ?? []), c]);
    return [...m].map(([subject, items]) => ({ subject, items }));
  }, [list, level, grade]);

  const grades = LEVEL_GRADES[level];
  let n = 0;

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <Segmented
        value={level}
        options={LEVELS}
        onChange={(v) => {
          setLevel(v);
          setGrade(null);
        }}
      />
      {grades.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {[null, ...grades].map((g) => {
            const on = g === grade;
            return (
              <PressableScale
                key={String(g)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setGrade(g)}
                style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                <Text style={[s.chipText, on && { color: '#fff' }]}>{g === null ? 'Tümü' : `${g}. sınıf`}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      ) : null}

      {list === null && !error ? <ActivityIndicator color={t.c.primary} style={{ marginTop: space.xl }} /> : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {list !== null && groups.length === 0 ? <Muted>Bu seçimde konu yok.</Muted> : null}

      {groups.map((g, gi) => (
        <View key={g.subject} style={{ gap: space.sm }}>
          <Appear index={n++}>
            <Text style={s.subject}>{g.subject}</Text>
          </Appear>
          {g.items.map((c) => {
            const tn = tint(t, gi);
            return (
              <ListRow
                key={c.id}
                index={n++}
                title={c.topic}
                subtitle={`${gradeLabel(c)}${c.outcomes?.length ? ` · ${c.outcomes.length} kazanım` : ''}`}
                leading={<Avatar text={c.subject.slice(0, 1)} fg={tn.fg} bg={tn.bg} size={40} />}
                onPress={() => router.push({ pathname: '/test/[id]', params: { id: c.id, title: c.topic } })}
              />
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1.5, borderColor: t.c.border, backgroundColor: t.c.surface },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  subject: { fontSize: font.h3, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  error: { color: t.c.danger, fontWeight: '700' },
}));
