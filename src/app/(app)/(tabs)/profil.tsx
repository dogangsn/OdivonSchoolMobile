import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Linking, Platform, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { accountLinks } from '@/lib/menu';
import { appVersion, LATEST_APK_URL, RELEASES_URL } from '@/lib/version';
import { planOf, isUnlimited } from '@/shared/core/entitlements';
import { PLANS } from '@/shared/models/subscription';
import { isStudent } from '@/shared/models/user';
import { font, radius, space, type ThemePref } from '@/theme';
import { makeStyles, useTheme, useThemePref } from '@/theme/provider';
import { Button, Card, Hero, IconBadge, Muted, Overlap, PressableScale, SectionTitle, Segmented } from '@/ui';
import { openItem, openWeb } from '@/ui/section-list';
import { UserAvatar } from '@/ui/user-avatar';
import { showDialog } from '@/ui/dialog';

type IonName = ComponentProps<typeof Ionicons>['name'];

const ROLE_LABELS: Record<string, string> = {
  student: 'Öğrenci',
  user: 'Öğrenci',
  teacher: 'Öğretmen',
  parent: 'Veli',
  admin: 'Yönetici',
};

const THEME_OPTIONS: { value: ThemePref; label: string; icon: IonName }[] = [
  { value: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Aydınlık', icon: 'sunny-outline' },
  { value: 'dark', label: 'Karanlık', icon: 'moon-outline' },
];

export default function ProfileScreen() {
  const { profile, firebaseUser, logout } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [pref, setPref] = useThemePref();
  const [busy, setBusy] = useState(false);
  const plan = PLANS[planOf(profile)];
  const name = profile?.displayName ?? 'Odivon kullanıcısı';

  function confirmLogout() {
    showDialog(
      'Çıkış yap',
      'Hesabından çıkmak istediğine emin misin?',
      [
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
      ],
      { icon: 'log-out' }
    );
  }

  const student = !!profile && isStudent(profile);
  const go = (path: string) => () => router.push(path as Href);
  const links: { key: string; label: string; icon: IonName; onPress: () => void }[] = [
    { key: 'profil', label: 'Profil ayarları', icon: 'person-outline', onPress: go('/hesap') },
    { key: 'avatar', label: 'Avatarımı değiştir', icon: 'happy-outline', onPress: go('/hesap/avatar') },
    ...(student
      ? [
          {
            key: 'siniflar',
            label: 'Sınıflarım (kodla katıl)',
            icon: 'school-outline' as IonName,
            onPress: go('/hesap/siniflarim'),
          },
          { key: 'veli', label: 'Veli bağlantısı kodu', icon: 'link-outline' as IonName, onPress: go('/hesap/veli') },
        ]
      : []),
    ...(profile ? accountLinks(profile) : []).map((l) => ({
      key: l.path,
      label: l.label,
      icon: 'chevron-forward-circle-outline' as IonName,
      onPress: () => openItem(l),
    })),
    {
      key: 'gizlilik',
      label: 'Gizlilik politikası',
      icon: 'shield-checkmark-outline',
      onPress: () => openWeb('/gizlilik', 'Gizlilik politikası'),
    },
    { key: 'sil', label: 'Hesabımı sil', icon: 'trash-outline', onPress: go('/hesap/sil') },
  ];

  const themeCard = (index: number) => (
    <Card index={index}>
      <View style={s.head}>
        <IconBadge name={t.mode === 'dark' ? 'moon' : 'sunny'} fg={t.c.warning} bg={t.c.warningSoft} />
        <Text style={[s.cardTitle, { flex: 1 }]}>Görünüm</Text>
      </View>
      <Segmented value={pref} options={THEME_OPTIONS} onChange={setPref} />
      <Muted>Sistem seçiliyse telefonun aydınlık/karanlık ayarını izler.</Muted>
    </Card>
  );

  if (!firebaseUser) {
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
        <Hero title="Misafir" subtitle="Giriş yapmadın. Sonuçların kaydedilmiyor." />
        <Overlap>
          <Card index={0}>
            <View style={s.head}>
              <IconBadge name="person-add" fg={t.c.primary} bg={t.c.primarySoft} />
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Ücretsiz üye ol</Text>
                <Muted>
                  XP, seri, rozetler, oyunlar ve düello için hesabın olsun. Öğretmen ve veli hesabı da açabilirsin.
                </Muted>
              </View>
            </View>
            <Button label="Üye ol" icon="person-add-outline" onPress={() => router.push('/kayit')} />
            <Button variant="ghost" label="Giriş yap" icon="log-in-outline" onPress={() => router.push('/giris')} />
          </Card>
          {themeCard(1)}
          <Card index={2} style={{ padding: 0, gap: 0 }}>
            <PressableScale
              accessibilityRole="button"
              onPress={() => openWeb('/gizlilik', 'Gizlilik politikası')}
              style={s.link}>
              <Ionicons name="shield-checkmark-outline" size={20} color={t.c.primary} />
              <Text style={s.linkLabel}>Gizlilik politikası</Text>
              <Ionicons name="chevron-forward" size={16} color={t.c.textFaint} />
            </PressableScale>
          </Card>
          <Muted>{appVersion().label}</Muted>
        </Overlap>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Hero
        title={name}
        subtitle={`${ROLE_LABELS[profile?.role ?? 'student']}${profile?.grade ? ` · ${profile.grade}. sınıf` : ''} · ${profile?.username ?? firebaseUser?.email ?? ''}`}
        right={
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Avatarı değiştir"
            onPress={go('/hesap/avatar')}>
            <UserAvatar user={profile} size={60} />
          </PressableScale>
        }
      />
      <Overlap>
        <Card index={0}>
          <View style={s.head}>
            <IconBadge name={isUnlimited(profile) ? 'diamond' : 'gift-outline'} fg={t.c.accent} bg={t.c.accentSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Paket: {plan.label}</Text>
              <Muted>
                Uygulama içi satın alma bir sonraki sürümde gelecek. Mevcut Pro ve okul lisansları burada da geçerli.
              </Muted>
            </View>
          </View>
        </Card>

        <Card index={1}>
          <View style={s.head}>
            <IconBadge name={t.mode === 'dark' ? 'moon' : 'sunny'} fg={t.c.warning} bg={t.c.warningSoft} />
            <Text style={[s.cardTitle, { flex: 1 }]}>Görünüm</Text>
          </View>
          <Segmented value={pref} options={THEME_OPTIONS} onChange={setPref} />
          <Muted>Sistem seçiliyse telefonun aydınlık/karanlık ayarını izler.</Muted>
        </Card>

        <SectionTitle>Hesap</SectionTitle>
        <Card index={2} style={{ padding: 0, gap: 0 }}>
          {links.map((l, i) => (
            <PressableScale
              key={l.key}
              accessibilityRole="button"
              onPress={l.onPress}
              style={[s.link, i > 0 && s.divider]}>
              <Ionicons name={l.icon} size={20} color={l.key === 'sil' ? t.c.danger : t.c.primary} />
              <Text style={[s.linkLabel, l.key === 'sil' && { color: t.c.danger }]}>{l.label}</Text>
              <Ionicons name="chevron-forward" size={16} color={t.c.textFaint} />
            </PressableScale>
          ))}
        </Card>

        <Button variant="danger" icon="log-out-outline" label="Çıkış yap" onPress={confirmLogout} busy={busy} />

        <Card index={3}>
          <View style={s.head}>
            <IconBadge name="information-circle-outline" fg={t.c.info} bg={t.c.infoSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{appVersion().label}</Text>
              <Muted>{appVersion().commit ? `Derleme ${appVersion().commit}` : 'Geliştirme sürümü'}</Muted>
            </View>
          </View>
          {Platform.OS === 'android' ? (
            <Button
              variant="ghost"
              icon="download-outline"
              label="En son sürümü indir"
              onPress={() => Linking.openURL(LATEST_APK_URL)}
            />
          ) : null}
          <Button
            variant="ghost"
            icon="list-outline"
            label="Sürüm geçmişi"
            onPress={() => WebBrowser.openBrowserAsync(RELEASES_URL)}
          />
        </Card>
      </Overlap>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 15,
    borderRadius: radius.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.c.border, borderRadius: 0 },
  linkLabel: { flex: 1, fontSize: font.body, fontWeight: '700', color: t.c.text },
}));
