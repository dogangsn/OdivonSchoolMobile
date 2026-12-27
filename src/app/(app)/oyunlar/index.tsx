import { router, type Href } from 'expo-router';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import { categoriesByLevel } from '@/lib/study';
import { heroLessonsForGrade } from '@/shared/core/hero-lessons';
import { ADVENTURES, POOL_ADVENTURES, adventureSetsFor } from '@/shared/games/adventure3d';
import { LISTEN_PRESETS, RADAR_PRESETS } from '@/shared/games/attention';
import { CLOCK_PRESETS } from '@/shared/games/clock-game';
import { FRACTION_PRESETS } from '@/shared/games/fraction-game';
import { MATCH_SETS } from '@/shared/games/match-sets';
import { SPEED_PRESETS } from '@/shared/games/math-generator';
import { NUMBERLINE_PRESETS } from '@/shared/games/numberline-game';
import { readingTextsForGrade } from '@/shared/games/reading-texts';
import { levelForXp, levelProgress } from '@/shared/games/scoring';
import { SORT_SETS } from '@/shared/games/sort-sets';
import { TRUEFALSE_SETS } from '@/shared/games/truefalse-sets';
import { levelForGrade, type TestCategory } from '@/shared/models/test-category';
import { TENEFFUS_GAMES } from '@/shared/models/teneffus/catalog';
import { canPlayGames, GAMES_MAX_GRADE } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { openWeb } from '@/ui/section-list';
import { Appear, Button, Card, Muted, PressableScale, ProgressBar, SectionTitle } from '@/ui';
import { cellWidth, useLayout } from '@/ui/layout';

const MIN_QUIZ = 3;

interface Tile {
  key: string;
  emoji: string;
  title: string;
  sub?: string;
  /** Uygulama içi ekran; yoksa web sayfası. */
  route?: Href;
  web?: string;
}

