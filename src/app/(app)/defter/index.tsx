import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { NOTE_SWATCH } from '@/features/notebook';
import { SUBJECT_ICONS, noteIndex, watchMyNotes, type MyNote, type NoteSummary } from '@/lib/notebook';
import { LEVEL_GRADES, levelForGrade, type EducationLevel } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, SectionTitle, Segmented } from '@/ui';

const LEVELS: { id: EducationLevel; label: string }[] = [
  { id: 'ilkokul', label: 'İlkokul' },
  { id: 'ortaokul', label: 'Ortaokul' },
  { id: 'lise', label: 'Lise' },
];

/** Defter Notları (web /defter-notlari): MEB tema notları ve kendi notların. */
export default function NotebookList() {
  const params = useLocalSearchParams<{ bolum?: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const own = profile?.grade && profile.grade >= 1 && profile.grade <= 12 ? profile.grade : null;

  const [section, setSection] = useState<'meb' | 'notlarim'>(params.bolum === 'notlarim' ? 'notlarim' : 'meb');
  const [all, setAll] = useState<NoteSummary[] | null>(null);
  const [error, setError] = useState(false);
  const [level, setLevel] = useState<EducationLevel>(own ? levelForGrade(own) : 'ilkokul');
  const [grade, setGrade] = useState<number | null>(own);
  const [subject, setSubject] = useState('');
  const [search, setSearch] = useState('');
  const [mine, setMine] = useState<MyNote[] | null>(null);

  const load = () => {
    setError(false);
    noteIndex()
      .then(setAll)
      .catch(() => setError(true));
  };
  useEffect(load, []);
  // Profil sonradan gelirse öğrencinin kendi sınıfında aç (bir kez).
  const picked = useRef(!!own);
  useEffect(() => {
    if (picked.current || !own) return;
    picked.current = true;
    setLevel(levelForGrade(own));
    setGrade(own);
  }, [own]);
  useEffect(() => (profile?.uid ? watchMyNotes(profile.uid, setMine) : undefined), [profile?.uid]);

  const subjects = useMemo(
    () =>
      [
        ...new Set(
          (all ?? []).filter((n) => n.level === level && (grade === null || n.grade === grade)).map((n) => n.subject)
        ),
      ].sort((a, b) => a.localeCompare(b, 'tr')),
    [all, level, grade]
  );
  const groups = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    const rows = (all ?? []).filter(
      (n) =>
        (q || n.level === level) &&
        (q || grade === null || n.grade === grade) &&
        (q || !subject || n.subject === subject) &&
        (!q || `${n.title} ${n.subject} ${n.grade}. sınıf ${n.intro}`.toLocaleLowerCase('tr').includes(q))
    );
    const map = new Map<string, { key: string; grade: number; subject: string; notes: NoteSummary[] }>();
    for (const n of rows) {
      const key = `${n.grade}-${n.subject}`;
      if (!map.has(key)) map.set(key, { key, grade: n.grade, subject: n.subject, notes: [] });
      map.get(key)!.notes.push(n);
    }
    for (const g of map.values()) g.notes.sort((a, b) => a.order - b.order);
    return [...map.values()];
  }, [all, level, grade, subject, search]);

  const myFiltered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    return (mine ?? []).filter(
      (n) => !q || `${n.title} ${n.subject} ${n.grade ?? ''} ${n.body}`.toLocaleLowerCase('tr').includes(q)
    );
  }, [mine, search]);

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </PressableScale>
  );

  const preview = (body: string) =>
    body
      .split('\n')
      .map((l) => l.replace(/^\s*(#{1,3}|[-*•]|!)\s*/, '').trim())
      .filter(Boolean)
      .join(' · ')
      .slice(0, 140);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { value: 'meb', label: 'MEB tema notları', icon: 'book-outline' },
          { value: 'notlarim', label: 'Notlarım', icon: 'create-outline' },
        ]}
      />
      <View style={s.search}>
        <Ionicons name="search" size={18} color={t.c.textFaint} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={section === 'meb' ? 'Konu ara (ör. kesirler)' : 'Notlarında ara'}
          placeholderTextColor={t.c.textFaint}
          style={s.searchInput}
          returnKeyType="search"
        />
      </View>

      {section === 'meb' ? (
        <>
          {!search ? (
            <>
              <View style={s.wrap}>
                {LEVELS.map((l) => (
                  <Chip
                    key={l.id}
                    label={l.label}
                    on={l.id === level}
                    onPress={() => {
                      setLevel(l.id);
                      setGrade(null);
                      setSubject('');
                    }}
                  />
                ))}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                <Chip label="Tüm sınıflar" on={grade === null} onPress={() => setGrade(null)} />
                {LEVEL_GRADES[level].map((g) => (
                  <Chip
                    key={g}
                    label={`${g}. sınıf`}
                    on={g === grade}
                    onPress={() => {
                      setGrade(g);
                      setSubject('');
                    }}
                  />
                ))}
              </ScrollView>
              {subjects.length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                  <Chip label="Tüm dersler" on={!subject} onPress={() => setSubject('')} />
                  {subjects.map((x) => (
                    <Chip
                      key={x}
                      label={`${SUBJECT_ICONS[x] ?? '📘'} ${x}`}
                      on={x === subject}
                      onPress={() => setSubject(x)}
                    />
                  ))}
                </ScrollView>
              ) : null}
            </>
          ) : null}
          {error ? (
            <Card>
              <Muted>Notlar yüklenemedi. İnternet bağlantını kontrol et.</Muted>
              <Button variant="ghost" label="Tekrar dene" icon="refresh" onPress={load} />
            </Card>
          ) : all === null ? (
            <ActivityIndicator color={t.c.primary} />
          ) : !groups.length ? (
            <Muted>Aramana uygun not bulunamadı.</Muted>
          ) : (
            groups.map((g) => (
              <View key={g.key} style={{ gap: space.sm }}>
                <SectionTitle>
                  {SUBJECT_ICONS[g.subject] ?? '📘'} {g.grade}. Sınıf {g.subject}
                </SectionTitle>
                <Card>
                  {g.notes.map((n, i) => (
                    <PressableScale
                      key={n.slug}
                      onPress={() => router.push({ pathname: '/defter/[slug]', params: { slug: n.slug } })}
                      style={[s.noteRow, i > 0 && { borderTopWidth: 1, borderTopColor: t.c.border }]}>
                      <Text style={s.order}>{n.order}</Text>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={s.noteTitle}>{n.title}</Text>
                        <Text style={s.noteIntro} numberOfLines={2}>
                          {n.hasNote ? n.intro : 'Özet hazırlanıyor · kavramlar ve kazanımlar'}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={t.c.textFaint} />
                    </PressableScale>
                  ))}
                </Card>
              </View>
            ))
          )}
        </>
      ) : (
        <>
          <Button
            label="Yeni not yaz"
            icon="add"
            onPress={() => router.push({ pathname: '/defter/notlarim/[id]', params: { id: 'yeni' } })}
          />
          {mine === null ? (
            <ActivityIndicator color={t.c.primary} />
          ) : !myFiltered.length ? (
            <Muted>
              {mine.length
                ? 'Aramana uygun not yok.'
                : 'Henüz notun yok. Ders anlatılırken ya da konu çalışırken kendi notlarını buraya yazabilirsin.'}
            </Muted>
          ) : (
            myFiltered.map((n) => (
              <PressableScale
                key={n.id}
                onPress={() => router.push({ pathname: '/defter/notlarim/[id]', params: { id: n.id } })}
                style={[s.myNote, { borderLeftColor: NOTE_SWATCH[n.color] ?? NOTE_SWATCH.sari }]}>
                <Text style={s.noteTitle}>{n.title || 'Başlıksız not'}</Text>
                <Text style={s.small}>
                  {[
                    n.subject,
                    n.grade ? `${n.grade}. sınıf` : '',
                    new Date(n.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                {n.body ? (
                  <Text style={s.noteIntro} numberOfLines={2}>
                    {preview(n.body)}
                  </Text>
                ) : null}
              </PressableScale>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: font.body, color: t.c.text },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  order: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    backgroundColor: t.c.primarySoft,
    color: t.c.primary,
    fontWeight: '900',
    overflow: 'hidden',
  },
  noteTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  noteIntro: { fontSize: font.small, color: t.c.textMuted, lineHeight: 18 },
  small: { fontSize: 12, fontWeight: '700', color: t.c.textMuted },
  myNote: {
    backgroundColor: t.c.surface,
    borderRadius: radius.md,
    padding: space.md,
    gap: 4,
    borderLeftWidth: 6,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
}));
