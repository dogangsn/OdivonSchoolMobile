import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { deleteContent, mySharedIds, shareContent, watchMyContent } from '@/lib/teacher-content';
import { sharedId } from '@/shared/core/shared-library';
import type { TeacherContent } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const day = (ms: number) =>
  new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

/** /ogretmen/icerik: öğretmenin kendi testleri ve eşleştirme setleri. */
export default function ContentListScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [list, setList] = useState<TeacherContent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [sharing, setSharing] = useState<TeacherContent | null>(null);
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    mySharedIds(profile.uid)
      .then(setShared)
      .catch(() => undefined);
    return watchMyContent(profile.uid, setList, () => {
      setList([]);
      setError('İçerikler yüklenemedi.');
    });
  }, [profile]);

  const remove = (c: TeacherContent) =>
    showDialog('Silinsin mi?', `"${c.title}" silinsin mi? Daha önce verilen ödevler etkilenmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void deleteContent(c.id).catch(() => undefined) },
    ]);

  const share = async () => {
    if (!sharing || !profile) return;
    setBusy(true);
    try {
      await shareContent(profile, sharing, desc);
      setShared((x) => new Set([...x, sharedId(sharing.type, sharing.id)]));
      setNotice(`"${sharing.title}" kütüphanede paylaşıldı.`);
      setSharing(null);
    } catch (e) {
      setNotice(`Paylaşılamadı: ${e instanceof Error ? e.message : String(e)}`);
      setSharing(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
        <Muted>
          Kendi testlerinizi ve eşleştirme setlerinizi hazırlayın, sonra herhangi bir sınıfa ödev olarak verin.
        </Muted>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Yeni test"
              icon="add"
              onPress={() => router.push({ pathname: '/ogretmen/icerik/[id]', params: { id: 'yeni', tur: 'quiz' } })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Eşleştirme seti"
              icon="add"
              variant="ghost"
              onPress={() => router.push({ pathname: '/ogretmen/icerik/[id]', params: { id: 'yeni', tur: 'match' } })}
            />
          </View>
        </View>
        <Button
          label="Öğretmen kütüphanesi"
          icon="library-outline"
          variant="ghost"
          onPress={() => router.push('/ogretmen/kutuphane')}
        />
        {notice ? (
          <Card style={{ backgroundColor: t.c.successSoft }}>
            <Text style={{ color: t.c.text, fontWeight: '700' }}>{notice}</Text>
          </Card>
        ) : null}
        {error ? <Text style={{ color: t.c.danger }}>{error}</Text> : null}
        {list === null ? (
          <ActivityIndicator color={t.c.primary} />
        ) : !list.length ? (
          <Card style={{ alignItems: 'center', gap: space.sm }}>
            <Text style={{ fontSize: 40 }}>✍️</Text>
            <Text style={s.title}>Henüz içerik yok</Text>
            <Muted>
              Çoktan seçmeli bir test ya da kelime/kavram eşleştirme seti hazırlayın. Öğrenciler bunları oyun olarak
              oynar.
            </Muted>
          </Card>
        ) : (
          list.map((c) => {
            const isShared = shared.has(sharedId(c.type, c.id));
            return (
              <Card key={c.id} style={{ gap: 6 }}>
                <Text style={[s.pill, { backgroundColor: c.type === 'quiz' ? t.c.primarySoft : t.c.successSoft }]}>
                  {c.type === 'quiz' ? '✍️ Test' : '🧠 Eşleştirme'}
                </Text>
                <Text style={s.title}>{c.title}</Text>
                <Text style={s.meta}>
                  {c.subject} · {c.grade}. sınıf ·{' '}
                  {c.type === 'quiz' ? `${c.quizItems?.length ?? 0} soru` : `${c.pairs?.length ?? 0} eşleşme`}
                </Text>
                <Text style={s.meta}>Güncellendi: {day(c.updatedAt)}</Text>
                <View style={s.actions}>
                  <Button
                    label="Düzenle"
                    icon="create-outline"
                    onPress={() => router.push({ pathname: '/ogretmen/icerik/[id]', params: { id: c.id } })}
                  />
                  <Button
                    label={isShared ? 'Paylaşıldı · güncelle' : 'Paylaş'}
                    icon="globe-outline"
                    variant="ghost"
                    onPress={() => {
                      setDesc('');
                      setSharing(c);
                    }}
                  />
                  <Button label="Sil" icon="trash-outline" variant="danger" onPress={() => remove(c)} />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Modal visible={!!sharing} transparent animationType="fade" onRequestClose={() => setSharing(null)}>
        <View style={s.backdrop}>
          <View style={s.modal}>
            <Text style={s.title}>Kütüphanede paylaş</Text>
            <Muted>
              &quot;{sharing?.title}&quot; öğretmen kütüphanesinde paylaşılsın mı? Diğer öğretmenler görüp
              kopyalayabilir.
            </Muted>
            <TextInput
              value={desc}
              onChangeText={setDesc}
              placeholder="Kısa açıklama (isteğe bağlı)"
              placeholderTextColor={t.c.textFaint}
              multiline
              maxLength={500}
              style={s.input}
            />
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button label="Vazgeç" variant="ghost" onPress={() => setSharing(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Paylaş" busy={busy} onPress={() => void share()} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  title: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  meta: { fontSize: font.small, color: t.c.textMuted },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
    fontSize: font.tiny,
    fontWeight: '800',
    color: t.c.text,
  },
  actions: { gap: space.sm, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: space.lg },
  modal: { backgroundColor: t.c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  input: {
    minHeight: 80,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
    textAlignVertical: 'top',
  },
}));
