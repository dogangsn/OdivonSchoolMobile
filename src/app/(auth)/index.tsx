import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loginErrorMessage, useAuth } from '@/lib/auth';
import { appVersion } from '@/lib/version';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Field, Muted } from '@/ui';

export default function LoginScreen() {
  const { login } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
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
    <View style={s.root}>
      <LinearGradient
        colors={t.c.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[s.band, { height: 300 + insets.top }]}>
        <View style={s.blobA} />
        <View style={s.blobB} />
      </LinearGradient>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingTop: insets.top + space.xxl }]}
          keyboardShouldPersistTaps="handled">
          <View style={s.brand}>
            <Animated.View entering={ZoomIn.springify().damping(14)} style={s.logoWrap}>
              <Image source={require('@/assets/images/icon.png')} style={s.logo} contentFit="contain" />
            </Animated.View>
            <Animated.Text entering={FadeInDown.delay(120)} style={s.heading}>
              Odivon School
            </Animated.Text>
            <Animated.Text entering={FadeInDown.delay(200)} style={s.tagline}>
              Öğrenmeyi oyuna çeviren okul platformu
            </Animated.Text>
          </View>

          <Card index={3} style={{ gap: space.lg, padding: space.xl }}>
            <Text style={s.cardTitle}>Giriş yap</Text>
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
              <Animated.Text entering={FadeIn} style={s.error} accessibilityLiveRegion="polite">
                {error}
              </Animated.Text>
            ) : null}
            <Button label="Giriş yap" icon="log-in-outline" onPress={submit} busy={busy} />
          </Card>

          <Animated.View entering={FadeInDown.delay(360)} style={{ gap: space.sm }}>
            <Muted>
              Öğretmeninizin verdiği kullanıcı adıyla da giriş yapabilirsiniz. Hesabınız yoksa hemen ücretsiz
              açabilirsiniz.
            </Muted>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button
                  variant="ghost"
                  label="Hesap aç"
                  icon="person-add-outline"
                  onPress={() => router.push('/kayit')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button variant="ghost" label="Şifremi unuttum" onPress={() => router.push('/sifre')} />
              </View>
            </View>
          </Animated.View>
          <Text style={s.version}>{appVersion().label}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.c.background },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  blobA: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -90,
    right: -70,
  },
  blobB: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: -40,
    left: -40,
  },
  scroll: { padding: space.xl, gap: space.xl, flexGrow: 1 },
  brand: { alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  logoWrap: {
    backgroundColor: '#fff',
    borderRadius: 26,
    padding: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logo: { width: 76, height: 76, borderRadius: 20 },
  heading: { fontSize: font.big, fontWeight: '900', color: '#fff', letterSpacing: -0.6 },
  tagline: { fontSize: font.body, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  cardTitle: { fontSize: font.h2, fontWeight: '800', color: t.c.text },
  error: { color: t.c.danger, fontSize: font.small, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: 12, color: t.c.textFaint, fontWeight: '600' },
}));
