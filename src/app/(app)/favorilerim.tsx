import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { removeBookmark, watchBookmarks, type BookmarkedQuestion } from '@/lib/panel';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, Card, Muted, PressableScale } from '@/ui';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** Favori Sorularım (web /panel/favorilerim): yıldızlanan sorular, çözümü gör, konudan test çöz. */
export default function BookmarksScreen() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [list, setList] = useState<BookmarkedQuestion[] | null>(null);
  const [subject, setSubject] = useState('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => (profile?.uid ? watchBookmarks(profile.uid, setList) : undefined), [profile?.uid]);

  const subjects = useMemo(() => [...new Set((list ?? []).map((b) => b.subject).filter(Boolean))], [list]);
  const shown = (list ?? []).filter((b) => subject === 'all' || b.subject === subject);

  if (list === null)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.background }}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      {list.length === 0 ? (
        <Card>
          <Text style={s.title}>Henüz favori sorun yok</Text>
          <Muted>
            Test çözerken soru kartındaki ☆ düğmesine basarak zor ya da önemli soruları buraya ekleyebilirsin.
          </Muted>
          <Button label="Test çöz" icon="play" onPress={() => router.push('/test')} />
        </Card>
      ) : null}

      {subjects.length > 1 ? (
        <View style={s.chips}>
          {['all', ...subjects].map((x) => {
            const on = x === subject;
            return (
              <PressableScale
                key={x}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setSubject(x)}
                style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                <Text style={[s.chipText, on && { color: '#fff' }]}>{x === 'all' ? `Tümü (${list.length})` : x}</Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {shown.map((b, i) => {
        const rev = !!open[b.questionId];
        return (
          <Appear key={b.questionId} index={Math.min(i, 8)}>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.tag}>{b.subject || 'Genel'}</Text>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Favoriden çıkar"
                  onPress={() => profile && removeBookmark(profile.uid, b.questionId).catch(() => undefined)}
                  style={{ padding: 4 }}>
                  <Text style={{ color: t.c.danger, fontWeight: '800', fontSize: font.small }}>Favoriden çıkar</Text>
                </PressableScale>
              </View>
              <Text style={s.prompt}>{b.prompt}</Text>
              {b.options.map((o, j) => {
                const right = rev && o.id === b.correctOptionId;
                return (
                  <View
                    key={o.id}
                    style={[s.opt, right && { backgroundColor: t.c.successSoft, borderColor: t.c.success }]}>
                    <Text style={s.letter}>{LETTERS[j]}</Text>
                    <Text style={[s.optText, right && { color: t.c.success, fontWeight: '800' }]}>{o.text}</Text>
                  </View>
                );
              })}
              {rev && b.explanation ? <Text style={s.exp}>{b.explanation}</Text> : null}
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Button
                    variant="ghost"
                    label={rev ? 'Çözümü gizle' : 'Cevabı gör'}
                    onPress={() => setOpen((m) => ({ ...m, [b.questionId]: !m[b.questionId] }))}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    variant="ghost"
                    label="Bu konudan test"
                    icon="play"
                    onPress={() => router.push({ pathname: '/test/[id]', params: { id: b.categoryId } })}
                  />
                </View>
              </View>
            </Card>
          </Appear>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  tag: {
    backgroundColor: t.c.primarySoft,
    color: t.c.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    fontSize: 12,
    fontWeight: '800',
    overflow: 'hidden',
  },
  prompt: { fontSize: font.body, fontWeight: '700', color: t.c.text, lineHeight: 22 },
  opt: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  letter: { fontWeight: '900', color: t.c.primary },
  optText: { flex: 1, fontSize: font.body, color: t.c.text },
  exp: {
    padding: space.md,
    borderRadius: radius.sm,
    backgroundColor: t.c.background,
    borderLeftWidth: 3,
    borderLeftColor: t.c.primary,
    color: t.c.text,
    fontSize: font.body,
  },
}));
