import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loginErrorMessage, useAuth } from '@/lib/auth';
import { WEB_URL } from '@/lib/config';
import { Button, Card, Field, Muted } from '@/ui';
import { colors, font, space } from '@/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!id.trim() || !password) {
      setError('Kullanıcı adınızı (ya da e-postanızı) ve şifrenizi yazın.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(id, password);
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={require('@/assets/images/icon.png')} style={styles.logo} contentFit="contain" />
            <Text style={styles.heading}>Odivon School</Text>
            <Muted>Öğrenmeyi oyuna çeviren okul platformu</Muted>
          </View>

          <Card style={{ gap: space.lg }}>
            <Field
              label="Kullanıcı adı ya da e-posta"
              value={id}
              onChangeText={setId}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              placeholder="ayse.k7m2 ya da ornek@eposta.com"
              returnKeyType="next"
            />
            <Field
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <Button label="Giriş yap" onPress={submit} busy={busy} />
          </Card>

          <View style={{ gap: space.sm }}>
            <Muted>
              Öğretmeninizin verdiği kullanıcı adıyla da giriş yapabilirsiniz. Hesabınız yoksa web sitesinden
              ücretsiz açabilirsiniz.
            </Muted>
            <Button
              variant="ghost"
              label="Hesap aç (web sitesi)"
              onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/kayit`)}
            />
            <Button
              variant="ghost"
              label="Şifremi unuttum"
              onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/giris`)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: space.xl, gap: space.xl, flexGrow: 1, justifyContent: 'center' },
  brand: { alignItems: 'center', gap: space.sm },
  logo: { width: 88, height: 88, borderRadius: 20 },
  heading: { fontSize: font.big, fontWeight: '800', color: colors.text },
  error: { color: colors.danger, fontSize: font.small, fontWeight: '600' },
});
