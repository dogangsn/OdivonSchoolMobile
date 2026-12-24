import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { accessionAge, lifespan, SultanPortrait } from '@/features/ottoman';
import { getEraById, getSultanBySlug, OTTOMAN_SULTANS, type OttomanSultan } from '@/shared/core/ottoman-history';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, Card, Muted } from '@/ui';

/** /osmanli-tarihi/:slug: padişahın hayatı, önemli olaylar, mirası ve sınav ipucu. */
export default function SultanScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const sultan = getSultanBySlug(String(slug ?? ''));
  if (!sultan) {
    return (
      <View style={[s.content, { flex: 1, backgroundColor: t.c.background }]}>
        <Muted>Padişah bulunamadı.</Muted>
      </View>
    );
  }
  const era = getEraById(sultan.eraId);
  const prev: OttomanSultan | null = OTTOMAN_SULTANS[sultan.order - 2] ?? null;
  const next: OttomanSultan | null = OTTOMAN_SULTANS[sultan.order] ?? null;
  const go = (x: OttomanSultan) => router.replace({ pathname: '/osmanli-tarihi/[slug]', params: { slug: x.slug } });
  const facts: [string, string][] = [
    ['Saltanat', `${sultan.reignLabel} (${sultan.reignYears} yıl)`],
    ['Doğum – ölüm', `${sultan.birthYear} – ${sultan.deathYear} (${lifespan(sultan)})`],
    ['Tahta çıktığında', accessionAge(sultan)],
    ['Doğum yeri', sultan.birthPlace],
    ['Babası', sultan.father],
    ['Annesi', sultan.mother],
    ['Başkent', sultan.capital],
    ...(sultan.mahlas ? ([['Mahlas', sultan.mahlas]] as [string, string][]) : []),
  ];
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: sultan.name }} />
      <View style={[s.hero, { backgroundColor: era.accent }]}>
        <SultanPortrait sultan={sultan} size={110} />
        <Text style={s.order}>{sultan.order}. PADİŞAH</Text>
        <Text style={s.name}>{sultan.name}</Text>
        <Text style={s.epithet}>{sultan.epithet}</Text>
        <Text style={s.eraPill}>{era.name}</Text>
      </View>
      <Card>
        <Text style={s.body}>{sultan.summary}</Text>
      </Card>
      <Card>
        {facts.map(([k, v]) => (
          <View key={k} style={s.fact}>
            <Text style={s.factKey}>{k}</Text>
            <Text style={s.factVal}>{v}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.h}>Hayatı</Text>
      <Card>
        <Text style={s.body}>{sultan.lifeStory}</Text>
      </Card>
      <Text style={s.h}>Önemli olaylar</Text>
      {sultan.keyEvents.map((e, i) => (
        <Appear key={`${e.year}-${i}`} index={i}>
          <View style={[s.event, { borderLeftColor: era.accent }]}>
            <Text style={[s.year, { color: era.accent }]}>{e.year}</Text>
            <Text style={s.eventTitle}>{e.title}</Text>
            <Text style={s.body}>{e.detail}</Text>
          </View>
        </Appear>
      ))}
      <Text style={s.h}>Mirası</Text>
      <Card>
        <Text style={s.body}>{sultan.legacy}</Text>
      </Card>
      {sultan.quote ? (
        <View style={[s.quote, { borderColor: era.accent, backgroundColor: era.accentSoft }]}>
          <Text style={[s.quoteText, { color: era.accent }]}>“{sultan.quote}”</Text>
        </View>
      ) : null}
      <View style={[s.tip, { backgroundColor: t.c.warningSoft }]}>
        <Text style={[s.tipHead, { color: t.c.warning }]}>💡 Sınav ipucu</Text>
        <Text style={s.body}>{sultan.examTip}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          {prev ? <Button variant="ghost" icon="arrow-back" label={prev.name} onPress={() => go(prev)} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          {next ? <Button variant="ghost" icon="arrow-forward" label={next.name} onPress={() => go(next)} /> : null}
        </View>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: { alignItems: 'center', gap: 4, borderRadius: radius.xl, padding: space.lg },
  order: { color: 'rgba(255,255,255,0.85)', fontWeight: '900', letterSpacing: 2, fontSize: 12, marginTop: space.sm },
  name: { color: '#fff', fontWeight: '900', fontSize: font.title, textAlign: 'center' },
  epithet: { color: 'rgba(255,255,255,0.92)', fontWeight: '700', fontSize: font.body, textAlign: 'center' },
  eraPill: {
    marginTop: 6,
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  h: { fontWeight: '900', fontSize: font.h3, color: t.c.text, marginTop: space.sm },
  body: { fontSize: font.body, color: t.c.text, lineHeight: 23 },
  fact: { flexDirection: 'row', gap: space.md, paddingVertical: 5 },
  factKey: { width: 120, fontWeight: '800', fontSize: font.small, color: t.c.textMuted },
  factVal: { flex: 1, fontWeight: '700', fontSize: font.small, color: t.c.text },
  event: { padding: space.md, gap: 3, borderRadius: radius.lg, backgroundColor: t.c.surface, borderLeftWidth: 5 },
  year: { fontWeight: '900', fontSize: font.h3 },
  eventTitle: { fontWeight: '800', fontSize: font.body, color: t.c.text },
  quote: { borderLeftWidth: 5, borderRadius: radius.md, padding: space.md },
  quoteText: { fontStyle: 'italic', fontWeight: '700', fontSize: font.body, lineHeight: 22 },
  tip: { borderRadius: radius.lg, padding: space.md, gap: 4 },
  tipHead: { fontWeight: '900', fontSize: font.body },
}));
