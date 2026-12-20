import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips } from '@/features/tools/kit';
import { authErrorMessage, register } from '@/lib/account';
import { SIGNUP_GRADES, type EducationLevel, levelForGrade } from '@/shared/models/test-category';
import type { SignupProfile, SignupRole } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Field, Muted, PressableScale } from '@/ui';

const ROLES: { id: SignupRole; emoji: string; title: string; sub: string }[] = [
  { id: 'student', emoji: '🎒', title: 'Öğrenciyim', sub: 'Oyun oyna, test çöz' },
  { id: 'teacher', emoji: '🧑‍🏫', title: 'Öğretmenim', sub: 'Sınıfını kur, takip et' },
  { id: 'parent', emoji: '👨‍👩‍👧', title: 'Veliyim', sub: 'Çocuğunu takip et' },
];

const LEVELS: { level: EducationLevel; title: string }[] = [
  { level: 'okuloncesi', title: '🧸 Okul öncesi (Minik)' },
  { level: 'ilkokul', title: '🌱 İlkokul' },
  { level: 'ortaokul', title: '🎒 Ortaokul' },
  { level: 'lise', title: '🏛️ Lise' },
  { level: 'kpss', title: '💼 KPSS' },
];

/** Üye ol (web /kayit): rol, sınıf, ad, e-posta, şifre. Sonra e-posta doğrulama ekranı açılır. */
export default function RegisterScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<SignupRole>('student');
  const [grade, setGrade] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [school, setSchool] = useState('');
  const [branch, setBranch] = useState('');
  const [invite, setInvite] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const profile = (): SignupProfile => {
    if (role === 'teacher') return { role, gradeLevel: 'ilkokul', grade: null, school, branch };
    if (role === 'parent') return { role, gradeLevel: 'ilkokul', grade: null };
    const g = grade ?? 0;
    if (g < 0) return { role, gradeLevel: 'okuloncesi', grade: null, preschoolAge: g === -4 ? 4 : 5 };
    return { role, gradeLevel: g === 0 ? 'kpss' : levelForGrade(g), grade: g === 0 ? null : g };
  };

  const submit = async () => {
    setError(null);
    if (role === 'student' && grade === null) {
      setError('Lütfen sınıfını seç; sana uygun soru ve oyunları buna göre hazırlayacağız.');
      return;
    }
    if (!name.trim()) return setError('Adını ve soyadını yaz.');
    if (!email.trim()) return setError('E-posta adresini yaz.');
    if (password.length < 6) return setError('Şifre en az 6 karakter olmalı.');
    setBusy(true);
    try {
      await register(email, password, name, profile(), invite);
      // Giriş yapılmış olur; kök düzen e-posta doğrulama ekranını açar.
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          s.scroll,
          { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.xxl },
        ]}
        keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8}>
          <Text style={s.back}>← Girişe dön</Text>
        </Pressable>
        <Text style={s.h1}>Yeni hesap oluştur</Text>
        <Muted>Birkaç adımda ücretsiz hesabını aç.</Muted>

        <View style={s.roles}>
          {ROLES.map((r) => (
            <View key={r.id} style={{ flex: 1 }}>
              <PressableScale
                accessibilityRole="button"
                accessibilityState={{ selected: role === r.id }}
                onPress={() => setRole(r.id)}
                style={[s.role, role === r.id && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
                <Text style={{ fontSize: 30 }}>{r.emoji}</Text>
                <Text style={s.roleTitle}>{r.title}</Text>
                <Text style={s.roleSub}>{r.sub}</Text>
              </PressableScale>
            </View>
          ))}
        </View>

        {role === 'student' ? (
          <Card style={{ gap: space.md }}>
            <Text style={s.label}>Kaçıncı sınıftasın?</Text>
            <Muted>Okul öncesi (Minik) hesabını veli açar.</Muted>
            {LEVELS.map((l) => (
              <View key={l.level} style={{ gap: 6 }}>
                <Text style={s.small}>{l.title}</Text>
                <Chips>
                  {SIGNUP_GRADES.filter((g) => g.level === l.level).map((g) => (
                    <Chip key={g.value} label={g.label} on={grade === g.value} onPress={() => setGrade(g.value)} />
                  ))}
                </Chips>
              </View>
            ))}
          </Card>
        ) : role === 'parent' ? (
          <Card>
            <Muted>
              Kayıttan sonra çocuğunun hesabındaki Profil → Veli bağlantısı bölümünden alacağın 6 haneli kodla hesabını
              bağlayabilirsin.
            </Muted>
          </Card>
        ) : (
          <Card style={{ gap: space.md }}>
            <Field label="Okul (isteğe bağlı)" value={school} onChangeText={setSchool} placeholder="Atatürk İlkokulu" />
            <Field
              label="Branş (isteğe bağlı)"
              value={branch}
              onChangeText={setBranch}
              placeholder="Sınıf Öğretmeni, Matematik..."
            />
          </Card>
        )}

        <Card style={{ gap: space.md }}>
          <Field
            label="Ad Soyad"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            textContentType="name"
            placeholder={role === 'teacher' ? 'Ayşe Öğretmen' : role === 'parent' ? 'Fatma Yılmaz' : 'Ahmet Yılmaz'}
          />
          <Field
            label="E-posta"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            placeholder="ornek@eposta.com"
          />
          <Field
            label="Şifre (en az 6 karakter)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={() => void submit()}
          />
          {showInvite ? (
            <Field
              label="Davet kodu"
              value={invite}
              onChangeText={(v) => setInvite(v.toUpperCase())}
              autoCapitalize="characters"
              maxLength={6}
              placeholder="ABC123"
            />
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setShowInvite(true)}>
              <Text style={s.link}>Arkadaşının davet kodu var mı?</Text>
            </Pressable>
          )}
          {error ? (
            <Text style={s.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button label="Hesabımı oluştur" icon="person-add-outline" busy={busy} onPress={() => void submit()} />
        </Card>
        <Muted>
          Hesap açarak kullanım koşullarını ve gizlilik politikasını kabul etmiş olursun. Kayıttan sonra e-postana bir
          doğrulama bağlantısı gelir.
        </Muted>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  scroll: { padding: space.xl, gap: space.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
  back: { color: t.c.primary, fontWeight: '800', fontSize: font.body },
  h1: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  roles: { flexDirection: 'row', gap: space.sm },
  role: {
    alignItems: 'center',
    gap: 2,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  roleTitle: { fontSize: font.small, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  roleSub: { fontSize: font.tiny, color: t.c.textMuted, textAlign: 'center' },
  label: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small },
  error: { color: t.c.danger, fontSize: font.small, fontWeight: '700' },
}));
