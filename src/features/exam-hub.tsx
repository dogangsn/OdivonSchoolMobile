import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { examHistory, examKey, type HistoryEntry } from '@/lib/central-exam';
import {
  EXAMS,
  KPSS_SCORE_LABELS,
  ORIGINAL_PAPERS,
  allTests,
  keyedTests,
  kpssScores,
  netOf,
  pastPapers,
  questionCount,
  type ExamId,
  type KpssScoreType,
} from '@/shared/core/central-exam';
import { KPSS_AREAS, KPSS_HIDDEN, KPSS_TOPIC_NAMES, type KpssArea } from '@/shared/core/kpss';
import {
  LGS_SESSIONS,
  LGS_SUBJECTS,
  MAX_WEIGHTED_NET,
  NEXT_LGS_DATE,
  WRONG_PER_CORRECT,
  daysUntil,
} from '@/shared/core/lgs';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, ListRow, Muted, PressableScale, SectionTitle } from '@/ui';

export type ExamFamily = 'lgs' | 'yks' | 'kpss';

const FAMILY: Record<ExamFamily, { title: string; subtitle: string; exams: ExamId[] }> = {
  lgs: {
    title: 'LGS hazırlık',
    subtitle: 'İki oturum, gerçek süre, kitapçık ve optik form. Net, tahmini puan ve yüzdelik dilim.',
    exams: ['lgs'],
  },
  yks: {
    title: 'YKS simülasyonu',
    subtitle: 'TYT, AYT ve YDT’yi gerçek süre ve cevap kâğıdıyla çöz; net, tahmini puan ve sıralama.',
    exams: ['tyt', 'ayt', 'ydt'],
  },
  kpss: {
    title: 'KPSS hazırlık',
    subtitle: 'Konu testleri, havuzdan KPSS denemesi, çıkmış sınavlar için optik form ve P3 / P93 / P94 tahmini.',
    exams: ['kpss'],
  },
};

const sinav = (exam: string, paper: string | number) =>
  ({ pathname: '/sinav/[exam]/[paper]', params: { exam, paper: String(paper) } }) as Href;

