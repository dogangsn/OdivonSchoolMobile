import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { targetOf, type MenuItem, type MenuSection } from '@/lib/menu';
import { colors, font, radius, space } from '@/theme';

import { NavIcon } from './nav-icon';

/** Web sitesindeki bir sayfayı uygulama içi WebView'da açar. */
export function openWeb(path: string, title: string) {
  router.push({ pathname: '/web', params: { path, title } });
}

/** Menü öğesini açar: native ekranı varsa oraya, yoksa web sayfasına. */
export function openItem(item: Pick<MenuItem, 'path' | 'label'>) {
  const t = targetOf(item.path);
  if (t.kind === 'native') router.navigate(t.route as Href);
  else openWeb(t.path, item.label);
}

export function MenuList({ sections }: { sections: MenuSection[] }) {
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {sections.map((s) => (
        <View key={s.id} style={{ gap: space.sm }}>
          <Text style={styles.groupTitle}>{s.title}</Text>
          <View style={styles.list}>
            {s.items.map((item, i) => (
              <Pressable
                key={item.path}
                accessibilityRole="button"
                accessibilityLabel={item.desc ? `${item.label}. ${item.desc}` : item.label}
                onPress={() => openItem(item)}
                style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { backgroundColor: colors.primaryLight }]}>
                <View style={styles.icon}>
                  <NavIcon name={item.icon} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <Text style={styles.label}>{item.label}</Text>
                    {item.badge ? <Text style={styles.badge}>{item.badge}</Text> : null}
                  </View>
                  {item.desc ? (
                    <Text style={styles.desc} numberOfLines={2}>
                      {item.desc}
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.xl },
  groupTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: font.body, fontWeight: '700', color: colors.text, flexShrink: 1 },
  desc: { fontSize: font.small, color: colors.textMuted },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accent,
    backgroundColor: '#f5f3ff',
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    overflow: 'hidden',
  },
});
