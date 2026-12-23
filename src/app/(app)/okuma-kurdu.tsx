import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ProvinceMap } from '@/features/province-map';
import { useAuth } from '@/lib/auth';
import { addBook, removeBook, watchBookwormClasses, watchClassBookworms, watchMyBooks } from '@/lib/bookworm';
import { provinceForBook, validateBook, type BookEntry, type BookwormSummary } from '@/shared/games/bookworm';
import { localDay } from '@/shared/games/scoring';
import type { Classroom } from '@/shared/models/classroom';
import { isStudent } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, StatTile, tap } from '@/ui';
import { showDialog } from '@/ui/dialog';

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/** Okuma Kurdu (web /okuma-kurdu): bitirilen her kitap haritada bir il açar; sınıfça 81 il. */
export default function Bookworm() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const student = isStudent(profile);
  const [books, setBooks] = useState<BookEntry[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [rows, setRows] = useState<BookwormSummary[]>([]);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [finishedOn, setFinishedOn] = useState(localDay(new Date()));
  const [rating, setRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState<string | null>(null);

  useEffect(() => (profile && student ? watchMyBooks(profile.uid, setBooks) : undefined), [profile, student]);
  useEffect(() => (profile ? watchBookwormClasses(profile, student, setClasses) : undefined), [profile, student]);
  const cls = classes.find((c) => c.id === active) ?? classes[0] ?? null;
  useEffect(() => {
    setRows([]);
    return cls ? watchClassBookworms(cls.id, setRows) : undefined;
  }, [cls?.id]);
  useEffect(() => {
    if (!opened) return;
    const id = setTimeout(() => setOpened(null), 5000);
    return () => clearTimeout(id);
  }, [opened]);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => b.books - a.books || a.displayName.localeCompare(b.displayName, 'tr')),
    [rows]
  );
  const classBooks = rows.reduce((n, r) => n + r.books, 0);
  const classPages = rows.reduce((n, r) => n + r.pages, 0);
  const totalPages = books.reduce((n, b) => n + b.pages, 0);

  async function add() {
    if (!profile || saving) return;
    const r = validateBook({ title, author, pages: Number(pages) || 0, finishedOn, rating });
    if (!r.ok) return setError(r.error);
    setError('');
    setSaving(true);
    try {
      await addBook(profile, r.book, books);
      tap();
      setOpened(provinceForBook(books.length + 1).name);
      setTitle('');
      setAuthor('');
      setPages('');
      setRating(0);
    } catch {
      setError('Kitap kaydedilemedi. İnternet bağlantını kontrol edip tekrar dene.');
    } finally {
      setSaving(false);
    }
  }

  function remove(b: BookEntry) {
    if (!profile) return;
    showDialog('Kitap silinsin mi?', `"${b.title}" listeden silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => void removeBook(profile, b.id, books).catch(() => undefined),
      },
    ]);
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      <View style={s.intro}>
        <Text style={s.badge}>🐛 Okuma Kurdu</Text>
        <Text style={s.h1}>Kitaplarla Türkiye</Text>
        <Muted>
          Bitirdiğin her kitap haritada yeni bir il açar. Bölgeyi tamamla, rozeti kap; sınıfça 81 ili doldurun!
        </Muted>
      </View>

      {student ? (
        <>
          <Card>
            <Text style={s.cardTitle}>📖 Kitap ekle</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              maxLength={120}
              placeholder="Kitabın adı (ör. Küçük Prens)"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
            />
            <TextInput
              value={author}
              onChangeText={setAuthor}
              maxLength={80}
              placeholder="Yazarı (isteğe bağlı)"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
            />
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <TextInput
                value={pages}
                onChangeText={(v) => setPages(v.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                placeholder="Sayfa"
                placeholderTextColor={t.c.textFaint}
                style={[s.input, { flex: 1, minWidth: 0 }]}
              />
              <TextInput
                value={finishedOn}
                onChangeText={setFinishedOn}
                placeholder="YYYY-AA-GG"
                placeholderTextColor={t.c.textFaint}
                accessibilityLabel="Bitirdiğim gün"
                style={[s.input, { flex: 1.3, minWidth: 0 }]}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: t.c.textMuted, marginRight: 6 }}>Beğendin mi?</Text>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  hitSlop={4}
                  accessibilityLabel={`${n} yıldız`}
                  onPress={() => setRating(rating === n ? 0 : n)}>
                  <Text style={{ fontSize: 28, color: rating >= n ? '#f59e0b' : t.c.border }}>★</Text>
                </Pressable>
              ))}
            </View>
            {error ? <Text style={{ color: t.c.danger }}>{error}</Text> : null}
            <Button label="Kitabı bitirdim! 🎉" busy={saving} onPress={add} />
            {opened ? (
              <Text style={{ color: t.c.success, fontWeight: '800', textAlign: 'center' }}>
                Tebrikler! {opened} haritanda açıldı 🗺️
              </Text>
            ) : null}
          </Card>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <StatTile label="kitap" value={books.length} icon="book" fg={t.c.primary} bg={t.c.primarySoft} />
            <StatTile label="sayfa" value={totalPages} icon="document-text" fg={t.c.info} bg={t.c.infoSoft} />
            <StatTile
              label="il"
              value={books.length % 81 || (books.length ? 81 : 0)}
              icon="map"
              fg={t.c.success}
              bg={t.c.successSoft}
            />
          </View>
          <ProvinceMap books={books.length} title="Benim haritam" milestones />
          {books.length ? (
            <Card>
              <Text style={s.cardTitle}>📚 Okuduklarım</Text>
              {books.map((b) => (
                <View key={b.id} style={s.bookRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: t.c.text }}>{b.title}</Text>
                    <Text style={{ fontSize: 12, color: t.c.textMuted }}>
                      {b.author || 'Yazar belirtilmedi'} · {b.pages} sayfa · {b.finishedOn}
                    </Text>
                  </View>
                  {b.rating ? <Text style={{ color: '#f59e0b' }}>{stars(b.rating)}</Text> : null}
                  <Pressable hitSlop={8} accessibilityLabel={`${b.title} sil`} onPress={() => remove(b)}>
                    <Ionicons name="close" size={18} color={t.c.textFaint} />
                  </Pressable>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      ) : null}

      {cls ? (
        <>
          <Text style={[s.cardTitle, { marginTop: space.sm }]}>🏫 Sınıfımızın haritası</Text>
          {classes.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {classes.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setActive(c.id)}
                  style={[s.chip, c.id === cls.id && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                  <Text style={{ fontWeight: '800', color: c.id === cls.id ? '#fff' : t.c.text }}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <Muted>
            {cls.name} sınıfı birlikte {classBooks} kitap, {classPages} sayfa okudu. Her kitap sınıf haritasında da bir
            il açar.
          </Muted>
          <ProvinceMap books={classBooks} title={`${cls.name} · ortak harita`} />
          <Card>
            {sorted.length ? (
              sorted.map((r, i) => (
                <View
                  key={r.uid}
                  style={[s.bookRow, r.uid === profile?.uid && { backgroundColor: t.c.primarySoft, borderRadius: 8 }]}>
                  <Text style={{ width: 22, fontWeight: '900', color: t.c.textMuted }}>{i + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: t.c.text }}>{r.displayName}</Text>
                    <Text style={{ fontSize: 12, color: t.c.textMuted }} numberOfLines={1}>
                      {r.lastTitle || '—'}
                    </Text>
                  </View>
                  <Text style={{ fontWeight: '900', color: t.c.text }}>{r.books} 📚</Text>
                  <Text style={{ fontSize: 12, color: t.c.textMuted, width: 64, textAlign: 'right' }}>
                    {r.pages} sf
                  </Text>
                </View>
              ))
            ) : (
              <Muted>Sınıfta henüz kitap eklenmedi.</Muted>
            )}
          </Card>
        </>
      ) : !student ? (
        <Card>
          <Muted>Sınıf açtığında öğrencilerinin okuduğu kitaplar burada ortak haritada görünür.</Muted>
          <Button label="Sınıflarıma git" onPress={() => router.navigate('/')} />
        </Card>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  intro: { gap: 4 },
  badge: { color: t.c.primary, fontWeight: '900' },
  h1: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderColor: t.c.border,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
}));