/** /lgs, /yks, /kpss (web sayfalarının native karşılığı). */
export function ExamHub({ family }: { family: ExamFamily }) {
  const t = useTheme();
  const s = useStyles();
  const f = FAMILY[family];
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [keyed, setKeyed] = useState<Record<string, number>>({});
  const [calc, setCalc] = useState({ gyC: '', gyW: '', gkC: '', gkW: '' });

  useFocusEffect(
    useCallback(() => {
      examHistory((h) => f.exams.includes(h.exam)).then((l) => setHistory(l.slice(0, 10)));
    }, [f])
  );

  useEffect(() => {
    if (family !== 'lgs') return;
    (async () => {
      const ys = pastPapers('lgs');
      const entries = await Promise.all(
        ys.map(
          async (y) =>
            [String(y.year), keyedTests(EXAMS.lgs, await examKey('lgs', y.year).catch(() => null)).length] as const
        )
      );
      setKeyed(Object.fromEntries(entries));
    })();
  }, [family]);

  const originals = ORIGINAL_PAPERS.filter((p) => f.exams.includes(p.exam));
  const daysLeft = family === 'lgs' && NEXT_LGS_DATE ? daysUntil(NEXT_LGS_DATE) : null;
  const date = (ms: number) =>
    new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));
  const calcErr = (() => {
    for (const [n, c, w] of [
      ['Genel Yetenek', calc.gyC, calc.gyW],
      ['Genel Kültür', calc.gkC, calc.gkW],
    ] as const)
      if (num(c) + num(w) > 60) return `${n} testinde doğru ile yanlışın toplamı 60’ı geçemez.`;
    return null;
  })();
  const gyNet = netOf(num(calc.gyC), num(calc.gyW), 4);
  const gkNet = netOf(num(calc.gkC), num(calc.gkW), 4);
  const kp = kpssScores(gyNet, gkNet);

  const Link = ({ icon, label, to }: { icon: string; label: string; to: Href }) => (
    <PressableScale onPress={() => router.push(to)} style={s.tip}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={s.tipText}>{label}</Text>
    </PressableScale>
  );

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Stack.Screen options={{ title: f.title }} />
      <View style={{ padding: space.lg }}>
        <View style={{ gap: space.md }}>
          <Muted>{f.subtitle}</Muted>
          {daysLeft !== null ? <Text style={s.heroBadge}>{daysLeft} gün kaldı</Text> : null}
          {family === 'kpss' ? (
            <Button label="KPSS denemesine başla" icon="flag" onPress={() => router.push('/deneme')} />
          ) : (
            originals.map((p) => (
              <Card key={p.exam + p.id}>
                <Text style={s.tag}>{p.exam.toUpperCase()}</Text>
                <Text style={s.cardTitle}>{p.title}</Text>
                <Muted>{p.note}</Muted>
                <Button
                  label="Kitapçıklı denemeye başla"
                  icon="play"
                  onPress={() => router.push(sinav(p.exam, p.id))}
                />
              </Card>
            ))
          )}

          {family === 'lgs' ? (
            <>
              <SectionTitle>Sınav nasıl?</SectionTitle>
              {LGS_SESSIONS.map((x) => (
                <Card key={x.id}>
                  <View style={s.between}>
                    <Text style={s.cardTitle}>{x.name}</Text>
                    <Text style={s.small}>{x.minutes} dk</Text>
                  </View>
                  {LGS_SUBJECTS.filter((y) => y.session === x.id).map((y) => (
                    <View key={y.id} style={s.between}>
                      <Text style={[s.row, { flex: 1 }]}>{y.name}</Text>
                      <Text style={s.small}>
                        {y.count} soru · katsayı {y.weight}
                      </Text>
                    </View>
                  ))}
                </Card>
              ))}
              <Muted>
                Toplam 90 soru. {WRONG_PER_CORRECT} yanlış 1 doğruyu götürür. Türkçe, Matematik ve Fen Bilimlerinin
                katsayısı 4, diğerlerinin 1’dir; en yüksek ağırlıklı net {MAX_WEIGHTED_NET}.
              </Muted>
            </>
          ) : (
            <>
              <SectionTitle>{family === 'kpss' ? 'Sınav biçimi' : 'Oturumlar'}</SectionTitle>
              {f.exams.map((id) => {
                const e = EXAMS[id];
                return (
                  <Card key={id}>
                    <View style={s.between}>
                      <Text style={s.cardTitle}>{e.name}</Text>
                      <Text style={s.small}>
                        {e.sessions.reduce((n, x) => n + x.minutes, 0)} dk · {questionCount(e)} soru
                      </Text>
                    </View>
                    {allTests(e).map((x) => (
                      <View key={x.id} style={{ gap: 2 }}>
                        <View style={s.between}>
                          <Text style={[s.row, { flex: 1 }]}>{x.name}</Text>
                          <Text style={s.small}>{x.count}</Text>
                        </View>
                        {x.parts ? (
                          <Text style={s.tiny}>{x.parts.map((p) => `${p.name} ${p.count}`).join(' · ')}</Text>
                        ) : null}
                      </View>
                    ))}
                  </Card>
                );
              })}
              {family === 'kpss'
                ? EXAMS.kpss.rules.map((r) => (
                    <Text key={r} style={s.row}>
                      • {r}
                    </Text>
                  ))
                : null}
            </>
          )}

          {family === 'kpss' ? (
            <>
              <SectionTitle>Konu testleri</SectionTitle>
              {(Object.values(KPSS_AREAS) as KpssArea[]).map((a) => (
                <Card key={a.label}>
                  <View style={s.between}>
                    <Text style={s.cardTitle}>{a.label}</Text>
                    <Text style={s.small}>sınavda {a.count} soru</Text>
                  </View>
                  {a.categoryIds
                    .filter((id) => !KPSS_HIDDEN.has(id))
                    .map((id) => (
                      <PressableScale
                        key={id}
                        onPress={() => router.push({ pathname: '/test/[id]', params: { id } })}
                        style={s.linkRow}>
                        <Text style={s.link}>{KPSS_TOPIC_NAMES[id] ?? id}</Text>
                        <Ionicons name="chevron-forward" size={16} color={t.c.textFaint} />
                      </PressableScale>
                    ))}
                </Card>
              ))}
            </>
          ) : null}

          <SectionTitle>Çıkmış sınavlar</SectionTitle>
          <Muted>
            Soruların telif hakkı {family === 'lgs' ? 'MEB' : 'ÖSYM'}’dedir; kitapçığı resmî sayfadan açarsın, gerçek
            süreyle çözer, cevaplarını Odivon optik formuna işaretlersin.
          </Muted>
          {f.exams.map((id) => (
            <Card key={id}>
              <Text style={s.cardTitle}>{EXAMS[id].name}</Text>
              <View style={s.years}>
                {pastPapers(id).map((p) => (
                  <PressableScale key={p.year} onPress={() => router.push(sinav(id, p.year))} style={s.year}>
                    <Text style={s.yearText}>{p.year}</Text>
                    {family === 'lgs' ? (
                      <Text style={[s.tiny, { color: keyed[String(p.year)] === 6 ? t.c.success : t.c.textFaint }]}>
                        {keyed[String(p.year)] === 6
                          ? 'anahtar hazır'
                          : keyed[String(p.year)]
                            ? `${keyed[String(p.year)]}/6 anahtar`
                            : 'anahtar yakında'}
                      </Text>
                    ) : null}
                  </PressableScale>
                ))}
              </View>
              {family !== 'yks'
                ? pastPapers(id)
                    .slice(0, 1)
                    .flatMap((p) => p.links)
                    .map((l) => (
                      <PressableScale key={l.url} onPress={() => WebBrowser.openBrowserAsync(l.url)} style={s.linkRow}>
                        <Ionicons name="document-text-outline" size={16} color={t.c.primary} />
                        <Text style={s.link}>{l.label}</Text>
                      </PressableScale>
                    ))
                : null}
            </Card>
          ))}

          {family === 'kpss' ? (
            <Card>
              <Text style={s.cardTitle}>KPSS puan hesaplama</Text>
              <Muted>Doğru ve yanlış sayılarını gir; 4 yanlış 1 doğruyu götürür.</Muted>
              {(
                [
                  ['Genel Yetenek', 'gyC', 'gyW', gyNet],
                  ['Genel Kültür', 'gkC', 'gkW', gkNet],
                ] as const
              ).map(([name, c, w, net]) => (
                <View key={name} style={s.calcRow}>
                  <Text style={[s.row, { flex: 1 }]}>{name}</Text>
                  <TextInput
                    value={calc[c]}
                    onChangeText={(v) => setCalc({ ...calc, [c]: v.replace(/\D/g, '') })}
                    placeholder="D"
                    keyboardType="number-pad"
                    style={s.calcInput}
                    placeholderTextColor={t.c.textFaint}
                    accessibilityLabel={`${name} doğru`}
                  />
                  <TextInput
                    value={calc[w]}
                    onChangeText={(v) => setCalc({ ...calc, [w]: v.replace(/\D/g, '') })}
                    placeholder="Y"
                    keyboardType="number-pad"
                    style={s.calcInput}
                    placeholderTextColor={t.c.textFaint}
                    accessibilityLabel={`${name} yanlış`}
                  />
                  <Text style={[s.small, { width: 64, textAlign: 'right' }]}>{net} net</Text>
                </View>
              ))}
              {calcErr ? (
                <Text style={{ color: t.c.danger, fontWeight: '700' }}>{calcErr}</Text>
              ) : (
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  {(Object.keys(kp) as KpssScoreType[]).map((k) => (
                    <View key={k} style={s.scoreBox}>
                      <Text style={s.tiny}>{KPSS_SCORE_LABELS[k]}</Text>
                      <Text style={s.scoreVal}>{kp[k]}</Text>
                    </View>
                  ))}
                </View>
              )}
              <Text style={s.tiny}>
                Tahmindir: ÖSYM puanı o yılki adayların ortalaması ve standart sapmasıyla hesaplar.
              </Text>
            </Card>
          ) : null}

          {history.length ? (
            <>
              <SectionTitle>Son denemelerin</SectionTitle>
              {history.map((h, i) => (
                <ListRow
                  key={h.at}
                  index={i}
                  title={h.title}
                  subtitle={`${date(h.at)} · net ${h.totalNet}${h.score ? ` · puan ≈ ${h.score}` : ''}`}
                  leading={<Text style={{ fontSize: 24 }}>📋</Text>}
                  onPress={() => router.push(sinav(h.exam, h.paper))}
                />
              ))}
            </>
          ) : null}

          <SectionTitle>Konu konu çalış</SectionTitle>
          <View style={s.tips}>
            {family === 'kpss' ? null : <Link icon="📝" label="Konu testleri" to="/test" />}
            <Link icon="🏁" label="Deneme Merkezi" to="/deneme" />
            <Link icon="🔁" label="Akıllı tekrar" to="/tekrar" />
            <Link icon="🎯" label="Yanlış radarı" to="/radar" />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  heroBadge: {
    alignSelf: 'flex-start',
    color: t.c.primary,
    fontWeight: '900',
    backgroundColor: t.c.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  tag: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '900',
    color: t.c.primary,
    backgroundColor: t.c.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  small: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted },
  tiny: { fontSize: 11, color: t.c.textMuted, fontWeight: '600' },
  row: { fontSize: font.small, color: t.c.text, lineHeight: 20 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 },
  link: { color: t.c.primary, fontWeight: '700', fontSize: font.small, flex: 1 },
  years: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  year: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    minWidth: 72,
  },
  yearText: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  calcRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  calcInput: {
    width: 52,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.sm,
    padding: 8,
    textAlign: 'center',
    color: t.c.text,
    fontWeight: '800',
  },
  scoreBox: { flex: 1, backgroundColor: t.c.primarySoft, borderRadius: radius.md, padding: space.sm, gap: 2 },
  scoreVal: { fontSize: 22, fontWeight: '900', color: t.c.primary },
  tips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tip: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  tipText: { fontSize: font.small, fontWeight: '800', color: t.c.text, flex: 1 },
}));
