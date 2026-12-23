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
  interpolateColor,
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
import { makeStyles, useTheme } from '@/theme/provider';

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
  const t = useTheme();
  const s = useStyles();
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
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <LoginBackdrop />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            s.scroll,
            { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg },
          ]}
          keyboardShouldPersistTaps="handled">
          {router.canGoBack() ? (
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Misafir olarak devam et"
              hitSlop={10}
              style={[s.close, { top: insets.top + space.sm, right: space.lg }]}>
              <Ionicons name="close" size={22} color={t.c.textMuted} />
            </Pressable>
          ) : null}
          <View style={{ alignItems: 'center' }}>
            <Animated.View key={bubble} entering={ZoomIn.springify().damping(15)} style={s.bubble}>
              <Text style={s.bubbleText}>{bubble}</Text>
              <View style={s.bubbleTail} />
            </Animated.View>
            <Animated.View entering={ZoomIn.delay(100).springify().damping(9)}>
              <Owl mood={mood} look={look} onPress={() => setTap(TAPS[Math.floor(Math.random() * TAPS.length)])} />
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: 'center', gap: 2 }}>
            <Text style={s.brand}>Odivon School</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 28, overflow: 'hidden' }}>
              <Animated.Text
                key={WORDS[word]}
                entering={FadeInDown.springify().damping(14)}
                exiting={FadeOutUp.duration(200)}
                style={s.word}>
                {WORDS[word]}.
              </Animated.Text>
              <Text style={s.wordRest}> Hepsi tek yerde.</Text>
            </View>
          </Animated.View>

          <Animated.View entering={SlideInDown.delay(260).springify().damping(16)} style={[s.card, cardShake]}>
            <FloatInput
              icon="person"
              label="Kullanıcı adı / e-posta"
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
              right={
                id ? (
                  <Pressable
                    onPress={() => setId('')}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Temizle">
                    <Ionicons name="close-circle" size={20} color={t.c.textFaint} />
                  </Pressable>
                ) : null
              }
            />
            <FloatInput
              ref={pwRef}
              icon="lock-closed"
              label="Şifre"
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
                  accessibilityLabel={show ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  style={s.eyeBtn}>
                  <Ionicons name={show ? 'eye-off' : 'eye'} size={18} color={t.c.primary} />
                </Pressable>
              }
            />
            {error ? (
              <Animated.View entering={FadeIn} style={s.errorBox}>
                <Ionicons name="alert-circle" size={18} color={t.c.danger} />
                <Text style={s.error} accessibilityLiveRegion="polite">
                  {error}
                </Text>
              </Animated.View>
            ) : null}
            <Pressable
              onPress={() => router.push('/sifre')}
              accessibilityRole="button"
              style={{ alignSelf: 'flex-end' }}>
              <Text style={s.link}>Şifremi unuttum</Text>
            </Pressable>
            <ShimmerButton label="Giriş yap" busy={busy} onPress={submit} />
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(450)} style={{ gap: space.md, alignItems: 'center' }}>
            <Pressable onPress={() => router.push('/kayit')} accessibilityRole="button" style={s.signup}>
              <Text style={s.signupText}>Yeni misin? </Text>
              <Text style={[s.signupText, { fontWeight: '900', color: t.c.primary }]}>Ücretsiz hesap aç</Text>
              <Ionicons name="arrow-forward" size={16} color={t.c.primary} />
            </Pressable>
            <Text style={s.hint}>Öğretmeninin verdiği kullanıcı adıyla da giriş yapabilirsin.</Text>
            <Text style={s.version}>{appVersion().label}</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Yüzen etiketli giriş alanı: etiket odakta/doluyken yukarı kayar, simge kutusu renklenir, kenar parlar. */
