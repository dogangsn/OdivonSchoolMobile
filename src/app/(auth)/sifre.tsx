import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authErrorMessage, resetPassword } from '@/lib/account';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Field, Muted } from '@/ui';

/** Şifremi unuttum: e-postaya sıfırlama bağlantısı gönderir. */
export default function ForgotPasswordScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async () => {
    if (!email.includes('@')) {
      setMsg({ ok: false, text: 'Hesabının e-posta adresini yaz.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await resetPassword(email);
      setMsg({
        ok: true,
        text: `Şifre sıfırlama bağlantısı ${email.trim()} adresine gönderildi. Gereksiz (spam) klasörüne de bak.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: authErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{
        padding: space.xl,
        gap: space.lg,
        paddingTop: insets.top + space.lg,
        maxWidth: 560,
        width: '100%',
        alignSelf: 'center',
      }}
      keyboardShouldPersistTaps="handled">
      <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8}>
        <Text style={{ color: t.c.primary, fontWeight: '800', fontSize: font.body }}>← Girişe dön</Text>
      </Pressable>
      <Text style={{ fontSize: font.title, fontWeight: '900', color: t.c.text }}>Şifremi unuttum</Text>
      <Muted>
        Hesabının e-posta adresini yaz, şifreni yenilemen için bir bağlantı gönderelim. Öğretmeninin açtığı kullanıcı
        adıyla giriş yapıyorsan yeni şifreyi öğretmenin verir.
      </Muted>
      <Card style={{ gap: space.md }}>
        <Field
          label="E-posta"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          placeholder="ornek@eposta.com"
          onSubmitEditing={() => void send()}
        />
        {msg ? <Text style={{ color: msg.ok ? t.c.success : t.c.danger, fontWeight: '700' }}>{msg.text}</Text> : null}
        <Button label="Bağlantı gönder" icon="mail-outline" busy={busy} onPress={() => void send()} />
      </Card>
    </ScrollView>
  );
}
