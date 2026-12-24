import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { MESSAGE_MAX_LENGTH, removeClassMessage, sendClassMessage, watchSentMessages } from '@/lib/class-admin';
import { nativeRouteFor } from '@/lib/menu';
import type { ClassMember } from '@/shared/models/classroom';
import { AUDIENCE_ALL, type ClassMessage } from '@/shared/models/duel';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';
import { openWeb } from '@/ui/section-list';

const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Mesajlar sekmesi: tüm sınıfa ya da seçili öğrencilere not; gönderilenler. */
export function MessagesTab({
  classId,
  members,
  preselect,
}: {
  classId: string;
  members: ClassMember[];
  /** Öğrenciler sekmesinden "mesaj gönder": o öğrenci seçili gelir. */
  preselect: string | null;
}) {
  const s = useStyles();
  const t = useTheme();
  const { profile } = useAuth();
  const [sent, setSent] = useState<ClassMessage[]>([]);
  const [text, setText] = useState('');
  const [toAll, setToAll] = useState(!preselect);
  const [picked, setPicked] = useState<Set<string>>(new Set(preselect ? [preselect] : []));
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => watchSentMessages(classId, setSent), [classId]);
  const names = new Map(members.map((m) => [m.uid, m.displayName]));

  const audienceLabel = (m: ClassMessage) => {
    if (m.audience.includes(AUDIENCE_ALL)) return 'Tüm sınıf';
    const list = m.audience.map((u) => names.get(u) ?? 'Ayrılan öğrenci');
    return list.length <= 3 ? list.join(', ') : `${list.slice(0, 3).join(', ')} +${list.length - 3}`;
  };

  const send = async () => {
    const body = text.trim();
    const audience = toAll ? [AUDIENCE_ALL] : [...picked];
    if (!profile || !body || busy) return;
    if (!audience.length) return setInfo({ ok: false, text: 'Mesajın gideceği öğrencileri seçin.' });
    setBusy(true);
    setInfo(null);
    try {
      await sendClassMessage(classId, profile, body, audience.slice(0, 60));
      setText('');
      setInfo({
        ok: true,
        text: toAll ? 'Mesaj tüm sınıfa gönderildi.' : `Mesaj ${audience.length} öğrenciye gönderildi.`,
      });
    } catch (err) {
      setInfo({ ok: false, text: `Gönderilemedi: ${(err as Error)?.message ?? err}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <Card>
        <Text style={s.h3}>Yeni mesaj</Text>
        <View style={s.row}>
          <Chip label="👥 Tüm sınıf" on={toAll} onPress={() => setToAll(true)} />
          <Chip label="🎯 Seçili öğrenciler" on={!toAll} onPress={() => setToAll(false)} />
        </View>
        {!toAll ? (
          <View style={s.row}>
            {members.length ? (
              members.map((m) => (
                <Chip
                  key={m.uid}
                  label={`${picked.has(m.uid) ? '✓ ' : ''}${m.displayName}`}
                  on={picked.has(m.uid)}
                  onPress={() =>
                    setPicked((p) => {
                      const n = new Set(p);
                      if (n.has(m.uid)) n.delete(m.uid);
                      else n.add(m.uid);
                      return n;
                    })
                  }
                />
              ))
            ) : (
              <Muted>Sınıfta henüz öğrenci yok.</Muted>
            )}
          </View>
        ) : null}
        <TextInput
          multiline
          value={text}
          onChangeText={setText}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="ör. Yarın matematik dersinde çarpım tablosu yarışması yapacağız, hazırlanın! 🚀"
          placeholderTextColor={t.c.textFaint}
          accessibilityLabel="Mesaj"
          style={s.input}
        />
        <Muted>
          {text.length}/{MESSAGE_MAX_LENGTH} · Öğrenciler panelinde ve bildirim zilinde görür.
        </Muted>
        <Button label="📨 Gönder" busy={busy} disabled={!text.trim()} onPress={() => void send()} />
        {info ? (
          <Text style={{ color: info.ok ? t.c.success : t.c.danger, fontWeight: '700' }}>{info.text}</Text>
        ) : null}
      </Card>
      <Text style={s.h3}>Gönderilenler</Text>
      {sent.length ? (
        sent.map((m) => (
          <Card key={m.id} style={{ gap: 6 }}>
            <View style={[s.row, { alignItems: 'center' }]}>
              <Text style={[s.pill, { backgroundColor: t.c.primarySoft, color: t.c.primary }]}>{audienceLabel(m)}</Text>
              <Muted>{when(m.createdAt)}</Muted>
              <View style={{ flex: 1 }} />
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Mesajı sil"
                onPress={() =>
                  showDialog('Mesaj silinsin mi?', 'Bu mesaj öğrencilerin ekranından da silinsin mi?', [
                    { text: 'Vazgeç', style: 'cancel' },
                    { text: 'Sil', style: 'destructive', onPress: () => removeClassMessage(classId, m.id) },
                  ])
                }>
                <Text style={{ fontSize: 18 }}>🗑️</Text>
              </PressableScale>
            </View>
            <Text style={s.body}>{m.text}</Text>
            {m.link ? (
              <Button
                variant="ghost"
                label={m.linkLabel || 'Aç'}
                onPress={() => {
                  const n = nativeRouteFor(m.link!);
                  if (n) router.push(n as Href);
                  else openWeb(m.link!, m.linkLabel || 'Aç');
                }}
              />
            ) : null}
          </Card>
        ))
      ) : (
        <Muted>Henüz mesaj göndermediniz.</Muted>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: {
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    color: t.c.text,
    fontSize: font.body,
    textAlignVertical: 'top',
    backgroundColor: t.c.surface,
  },
  pill: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  body: { fontSize: font.body, color: t.c.text, lineHeight: 21 },
}));
