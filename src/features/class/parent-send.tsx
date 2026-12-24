import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';

import { Toggle } from '@/features/tools/kit';
import { sendToParent } from '@/lib/class-admin';
import { WEB_URL } from '@/lib/config';
import { credentialsMessage, whatsappNumber, type StudentDetails } from '@/shared/core/student-accounts';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button } from '@/ui';

const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

/** Bir öğrencinin giriş bilgisini veliye gönderme (web ParentSendComponent): WhatsApp, e-posta, veli hesabı. */
export function ParentSend({
  classId,
  studentUid,
  studentName,
  username,
  password,
  details,
  teacherName,
}: {
  classId: string;
  studentUid: string;
  studentName: string;
  username: string;
  password?: string | null;
  details?: StudentDetails;
  teacherName?: string;
}) {
  const s = useStyles();
  const t = useTheme();
  const [email, setEmail] = useState(details?.parentEmail ?? '');
  const [createAccount, setCreateAccount] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ text: string; err?: boolean } | null>(null);
  const message = credentialsMessage({
    site: WEB_URL.replace(/^https?:\/\//, ''),
    studentName,
    username,
    password,
    parentName: details?.parentName,
    teacherName,
  });
  const mailApp = (to: string) =>
    Linking.openURL(
      `mailto:${to}?subject=${encodeURIComponent(`${studentName} · Odivon giriş bilgileri`)}&body=${encodeURIComponent(message)}`
    ).catch(() => undefined);

  const sendMail = async () => {
    const to = email.trim().toLowerCase();
    if (!EMAIL_RE.test(to)) return setStatus({ text: 'Veli e-postasını yazın.', err: true });
    setSending(true);
    setStatus(null);
    try {
      const res = await sendToParent({
        classId,
        studentUid,
        parentEmail: to,
        parentName: details?.parentName,
        password: password ?? undefined,
        createAccount,
      });
      const acc =
        res.parentAccount === 'created'
          ? ' · veli hesabı açıldı'
          : res.parentAccount === 'linked'
            ? ' · mevcut veli hesabına bağlandı'
            : res.parentAccount === 'other-role'
              ? ' · bu e-posta veli hesabı değil, bağlanmadı'
              : '';
      if (res.mailed) setStatus({ text: `✓ E-posta gönderildi${acc}` });
      else {
        void mailApp(to);
        setStatus({ text: `E-posta uygulamanız açıldı${acc}` });
      }
    } catch (err) {
      const msg = String((err as Error)?.message ?? '');
      void mailApp(to);
      setStatus({ text: msg ? `E-posta uygulamanız açıldı (${msg})` : 'E-posta uygulamanız açıldı' });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="💬 WhatsApp"
            onPress={() =>
              Linking.openURL(
                `https://wa.me/${whatsappNumber(details?.parentPhone)}?text=${encodeURIComponent(message)}`
              ).catch(() => undefined)
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button variant="ghost" label="✉️ E-posta" busy={sending} onPress={() => void sendMail()} />
        </View>
      </View>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="veli@ornek.com"
        placeholderTextColor={t.c.textFaint}
        keyboardType="email-address"
        autoCapitalize="none"
        accessibilityLabel="Veli e-postası"
        style={s.input}
      />
      <Toggle label="Veli hesabı da aç" value={createAccount} onChange={setCreateAccount} />
      {status ? (
        <Text style={{ color: status.err ? t.c.danger : t.c.success, fontWeight: '700', fontSize: 13 }}>
          {status.text}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', gap: space.sm },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    color: t.c.text,
    fontSize: font.small,
    backgroundColor: t.c.surface,
  },
}));
