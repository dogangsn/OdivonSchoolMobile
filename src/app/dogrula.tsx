import { useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authErrorMessage, refreshVerification, sendVerificationEmail } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

/** Yeni hesap: e-postadaki bağlantıya tıklanana kadar uygulama bu ekranda bekler (web /eposta-dogrula). */
export default function VerifyEmailScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { firebaseUser, refresh, logout } = useAuth();
  const [busy, setBusy] = useState<'check' | 'send' | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const check = async (quiet = false) => {
    if (!quiet) setBusy('check');
    try {
      if (await refreshVerification()) refresh();
      else if (!quiet)
        setMsg({ ok: false, text: 'Henüz doğrulanmamış. E-postadaki bağlantıya tıkladıktan sonra tekrar dene.' });
    } catch (e) {
      if (!quiet) setMsg({ ok: false, text: authErrorMessage(e) });
    } finally {
      if (!quiet) setBusy(null);
    }
  };

  // Uygulamaya geri dönünce (ör. e-postadan) kendiliğinden kontrol et.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void check(true));
    const id = setInterval(() => void check(true), 15000);
    return () => {
      sub.remove();
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resend = async () => {
    setBusy('send');
    setMsg(null);
    try {
      await sendVerificationEmail();
      setMsg({ ok: true, text: 'Doğrulama e-postası yeniden gönderildi. Gereksiz (spam) klasörüne de bak.' });
    } catch (e) {
      setMsg({ ok: false, text: authErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{
        padding: space.xl,
        gap: space.lg,
        paddingTop: insets.top + space.xxl,
        maxWidth: 560,
        width: '100%',
        alignSelf: 'center',
      }}>
      <Text style={{ fontSize: 64, textAlign: 'center' }}>📬</Text>
      <Text style={{ fontSize: font.title, fontWeight: '900', color: t.c.text, textAlign: 'center' }}>
        E-postanı doğrula
      </Text>
      <Muted>
        {firebaseUser?.email ?? 'E-posta'} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkla, sonra buraya
        dön. Uygulama kendiliğinden devam eder.
      </Muted>
      {msg ? (
        <Card style={{ backgroundColor: msg.ok ? t.c.successSoft : t.c.warningSoft }}>
          <Text style={{ color: t.c.text, fontWeight: '700' }}>{msg.text}</Text>
        </Card>
      ) : null}
      <Button
        label="Doğruladım, devam et"
        icon="checkmark-circle-outline"
        busy={busy === 'check'}
        onPress={() => void check()}
      />
      <Button
        label="E-postayı tekrar gönder"
        icon="mail-outline"
        variant="ghost"
        busy={busy === 'send'}
        onPress={() => void resend()}
      />
      <View style={{ height: space.md }} />
      <Button label="Başka hesapla giriş yap" icon="log-out-outline" variant="ghost" onPress={() => void logout()} />
    </ScrollView>
  );
}
