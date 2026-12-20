import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOutUp,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoginBackdrop } from '@/features/login/backdrop';
import { Owl, type OwlMood } from '@/features/login/owl';
import { loginErrorMessage, useAuth } from '@/lib/auth';
import { appVersion } from '@/lib/version';
import { font, space } from '@/theme';

type IonName = ComponentProps<typeof Ionicons>['name'];

const WORDS = ['Oyna', 'Öğren', 'Yarış', 'Keşfet', 'Kazan'];
const TAPS = [
  'Hu hu! Bana dokunmak gıdıklıyor 🤭',
  'Bugün 5 soru çözmeye ne dersin? 🎯',
  'Seri yapmak için her gün bir test yeter 🔥',
  'Düelloda beni yenebilir misin? ⚔️',
  'Baykuşlar gece okur, sen gündüz oku 📚',
];

const BUBBLE: Record<OwlMood, string> = {
  idle: 'Hu hu! Ben Odi. Hoş geldin 👋',
  watch: 'Kullanıcı adını yaz, ben dikkatle bakıyorum 👀',
  hide: 'Gözlerimi kapattım, şifren güvende 🙈',
  peek: 'Hmm… sadece bir göz attım 🫣',
  busy: 'Kapıyı açıyorum…',
  error: '',
  happy: 'Harika! İçeri giriyoruz 🎉',
};

