import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Section } from '@/lib/sections';
import { colors, font, radius, space } from '@/theme';

/** Web sitesindeki bir sayfayı uygulama içi WebView'da açar. */
export function openWeb(path: string, title: string) {
  router.push({ pathname: '/web', params: { path, title } });
}

export function openSection(s: Section) {
  openWeb(s.webPath, s.title);
}

export function SectionList({ title, sections }: { title: string; sections: Section[] }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.grid}>
        {sections.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={`${s.title}. ${s.description}`}
            onPress={() => openSection(s)}
            style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
            <Text style={styles.tileTitle}>{s.title}</Text>
            <Text style={styles.tileDesc} numberOfLines={2}>
              {s.description}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={styles.chevron} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    minHeight: 88,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.xs,
  },
  tileTitle: { fontSize: font.body, fontWeight: '700', color: colors.text, paddingRight: space.lg },
  tileDesc: { fontSize: font.small, color: colors.textMuted },
  chevron: { position: 'absolute', right: space.sm, top: space.md },
});
