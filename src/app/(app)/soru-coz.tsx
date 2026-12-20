import { Stack } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card } from '@/ui';

/**
 * /soru-coz: fotoğraftan soru çözümü. Web'de de yapay zekâ kapalı (environment.aiEnabled false,
 * solvePhoto Blaze ister); açılınca kamera + ipucu akışı buraya gelecek.
 */
export default function PhotoSolveScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
      <Stack.Screen options={{ title: 'Soru Çöz' }} />
      <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
        <Text style={{ fontSize: 48 }}>📸</Text>
        <Text style={{ fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center' }}>
          Fotoğrafını çek, birlikte çözelim
        </Text>
        <Text style={{ fontSize: font.body, color: t.c.textMuted, textAlign: 'center' }}>
          Takıldığın sorunun fotoğrafını çekeceksin; önce bir ipucu, istersen adım adım çözüm gelecek. Fotoğrafın
          saklanmayacak.
        </Text>
      </Card>
      <Card style={{ backgroundColor: t.c.warningSoft }}>
        <Text style={{ color: t.c.text, fontWeight: '800', textAlign: 'center' }}>
          🚧 Bu özellik çok yakında açılıyor.
        </Text>
      </Card>
    </ScrollView>
  );
}
