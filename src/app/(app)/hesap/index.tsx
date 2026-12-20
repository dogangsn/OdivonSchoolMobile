import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips, Toggle } from '@/features/tools/kit';
import { authErrorMessage, resetPassword, saveProfile, saveTeacherInfo, setNotifyEmail } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { STUDENT_EMAIL_DOMAIN } from '@/shared/core/student-accounts';
import { LEVEL_GRADES, type EducationLevel } from '@/shared/models/test-category';
import { isStudent } from '@/shared/models/user';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Field, Muted } from '@/ui';

const LEVELS: { id: EducationLevel; label: string }[] = [
  { id: 'okuloncesi', label: 'Okul öncesi' },
  { id: 'ilkokul', label: 'İlkokul' },
  { id: 'ortaokul', label: 'Ortaokul' },
  { id: 'lise', label: 'Lise' },
  { id: 'kpss', label: 'KPSS' },
];

type Msg = { ok: boolean; text: string } | null;

/** Profil ayarları (web /panel/profil): ad, kademe/sınıf, okul/branş, şifre, e-posta özeti. */
export default function ProfileSettingsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const student = isStudent(profile);
  const teacher = profile?.role === 'teacher';
  const [name, setName] = useState('');
  const [level, setLevel] = useState<EducationLevel>('ortaokul');
  const [grade, setGrade] = useState<number | null>(null);
  const [age, setAge] = useState<4 | 5>(5);
  const [school, setSchool] = useState('');
  const [branch, setBranch] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [pwMsg, setPwMsg] = useState<Msg>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.displayName || '');
    if (profile.gradeLevel) setLevel(profile.gradeLevel);
    setGrade(profile.grade ?? null);
    if (profile.preschoolAge) setAge(profile.preschoolAge);
    setSchool(profile.school ?? '');
    setBranch(profile.branch ?? '');
    // Yalnız ilk yüklemede doldur; yazarken canlı güncelleme alanları ezmesin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  const email = (profile?.email || '').toLowerCase();
  const realEmail = !!email && !profile?.createdByTeacher && !email.endsWith('@' + STUDENT_EMAIL_DOMAIN);

  const save = async () => {
    if (!profile) return;
    if (!name.trim()) return setMsg({ ok: false, text: 'Lütfen adınızı ve soyadınızı girin.' });
    setBusy('save');
    setMsg(null);
    try {
      await saveProfile(profile.uid, {
        displayName: name,
        ...(student ? { gradeLevel: level, grade, preschoolAge: age } : {}),
      });
      if (teacher) await saveTeacherInfo(profile.uid, school, branch);
      setMsg({ ok: true, text: 'Profil bilgileriniz güncellendi.' });
    } catch (e) {
      setMsg({ ok: false, text: `Hata: ${authErrorMessage(e)}` });
    } finally {
      setBusy(null);
    }
  };

  const reset = async () => {
    if (!profile?.email) return;
    setBusy('pw');
    setPwMsg(null);
    try {
      await resetPassword(profile.email);
      setPwMsg({ ok: true, text: `Şifre sıfırlama bağlantısı ${profile.email} adresine gönderildi.` });
    } catch (e) {
      setPwMsg({ ok: false, text: authErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const note = (m: Msg) =>
    m ? <Text style={{ color: m.ok ? t.c.success : t.c.danger, fontWeight: '700' }}>{m.text}</Text> : null;

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
      keyboardShouldPersistTaps="handled">
      <Card style={{ gap: space.md }}>
        <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Kişisel bilgiler</Text>
        <Field label="Ad Soyad" value={name} onChangeText={setName} maxLength={80} />
        <Muted>{profile?.username ? `Kullanıcı adı: ${profile.username}` : `E-posta: ${profile?.email ?? ''}`}</Muted>
        {student ? (
          <>
            <Text style={{ fontWeight: '800', color: t.c.text }}>Kademe</Text>
            <Chips>
              {LEVELS.map((l) => (
                <Chip
                  key={l.id}
                  label={l.label}
                  on={level === l.id}
                  onPress={() => {
                    setLevel(l.id);
                    if (grade !== null && !LEVEL_GRADES[l.id].includes(grade)) setGrade(null);
                  }}
                />
              ))}
            </Chips>
            {level === 'okuloncesi' ? (
              <Chips>
                <Chip label="4-5 yaş" on={age === 4} onPress={() => setAge(4)} />
                <Chip label="5-6 yaş" on={age === 5} onPress={() => setAge(5)} />
              </Chips>
            ) : LEVEL_GRADES[level].length ? (
              <>
                <Text style={{ fontWeight: '800', color: t.c.text }}>Sınıf</Text>
                <Chips>
                  {LEVEL_GRADES[level].map((g) => (
                    <Chip key={g} label={`${g}. sınıf`} on={grade === g} onPress={() => setGrade(g)} />
                  ))}
                </Chips>
              </>
            ) : null}
          </>
        ) : null}
        {teacher ? (
          <>
            <Field label="Okul" value={school} onChangeText={setSchool} maxLength={120} />
            <Field label="Branş" value={branch} onChangeText={setBranch} maxLength={80} />
          </>
        ) : null}
        {note(msg)}
        <Button label="Kaydet" icon="save-outline" busy={busy === 'save'} onPress={() => void save()} />
      </Card>

      {realEmail ? (
        <Card style={{ gap: space.md }}>
          <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Şifre</Text>
          <Muted>Şifreni değiştirmek için e-postana bir sıfırlama bağlantısı gönderelim.</Muted>
          {note(pwMsg)}
          <Button
            label="Şifre sıfırlama bağlantısı gönder"
            icon="key-outline"
            variant="ghost"
            busy={busy === 'pw'}
            onPress={() => void reset()}
          />
        </Card>
      ) : (
        <Card>
          <Muted>Şifreni öğretmenin değiştirebilir.</Muted>
        </Card>
      )}

      {realEmail && profile ? (
        <Card style={{ gap: space.sm }}>
          <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>E-posta</Text>
          <Toggle
            label="Haftalık e-posta özeti"
            value={profile.notifyEmail !== false}
            onChange={(v) => void setNotifyEmail(profile.uid, v).catch(() => undefined)}
          />
        </Card>
      ) : null}
      <View />
    </ScrollView>
  );
}
