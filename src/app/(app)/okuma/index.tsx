import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { countWords } from '@/shared/games/reading-align';
import { READING_TEXTS, SPEED_BANDS } from '@/shared/games/reading-texts';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Muted, PressableScale } from '@/ui';

/** Sesli Okuma Koçu metinleri (web /okuma): sınıfa göre, öğrencinin sınıfı önce. */
export default function ReadingList() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const g = profile?.grade;
  const mine = g && g >= 1 && g <= 4 ? g : null;
  const groups = useMemo(() => {
    const all = ([1, 2, 3, 4] as const).map((grade) => ({
      grade,
      band: SPEED_BANDS[grade],
      texts: READING_TEXTS.filter((x) => x.grade === grade).map((x) => ({ ...x, words: countWords(x.text) })),
    }));
    return mine ? [...all.filter((x) => x.grade === mine), ...all.filter((x) => x.grade !== mine)] : all;
  }, [mine]);

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <View style={{ gap: 4 }}>
        <Text style={s.badge}>📖 Sesli Okuma Koçu</Text>
        <Text style={s.h1}>Yüksek sesle oku, akıcılığını gör!</Text>
        <Muted>
          Bir metin seç ve yüksek sesle oku. Okudukça kelimeler renklenir; sonunda dakikada kaç kelimeyi doğru okuduğunu
          görürsün.
        </Muted>
        <Text style={s.small}>🔒 Sesin kaydedilmez; yalnızca okuma hızın ve takıldığın kelimeler saklanır.</Text>
      </View>
      <PressableScale accessibilityRole="button" onPress={() => router.push('/okuma/gunun-okumasi')} style={s.daily}>
        <Text style={{ fontSize: 32 }}>☀️</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.tileTitle}>Günün Okuması</Text>
          <Text style={s.small}>Göz ısınması, günün metni, okuma hızı ve 3 anlama sorusu. Her gün 10 dakika!</Text>
        </View>
        <Text style={{ color: t.c.primary, fontWeight: '900' }}>Başla →</Text>
      </PressableScale>
      {groups.map((gr) => (
        <View key={gr.grade} style={{ gap: space.sm }}>
          <View>
            <Text style={s.h2}>
              {gr.grade}. sınıf{mine === gr.grade ? <Text style={{ color: t.c.primary }}> · Senin sınıfın</Text> : null}
            </Text>
            <Text style={s.small}>
              Yıl sonu hedefi: yaklaşık {gr.band.min}–{gr.band.max} doğru kelime/dakika
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {gr.texts.map((x, i) => (
              <Appear key={x.id} index={i} style={{ width: '48%', flexGrow: 1 }}>
                <PressableScale accessibilityRole="button" onPress={() => router.push(`/okuma/${x.id}`)} style={s.tile}>
                  <Text style={{ fontSize: 30 }}>{x.emoji}</Text>
                  <Text style={s.tileTitle} numberOfLines={2}>
                    {x.title}
                  </Text>
                  <Text style={s.small}>{x.words} kelime</Text>
                </PressableScale>
              </Appear>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  badge: { color: t.c.primary, fontWeight: '900' },
  h1: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted },
  tile: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
    gap: 4,
    minHeight: 120,
  },
  tileTitle: { fontWeight: '900', color: t.c.text, fontSize: font.body },
  daily: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.warningSoft,
    borderWidth: 1,
    borderColor: t.c.warning,
  },
}));
