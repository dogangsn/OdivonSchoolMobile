import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, type ComponentProps } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useGuestQuota } from '@/lib/guest';
import { font, radius, space, tint } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { DuelHomeCard } from '@/features/duel/home-card';
import { Appear, Button, Card, Hero, IconBadge, Muted, Overlap, PressableScale, ProgressBar, SectionTitle } from '@/ui';
import { cellWidth, useLayout } from '@/ui/layout';

type IonName = ComponentProps<typeof Ionicons>['name'];

const TILES: { label: string; icon: IonName; href: string; locked?: boolean }[] = [
  { label: 'Konu testleri', icon: 'document-text', href: '/test' },
  { label: 'Ders notları', icon: 'book', href: '/defter' },
  { label: 'Kütüphane', icon: 'library', href: '/kutuphane' },
  { label: 'Sesli okuma', icon: 'mic', href: '/okuma' },
  { label: 'Simülasyonlar', icon: 'flask', href: '/simulasyonlar' },
  { label: 'LGS', icon: 'school', href: '/lgs' },
  { label: 'Oyunlar', icon: 'game-controller', href: '/oyunlar', locked: true },
  { label: 'Düello', icon: 'flash', href: '/duello', locked: true },
  { label: 'Deneme', icon: 'reader', href: '/deneme', locked: true },
];

/** Giriş yapmamış ziyaretçinin ana sayfası: ücretsiz test hakkı + üyelik çağrısı. */
export function GuestHome() {
  const t = useTheme();
  const s = useStyles();
  const { cols } = useLayout();
  const { quota, refresh } = useGuestQuota();
  useFocusEffect(useCallback(() => refresh(), [refresh]));
  const left = quota?.remaining ?? null;

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Hero
        title="Odivon'a hoş geldin 👋"
        subtitle="Üye olmadan deneyebilirsin. İlerlemeni saklamak için ücretsiz üye ol."
      />
      <Overlap>
        <DuelHomeCard guest />
        <Card index={0}>
          <View style={s.head}>
            <IconBadge name="ticket" fg={t.c.accent} bg={t.c.accentSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>
                {left === null
                  ? 'Ücretsiz deneme'
                  : left > 0
                    ? `Bugün ${left} ücretsiz testin var`
                    : 'Bugünkü ücretsiz testlerin bitti'}
              </Text>
              <Muted>
                {left === 0
                  ? 'Devam etmek için ücretsiz üye ol; sonuçların, XP ve serin kaydedilir.'
                  : `Misafir olarak günde ${quota?.limit ?? 5} konu testi çözebilirsin.`}
              </Muted>
            </View>
          </View>
          {quota ? <ProgressBar pct={(quota.remaining / quota.limit) * 100} color={t.c.accent} height={8} /> : null}
          {left === 0 ? (
            <Button label="Ücretsiz üye ol" icon="person-add" onPress={() => router.push('/kayit')} />
          ) : (
            <Button label="Test çöz" icon="play" onPress={() => router.push('/test')} />
          )}
        </Card>

        <Card index={1}>
          <Text style={s.cardTitle}>Üye olunca neler açılır?</Text>
          <Muted>
            Oyunlar, canlı düello, deneme sınavları, akıllı tekrar, lig ve rozetler. Öğretmenin ve velin de takip eder.
          </Muted>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button label="Üye ol" icon="person-add-outline" onPress={() => router.push('/kayit')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" label="Giriş yap" icon="log-in-outline" onPress={() => router.push('/giris')} />
            </View>
          </View>
        </Card>

        <SectionTitle>Keşfet</SectionTitle>
        <View style={s.grid}>
          {TILES.map((tile, i) => {
            const tn = tint(t, i);
            return (
              <Appear key={tile.href} index={i + 2} style={{ width: cellWidth(Math.max(3, cols)), padding: space.xs }}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={tile.locked ? `${tile.label}, üyelere özel` : tile.label}
                  onPress={() => router.push(tile.href as Href)}
                  style={s.tile}>
                  <View style={[s.icon, { backgroundColor: tn.bg }]}>
                    <Ionicons name={tile.icon} size={20} color={tn.fg} />
                  </View>
                  <Text style={s.tileLabel} numberOfLines={1}>
                    {tile.label}
                  </Text>
                  {tile.locked ? (
                    <View style={s.lock}>
                      <Ionicons name="lock-closed" size={10} color={t.c.accent} />
                      <Text style={s.lockText}>Üye</Text>
                    </View>
                  ) : null}
                </PressableScale>
              </Appear>
            );
          })}
        </View>
      </Overlap>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  tile: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    paddingVertical: space.lg,
    alignItems: 'center',
    gap: 8,
  },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  lock: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: t.c.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lockText: { fontSize: 10, fontWeight: '900', color: t.c.accent },
}));
