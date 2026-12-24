import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadPrefs, WorldView, type HeroPrefs } from '@/features/adv3d/kit';
import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { IslandMap } from '@/shared/features/games/adventure3d/island-map3d';
import { mapRegions, type MapRegion } from '@/shared/games/adventure3d';
import { GAMES_MAX_GRADE } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Muted, PressableScale } from '@/ui';

const GRADES = Array.from({ length: GAMES_MAX_GRADE }, (_, i) => i + 1);

/** /oyunlar/macera-adasi: bütün 3B Macera dünyaları tek adada (web AdventureMap). */
export default function AdventureMapScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const own = profile?.grade && profile.grade >= 1 && profile.grade <= GAMES_MAX_GRADE ? profile.grade : 3;
  const [picked, setPicked] = useState<number | null>(null);
  const grade = picked ?? own;
  const [prefs, setPrefs] = useState<HeroPrefs | null>(null);
  const [hint, setHint] = useState('Açık bir bölgeye dokun, macera başlasın!');
  const map = useRef<IslandMap | null>(null);

  // Oyundan dönünce kazanılan yıldızlar haritada görünsün.
  useFocusEffect(
    useCallback(() => {
      void loadPrefs().then(setPrefs);
    }, [])
  );

  const openAll = profile?.role === 'teacher' || profile?.role === 'admin';
  const regions = prefs ? mapRegions(grade, prefs.best, openAll) : [];
  const total = regions.reduce((n, r) => n + r.stars, 0);

  const open = (r: MapRegion) => {
    if (!r.unlocked) {
      const prev = regions[regions.indexOf(r) - 1];
      setHint(prev ? `${r.title} için önce ${prev.title} oyununda en az 1 yıldız kazan.` : 'Bu bölge henüz kilitli.');
      map.current?.burst(r.id);
      return;
    }
    router.push({ pathname: '/oyun/macera/[game]/[setId]', params: { game: r.id, setId: r.setId } });
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <View style={s.head}>
        <Text style={s.h1}>🏝️ Odivon Adası</Text>
        <Text style={s.total}>
          ⭐ {total} / {regions.length * 3}
        </Text>
      </View>
      <Muted>Bölgeleri sırayla aç: her oyunda en az bir yıldız kazan, yol bir sonraki bölgeye uzansın.</Muted>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {GRADES.map((g) => (
          <Chip key={g} label={`${g}. sınıf`} on={g === grade} onPress={() => setPicked(g)} />
        ))}
      </ScrollView>
      {prefs ? (
        <WorldView
          // Sınıf ya da yıldızlar değişince ada yeniden kurulur.
          key={`${grade}-${total}`}
          label="Odivon Adası haritası"
          style={{ aspectRatio: 0.95 }}
          create={(gl, host) => {
            const m = new IslandMap(
              gl as unknown as HTMLCanvasElement,
              host as unknown as HTMLElement,
              prefs.hero,
              prefs.costume,
              regions
            ).init();
            map.current = m;
            return { dispose: () => m.dispose() };
          }}
          onTap={(ev) => {
            const id = map.current?.pick(ev);
            const r = id ? regions.find((x) => x.id === id) : undefined;
            if (r) open(r);
          }}>
          <View style={{ flex: 1 }} pointerEvents="none" />
          <Text style={s.hint} pointerEvents="none">
            {hint}
          </Text>
        </WorldView>
      ) : null}
      {regions.map((r, i) => (
        <View key={r.id}>
          <PressableScale
            accessibilityRole="button"
            onPress={() => open(r)}
            style={[s.region, !r.unlocked && { opacity: 0.55 }]}>
            <Text style={s.step}>{i + 1}</Text>
            <Text style={{ fontSize: 24 }}>{r.unlocked ? r.emoji : '🔒'}</Text>
            <Text style={s.title}>{r.title}</Text>
            <Text style={s.stars} accessibilityLabel={`${r.stars} yıldız`}>
              {'★'.repeat(r.stars) + '☆'.repeat(3 - r.stars)}
            </Text>
          </PressableScale>
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  total: { fontWeight: '900', color: t.c.warning, fontSize: font.body },
  hint: {
    position: 'absolute',
    left: space.sm,
    right: space.sm,
    bottom: space.sm,
    backgroundColor: 'rgba(15,23,42,0.75)',
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
    textAlign: 'center',
    padding: space.sm,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  region: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  step: {
    width: 26,
    height: 26,
    borderRadius: 13,
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '900',
    color: '#fff',
    backgroundColor: t.c.primary,
    overflow: 'hidden',
  },
  title: { flex: 1, fontWeight: '800', color: t.c.text, fontSize: font.body },
  stars: { color: '#f59e0b', fontSize: 16, fontWeight: '900' },
}));
