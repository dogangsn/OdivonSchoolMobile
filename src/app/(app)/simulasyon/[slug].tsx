import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotFound } from '@/features/games/kit';
import { ScrollLock } from '@/features/sims/kit';
import { SIM_SCREENS } from '@/features/sims/sims';
import { Chip, Chips } from '@/features/tools/kit';
import { SIMULATIONS } from '@/shared/core/simulations';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card } from '@/ui';

/** /simulasyon/:slug */
export default function SimScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [locked, setLocked] = useState(false);
  const sim = SIMULATIONS.find((x) => x.slug === slug);
  const Body = sim ? SIM_SCREENS[sim.slug] : undefined;
  if (!sim || !Body) return <NotFound />;
  return (
    <ScrollLock.Provider value={setLocked}>
      <ScrollView
        scrollEnabled={!locked}
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
        <Stack.Screen options={{ title: `${sim.emoji} ${sim.title}` }} />
        <Text style={{ fontSize: font.small, color: t.c.textMuted }}>
          {sim.subject} · {sim.grades}. sınıf · <Text style={{ fontStyle: 'italic' }}>{sim.outcome}</Text>
        </Text>
        <Card style={{ gap: space.md }}>
          <Body />
        </Card>
        <Chips>
          {SIMULATIONS.filter((o) => o.slug !== sim.slug).map((o) => (
            <Chip
              key={o.slug}
              label={`${o.emoji} ${o.title}`}
              on={false}
              onPress={() => router.replace({ pathname: '/simulasyon/[slug]', params: { slug: o.slug } })}
            />
          ))}
        </Chips>
      </ScrollView>
    </ScrollLock.Provider>
  );
}
