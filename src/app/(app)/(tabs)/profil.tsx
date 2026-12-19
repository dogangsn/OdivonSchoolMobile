import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { useAuth } from '@/lib/auth';
import { WEB_URL } from '@/lib/config';
import { accountLinks } from '@/lib/menu';
import { planOf } from '@/shared/core/entitlements';
import { PLANS } from '@/shared/models/subscription';
import { isStudent } from '@/shared/models/user';
import { openItem, openWeb } from '@/ui/section-list';
import { colors, font, space } from '@/theme';
import { Button, Card, Muted } from '@/ui';

const ROLE_LABELS: Record<string, string> = {
  student: 'Öğrenci',
  user: 'Öğrenci',
  teacher: 'Öğretmen',
  parent: 'Veli',
  admin: 'Yönetici',
};

export default function ProfileScreen() {
  const { profile, firebaseUser, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const plan = PLANS[planOf(profile)];

  function confirmLogout() {
    Alert.alert('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await logout();
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.name}>{profile?.displayName ?? 'Odivon kullanıcısı'}</Text>
        <Muted>{profile?.username ?? firebaseUser?.email ?? ''}</Muted>
        <Muted>
          {ROLE_LABELS[profile?.role ?? 'student']}
          {profile?.grade ? ` · ${profile.grade}. sınıf` : ''}
        </Muted>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Paket: {plan.label}</Text>
        <Muted>Uygulama içi satın alma bir sonraki sürümde gelecek. Mevcut Pro ve okul lisansları burada da geçerli.</Muted>
      </Card>

      <Card>
        <Button variant="ghost" label="Profil ayarları ve avatar" onPress={() => openWeb('/panel/profil', 'Profil')} />
        {profile && isStudent(profile) ? (
          <Button variant="ghost" label="Veli bağlantısı kodu" onPress={() => openWeb('/panel/profil', 'Profil')} />
        ) : null}
        {profile
          ? accountLinks(profile).map((l) => (
              <Button key={l.path} variant="ghost" label={l.label} onPress={() => openItem(l)} />
            ))
          : null}
        <Button variant="ghost" label="Gizlilik politikası" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/gizlilik`)} />
        <Button variant="ghost" label="Hesabımı sil" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/hesap-silme`)} />
        <Button label="Çıkış yap" onPress={confirmLogout} busy={busy} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg },
  name: { fontSize: font.title, fontWeight: '800', color: colors.text },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
});
