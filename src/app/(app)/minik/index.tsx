import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  grantMinikBonus,
  minikAge,
  minikRemaining,
  minikSpeak,
  minikStopSpeaking,
  saveMinikSettings,
  useMinik,
} from '@/lib/minik';
import { DAILY_MINUTE_CHOICES, MINIK_ACTIVITIES, MinikAge, parentGate } from '@/shared/core/minik';
import { isMinik } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, PressableScale } from '@/ui';

/** /minik: okul öncesi ana ekranı. Büyük etkinlik kartları, yıldızlar, veli köşesi. */
export default function MinikHome() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { loading, settings, progress } = useMinik(profile);
  const age = minikAge(profile);
  const remaining = minikRemaining();
  const minutesLeft = remaining === Infinity ? null : Math.ceil(remaining / 60);
  const isChild = isMinik(profile);

  const [gate, setGate] = useState<{ q: string; a: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const [gateError, setGateError] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);

  useEffect(() => {
    if (!loading && age) minikSpeak('Merhaba! Bugün hangi oyunu oynamak istersin?');
    return () => minikStopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const stars = (id: string) => progress.acts[id as keyof typeof progress.acts]?.best ?? 0;

  const checkGate = () => {
    if (!gate) return;
    if (Number(answer.trim()) === gate.a) {
      setGate(null);
      setParentOpen(true);
    } else setGateError(true);
  };

  const chooseAge = (a: MinikAge) => {
    saveMinikSettings({ age: a });
    minikSpeak('Harika! Haydi oynayalım. Bir oyun seç.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: insets.bottom + space.xxl }}>
        <View style={s.top}>
          <Text style={{ fontSize: 44 }}>🐣</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.h1}>Minik</Text>
            <Text style={s.muted}>Oyna, say, keşfet!</Text>
          </View>
        </View>
        <View style={s.badges}>
          <Text style={[s.badge, { backgroundColor: t.c.warningSoft }]}>⭐ {progress.stars}</Text>
          {minutesLeft !== null ? (
            <Text style={[s.badge, { backgroundColor: minutesLeft <= 3 ? t.c.dangerSoft : t.c.infoSoft }]}>
              ⏱️ {minutesLeft} dk
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setGate(parentGate());
              setAnswer('');
              setGateError(false);
            }}>
            <Text style={[s.badge, { backgroundColor: t.c.primarySoft, color: t.c.primary }]}>👪 Veli köşesi</Text>
          </Pressable>
        </View>

        {loading ? (
          <Text style={s.muted}>Yükleniyor…</Text>
        ) : !age ? (
          <View style={{ gap: space.md }}>
            <Text style={s.h2}>Kaç yaşındasın?</Text>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              {(
                [
                  [4, '🧒', '4-5 yaş', ''],
                  [5, '🎒', '5-6 yaş', 'ana sınıfı'],
                ] as const
              ).map(([a, e, label, sub]) => (
                <View key={a} style={{ flex: 1 }}>
                  <PressableScale accessibilityRole="button" onPress={() => chooseAge(a)} style={s.ageBtn}>
                    <Text style={{ fontSize: 48 }}>{e}</Text>
                    <Text style={s.h2}>{label}</Text>
                    {sub ? <Text style={s.muted}>{sub}</Text> : null}
                  </PressableScale>
                </View>
              ))}
            </View>
          </View>
        ) : remaining <= 0 ? (
          <View style={s.done}>
            <Text style={{ fontSize: 64 }}>🌙</Text>
            <Text style={s.h2}>Bugünlük bu kadar!</Text>
            <Text style={[s.muted, { textAlign: 'center' }]}>
              Çok güzel oynadın. Şimdi gözlerini dinlendirme zamanı. Yarın yine bekleriz!
            </Text>
            <Button
              label="Dinle"
              icon="volume-high"
              variant="ghost"
              onPress={() => minikSpeak('Bugünlük bu kadar! Çok güzel oynadın. Yarın yine bekleriz.')}
            />
          </View>
        ) : (
          <View style={s.grid}>
            {MINIK_ACTIVITIES.map((a) => (
              <View key={a.id} style={{ width: '48%' }}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={`${a.title}, ${stars(a.id)} yıldız`}
                  onPress={() => router.push({ pathname: '/minik/[id]', params: { id: a.id } })}
                  style={[s.card, { backgroundColor: a.color }]}>
                  <Text style={{ fontSize: 46 }}>{a.emoji}</Text>
                  <Text style={s.cardTitle}>{a.title}</Text>
                  <Text style={s.cardStars}>
                    {[1, 2, 3].map((i) => (
                      <Text key={i} style={{ color: stars(a.id) >= i ? '#fde047' : 'rgba(255,255,255,0.45)' }}>
                        ★
                      </Text>
                    ))}
                  </Text>
                </PressableScale>
              </View>
            ))}
          </View>
        )}

        {!profile && age ? (
          <View style={[s.done, { alignItems: 'stretch' }]}>
            <Text style={s.muted}>
              👪 <Text style={{ fontWeight: '800' }}>Veliler:</Text> ücretsiz hesap açarsanız çocuğunuzun yıldızları ve
              ilerlemesi kaybolmaz, veli panelinden haftalık özetini görürsünüz.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <Modal visible={!!gate} transparent animationType="fade" onRequestClose={() => setGate(null)}>
        <View style={s.backdrop}>
          <View style={s.modal}>
            <Text style={s.h2}>Yetişkin kontrolü</Text>
            <Text style={s.muted}>Veli köşesine girmek için işlemi yapın:</Text>
            <Text style={[s.h1, { textAlign: 'center' }]}>{gate?.q}</Text>
            <TextInput
              value={answer}
              onChangeText={setAnswer}
              keyboardType="number-pad"
              onSubmitEditing={checkGate}
              accessibilityLabel="Cevap"
              style={s.input}
              autoFocus
            />
            {gateError ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>Cevap yanlış.</Text> : null}
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button label="Vazgeç" variant="ghost" onPress={() => setGate(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Gir" onPress={checkGate} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={parentOpen} animationType="slide" onRequestClose={() => setParentOpen(false)}>
        <ScrollView
          style={{ backgroundColor: t.c.background }}
          contentContainerStyle={{ padding: space.lg, gap: space.md, paddingTop: insets.top + space.lg }}>
          <Text style={s.h1}>👪 Veli köşesi</Text>
          <Text style={s.h3}>Günlük oyun süresi</Text>
          <Chips>
            {DAILY_MINUTE_CHOICES.map((m) => (
              <Chip
                key={m}
                label={`${m} dk`}
                on={settings.dailyMinutes === m}
                onPress={() => saveMinikSettings({ dailyMinutes: m })}
              />
            ))}
            <Chip
              label="Sınırsız"
              on={settings.dailyMinutes === 0}
              onPress={() => saveMinikSettings({ dailyMinutes: 0 })}
            />
          </Chips>
          <Text style={s.muted}>
            Okul öncesi çocuklar için uzmanlar günde kısa ve yetişkinle birlikte ekran süresi öneriyor. Süre dolunca
            oyunlar kapanır.
          </Text>
          {remaining <= 0 ? (
            <Button label="Bugün için +10 dakika ver" icon="add" variant="ghost" onPress={() => grantMinikBonus(10)} />
          ) : null}

          {!isChild ? (
            <>
              <Text style={s.h3}>Yaş grubu</Text>
              <Chips>
                <Chip label="4-5 yaş" on={age === 4} onPress={() => saveMinikSettings({ age: 4 })} />
                <Chip label="5-6 yaş" on={age === 5} onPress={() => saveMinikSettings({ age: 5 })} />
              </Chips>
            </>
          ) : (
            <Text style={s.muted}>Yaş grubunu çocuğunuzun hesabında Profil sayfasından değiştirebilirsiniz.</Text>
          )}

          <Text style={s.h3}>Ses</Text>
          <Chips>
            <Chip
              label={settings.sound ? '🔊 Açık' : '🔇 Kapalı'}
              on={settings.sound}
              onPress={() => saveMinikSettings({ sound: !settings.sound })}
            />
          </Chips>

          <Text style={s.h3}>Evde birlikte yapın</Text>
          {MINIK_ACTIVITIES.map((a) => (
            <View key={a.id} style={s.homeRow}>
              <Text style={{ fontWeight: '800', color: t.c.text }}>
                {a.emoji} {a.title}{' '}
                <Text style={{ fontWeight: '600', color: t.c.textMuted, fontSize: font.tiny }}>
                  {a.area} · {a.goal}
                </Text>
              </Text>
              <Text style={{ color: t.c.text, fontSize: font.small }}>{a.home}</Text>
            </View>
          ))}
          <Button label="Kapat" onPress={() => setParentOpen(false)} />
          <View style={{ height: insets.bottom + space.lg }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  h1: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text, marginTop: space.sm },
  muted: { fontSize: font.body, color: t.c.textMuted },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    fontWeight: '800',
    fontSize: font.small,
    color: t.c.text,
    overflow: 'hidden',
  },
  ageBtn: {
    alignItems: 'center',
    gap: 4,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  done: {
    alignItems: 'center',
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md },
  card: { alignItems: 'center', gap: 4, paddingVertical: space.lg, borderRadius: 24 },
  cardTitle: { fontSize: font.h3, fontWeight: '900', color: '#fff', textAlign: 'center' },
  cardStars: { fontSize: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: space.lg },
  modal: { backgroundColor: t.c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.h2,
    textAlign: 'center',
    color: t.c.text,
  },
  homeRow: { gap: 2, padding: space.sm, borderRadius: radius.md, backgroundColor: t.c.surface },
}));
