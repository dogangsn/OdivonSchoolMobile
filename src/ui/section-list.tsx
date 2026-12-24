import { router, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { isMemberOnly } from '@/lib/guest';
import { nativeRouteFor, targetOf, type MenuItem, type MenuSection } from '@/lib/menu';
import { font, radius, space, tint } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';

import { Appear, PressableScale } from './index';
import { NavIcon } from './nav-icon';
import { cellWidth, GRID_MAX, useLayout } from './layout';

/** Web sitesindeki bir sayfayı uygulama içi WebView'da açar. */
export function openWeb(path: string, title: string) {
  // Uygulamada karşılığı olan sayfa web görünümünde açılmasın.
  const native = nativeRouteFor(path);
  if (native) return void router.push(native as Href);
  router.push({ pathname: '/web', params: { path, title } });
}

/** Menü öğesini açar: native ekranı varsa oraya, yoksa web sayfasına. */
export function openItem(item: Pick<MenuItem, 'path' | 'label'>) {
  const t = targetOf(item.path);
  if (t.kind === 'native') router.navigate(t.route as Href);
  else openWeb(t.path, item.label);
}

/** Bölümlere ayrılmış menü: her öğe iki sütunlu ızgarada renkli bir kutucuk. */
export function MenuList({ sections }: { sections: MenuSection[] }) {
  const t = useTheme();
  const s = useStyles();
  const { cols } = useLayout();
  const { firebaseUser } = useAuth();
  const locked = (path: string) => {
    if (firebaseUser) return false;
    const tg = targetOf(path);
    return tg.kind === 'native' && isMemberOnly(tg.route);
  };
  let n = 0;
  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      {sections.map((sec, si) => (
        <View key={sec.id} style={{ gap: space.sm }}>
          <Appear index={n++}>
            <Text style={s.groupTitle}>{sec.title}</Text>
          </Appear>
          <View style={s.grid}>
            {sec.items.map((item, i) => {
              const tn = tint(t, si + i);
              return (
                <Appear key={item.path} index={n++} style={[s.cell, { width: cellWidth(cols) }]}>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={item.desc ? `${item.label}. ${item.desc}` : item.label}
                    onPress={() => openItem(item)}
                    style={s.tile}>
                    <View style={s.tileTop}>
                      <View style={[s.icon, { backgroundColor: tn.bg }]}>
                        <NavIcon name={item.icon} color={tn.fg} />
                      </View>
                      {locked(item.path) ? (
                        <Text style={s.badge}>🔒 Üye</Text>
                      ) : item.badge ? (
                        <Text style={s.badge}>{item.badge}</Text>
                      ) : null}
                    </View>
                    <Text style={s.label} numberOfLines={2}>
                      {item.label}
                    </Text>
                    {item.desc ? (
                      <Text style={s.desc} numberOfLines={2}>
                        {item.desc}
                      </Text>
                    ) : null}
                  </PressableScale>
                </Appear>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

/** Simge 40 + başlık 2×20 + açıklama 2×16 + boşluklar. */
const TILE_H = 154;

const useStyles = makeStyles((t) => ({
  content: {
    padding: space.lg,
    gap: space.xl,
    paddingBottom: space.xxl,
    width: '100%',
    maxWidth: GRID_MAX,
    alignSelf: 'center',
  },
  groupTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text, letterSpacing: -0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  cell: { width: '50%', padding: space.xs },
  tile: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.md,
    gap: 6,
    // Tüm kutucuklar aynı boyda: 2 satır başlık + 2 satır açıklamaya yer var.
    height: TILE_H,
    overflow: 'hidden',
    shadowColor: t.c.shadow,
    shadowOpacity: t.mode === 'dark' ? 0 : 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: t.mode === 'dark' ? 0 : 1,
  },
  tileTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: font.body, lineHeight: 20, fontWeight: '800', color: t.c.text },
  desc: { fontSize: 12, color: t.c.textMuted, lineHeight: 16 },
  badge: {
    fontSize: 10,
    fontWeight: '900',
    color: t.c.accent,
    backgroundColor: t.c.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
}));
