import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { LEGAL_CONTENT } from '@/features/legal/content';
import type { LegalInline } from '@/features/legal/types';
import { DATA_CATEGORIES, LEGAL, LEGAL_DOCS, PROCESSORS, legalValue } from '@/shared/core/legal';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const VALUES: Record<string, string> = {
  controller: legalValue(LEGAL.controller, 'Veri sorumlusu unvanı'),
  address: legalValue(LEGAL.address, 'Adres'),
  email: legalValue(LEGAL.email, 'İletişim e-postası'),
  kep: LEGAL.kep.trim(),
  updated: LEGAL.updated,
};
const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => VALUES[k] ?? '');
const DOC_FOR_PATH: Record<string, string> = Object.fromEntries(LEGAL_DOCS.map((d) => [d.path, d.doc]));

/** /yasal/:doc (web LegalPage): KVKK, gizlilik, çerez ve hesap silme metinleri. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const meta = LEGAL_DOCS.find((d) => d.doc === doc) ?? LEGAL_DOCS[0];
  const blocks = LEGAL_CONTENT[meta.doc] ?? [];

  const inline = (parts: LegalInline[]) =>
    parts.map((p, i) => (
      <Text
        key={i}
        style={[p.b && s.bold, p.to && s.link]}
        onPress={
          p.to
            ? () => {
                const d = DOC_FOR_PATH[p.to!];
                if (d) router.replace({ pathname: '/yasal/[doc]', params: { doc: d } });
              }
            : undefined
        }>
        {fill(p.text)}
      </Text>
    ));

  return (
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xl }]}>
      <Stack.Screen options={{ title: meta.title }} />
      <View style={s.tabs}>
        {LEGAL_DOCS.map((d) => (
          <Chip
            key={d.doc}
            label={d.title}
            on={d.doc === meta.doc}
            onPress={() => router.replace({ pathname: '/yasal/[doc]', params: { doc: d.doc } })}
          />
        ))}
      </View>
      <Text style={s.h1}>{meta.title}</Text>
      <Muted>Son güncelleme: {LEGAL.updated}</Muted>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h2':
            return (
              <Text key={i} style={s.h2}>
                {inline(b.parts)}
              </Text>
            );
          case 'p':
            return (
              <Text key={i} style={s.p}>
                {inline(b.parts)}
              </Text>
            );
          case 'ul':
          case 'ol':
            return (
              <View key={i} style={{ gap: 6 }}>
                {b.items.map((it, j) => (
                  <View key={j} style={s.li}>
                    <Text style={s.bullet}>{b.t === 'ol' ? `${j + 1}.` : '•'}</Text>
                    <Text style={[s.p, { flex: 1 }]}>{inline(it)}</Text>
                  </View>
                ))}
              </View>
            );
          case 'dl':
            return (
              <Card key={i}>
                {b.rows.map(([k, v]) => (
                  <Text key={k} style={s.p}>
                    <Text style={s.bold}>{k}: </Text>
                    {fill(v)}
                  </Text>
                ))}
                {VALUES.kep ? (
                  <Text style={s.p}>
                    <Text style={s.bold}>KEP: </Text>
                    {VALUES.kep}
                  </Text>
                ) : null}
              </Card>
            );
          case 'table':
            return (
              <View key={i} style={{ gap: space.sm }}>
                {b.rows.slice(1).map((r, j) => (
                  <Card key={j}>
                    <Text style={s.bold}>{r[0]}</Text>
                    {r.slice(1).map((c, k) => (
                      <Text key={k} style={s.p}>
                        <Text style={s.label}>{b.rows[0][k + 1]}: </Text>
                        {c}
                      </Text>
                    ))}
                  </Card>
                ))}
              </View>
            );
          case 'categories':
            return (
              <View key={i} style={{ gap: space.sm }}>
                {DATA_CATEGORIES.map((c) => (
                  <Card key={c.cat}>
                    <Text style={s.bold}>{c.cat}</Text>
                    <Text style={s.p}>
                      <Text style={s.label}>Örnekler: </Text>
                      {c.items}
                    </Text>
                    <Text style={s.p}>
                      <Text style={s.label}>Amaç: </Text>
                      {c.purpose}
                    </Text>
                    <Text style={s.p}>
                      <Text style={s.label}>Hukuki sebep: </Text>
                      {c.basis}
                    </Text>
                  </Card>
                ))}
              </View>
            );
          case 'processors':
            return (
              <View key={i} style={{ gap: space.sm }}>
                {PROCESSORS.map((p) => (
                  <Card key={p.name}>
                    <Text style={s.bold}>{p.name}</Text>
                    <Text style={s.p}>{p.what}</Text>
                    <Muted>📍 {p.where}</Muted>
                  </Card>
                ))}
              </View>
            );
        }
      })}
      {meta.doc === 'hesap-silme' ? (
        <View style={{ gap: space.sm }}>
          <Button
            label="Uygulamadan hesabımı sil"
            icon="trash-outline"
            variant="danger"
            onPress={() => router.push('/hesap/sil')}
          />
          {LEGAL.email.trim() ? (
            <Button
              label="E-posta ile talep gönder"
              icon="mail-outline"
              variant="ghost"
              onPress={() =>
                Linking.openURL(`mailto:${LEGAL.email}?subject=${encodeURIComponent('Hesap silme talebi')}`)
              }
            />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  h1: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.h3, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  p: { fontSize: font.body, lineHeight: 23, color: t.c.text },
  bold: { fontWeight: '800', color: t.c.text },
  label: { fontWeight: '700', color: t.c.textMuted },
  link: { color: t.c.primary, textDecorationLine: 'underline' },
  li: { flexDirection: 'row', gap: space.sm },
  bullet: { fontSize: font.body, lineHeight: 23, color: t.c.primary, fontWeight: '900', minWidth: 16 },
  card: { borderRadius: radius.md },
}));
