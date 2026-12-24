import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { useAuth } from '@/lib/auth';
import { markThreadSeen, sendFamilyMessage, watchFamilyMessages, watchThread } from '@/lib/class-records';
import { FAMILY_MESSAGE_MAX } from '@/shared/core/behavior';
import type { FamilyMessage, FamilyThread } from '@/shared/models/family';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Öğretmen ↔ veli yazışması (bir öğrenci için). Öğretmen sınıf detayında, veli Veli Paneli'nde kullanır. */
export function FamilyChat({
  classId,
  student,
  me,
}: {
  classId: string;
  student: { uid: string; name: string };
  me: 'teacher' | 'parent';
}) {
  const s = useStyles();
  const t = useTheme();
  const { profile } = useAuth();
  const [msgs, setMsgs] = useState<FamilyMessage[]>([]);
  const [thread, setThread] = useState<FamilyThread | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => watchFamilyMessages(classId, student.uid, setMsgs), [classId, student.uid]);
  useEffect(() => watchThread(classId, student.uid, setThread), [classId, student.uid]);
  useEffect(() => {
    if (thread) markThreadSeen(classId, thread, me);
  }, [classId, thread, me]);

  const send = async () => {
    if (!profile || !draft.trim()) return;
    setBusy(true);
    try {
      await sendFamilyMessage(classId, student, profile, me, draft, thread);
      setDraft('');
    } catch {
      showDialog('Gönderilemedi', 'Bağlantınızı kontrol edin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md, flexShrink: 1 }}>
      <ScrollView
        ref={scroll}
        style={{ maxHeight: 380 }}
        contentContainerStyle={{ gap: space.sm }}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {msgs.length ? (
          msgs.map((x) => {
            const mine = x.from === me;
            return (
              <View
                key={x.id}
                style={[
                  s.bubble,
                  mine
                    ? { alignSelf: 'flex-end', backgroundColor: t.c.primary }
                    : { alignSelf: 'flex-start', backgroundColor: t.c.track },
                ]}>
                <Text style={[s.text, mine ? { color: '#fff' } : null]}>{x.text}</Text>
                <Text style={[s.meta, mine ? { color: 'rgba(255,255,255,0.8)' } : null]}>
                  {x.senderName} · {when(x.createdAt)}
                </Text>
              </View>
            );
          })
        ) : (
          <Muted>Henüz mesaj yok.</Muted>
        )}
      </ScrollView>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        maxLength={FAMILY_MESSAGE_MAX}
        multiline
        placeholder={me === 'teacher' ? 'Veliye mesaj…' : 'Öğretmene mesaj…'}
        placeholderTextColor={t.c.textFaint}
        style={s.input}
      />
      <Button label="Gönder" icon="send" busy={busy} disabled={!draft.trim()} onPress={send} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  bubble: { maxWidth: '85%', padding: space.md, borderRadius: radius.lg, gap: 4 },
  text: { fontSize: font.body, color: t.c.text, lineHeight: 21 },
  meta: { fontSize: 11, color: t.c.textMuted },
  input: {
    minHeight: 64,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    color: t.c.text,
    fontSize: font.body,
    textAlignVertical: 'top',
    backgroundColor: t.c.surface,
  },
}));
