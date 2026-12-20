import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SIMULATIONS } from '@/shared/core/simulations';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Muted, PressableScale } from '@/ui';

/** /simulasyonlar: etkileşimli fen ve geometri simülasyonları. */
export default function SimListScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
      <Muted>5-8. sınıf matematik ve fen konularını deneyerek öğren. Her simülasyonda küçük görevler var.</Muted>
      {SIMULATIONS.map((sim) => (
        <View key={sim.slug}>
          <PressableScale
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/simulasyon/[slug]', params: { slug: sim.slug } })}
            style={s.card}>
            <Text style={{ fontSize: 36 }}>{sim.emoji}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title}>{sim.title}</Text>
              <Text style={s.meta}>
                {sim.subject} · {sim.grades}. sınıf
              </Text>
              <Text style={s.summary}>{sim.summary}</Text>
            </View>
          </PressableScale>
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  title: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  meta: { fontSize: font.tiny, fontWeight: '800', color: t.c.primary },
  summary: { fontSize: font.small, color: t.c.textMuted },
}));
