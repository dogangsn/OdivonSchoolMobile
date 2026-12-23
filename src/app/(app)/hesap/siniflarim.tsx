import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { classesById, joinClass, leaveClass } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import type { Classroom } from '@/shared/models/classroom';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Field, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

/** Öğrenci: sınıflarım + öğretmenin verdiği kodla sınıfa katıl. */
export default function StudentClassesScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<Classroom[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const ids = (profile?.classIds ?? []).join(',');

  useEffect(() => {
    classesById(ids ? ids.split(',') : [])
      .then(setClasses)
      .catch(() => setClasses([]));
  }, [ids]);

  const join = async () => {
    if (!profile) return;
    setBusy(true);
    setMsg(null);
    try {
      const name = await joinClass(profile, code);
      setMsg({ ok: true, text: `"${name}" sınıfına katıldın!` });
      setCode('');
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Katılamadın, tekrar dene.' });
    } finally {
      setBusy(false);
    }
  };

  const leave = (c: Classroom) =>
    showDialog('Sınıftan ayrıl', `"${c.name}" sınıfından ayrılmak istediğine emin misin?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Ayrıl',
        style: 'destructive',
        onPress: async () => {
          if (profile) await leaveClass(profile.uid, c.id);
        },
      },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
      keyboardShouldPersistTaps="handled">
      <Card style={{ gap: space.md }}>
        <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Sınıfa katıl</Text>
        <Field
          label="Öğretmeninin verdiği 6 haneli kod"
          value={code}
          onChangeText={(v) => setCode(v.toUpperCase())}
          autoCapitalize="characters"
          maxLength={8}
          placeholder="K7M4PX"
          onSubmitEditing={() => void join()}
        />
        {msg ? <Text style={{ color: msg.ok ? t.c.success : t.c.danger, fontWeight: '700' }}>{msg.text}</Text> : null}
        <Button label="Katıl" icon="enter-outline" busy={busy} onPress={() => void join()} />
      </Card>
      <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Sınıflarım</Text>
      {classes === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : classes.length ? (
        classes.map((c) => (
          <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: t.c.text }}>{c.name}</Text>
              <Muted>{c.teacherName}</Muted>
            </View>
            <Button label="Ayrıl" variant="ghost" onPress={() => leave(c)} />
          </Card>
        ))
      ) : (
        <Muted>Henüz bir sınıfa katılmadın.</Muted>
      )}
    </ScrollView>
  );
}