/** Oyunlar (web /oyunlar): sınıfa göre tüm oyunlar. */
export default function GamesHub() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [grade, setGrade] = useState(Math.min(GAMES_MAX_GRADE, Math.max(1, profile?.grade ?? 3)));
  const [cats, setCats] = useState<TestCategory[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let live = true;
    setCats(null);
    categoriesByLevel(levelForGrade(grade))
      .then((l) => live && setCats(l.filter((c) => !c.grades?.length || c.grades.includes(grade))))
      .catch(() => live && setCats([]));
    return () => {
      live = false;
    };
  }, [grade]);

  useEffect(() => {
    const missing = (cats ?? []).filter((c) => counts[c.id] === undefined);
    if (!missing.length) return;
    Promise.all(
      missing.map(async (c) => {
        const q = query(
          collection(db, 'questions'),
          where('categoryId', '==', c.id),
          where('reviewStatus', '==', 'approved')
        );
        const n = await getCountFromServer(q)
          .then((x) => x.data().count)
          .catch(() => 0);
        return [c.id, n] as const;
      })
    ).then((r) => setCounts((m) => ({ ...m, ...Object.fromEntries(r) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cats]);

  const quiz = useMemo(() => {
    const by = new Map<string, TestCategory[]>();
    for (const c of cats ?? [])
      if ((counts[c.id] ?? 0) >= MIN_QUIZ) by.set(c.subject, [...(by.get(c.subject) ?? []), c]);
    return [...by.entries()];
  }, [cats, counts]);

  if (profile && !canPlayGames(profile)) {
    return (
      <View style={[s.content, { flex: 1, backgroundColor: t.c.background }]}>
        <Card>
          <Text style={s.cardTitle}>🎮 Oyunlar 1-8. sınıflar için</Text>
          <Muted>Senin için konu testleri ve denemeler daha uygun.</Muted>
          <Button label="Test çözmeye git" icon="arrow-forward" onPress={() => router.replace('/test')} />
        </Card>
      </View>
    );
  }

  const xp = profile?.xp ?? 0;
  const g = grade;
  const sections: { title: string; desc?: string; tiles: Tile[] }[] = [
    {
      title: '🎈 Teneffüs Oyunları',
      desc: 'Arkadaşlarınla canlı: XOX, SOS, Amiral Battı, Tabu, İsim-Şehir ve fazlası',
      tiles: [
        { key: 'teneffus', emoji: '🎈', title: 'Teneffüs', sub: '11 canlı çok oyunculu oyun', route: '/teneffus' },
        ...TENEFFUS_GAMES.slice(0, 3).map((x) => ({
          key: `teneffus-${x.id}`,
          emoji: x.emoji,
          title: x.title,
          sub: 'Canlı oyna',
          route: '/teneffus' as const,
        })),
      ],
    },
    {
      title: '⚡ Hız Turu',
      desc: '60 saniyede işlem yarışı',
      tiles: SPEED_PRESETS.filter((p) => p.grade === g).map((p) => ({
        key: p.id,
        emoji: p.emoji,
        title: p.title,
        sub: p.description,
        route: { pathname: '/oyun/hiz/[id]', params: { id: p.id } },
      })),
    },
    {
      title: '🃏 Eşleştir',
      desc: 'Hafıza kartları',
      tiles: MATCH_SETS.filter((x) => x.grades.includes(g)).map((x) => ({
        key: x.id,
        emoji: x.emoji,
        title: x.title,
        sub: x.description,
        route: { pathname: '/oyun/eslestir/[id]', params: { id: x.id } },
      })),
    },
    {
      title: '✅ Doğru mu Yanlış mı?',
      tiles: TRUEFALSE_SETS.filter((x) => x.grades.includes(g)).map((x) => ({
        key: x.id,
        emoji: x.emoji,
        title: x.title,
        sub: x.description,
        route: { pathname: '/oyun/dogru-yanlis/[id]', params: { id: x.id } },
      })),
    },
    {
      title: '🗂️ Sınıflandır',
      tiles: SORT_SETS.filter((x) => x.grades.includes(g)).map((x) => ({
        key: x.id,
        emoji: x.emoji,
        title: x.title,
        sub: x.description,
        route: { pathname: '/oyun/siniflandir/[id]', params: { id: x.id } },
      })),
    },
    {
      title: '🧮 Etkileşimli Matematik',
      tiles: [
        ...CLOCK_PRESETS.filter((p) => p.grades.includes(g)).map((p) => ({
          key: p.id,
          emoji: p.emoji,
          title: p.title,
          sub: 'Saat Ustası',
          route: { pathname: '/oyun/saat/[id]', params: { id: p.id } },
        })),
        ...NUMBERLINE_PRESETS.filter((p) => p.grades.includes(g)).map((p) => ({
          key: p.id,
          emoji: p.emoji,
          title: p.title,
          sub: 'Sayı Doğrusu',
          route: { pathname: '/oyun/sayi-dogrusu/[id]', params: { id: p.id } },
        })),
        ...FRACTION_PRESETS.filter((p) => p.grades.includes(g)).map((p) => ({
          key: p.id,
          emoji: p.emoji,
          title: p.title,
          sub: 'Kesir Pizzası',
          route: { pathname: '/oyun/kesir/[id]', params: { id: p.id } },
        })),
      ],
    },
    {
      title: '🎯 Dikkat',
      tiles: [
        ...RADAR_PRESETS.filter((p) => p.grades.includes(g)).map((p) => ({
          key: p.id,
          emoji: p.emoji,
          title: p.title,
          sub: 'Dikkat Radarı',
          route: { pathname: '/oyun/dikkat-radari/[id]', params: { id: p.id } },
        })),
        ...LISTEN_PRESETS.filter((p) => p.grades.includes(g)).map((p) => ({
          key: p.id,
          emoji: p.emoji,
          title: p.title,
          sub: 'Dinle ve Uygula',
          route: { pathname: '/oyun/dinle-uygula/[id]', params: { id: p.id } },
        })),
      ],
    },
    {
      title: '🏝️ 3B Macera',
      tiles: [
        {
          key: 'macera-adasi',
          emoji: '🗺️',
          title: 'Macera Adası',
          sub: 'Bütün dünyalar tek haritada',
          route: '/oyunlar/macera-adasi',
        },
        ...ADVENTURES.filter((a) => !a.grades || (g >= a.grades[0] && g <= a.grades[1]))
          .filter((a) => POOL_ADVENTURES.includes(a.id) || adventureSetsFor(a.id, g).length)
          .map((a) => {
            const first = POOL_ADVENTURES.includes(a.id) ? null : adventureSetsFor(a.id, g)[0];
            return {
              key: a.id,
              emoji: a.emoji,
              title: a.title,
              sub: a.pitch,
              route: first
                ? { pathname: '/oyun/macera/[game]/[setId]', params: { game: a.id, setId: first.setId } }
                : '/oyunlar/macera-adasi',
            };
          }),
      ],
    },
    {
      title: '🦸 Kahramanla Ders',
      tiles: heroLessonsForGrade(g).map((l) => ({
        key: l.slug,
        emoji: l.emoji,
        title: l.title,
        sub: l.subject,
        route: { pathname: '/konu/[slug]', params: { slug: l.slug } },
      })),
    },
    {
      title: '📖 Sesli Okuma Koçu',
      tiles: readingTextsForGrade(g).map((x) => ({
        key: x.id,
        emoji: x.emoji,
        title: x.title,
        route: `/okuma/${x.id}`,
      })),
    },
  ];

  const { cols } = useLayout();
  let n = 0;
  const TileView = ({ tile }: { tile: Tile }) => (
    <Appear index={n++} style={[s.cell, { width: cellWidth(cols) }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={tile.title}
        onPress={() => (tile.route ? router.push(tile.route) : openWeb(tile.web!, tile.title))}
        style={s.tile}>
        <Text style={{ fontSize: 30 }}>{tile.emoji}</Text>
        <Text style={s.tileTitle} numberOfLines={2}>
          {tile.title}
        </Text>
        {tile.sub ? (
          <Text style={s.tileSub} numberOfLines={2}>
            {tile.sub}
          </Text>
        ) : null}
      </PressableScale>
    </Appear>
  );

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      {profile ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.cardTitle}>Seviye {levelForXp(xp)}</Text>
            <Text style={[s.cardTitle, { color: t.c.accent }]}>{xp} XP</Text>
          </View>
          <ProgressBar pct={levelProgress(xp)} color={t.c.accent} height={8} />
        </Card>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {Array.from({ length: GAMES_MAX_GRADE }, (_, i) => i + 1).map((v) => {
          const on = v === grade;
          return (
            <PressableScale
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setGrade(v)}
              style={[
                s.chip,
                on && {
                  backgroundColor: t.c.primary,
                  borderColor: t.c.primary,
                },
              ]}>
              <Text style={[s.chipText, on && { color: '#fff' }]}>{v}. sınıf</Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      {sections
        .filter((x) => x.tiles.length)
        .map((sec) => (
          <View key={sec.title} style={{ gap: space.sm }}>
            <SectionTitle>{sec.title}</SectionTitle>
            {sec.desc ? <Muted>{sec.desc}</Muted> : null}
            <View style={s.grid}>
              {sec.tiles.map((tile) => (
                <TileView key={tile.key} tile={tile} />
              ))}
            </View>
          </View>
        ))}

      <SectionTitle>🏆 Bilgi Yarışması</SectionTitle>
      {cats === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : quiz.length === 0 ? (
        <Muted>Bu sınıf için yarışma sorusu hazırlanıyor.</Muted>
      ) : (
        quiz.map(([subject, list]) => (
          <View key={subject} style={{ gap: space.sm }}>
            <Text style={s.subject}>{subject}</Text>
            <View style={s.grid}>
              {list.map((c) => (
                <TileView
                  key={c.id}
                  tile={{
                    key: c.id,
                    emoji: '📚',
                    title: c.topic,
                    sub: `${counts[c.id]} soru`,
                    route: {
                      pathname: '/oyun/yarisma/[id]',
                      params: { id: c.id },
                    },
                  }}
                />
              ))}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  subject: { fontSize: font.body, fontWeight: '800', color: t.c.textMuted },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  cell: { width: '50%', padding: space.xs },
  tile: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.md,
    gap: 4,
    minHeight: 120,
  },
  tileTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  tileSub: { fontSize: 12, color: t.c.textMuted, fontWeight: '600' },
}));
