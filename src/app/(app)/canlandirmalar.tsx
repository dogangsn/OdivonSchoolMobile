import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { ANIMATIONS_3D } from '@/shared/core/animations3d';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

type Filter = 'all' | 'Fen Bilimleri' | 'Matematik';

/** /canlandirmalar: etkileşimli 3B sahneler (web AnimList). */
export default function AnimListScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const list = ANIMATIONS_3D.filter((a) => filter === 'all' || a.subject === filter);
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <View style={s.hero}>
        <Text style={s.badge}>✨ ETKİLEŞİMLİ 3B STÜDYO</Text>
        <Text style={s.heroTitle}>Çevir, yakınlaş, bilimi 3 boyutta keşfet</Text>
        <Text style={s.heroText}>
          Fen ve matematik konularını gerçek zamanlı 3B modellerle incele. Parmağınla döndür, iki parmakla yakınlaş,
          nesnelere dokun.
        </Text>
        <View style={s.wrap}>
          <Chip label={`Tümü (${ANIMATIONS_3D.length})`} on={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Fen Bilimleri" on={filter === 'Fen Bilimleri'} onPress={() => setFilter('Fen Bilimleri')} />
          <Chip label="Matematik" on={filter === 'Matematik'} onPress={() => setFilter('Matematik')} />
        </View>
      </View>
      {list.map((a) => (
        <View key={a.slug}>
          <PressableScale
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/canlandirma/[slug]', params: { slug: a.slug } })}
            style={s.card}>
            <Text style={s.emoji}>{a.emoji}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title}>{a.title}</Text>
              <Text style={s.meta}>
                {a.subject} · {a.grades}. sınıf
              </Text>
              <Text style={s.summary} numberOfLines={3}>
                {a.summary}
              </Text>
            </View>
          </PressableScale>
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: { borderRadius: radius.xl, padding: space.lg, gap: space.sm, backgroundColor: '#1e1b4b' },
  badge: { color: '#c7d2fe', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  heroTitle: { color: '#fff', fontWeight: '900', fontSize: font.h2 },
  heroText: { color: '#cbd5e1', fontSize: font.small, lineHeight: 19 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: 4 },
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
  emoji: { fontSize: 36 },
  title: { fontWeight: '900', fontSize: font.body, color: t.c.text },
  meta: { fontWeight: '700', fontSize: 12, color: t.c.primary },
  summary: { fontSize: font.small, color: t.c.textMuted, lineHeight: 18 },
}));
