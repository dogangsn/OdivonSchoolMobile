import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { copyShared, latestShared, unshare } from '@/lib/teacher-content';
import { openWeb } from '@/ui/section-list';
import { LibraryFilter, SHARED_KIND_LABEL, filterLibrary } from '@/shared/core/shared-library';
import { SUBJECTS } from '@/shared/models/classroom';
import type { SharedContent, SharedKind } from '@/shared/models/shared-content';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const KINDS = Object.keys(SHARED_KIND_LABEL) as SharedKind[];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SLIDE_TYPE: Record<string, string> = { text: 'Anlatım', quiz: 'Soru', poll: 'Anket' };

/** /ogretmen/kutuphane: diğer öğretmenlerin paylaştığı testler, eşleştirme setleri ve sunumlar. */
export default function SharedLibraryScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [all, setAll] = useState<SharedContent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState<LibraryFilter>({ text: '', subject: '', grade: 0, kind: '', sort: 'yeni' });
  const [onlyMine, setOnlyMine] = useState(false);
  const [open, setOpen] = useState<SharedContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [filters, setFilters] = useState(false);

  useEffect(() => {
    latestShared()
      .then(setAll)
      .catch((e) => {
        setAll([]);
        setError(`Kütüphane yüklenemedi: ${e instanceof Error ? e.message : String(e)}`);
      });
  }, []);

  const list = useMemo(
    () =>
      filterLibrary(
        (all ?? []).filter((c) => !onlyMine || c.ownerId === profile?.uid),
        f
      ),
    [all, f, onlyMine, profile]
  );
  const patch = (p: Partial<LibraryFilter>) => setF((x) => ({ ...x, ...p }));

  const copy = async (item: SharedContent) => {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      const r = await copyShared(profile, item);
      setOpen(null);
      if (r.kind === 'deck') openWeb(`/ogretmen/sunum/${r.id}`, 'Sunum');
      else router.push({ pathname: '/ogretmen/icerik/[id]', params: { id: r.id } });
    } catch (e) {
      setError(`Kopyalanamadı: ${e instanceof Error ? e.message : String(e)}`);
      setOpen(null);
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: SharedContent) =>
    showDialog('Kaldırılsın mı?', `"${item.title}" kütüphaneden kaldırılsın mı? Sizdeki asıl içerik silinmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: () =>
          void unshare(item.id).then(() => {
            setAll((l) => (l ?? []).filter((x) => x.id !== item.id));
            setOpen(null);
          }),
      },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
        keyboardShouldPersistTaps="handled">
        <Muted>
          Diğer öğretmenlerin paylaştığı testler, eşleştirme setleri ve ders sunumları. Beğendiğinizi kopyalayın,
          kendinize göre düzenleyip sınıfınıza verin.
        </Muted>
        <TextInput
          value={f.text}
          onChangeText={(text) => patch({ text })}
          placeholder="Ara: konu, başlık, öğretmen…"
          placeholderTextColor={t.c.textFaint}
          accessibilityLabel="Ara"
          style={s.input}
        />
        <Chips>
          <Chip label="Tüm türler" on={!f.kind} onPress={() => patch({ kind: '' })} />
          {KINDS.map((k) => (
            <Chip key={k} label={SHARED_KIND_LABEL[k]} on={f.kind === k} onPress={() => patch({ kind: k })} />
          ))}
        </Chips>
        <Chips>
          <Chip label="En yeni" on={f.sort === 'yeni'} onPress={() => patch({ sort: 'yeni' })} />
          <Chip label="En çok kopyalanan" on={f.sort === 'populer'} onPress={() => patch({ sort: 'populer' })} />
          <Chip label="Paylaştıklarım" on={onlyMine} onPress={() => setOnlyMine(!onlyMine)} />
          <Chip
            label={filters ? 'Ders/sınıf ▲' : `Ders/sınıf ▼${f.subject || f.grade ? ' •' : ''}`}
            on={false}
            onPress={() => setFilters(!filters)}
          />
        </Chips>
        {filters ? (
          <Card style={{ gap: space.sm }}>
            <Chips>
              <Chip label="Tüm dersler" on={!f.subject} onPress={() => patch({ subject: '' })} />
              {SUBJECTS.map((x) => (
                <Chip key={x} label={x} on={f.subject === x} onPress={() => patch({ subject: x })} />
              ))}
            </Chips>
            <Chips>
              <Chip label="Tüm sınıflar" on={!f.grade} onPress={() => patch({ grade: 0 })} />
              {GRADES.map((g) => (
                <Chip key={g} label={`${g}.`} on={f.grade === g} onPress={() => patch({ grade: g })} />
              ))}
            </Chips>
          </Card>
        ) : null}
        {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
        {all === null ? (
          <ActivityIndicator color={t.c.primary} />
        ) : !list.length ? (
          <Card>
            <Muted>{all.length ? 'Aramanıza uyan içerik yok.' : 'Kütüphane henüz boş. İlk paylaşan siz olun!'}</Muted>
          </Card>
        ) : (
          list.map((c) => (
            <View key={c.id}>
              <PressableScale accessibilityRole="button" onPress={() => setOpen(c)} style={s.card}>
                <Text style={s.pill}>{SHARED_KIND_LABEL[c.kind]}</Text>
                <Text style={s.title}>{c.title}</Text>
                <Text style={s.meta}>
                  {c.subject} · {c.grade}. sınıf · {c.itemCount}{' '}
                  {c.kind === 'deck' ? 'slayt' : c.kind === 'match' ? 'kart' : 'soru'}
                </Text>
                {c.description ? (
                  <Text style={s.desc} numberOfLines={3}>
                    {c.description}
                  </Text>
                ) : null}
                <Text style={s.meta}>
                  👩‍🏫 {c.ownerName}
                  {c.school ? ` · ${c.school}` : ''} · {c.copies} kopya
                </Text>
              </PressableScale>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={!!open} animationType="slide" onRequestClose={() => setOpen(null)}>
        {open ? (
          <View style={{ flex: 1, backgroundColor: t.c.background, paddingTop: insets.top }}>
            <View style={s.drawerHead}>
              <View style={{ flex: 1 }}>
                <Text style={s.h2}>{open.title}</Text>
                <Text style={s.meta}>
                  {SHARED_KIND_LABEL[open.kind]} · {open.subject} · {open.grade}. sınıf · {open.ownerName}
                </Text>
              </View>
              <Button label="Kapat" variant="ghost" onPress={() => setOpen(null)} />
            </View>
            <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }}>
              {open.description ? <Text style={s.desc}>{open.description}</Text> : null}
              {open.kind === 'quiz'
                ? (open.quizItems ?? []).map((q, i) => (
                    <Card key={i} style={{ gap: 4 }}>
                      <Text style={s.title}>
                        {i + 1}. {q.prompt}
                      </Text>
                      {q.options.map((o, k) => (
                        <Text
                          key={k}
                          style={[s.desc, k === q.correctIndex && { color: t.c.success, fontWeight: '800' }]}>
                          {LETTERS[k]}) {o}
                        </Text>
                      ))}
                    </Card>
                  ))
                : open.kind === 'match'
                  ? (open.pairs ?? []).map((p, i) => (
                      <Card key={i}>
                        <Text style={s.desc}>
                          {p.a} ↔ {p.b}
                        </Text>
                      </Card>
                    ))
                  : (open.slides ?? []).map((sl, i) => (
                      <Card key={i}>
                        <Text style={s.title}>
                          {i + 1}. {sl.title || '(başlıksız)'}{' '}
                          <Text style={s.meta}>{SLIDE_TYPE[sl.type] ?? 'Açık cevap'}</Text>
                        </Text>
                      </Card>
                    ))}
            </ScrollView>
            <View style={[s.foot, { paddingBottom: insets.bottom + space.md }]}>
              {open.ownerId === profile?.uid ? (
                <Button label="Kütüphaneden kaldır" variant="danger" onPress={() => remove(open)} />
              ) : null}
              <Button label="Kendime kopyala" icon="download-outline" busy={busy} onPress={() => void copy(open)} />
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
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
  card: {
    gap: 4,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
    fontSize: font.tiny,
    fontWeight: '800',
    color: t.c.primary,
    backgroundColor: t.c.primarySoft,
  },
  title: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  h2: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  meta: { fontSize: font.small, color: t.c.textMuted },
  desc: { fontSize: font.small, color: t.c.text },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  foot: { padding: space.lg, gap: space.sm, borderTopWidth: 1, borderTopColor: t.c.border },
}));