export default function LoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState<'id' | 'pw' | null>(null);
  const [busy, setBusy] = useState(false);
  const [happy, setHappy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tap, setTap] = useState<string | null>(null);
  const [word, setWord] = useState(0);
  const pwRef = useRef<TextInputInstance>(null);
  const look = useSharedValue(0);
  const shake = useSharedValue(0);

  useEffect(() => {
    const timer = setInterval(() => setWord((w) => (w + 1) % WORDS.length), 1800);
    return () => clearInterval(timer);
  }, []);

  // Gözler: kullanıcı adı yazılırken metnin ucunu izler, boştayken etrafa bakınır.
  useEffect(() => {
    if (focus === 'id') {
      look.value = withSpring(Math.min(id.length / 22, 1) * 2 - 1, { damping: 14 });
    } else if (focus === null) {
      look.value = withRepeat(
        withSequence(
          withTiming(-0.8, { duration: 900 }),
          withTiming(0.8, { duration: 1400 }),
          withTiming(0, { duration: 900 })
        ),
        -1
      );
    } else {
      look.value = withTiming(0);
    }
  }, [focus, id.length, look]);

  const mood: OwlMood = happy
    ? 'happy'
    : error
      ? 'error'
      : busy
        ? 'busy'
        : focus === 'pw'
          ? show
            ? 'peek'
            : 'hide'
          : focus === 'id'
            ? 'watch'
            : 'idle';
  const bubble = tap ?? (mood === 'error' ? `Hımm 🤔 ${error}` : BUBBLE[mood]);

  async function submit() {
    if (!id.trim() || !password) {
      setError('Kullanıcı adını (ya da e-postanı) ve şifreni yaz.');
      shake.value = withSequence(...[-12, 12, -8, 8, 0].map((v) => withTiming(v, { duration: 60 })));
      return;
    }
    setBusy(true);
    setError(null);
    setTap(null);
    try {
      await login(id, password);
      setHappy(true);
    } catch (err) {
      setError(loginErrorMessage(err));
      shake.value = withSequence(...[-12, 12, -8, 8, 0].map((v) => withTiming(v, { duration: 60 })));
    } finally {
      setBusy(false);
    }
  }

  const cardShake = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  return (
    <View style={{ flex: 1, backgroundColor: '#1e1b4b' }}>
      <LoginBackdrop />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            padding: space.xl,
            paddingTop: insets.top + space.lg,
            paddingBottom: insets.bottom + space.lg,
            gap: space.lg,
            width: '100%',
            maxWidth: 480,
            alignSelf: 'center',
          }}
          keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center' }}>
            <Animated.View key={bubble} entering={ZoomIn.springify().damping(15)} style={st.bubble}>
              <Text style={st.bubbleText}>{bubble}</Text>
              <View style={st.bubbleTail} />
            </Animated.View>
            <Animated.View entering={ZoomIn.delay(100).springify().damping(9)}>
              <Owl mood={mood} look={look} onPress={() => setTap(TAPS[Math.floor(Math.random() * TAPS.length)])} />
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: 'center', gap: 2 }}>
            <Text style={st.brand}>Odivon School</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 30, overflow: 'hidden' }}>
              <Animated.Text
                key={WORDS[word]}
                entering={FadeInDown.springify().damping(14)}
                exiting={FadeOutUp.duration(200)}
                style={st.word}>
                {WORDS[word]}.
              </Animated.Text>
              <Text style={st.wordRest}> Hepsi tek yerde.</Text>
            </View>
          </Animated.View>

          <Animated.View entering={SlideInDown.delay(260).springify().damping(16)} style={[st.card, cardShake]}>
            <Input
              icon="person-outline"
              placeholder="Kullanıcı adı ya da e-posta"
              value={id}
              onChangeText={(v) => {
                setId(v);
                setError(null);
              }}
              focused={focus === 'id'}
              onFocus={() => {
                setFocus('id');
                setTap(null);
              }}
              onBlur={() => setFocus((f) => (f === 'id' ? null : f))}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => pwRef.current?.focus()}
            />
            <Input
              ref={pwRef}
              icon="lock-closed-outline"
              placeholder="Şifre"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setError(null);
              }}
              focused={focus === 'pw'}
              onFocus={() => {
                setFocus('pw');
                setTap(null);
              }}
              onBlur={() => setFocus((f) => (f === 'pw' ? null : f))}
              secureTextEntry={!show}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
              right={
                <Pressable
                  onPress={() => setShow((v) => !v)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={show ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                  <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color="rgba(255,255,255,0.75)" />
                </Pressable>
              }
            />
            {error ? (
              <Animated.Text entering={FadeIn} style={st.error} accessibilityLiveRegion="polite">
                {error}
              </Animated.Text>
            ) : null}
            <ShimmerButton label="Giriş yap" busy={busy} onPress={submit} />
            <Pressable
              onPress={() => router.push('/sifre')}
              accessibilityRole="button"
              style={{ alignSelf: 'center', padding: 4 }}>
              <Text style={st.link}>Şifremi unuttum</Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(450)} style={{ gap: space.md, alignItems: 'center' }}>
            <Pressable onPress={() => router.push('/kayit')} accessibilityRole="button" style={st.signup}>
              <Text style={st.signupText}>Yeni misin? </Text>
              <Text style={[st.signupText, { fontWeight: '900', color: '#fde68a' }]}>Ücretsiz hesap aç</Text>
              <Ionicons name="arrow-forward" size={16} color="#fde68a" />
            </Pressable>
            <Text style={st.hint}>Öğretmeninin verdiği kullanıcı adıyla da giriş yapabilirsin.</Text>
            <Text style={st.version}>{appVersion().label}</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Input({
  icon,
  focused,
  right,
  ref,
  ...props
}: TextInputProps & { icon: IonName; focused: boolean; right?: React.ReactNode; ref?: React.Ref<TextInputInstance> }) {
  return (
    <View style={[st.input, focused && st.inputFocus]}>
      <Ionicons name={icon} size={20} color={focused ? '#fde68a' : 'rgba(255,255,255,0.7)'} />
      <TextInput
        ref={ref}
        placeholderTextColor="rgba(255,255,255,0.55)"
        style={st.inputText}
        selectionColor="#fde68a"
        {...props}
      />
      {right}
    </View>
  );
}

function ShimmerButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  const x = useSharedValue(0);
  const press = useSharedValue(1);
  useEffect(() => {
    x.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1200 })
      ),
      -1
    );
  }, [x]);
  const shine = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + x.value * 520 }, { rotate: '20deg' }] }));
  const scale = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  return (
    <Pressable
      onPress={busy ? undefined : onPress}
      onPressIn={() => (press.value = withSpring(0.96))}
      onPressOut={() => (press.value = withSpring(1))}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      accessibilityLabel={label}>
      <Animated.View style={[{ borderRadius: 18, overflow: 'hidden' }, scale]}>
        <LinearGradient
          colors={['#f59e0b', '#ec4899', '#8b5cf6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height: 56, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={{ color: '#fff', fontSize: font.h3, fontWeight: '900', letterSpacing: 0.3 }}>{label}</Text>
              <Ionicons name="rocket-outline" size={20} color="#fff" />
            </>
          )}
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: -20,
                bottom: -20,
                width: 50,
                backgroundColor: 'rgba(255,255,255,0.28)',
                left: 0,
              },
              shine,
            ]}
          />
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const st = {
  bubble: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 10,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  bubbleText: { color: '#312e81', fontWeight: '800' as const, fontSize: font.small, textAlign: 'center' as const },
  bubbleTail: {
    position: 'absolute' as const,
    bottom: -7,
    left: '50%' as const,
    marginLeft: -8,
    width: 16,
    height: 16,
    backgroundColor: '#fff',
    transform: [{ rotate: '45deg' }],
  },
  brand: { fontSize: font.big, fontWeight: '900' as const, color: '#fff', letterSpacing: -0.8 },
  word: { fontSize: font.h2, fontWeight: '900' as const, color: '#fde68a' },
  wordRest: { fontSize: font.h2, fontWeight: '700' as const, color: 'rgba(255,255,255,0.85)' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderRadius: 28,
    padding: space.xl,
    gap: space.md,
  },
  input: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(15,10,50,0.35)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  inputFocus: { borderColor: '#fde68a', backgroundColor: 'rgba(15,10,50,0.5)' },
  inputText: {
    flex: 1,
    minWidth: 0,
    color: '#fff',
    fontSize: font.body,
    fontWeight: '600' as const,
    height: '100%' as const,
  },
  error: { color: '#fecaca', fontSize: font.small, fontWeight: '800' as const, textAlign: 'center' as const },
  link: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '700' as const,
    fontSize: font.small,
    textDecorationLine: 'underline' as const,
  },
  signup: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.45)',
  },
  signupText: { color: '#fff', fontSize: font.body, fontWeight: '700' as const },
  hint: { color: 'rgba(255,255,255,0.7)', fontSize: font.small, textAlign: 'center' as const },
  version: { color: 'rgba(255,255,255,0.45)', fontSize: 12, fontWeight: '600' as const },
};
