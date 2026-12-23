import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Owl } from '@/features/login/owl';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card } from '@/ui';

const PERKS = [
  { emoji: '🎮', text: 'Tüm oyunlar ve canlı düello' },
  { emoji: '📈', text: 'Sonuçların, XP, seri ve rozetlerin kaydedilir' },
  { emoji: '🔁', text: 'Akıllı tekrar ve yanlış radarı' },
  { emoji: '📝', text: 'Deneme sınavları ve okul yazılısı' },
  { emoji: '👨‍👩‍👧', text: 'Veli ve öğretmen takibi' },
];

/** Misafir üyelik isteyen bir ekrana girince bu ekranı görür. */
export function MemberGate({ title, text, standalone }: { title?: string; text?: string; standalone?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const look = useSharedValue(0);
  useEffect(() => {
    look.value = 0;
  }, [look]);
  return (
    <ScrollView
      style={{ flex: standalone ? undefined : 1, backgroundColor: t.c.background }}
      contentContainerStyle={{
        padding: space.xl,
        gap: space.lg,
        alignItems: 'stretch',
        paddingBottom: insets.bottom + space.xxl,
        width: '100%',
        maxWidth: 560,
        alignSelf: 'center',
      }}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Owl mood="happy" look={look} />
        <Text style={{ fontSize: font.title, fontWeight: '900', color: t.c.text, textAlign: 'center' }}>
          {title ?? 'Bu bölüm üyelere özel'}
        </Text>
        <Text style={{ fontSize: font.body, color: t.c.textMuted, textAlign: 'center', lineHeight: 22 }}>
          {text ?? 'Ücretsiz üye olarak hemen devam edebilirsin. Üyelik bir dakika sürer.'}
        </Text>
      </View>
      <Card index={0}>
        {PERKS.map((p) => (
          <View key={p.text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Text style={{ fontSize: 22 }}>{p.emoji}</Text>
            <Text style={{ flex: 1, fontSize: font.body, fontWeight: '700', color: t.c.text }}>{p.text}</Text>
          </View>
        ))}
      </Card>
      <Button label="Ücretsiz üye ol" icon="person-add" onPress={() => router.push('/kayit')} />
      <Button
        variant="ghost"
        label="Zaten üyeyim, giriş yap"
        icon="log-in-outline"
        onPress={() => router.push('/giris')}
      />
    </ScrollView>
  );
}
