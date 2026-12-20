import { Text, View } from 'react-native';

import { BOOK_MILESTONES, REGIONS, mapProgress, provincesOf } from '@/shared/games/bookworm';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card, ProgressBar } from '@/ui';

/** 81 illik okuma haritası, bölge bölge; açılan iller renkli (web ProvinceMap). */
export function ProvinceMap({
  books,
  title = 'Kitaplarla Türkiye',
  milestones = false,
}: {
  books: number;
  title?: string;
  milestones?: boolean;
}) {
  const t = useTheme();
  const p = mapProgress(books);
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
        <Text style={{ fontWeight: '900', color: t.c.text, flex: 1 }}>{title}</Text>
        <Text style={{ color: t.c.textMuted, fontSize: 12 }}>
          {p.opened.size}/81 il · {books} kitap{p.laps ? ` · ${p.laps}. tur 🎉` : ''}
        </Text>
      </View>
      <ProgressBar pct={(p.opened.size / 81) * 100} color={t.c.success} />
      {books < 81 * (p.laps + 1) ? (
        <Text style={{ color: t.c.textMuted, fontSize: 13 }}>
          Sıradaki il: <Text style={{ fontWeight: '900', color: t.c.text }}>{p.next.name}</Text>
        </Text>
      ) : null}
      {REGIONS.map((r) => {
        const done = p.completedRegions.includes(r.id);
        return (
          <View key={r.id} style={{ gap: 6, marginTop: space.sm }}>
            <Text style={{ fontWeight: '800', color: t.c.text }}>
              {r.emoji} {r.name}
              {done ? <Text style={{ color: t.c.success }}> · Rozet ✓</Text> : null}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {provincesOf(r.id).map((pr) => {
                const open = p.opened.has(pr.plate);
                return (
                  <View
                    key={pr.plate}
                    accessibilityLabel={`${pr.name}${open ? ', açıldı' : ''}`}
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 3,
                      borderRadius: radius.sm,
                      backgroundColor: open ? t.c.success : t.c.surface,
                      borderWidth: 1,
                      borderColor: open ? t.c.success : t.c.border,
                    }}>
                    <Text style={{ fontSize: 11, color: open ? '#fff' : t.c.textFaint, fontWeight: '700' }}>
                      {String(pr.plate).padStart(2, '0')} {pr.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      {milestones ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
          {BOOK_MILESTONES.map((m) => {
            const got = books >= m.books;
            return (
              <View
                key={m.books}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: got ? t.c.primarySoft : t.c.surface,
                  borderWidth: 1,
                  borderColor: got ? t.c.primary : t.c.border,
                  opacity: got ? 1 : 0.6,
                }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: got ? t.c.primary : t.c.textMuted }}>
                  {m.emoji} {m.title} · {m.books}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}
