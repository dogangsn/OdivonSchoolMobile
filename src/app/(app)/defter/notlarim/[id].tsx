import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NOTE_COLOR_LABELS, NOTE_SWATCH, NoteBlocks } from '@/features/notebook';
import { useAuth } from '@/lib/auth';
import {
  NOTE_COLORS,
  NOTE_LIMITS,
  getMyNote,
  parseNoteBody,
  removeMyNote,
  saveMyNote,
  type MyNote,
  type NoteColor,
} from '@/lib/notebook';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Field, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Notlarım (web /defter-notlari/notlarim/:id, "yeni" yeni not): kendi notunu yaz ve oku. */
export default function MyNotePage() {
  const p = useLocalSearchParams<{ id: string; baslik?: string; ders?: string; sinif?: string; tema?: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const uid = profile?.uid;
  const isNew = p.id === 'yeni';

  const [loaded, setLoaded] = useState(isNew);
  const [existing, setExisting] = useState<MyNote | null>(null);
  const [editing, setEditing] = useState(isNew);
  const [title, setTitle] = useState(p.baslik ?? '');
  const [subject, setSubject] = useState(p.ders ?? '');
  const [grade, setGrade] = useState<number | null>(() => {
    const g = Number(p.sinif ?? profile?.grade ?? 0);
    return g >= 1 && g <= 12 ? g : null;
  });
  const [color, setColor] = useState<NoteColor>('sari');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isNew || !uid) return;
    getMyNote(uid, p.id)
      .then((n) => {
        setExisting(n);
        if (n) {
          setTitle(n.title);
          setSubject(n.subject);
          setGrade(n.grade);
          setColor(n.color);
          setBody(n.body);
        }
      })
      .catch(() => setExisting(null))
      .finally(() => setLoaded(true));
  }, [uid, p.id, isNew]);

  const blocks = useMemo(() => parseNoteBody(body), [body]);

  async function save() {
    if (!uid || busy) return;
    if (!title.trim() && !body.trim()) {
      setError('Başlık ya da not yaz.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const id = await saveMyNote(
        uid,
        isNew ? null : p.id,
        {
          title: title || 'Başlıksız not',
          subject,
          grade,
          body,
          color,
          linkedSlug: existing?.linkedSlug ?? p.tema ?? null,
        },
        existing?.createdAt
      );
      if (isNew) router.replace({ pathname: '/defter/notlarim/[id]', params: { id } });
      else {
        setExisting({ ...(existing as MyNote), title, subject, grade, body, color, updatedAt: Date.now() });
        setEditing(false);
      }
    } catch {
      setError('Not kaydedilemedi. İnternet bağlantını kontrol et.');
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    if (!uid || isNew) return;
    showDialog('Not silinsin mi?', title, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await removeMyNote(uid, p.id).catch(() => undefined);
          router.back();
        },
      },
    ]);
  }

  if (!loaded) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={t.c.primary} />
      </View>
    );
  }
  if (!isNew && !existing) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Text style={s.title}>Not bulunamadı</Text>
        <Button variant="ghost" label="Notlarım" onPress={() => router.back()} />
      </View>
    );
  }

  if (!editing) {
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title: 'Notum' }} />
        <View style={[s.page, { borderLeftColor: NOTE_SWATCH[color] }]}>
          <Text style={s.meta}>{[subject, grade ? `${grade}. sınıf` : ''].filter(Boolean).join(' · ')}</Text>
          <Text style={s.title}>{title}</Text>
          <NoteBlocks blocks={blocks} />
        </View>
        <Button label="Düzenle" icon="pencil" onPress={() => setEditing(true)} />
        <Button variant="danger" label="Notu sil" icon="trash-outline" onPress={remove} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
        keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: isNew ? 'Yeni not' : 'Notu düzenle' }} />
        <Field
          label="Başlık"
          value={title}
          onChangeText={setTitle}
          maxLength={NOTE_LIMITS.title}
          placeholder="ör. Kesirlerde toplama"
        />
        <Field
          label="Ders"
          value={subject}
          onChangeText={setSubject}
          maxLength={NOTE_LIMITS.subject}
          placeholder="ör. Matematik"
        />
        <Text style={s.label}>Sınıf</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          <PressableScale onPress={() => setGrade(null)} style={[s.chip, grade === null && s.chipOn]}>
            <Text style={[s.chipText, grade === null && { color: '#fff' }]}>Yok</Text>
          </PressableScale>
          {GRADES.map((g) => (
            <PressableScale key={g} onPress={() => setGrade(g)} style={[s.chip, grade === g && s.chipOn]}>
              <Text style={[s.chipText, grade === g && { color: '#fff' }]}>{g}</Text>
            </PressableScale>
          ))}
        </ScrollView>
        <Text style={s.label}>Renk</Text>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {NOTE_COLORS.map((c) => (
            <PressableScale
              key={c}
              accessibilityRole="radio"
              accessibilityLabel={NOTE_COLOR_LABELS[c]}
              accessibilityState={{ checked: color === c }}
              onPress={() => setColor(c)}
              style={[s.swatch, { backgroundColor: NOTE_SWATCH[c] }, color === c && { borderColor: t.c.text }]}>
              {color === c ? <Ionicons name="checkmark" size={18} color="#111" /> : null}
            </PressableScale>
          ))}
        </View>
        <Text style={s.label}>Not</Text>
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          maxLength={NOTE_LIMITS.body}
          placeholder={'# Başlık\n- madde\n! Akılda kalsın\nDüz yazı paragrafı'}
          placeholderTextColor={t.c.textFaint}
          style={s.body}
          textAlignVertical="top"
        />
        <Muted>İpucu: "# " ile başlık, "- " ile madde, "! " ile Akılda Kalsın kutusu yaparsın.</Muted>
        {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
        <Button label="Kaydet" icon="save-outline" busy={busy} onPress={save} />
        {!isNew ? <Button variant="ghost" label="Vazgeç" onPress={() => setEditing(false)} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  page: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    borderLeftWidth: 8,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  meta: { fontSize: 12, fontWeight: '800', color: t.c.textMuted },
  title: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.textMuted },
  chip: {
    minWidth: 40,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipOn: { backgroundColor: t.c.primary, borderColor: t.c.primary },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    minHeight: 260,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
    lineHeight: 22,
  },
}));