function FloatInput({
  icon,
  label,
  focused,
  right,
  ref,
  value,
  ...props
}: TextInputProps & {
  icon: IonName;
  label: string;
  focused: boolean;
  right?: React.ReactNode;
  ref?: React.Ref<TextInputInstance>;
}) {
  const t = useTheme();
  const s = useStyles();
  const up = useSharedValue(value ? 1 : 0);
  const glow = useSharedValue(0);
  useEffect(() => {
    up.value = withTiming(focused || !!value ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
    glow.value = withTiming(focused ? 1 : 0, { duration: 200 });
  }, [focused, value, up, glow]);
  const labelSt = useAnimatedStyle(() => ({
    transform: [{ translateY: -up.value * 11 }, { scale: 1 - up.value * 0.22 }],
  }));
  const boxSt = useAnimatedStyle(() => ({
    borderColor: interpolateColor(glow.value, [0, 1], [t.c.border, t.c.primary]),
    shadowOpacity: glow.value * 0.25,
  }));
  return (
    <Animated.View style={[s.input, focused && { backgroundColor: t.c.surface }, boxSt]}>
      <View style={[s.iconBox, focused && { backgroundColor: t.c.primary }]}>
        <Ionicons name={icon} size={17} color={focused ? '#fff' : t.c.primary} />
      </View>
      <View style={{ flex: 1, minWidth: 0, height: '100%', justifyContent: 'center' }}>
        <Animated.Text
          pointerEvents="none"
          numberOfLines={1}
          style={[
            s.floatLabel,
            { color: focused ? t.c.primary : t.c.textMuted, transformOrigin: 'left center' },
            labelSt,
          ]}>
          {label}
        </Animated.Text>
        <TextInput
          ref={ref}
          value={value}
          style={s.inputText}
          selectionColor={t.c.primary}
          accessibilityLabel={label}
          {...props}
        />
      </View>
      {right}
    </Animated.View>
  );
}

function ShimmerButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  const x = useSharedValue(0);
  const press = useSharedValue(1);
  useEffect(() => {
    x.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1600 })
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
      <Animated.View
        style={[
          {
            borderRadius: 18,
            overflow: 'hidden',
            shadowColor: '#6366f1',
            shadowOpacity: 0.35,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 8 },
            elevation: 6,
          },
          scale,
        ]}>
        <LinearGradient
          colors={['#6366f1', '#8b5cf6', '#d946ef']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height: 56, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={{ color: '#fff', fontSize: font.h3, fontWeight: '900', letterSpacing: 0.3 }}>{label}</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </>
          )}
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: -20,
                bottom: -20,
                width: 46,
                backgroundColor: 'rgba(255,255,255,0.22)',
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

const useStyles = makeStyles((t) => ({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: space.xl,
    gap: space.lg,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  close: {
    position: 'absolute',
    top: space.sm,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  bubble: {
    backgroundColor: t.c.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 10,
    maxWidth: 300,
    shadowColor: '#4f46e5',
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  bubbleText: { color: t.c.text, fontWeight: '800', fontSize: font.small, textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    bottom: -7,
    left: '50%',
    marginLeft: -8,
    width: 16,
    height: 16,
    backgroundColor: t.c.surface,
    transform: [{ rotate: '45deg' }],
  },
  brand: { fontSize: font.big, fontWeight: '900', color: t.c.text, letterSpacing: -0.8 },
  word: { fontSize: font.h2, fontWeight: '900', color: t.c.primary },
  wordRest: { fontSize: font.h2, fontWeight: '700', color: t.c.textMuted },
  card: {
    backgroundColor: t.mode === 'dark' ? 'rgba(20,24,44,0.85)' : 'rgba(255,255,255,0.88)',
    borderColor: t.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderRadius: 28,
    padding: space.xl,
    gap: space.md,
    shadowColor: '#4f46e5',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 5,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 62,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 18,
    backgroundColor: t.mode === 'dark' ? '#161b30' : '#f5f6fb',
    borderWidth: 1.5,
    shadowColor: '#6366f1',
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatLabel: { position: 'absolute', left: 0, right: 0, fontSize: font.body, fontWeight: '600' },
  inputText: {
    color: t.c.text,
    fontSize: font.body,
    fontWeight: '700',
    paddingTop: 16,
    paddingBottom: 0,
    height: '100%',
    // Web önizlemesinde tarayıcının odak çerçevesi; kutunun kendi parlayan kenarı var.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  eyeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: t.c.dangerSoft,
  },
  error: { flex: 1, color: t.c.danger, fontSize: font.small, fontWeight: '700' },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small },
  signup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  signupText: { color: t.c.text, fontSize: font.body, fontWeight: '700' },
  hint: { color: t.c.textMuted, fontSize: font.small, textAlign: 'center' },
  version: { color: t.c.textFaint, fontSize: 12, fontWeight: '600' },
}));
