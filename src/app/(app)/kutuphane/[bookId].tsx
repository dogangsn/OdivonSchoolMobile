import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import {
  SUMMARY_MAX,
  bookById,
  bookNotes,
  bookPages,
  bookProgress,
  pageSummaries,
  saveBookNotes,
  savePageSummaries,
  saveProgress,
  type BookNote,
  type BookPages,
  type LibraryBook,
  type PageSummary,
} from '@/lib/library';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, PressableScale } from '@/ui';

type Edit =
  | { kind: 'note'; note: BookNote }
  | { kind: 'summary'; page: number; text: string }
  | { kind: 'goto'; text: string };

/** Kitap okuyucu (web /kutuphane/:bookId): sayfalar sunucumuzdaki resimlerden, yana kaydırarak. */
export default function BookReader() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const id = Number(bookId);
  const { profile } = useAuth();
  const uid = profile?.uid ?? null;
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [book, setBook] = useState<LibraryBook | null | undefined>(undefined);
  const [pages, setPages] = useState<{ info: BookPages; url: (p: number) => string } | null>(null);
  const [page, setPage] = useState(1);
  const [startPage, setStartPage] = useState<number | null>(null);
  const [notes, setNotes] = useState<BookNote[]>([]);
  const [summaries, setSummaries] = useState<Record<string, PageSummary>>({});
  const [zoom, setZoom] = useState(false);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [showNotes, setShowNotes] = useState(true);
  const list = useRef<FlatList<number>>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [b, p] = await Promise.all([bookById(id), bookPages(id)]);
        setBook(b);
        setPages(p);
        let at = 1;
        if (uid && p) {
          const [pr, ns, sm] = await Promise.all([bookProgress(uid, id), bookNotes(uid, id), pageSummaries(uid, id)]);
          at = pr?.page && pr.page <= p.info.pages ? pr.page : 1;
          setNotes(ns);
          setSummaries(sm);
        }
        setPage(at);
        setStartPage(at);
      } catch {
        setBook(null);
      }
    })();
  }, [id, uid]);

  // Kaldığın sayfa (yazmayı azaltmak için 1,5 sn bekler).
  useEffect(() => {
    if (!uid || !pages || startPage === null) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveProgress(uid, { bookId: id, page, pageCount: pages.info.pages, updatedAt: Date.now() });
    }, 1500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [page, uid, id, pages, startPage]);

  const data = useMemo(() => (pages ? Array.from({ length: pages.info.pages }, (_, i) => i + 1) : []), [pages]);
  const pageH = pages ? (width * pages.info.height) / pages.info.width : 0;
  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: number | null }[] }) => {
    const first = viewableItems[0]?.item;
    if (typeof first === 'number') setPage(first);
  }).current;

  const go = useCallback(
    (p: number) => {
      if (!pages) return;
      const n = Math.max(1, Math.min(pages.info.pages, p));
      list.current?.scrollToIndex({ index: n - 1, animated: true });
      setPage(n);
    },
    [pages]
  );

  async function persistNotes(next: BookNote[]) {
    setNotes(next);
    if (uid) await saveBookNotes(uid, id, next).catch(() => undefined);
  }

  function addNote(p: number, e: GestureResponderEvent, w: number, h: number) {
    if (!uid) return;
    const x = Math.max(0.02, Math.min(0.92, e.nativeEvent.locationX / w));
    const y = Math.max(0.02, Math.min(0.95, e.nativeEvent.locationY / h));
    setEdit({ kind: 'note', note: { id: `${Date.now()}`, page: p, x, y, text: '', updatedAt: Date.now() } });
  }

  async function saveEdit() {
    if (!edit) return;
    if (edit.kind === 'goto') {
      go(Number(edit.text) || page);
    } else if (edit.kind === 'note') {
      const n = { ...edit.note, updatedAt: Date.now() };
      const rest = notes.filter((x) => x.id !== n.id);
      await persistNotes(n.text.trim() ? [...rest, n] : rest);
    } else if (uid) {
      const next = { ...summaries };
      if (edit.text.trim())
        next[String(edit.page)] = { text: edit.text.slice(0, SUMMARY_MAX), ai: false, updatedAt: Date.now() };
      else delete next[String(edit.page)];
      setSummaries(next);
      await savePageSummaries(uid, id, next).catch(() => undefined);
    }
    setEdit(null);
  }

  if (book === undefined) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>Kitap açılıyor...</Muted>
      </View>
    );
  }
  if (!book || !pages) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Text style={s.title}>Bu kitap henüz uygulamada yok</Text>
        <Button variant="ghost" label="Kütüphane" onPress={() => router.back()} />
      </View>
    );
  }

  const pageNotes = notes.filter((n) => n.page === page);
  const summary = summaries[String(page)];

  const renderPage = ({ item: p }: { item: number }) => {
    const w = zoom ? width * 2 : width;
    const h = zoom ? pageH * 2 : pageH;
    const img = (
      <Pressable
        onLongPress={(e) => addNote(p, e, w, h)}
        delayLongPress={400}
        accessibilityLabel={`Sayfa ${p}. Not eklemek için basılı tut.`}
        style={{ width: w, height: h }}>
        <Image
          source={{ uri: pages.url(p) }}
          style={{ width: w, height: h, backgroundColor: '#fff' }}
          contentFit="contain"
          transition={150}
        />
        {showNotes
          ? notes
              .filter((n) => n.page === p)
              .map((n) => (
                <Pressable
                  key={n.id}
                  onPress={() => setEdit({ kind: 'note', note: n })}
                  style={[s.sticky, { left: n.x * w, top: n.y * h }]}
                  accessibilityLabel={`Not: ${n.text}`}>
                  <Ionicons name="chatbox" size={16} color="#713f12" />
                </Pressable>
              ))
          : null}
      </Pressable>
    );
    return (
      <ScrollView
        style={{ width }}
        contentContainerStyle={{ paddingBottom: space.lg }}
        showsVerticalScrollIndicator={false}>
        {zoom ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {img}
          </ScrollView>
        ) : (
          img
        )}
      </ScrollView>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <Stack.Screen options={{ title: book.title }} />
      <FlatList
        ref={list}
        data={data}
        horizontal
        pagingEnabled
        keyExtractor={(p) => String(p)}
        renderItem={renderPage}
        initialScrollIndex={Math.max(0, (startPage ?? 1) - 1)}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        windowSize={3}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        showsHorizontalScrollIndicator={false}
        extraData={`${zoom}-${showNotes}-${notes.length}`}
      />
      {summary ? (
        <PressableScale onPress={() => setEdit({ kind: 'summary', page, text: summary.text })} style={s.summary}>
          <Text style={s.summaryText} numberOfLines={3}>
            📝 {summary.text}
          </Text>
        </PressableScale>
      ) : null}
      <View style={[s.bar, { paddingBottom: insets.bottom + space.sm }]}>
        <PressableScale accessibilityLabel="Önceki sayfa" onPress={() => go(page - 1)} style={s.barBtn}>
          <Ionicons name="chevron-back" size={22} color={t.c.text} />
        </PressableScale>
        <PressableScale
          accessibilityLabel="Sayfaya git"
          onPress={() => setEdit({ kind: 'goto', text: String(page) })}
          style={s.pageNo}>
          <Text style={s.pageText}>
            {page} / {pages.info.pages}
          </Text>
        </PressableScale>
        <PressableScale accessibilityLabel="Sonraki sayfa" onPress={() => go(page + 1)} style={s.barBtn}>
          <Ionicons name="chevron-forward" size={22} color={t.c.text} />
        </PressableScale>
        <View style={{ flex: 1 }} />
        <PressableScale accessibilityLabel={zoom ? 'Küçült' : 'Büyüt'} onPress={() => setZoom(!zoom)} style={s.barBtn}>
          <Ionicons name={zoom ? 'contract' : 'expand'} size={20} color={t.c.text} />
        </PressableScale>
        {uid ? (
          <>
            <PressableScale
              accessibilityLabel={showNotes ? 'Notları gizle' : 'Notları göster'}
              onPress={() => setShowNotes(!showNotes)}
              style={s.barBtn}>
              <Ionicons
                name={showNotes ? 'chatbox' : 'chatbox-outline'}
                size={20}
                color={pageNotes.length ? t.c.warning : t.c.text}
              />
            </PressableScale>
            <PressableScale
              accessibilityLabel="Sayfa özeti"
              onPress={() => setEdit({ kind: 'summary', page, text: summary?.text ?? '' })}
              style={s.barBtn}>
              <Ionicons name="document-text-outline" size={20} color={summary ? t.c.primary : t.c.text} />
            </PressableScale>
          </>
        ) : null}
      </View>
      {uid && !notes.length ? <Text style={s.hint}>İpucu: sayfaya basılı tutarak not yapıştırabilirsin.</Text> : null}

      <Modal visible={!!edit} transparent animationType="fade" onRequestClose={() => setEdit(null)}>
        <View style={s.modalWrap}>
          <View style={s.modal}>
            <Text style={s.title}>
              {edit?.kind === 'goto'
                ? 'Sayfaya git'
                : edit?.kind === 'summary'
                  ? `Sayfa ${edit.page} özeti`
                  : `Sayfa ${edit?.note.page} notu`}
            </Text>
            <TextInput
              autoFocus
              value={edit?.kind === 'note' ? edit.note.text : (edit?.text ?? '')}
              onChangeText={(v) =>
                setEdit((e) =>
                  !e
                    ? e
                    : e.kind === 'note'
                      ? { ...e, note: { ...e.note, text: v.slice(0, 500) } }
                      : { ...e, text: e.kind === 'goto' ? v.replace(/\D/g, '') : v }
                )
              }
              multiline={edit?.kind !== 'goto'}
              keyboardType={edit?.kind === 'goto' ? 'number-pad' : 'default'}
              placeholder={
                edit?.kind === 'summary'
                  ? 'Bu sayfada ne anlatılıyor? Kendi cümlelerinle yaz.'
                  : edit?.kind === 'note'
                    ? 'Notun'
                    : ''
              }
              placeholderTextColor={t.c.textFaint}
              style={[s.input, edit?.kind !== 'goto' && { minHeight: 120, textAlignVertical: 'top' }]}
            />
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button variant="ghost" label="Vazgeç" onPress={() => setEdit(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label={edit?.kind === 'goto' ? 'Git' : 'Kaydet'} onPress={saveEdit} />
              </View>
            </View>
            {edit?.kind === 'note' && notes.some((n) => n.id === edit.note.id) ? (
              <Button
                variant="danger"
                label="Notu sil"
                icon="trash-outline"
                onPress={async () => {
                  await persistNotes(notes.filter((n) => n.id !== edit.note.id));
                  setEdit(null);
                }}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    backgroundColor: t.c.surface,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  barBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pageNo: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: t.c.track },
  pageText: { fontWeight: '900', color: t.c.text, fontVariant: ['tabular-nums'] },
  sticky: {
    position: 'absolute',
    width: 30,
    height: 30,
    marginLeft: -15,
    marginTop: -15,
    borderRadius: 8,
    backgroundColor: '#fde047',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  summary: { backgroundColor: t.c.primarySoft, paddingHorizontal: space.lg, paddingVertical: space.sm },
  summaryText: { color: t.c.text, fontSize: font.small },
  hint: {
    position: 'absolute',
    top: space.sm,
    alignSelf: 'center',
    fontSize: 11,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: space.lg },
  modal: { backgroundColor: t.c.surface, borderRadius: radius.xl, padding: space.lg, gap: space.md },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
  },
}));
