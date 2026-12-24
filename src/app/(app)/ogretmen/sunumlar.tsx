import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { deleteDeck, shareDeck, watchMyDecks } from '@/lib/presentation';
import type { Presentation } from '@/shared/models/presentation';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

/** /ogretmen/sunumlar: ders sunumlarım (web DeckEditor liste modu). */
export default function DeckListScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [decks, setDecks] = useState<Presentation[] | null>(null);
  const [sharing, setSharing] = useState<string | null>(null);
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    return watchMyDecks(user.uid, setDecks);
  }, [user?.uid]);

  async function share(d: Presentation) {
    if (!user) return;
    setBusy(true);
    try {
      await shareDeck(user, d, desc);
      setNote({ ok: true, text: `“${d.title}” öğretmen kütüphanesinde paylaşıldı.` });
      setSharing(null);
      setDesc('');
    } catch (err) {
      setNote({ ok: false, text: `Paylaşılamadı: ${(err as Error)?.message ?? err}` });
    } finally {
      setBusy(false);
    }
  }

  function remove(d: Presentation) {
    showDialog('Sunumu sil', `“${d.title}” sunumu silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void deleteDeck(d.id) },
    ]);
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Slaytlarınızı tahtaya yansıtın; araya soru, anket, açık cevap ve çizim slaytları koyun. Öğrenciler kendi
        cihazından cevaplar, sonuçları anında görürsünüz. Telefonunuz sunumda kumanda olur.
      </Muted>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            label="Yeni sunum"
            icon="add"
            onPress={() => router.push({ pathname: '/ogretmen/sunum/[id]', params: { id: 'yeni' } })}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="Kütüphane"
            icon="library-outline"
            onPress={() => router.push('/ogretmen/kutuphane')}
          />
        </View>
      </View>
      {note ? <Text style={[s.note, { color: note.ok ? t.c.success : t.c.danger }]}>{note.text}</Text> : null}
      {decks === null ? <ActivityIndicator color={t.c.primary} /> : null}
      {decks && !decks.length ? <Muted>Henüz sunumunuz yok. “Yeni sunum” ile ilkini hazırlayın.</Muted> : null}
      {decks?.map((d) => (
        <View key={d.id} style={s.card}>
          <View style={s.row}>
            <PressableScale
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/ogretmen/sunum/[id]', params: { id: d.id } })}
              style={{ flex: 1, gap: 2 }}>
              <Text style={s.title} numberOfLines={2}>
                {d.title}
              </Text>
              <Text style={s.meta}>
                {d.subject} · {d.grade}. sınıf · {d.slides.length} slayt
              </Text>
            </PressableScale>
            <IconBtn
              icon="globe-outline"
              label="Kütüphanede paylaş"
              onPress={() => {
                setSharing(sharing === d.id ? null : d.id);
                setDesc('');
              }}
            />
            <IconBtn icon="trash-outline" label="Sil" danger onPress={() => remove(d)} />
          </View>
          {sharing === d.id ? (
            <View style={{ gap: space.sm }}>
              <Muted>Diğer öğretmenler bu sunumu kendi listelerine kopyalayabilir.</Muted>
              <TextInput
                value={desc}
                onChangeText={setDesc}
                placeholder="Kısa bir açıklama (isteğe bağlı)"
                placeholderTextColor={t.c.textFaint}
                maxLength={500}
                style={s.input}
                accessibilityLabel="Paylaşım açıklaması"
              />
              <Button label="Kütüphanede paylaş" icon="share-social-outline" busy={busy} onPress={() => share(d)} />
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

function IconBtn({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.iconBtn}>
      <Ionicons name={icon} size={20} color={danger ? t.c.danger : t.c.primary} />
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  note: { fontWeight: '800', fontSize: font.small },
  card: {
    padding: space.md,
    gap: space.sm,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { fontWeight: '800', fontSize: font.body, color: t.c.text },
  meta: { fontWeight: '600', fontSize: 12, color: t.c.textMuted },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.c.primarySoft,
  },
  input: {
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
}));
