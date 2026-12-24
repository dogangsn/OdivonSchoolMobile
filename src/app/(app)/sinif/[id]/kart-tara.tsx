import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Toggle } from '@/features/tools/kit';
import { watchMembers } from '@/lib/class-admin';
import { fileSafe, saveCardRound, shareCsv, watchCardMap, watchCardRounds, type CardRound } from '@/lib/class-records';
import { readCardsPhoto } from '@/lib/omr-read';
import { watchClass } from '@/lib/teacher';
import { CARD_SIDES, roundsCsv, tally, type CardAnswer } from '@/shared/core/answer-cards';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** /sinif/:id/kart-tara (web CardScan): öğrenciler kartı kaldırır, öğretmen sınıfın fotoğrafını çeker, cevaplar okunur. */
export default function CardScan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [cardMap, setCardMap] = useState<Record<string, number>>({});
  const [rounds, setRounds] = useState<CardRound[]>([]);
  const [question, setQuestion] = useState('');
  const [correct, setCorrect] = useState<CardAnswer | ''>('');
  const [answers, setAnswers] = useState<Record<string, CardAnswer>>({});
  const [unknown, setUnknown] = useState<number[]>([]);
  const [reveal, setReveal] = useState(false);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchCardMap(id, (m) => setCardMap(m ?? {})), [id]);
  useEffect(() => watchCardRounds(id, setRounds), [id]);

  const byCard = new Map<number, ClassMember>();
  const byUid = new Map(members.map((m) => [m.uid, m]));
  for (const [uid, n] of Object.entries(cardMap)) {
    const m = byUid.get(uid);
    if (m) byCard.set(n, m);
  }
  const roster = members
    .map((m) => ({ m, card: cardMap[m.uid] ?? null }))
    .sort((a, b) => (a.card ?? 999) - (b.card ?? 999) || a.m.displayName.localeCompare(b.m.displayName, 'tr'));
  const withCards = roster.filter((r) => r.card).length;
  const count = Object.keys(answers).length;
  const counts = tally(answers);
  const maxCount = Math.max(1, ...Object.values(counts));
  const right = correct ? counts[correct] : 0;

  const take = async (camera: boolean) => {
    setNotice(null);
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted)
        return showDialog(
          'Kamera izni gerekli',
          'Telefon ayarlarından izin verebilir ya da galeriden seçebilirsiniz.',
          undefined,
          {
            tone: 'warning',
          }
        );
    }
    const res = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          quality: 1,
        });
    if (res.canceled) return;
    setReading(true);
    let total = 0;
    const add: Record<string, CardAnswer> = {};
    const unk = new Set(unknown);
    for (const a of res.assets) {
      try {
        const reads = await readCardsPhoto(a.uri, a.width, a.height);
        total += reads.length;
        for (const r of reads) {
          const m = byCard.get(r.card);
          if (m) add[m.uid] = r.answer;
          else unk.add(r.card);
        }
      } catch {
        /* bir fotoğraf okunamazsa diğerleriyle devam */
      }
    }
    setAnswers((cur) => ({ ...cur, ...add }));
    setUnknown([...unk].sort((x, y) => x - y));
    setReading(false);
    setNotice(
      total
        ? `${total} kart okundu. Okunmayanlar için yakından bir fotoğraf daha çekebilirsiniz.`
        : 'Kart bulunamadı. Kartlar kadraja dik girecek şekilde, ışığa karşı tutmadan tekrar çekin.'
    );
  };

  const saveRound = async () => {
    if (!count) return;
    setBusy(true);
    try {
      await saveCardRound(id, { question: question.trim(), correct, answers });
      setNotice(`Soru kaydedildi (${count} cevap). Sıradaki soruya geçebilirsiniz.`);
      setQuestion('');
      setCorrect('');
      setReveal(false);
      setAnswers({});
      setUnknown([]);
    } catch {
      setNotice('Kaydedilemedi, tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Soruyu sorun, öğrenciler cevap harfini üste getirip kartı kaldırsın. Sınıfın fotoğrafını çekin; kartlar okunup
        öğrencilere işlenir. Gerekirse sınıfın iki yarısını ayrı ayrı çekin. Öğrencilerin telefonuna gerek yok.
      </Muted>
      <Button
        label="Kartları yazdır"
        icon="print-outline"
        variant="ghost"
        onPress={() => router.push({ pathname: '/sinif/[id]/cevap-kartlari', params: { id } })}
      />
      {members.length && !withCards ? (
        <Card style={{ backgroundColor: t.c.warningSoft }}>
          <Text style={s.small}>
            Bu sınıf için henüz kart basılmamış. Önce kartları yazdırın; numaralar orada verilir.
          </Text>
        </Card>
      ) : null}

      <Card>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          maxLength={300}
          placeholder="Soru (isteğe bağlı), örn. 3/4 ile 6/8 eşit midir?"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
        />
        <View style={s.row}>
          <Text style={s.small}>Doğru cevap</Text>
          {CARD_SIDES.map((x) => (
            <PressableScale
              key={x}
              onPress={() => setCorrect(correct === x ? '' : x)}
              style={[s.side, correct === x ? { backgroundColor: t.c.success, borderColor: t.c.success } : null]}>
              <Text style={[s.sideT, correct === x ? { color: '#fff' } : null]}>{x}</Text>
            </PressableScale>
          ))}
        </View>
      </Card>

      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Button label="Fotoğraf çek" icon="camera" busy={reading} onPress={() => take(true)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Galeriden"
            icon="images-outline"
            variant="ghost"
            disabled={reading}
            onPress={() => take(false)}
          />
        </View>
      </View>
      <Muted>İpucu: 3-6 metreden, kartlar kadraja dik girecek şekilde çekin. Işığa karşı tutmayın.</Muted>
      {notice ? <Text style={[s.small, { color: t.c.success, fontWeight: '800' }]}>{notice}</Text> : null}
      {unknown.length ? <Muted>Sınıfta kayıtlı olmayan kart numaraları: {unknown.join(', ')}</Muted> : null}

      <Card>
        <View style={s.row}>
          <Text style={[s.h3, { flex: 1 }]}>
            Sonuçlar · {count}/{withCards || members.length}
          </Text>
        </View>
        <Toggle label="Cevapları göster" value={reveal} onChange={setReveal} />
        {reveal ? (
          <View style={{ gap: 6 }}>
            {CARD_SIDES.map((x) => (
              <View key={x} style={s.row}>
                <Text style={[s.barL, correct === x ? { color: t.c.success } : null]}>{x}</Text>
                <View style={s.track}>
                  <View
                    style={[
                      s.fill,
                      {
                        width: `${(counts[x] / maxCount) * 100}%`,
                        backgroundColor: correct === x ? t.c.success : t.c.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={s.barN}>{counts[x]}</Text>
              </View>
            ))}
            {correct && count ? (
              <Text style={s.small}>
                Doğru: {right} / {count} (%{Math.round((right / count) * 100)})
              </Text>
            ) : null}
          </View>
        ) : null}
        <View style={s.grid}>
          {roster.map(({ m, card }) => {
            const a = answers[m.uid] ?? null;
            const ok = reveal && a && correct === a;
            const bad = reveal && a && correct && correct !== a;
            return (
              <View key={m.uid} style={{ width: '48.5%' }}>
                <Pressable
                  onPress={() => {
                    if (!a) return;
                    setAnswers((cur) => {
                      const { [m.uid]: _drop, ...rest } = cur;
                      return rest;
                    });
                  }}
                  style={[
                    s.st,
                    a ? { backgroundColor: t.c.primarySoft, borderColor: t.c.primary } : null,
                    ok ? { backgroundColor: t.c.successSoft, borderColor: t.c.success } : null,
                    bad ? { backgroundColor: t.c.dangerSoft, borderColor: t.c.danger } : null,
                  ]}>
                  <Text style={s.no}>{card ?? '–'}</Text>
                  <Text style={s.nm} numberOfLines={1}>
                    {m.displayName}
                  </Text>
                  <Text style={s.an}>{a ? (reveal ? a : '✓') : ''}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
        <Muted>Yanlış okunan cevabı silmek için öğrenciye dokunun.</Muted>
        <View style={s.row}>
          <Button
            label="Sıfırla"
            variant="ghost"
            disabled={!count}
            onPress={() => {
              setAnswers({});
              setUnknown([]);
              setNotice(null);
            }}
          />
          <View style={{ flex: 1 }}>
            <Button
              label="Kaydet, sıradaki soru"
              icon="save-outline"
              busy={busy}
              disabled={!count}
              onPress={saveRound}
            />
          </View>
        </View>
      </Card>

      {rounds.length ? (
        <Card>
          <View style={s.row}>
            <Text style={[s.h3, { flex: 1 }]}>Bu sınıftaki kart soruları</Text>
            <Button
              label="CSV"
              icon="download-outline"
              variant="ghost"
              onPress={() =>
                shareCsv(`${fileSafe(cls?.name ?? '', 'sinif')}-kartla-cevap.csv`, roundsCsv(members, rounds)).catch(
                  () => undefined
                )
              }
            />
          </View>
          {rounds.map((r) => {
            const n = Object.keys(r.answers).length;
            const okN = r.correct ? Object.values(r.answers).filter((x) => x === r.correct).length : null;
            return (
              <View key={r.id} style={s.hist}>
                <View style={{ flex: 1 }}>
                  <Text style={s.nm} numberOfLines={2}>
                    {r.question || '—'}
                  </Text>
                  <Text style={s.small}>
                    {when(r.createdAt)} · Doğru {r.correct || '—'} · {n} cevap
                  </Text>
                </View>
                <Text style={s.h3}>{okN !== null && n ? `%${Math.round((okN / n) * 100)}` : '—'}</Text>
              </View>
            );
          })}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 },
  side: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideT: { fontWeight: '900', fontSize: font.body, color: t.c.text },
  barL: { width: 18, fontWeight: '900', color: t.c.text },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: t.c.track, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  barN: { width: 28, textAlign: 'right', fontWeight: '900', color: t.c.text },
  st: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
  },
  no: { width: 22, fontSize: 12, fontWeight: '900', color: t.c.textMuted },
  nm: { flex: 1, fontSize: font.small, fontWeight: '700', color: t.c.text },
  an: { fontWeight: '900', color: t.c.text },
  hist: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderColor: t.c.border,
  },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
