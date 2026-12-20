import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { COVERS, readyCatalog, recentBooks, type BookProgress, type LibraryBook } from '@/lib/library';
import { SUBJECT_ICONS } from '@/lib/notebook';
import { LEVEL_GRADES, levelForGrade, type EducationLevel } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, ProgressBar, SectionTitle } from '@/ui';

const LEVELS: { id: EducationLevel; label: string }[] = [
  { id: 'ilkokul', label: 'İlkokul' },
  { id: 'ortaokul', label: 'Ortaokul' },
  { id: 'lise', label: 'Lise' },
];

/** Akıllı Kütüphane (web /kutuphane): MEB ders kitapları, uygulamanın içinde sayfa sayfa. */
export default function LibraryList() {
  const q = useLocalSearchParams<{ sinif?: string; ders?: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const qGrade = Number(q.sinif);
  const start =
    qGrade >= 1 && qGrade <= 12
      ? qGrade
      : profile?.grade && profile.grade >= 1 && profile.grade <= 12
        ? profile.grade
        : null;

  const [books, setBooks] = useState<LibraryBook[] | null>(null);
  const [error, setError] = useState(false);
  const [recent, setRecent] = useState<(BookProgress & { book: LibraryBook })[]>([]);
  const [level, setLevel] = useState<EducationLevel>(start ? levelForGrade(start) : 'ilkokul');
  const [grade, setGrade] = useState<number | null>(start);
  const [subject, setSubject] = useState(q.ders ?? '');
  const [search, setSearch] = useState('');
  const picked = useRef(!!start);

  const load = () => {
    setError(false);
    readyCatalog()
      .then(setBooks)
      .catch(() => setError(true));
  };
  useEffect(load, []);
  useEffect(() => {
    const g = profile?.grade;
    if (picked.current || !g || g < 1 || g > 12) return;
    picked.current = true;
    setLevel(levelForGrade(g));
    setGrade(g);
  }, [profile?.grade]);

  useFocusEffect(
    useCallback(() => {
      if (!profile?.uid || !books) return;
      recentBooks(profile.uid).then((r) =>
        setRecent(r.map((p) => ({ ...p, book: books.find((b) => b.id === p.bookId)! })).filter((p) => !!p.book))
      );
    }, [profile?.uid, books])
  );

  const subjects = useMemo(
    () =>
      [
        ...new Set(
          (books ?? []).filter((b) => b.level === level && (grade === null || b.grade === grade)).map((b) => b.subject)
        ),
      ].sort((a, b) => a.localeCompare(b, 'tr')),
    [books, level, grade]
  );
  const shown = useMemo(() => {
    const qq = search.trim().toLocaleLowerCase('tr');
    return (books ?? []).filter((b) =>
      qq
        ? `${b.title} ${b.subject} ${b.grade}. sınıf`.toLocaleLowerCase('tr').includes(qq)
        : b.level === level && (grade === null || b.grade === grade) && (!subject || b.subject === subject)
    );
  }, [books, level, grade, subject, search]);

  const open = (b: LibraryBook) => router.push({ pathname: '/kutuphane/[bookId]', params: { bookId: String(b.id) } });

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </PressableScale>
  );

  const Cover = ({ b }: { b: LibraryBook }) => {
    const [a, c] = COVERS[b.subject] ?? ['#6366f1', '#4338ca'];
    return (
      <LinearGradient colors={[a, c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.cover}>
        <Text style={{ fontSize: 26 }}>{SUBJECT_ICONS[b.subject] ?? '📘'}</Text>
        <Text style={s.coverGrade}>{b.grade}. sınıf</Text>
        <Text style={s.coverTitle} numberOfLines={3}>
          {b.subject}
          {b.volume ? ` ${b.volume}. kitap` : ''}
        </Text>
      </LinearGradient>
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      <Muted>
        MEB ders kitapları uygulamanın içinde açılır. Kaldığın sayfa, sayfa notların ve özetlerin kaydedilir.
      </Muted>

      {recent.length ? (
        <>
          <SectionTitle>Kaldığın yerden devam et</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>
            {recent.map((r) => (
              <PressableScale key={r.bookId} onPress={() => open(r.book)} style={{ width: 120, gap: 6 }}>
                <Cover b={r.book} />
                <ProgressBar pct={r.pageCount ? (r.page / r.pageCount) * 100 : 0} height={6} />
                <Text style={s.small}>
                  Sayfa {r.page}/{r.pageCount}
                </Text>
              </PressableScale>
            ))}
          </ScrollView>
        </>
      ) : null}

      <View style={s.search}>
        <Ionicons name="search" size={18} color={t.c.textFaint} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Kitap ara (ör. 5. sınıf fen)"
          placeholderTextColor={t.c.textFaint}
          style={s.searchInput}
        />
      </View>
      {!search ? (
        <>
          <View style={s.wrap}>
            {LEVELS.map((l) => (
              <Chip
                key={l.id}
                label={l.label}
                on={l.id === level}
                onPress={() => {
                  picked.current = true;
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
                  picked.current = true;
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
                <Chip key={x} label={x} on={x === subject} onPress={() => setSubject(x)} />
              ))}
            </ScrollView>
          ) : null}
        </>
      ) : null}

      {error ? (
        <Card>
          <Muted>Kitaplar yüklenemedi. İnternet bağlantını kontrol et.</Muted>
          <Button variant="ghost" label="Tekrar dene" icon="refresh" onPress={load} />
        </Card>
      ) : books === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : !shown.length ? (
        <Muted>Bu seçimde uygulamada okunabilen kitap yok.</Muted>
      ) : (
        <View style={s.grid}>
          {shown.map((b) => (
            <View key={b.id} style={s.cell}>
              <PressableScale accessibilityLabel={b.title} onPress={() => open(b)} style={{ gap: 6 }}>
                <Cover b={b} />
                <Text style={s.bookTitle} numberOfLines={2}>
                  {b.title}
                </Text>
              </PressableScale>
            </View>
          ))}
        </View>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  cell: { width: '33.33%', padding: space.xs },
  cover: { aspectRatio: 0.72, borderRadius: radius.md, padding: space.sm, justifyContent: 'space-between' },
  coverGrade: { color: 'rgba(255,255,255,0.85)', fontWeight: '800', fontSize: 11 },
  coverTitle: { color: '#fff', fontWeight: '900', fontSize: font.small },
  bookTitle: { fontSize: 12, fontWeight: '700', color: t.c.text },
  small: { fontSize: 11, fontWeight: '700', color: t.c.textMuted },
}));
