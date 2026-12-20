import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Stepper, Toggle } from '@/features/tools/kit';
import {
  AYT_SUBJECTS,
  KPSS_SUBJECTS,
  LGS_SUBJECTS,
  TYT_SUBJECTS,
  calculateKpss,
  calculateLgs,
  calculateYks,
  type SubjectInput,
} from '@/shared/core/score-calculator';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, Segmented } from '@/ui';

type Tab = 'lgs' | 'yks' | 'kpss';
type Subj = { id: string; label: string; max: number };

/** LGS · YKS · KPSS puan hesaplama (web /puan-hesaplama). */
export default function ScoreCalculator() {
  const t = useTheme();
  const s = useStyles();
  const [tab, setTab] = useState<Tab>('lgs');
  const [inputs, setInputs] = useState<Record<string, SubjectInput>>({});
  const [diploma, setDiploma] = useState(85);
  const [broken, setBroken] = useState(false);
  const [target, setTarget] = useState(450);

  const lgs = useMemo(() => calculateLgs(inputs), [inputs]);
  const yks = useMemo(() => calculateYks(inputs, diploma, broken), [inputs, diploma, broken]);
  const kpss = useMemo(() => calculateKpss(inputs), [inputs]);

  const set = (id: string, field: 'correct' | 'wrong', raw: string) => {
    const num = Math.max(0, Math.floor(Number(raw.replace(/\D/g, '')) || 0));
    setInputs((cur) => ({
      ...cur,
      [id]: { correct: cur[id]?.correct ?? 0, wrong: cur[id]?.wrong ?? 0, [field]: num },
    }));
  };

  const rows = (list: readonly Subj[], net: (id: string) => number | string) => (
    <View style={{ gap: 6 }}>
      <View style={s.row}>
        <Text style={[s.head, { flex: 1 }]}>Ders</Text>
        <Text style={[s.head, s.cellW]}>Doğru</Text>
        <Text style={[s.head, s.cellW]}>Yanlış</Text>
        <Text style={[s.head, { width: 52, textAlign: 'right' }]}>Net</Text>
      </View>
      {list.map((x) => (
        <View key={x.id} style={s.row}>
          <Text style={{ flex: 1, color: t.c.text, fontSize: 14 }} numberOfLines={2}>
            {x.label} <Text style={{ color: t.c.textFaint, fontSize: 12 }}>({x.max})</Text>
          </Text>
          {(['correct', 'wrong'] as const).map((f) => (
            <TextInput
              key={f}
              accessibilityLabel={`${x.label} ${f === 'correct' ? 'doğru' : 'yanlış'}`}
              value={inputs[x.id]?.[f] ? String(inputs[x.id][f]) : ''}
              onChangeText={(v) => set(x.id, f, v)}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={t.c.textFaint}
              maxLength={3}
              style={[s.input, s.cellW]}
            />
          ))}
          <Text style={s.net}>{net(x.id)}</Text>
        </View>
      ))}
    </View>
  );

  const band = (title: string, net: number, ham: number, yer: number, rank: string) => (
    <View key={title} style={s.band}>
      <View style={s.between}>
        <Text style={{ fontWeight: '900', color: t.c.text }}>{title}</Text>
        <Text style={s.small}>Net: {net}</Text>
      </View>
      <View style={s.between}>
        <Text style={s.small}>
          Ham: <Text style={s.bold}>{ham.toFixed(2)}</Text>
        </Text>
        <Text style={s.small}>
          Yerleştirme: <Text style={s.bold}>{yer.toFixed(2)}</Text>
        </Text>
      </View>
      <Text style={{ color: t.c.primary, fontWeight: '700', fontSize: 12 }}>Tahmini sıralama: {rank}</Text>
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Doğru ve yanlış sayılarını gir; netlerini, ham/yerleştirme puanını ve tahmini yüzdelik dilim veya sıralamanı
        anında gör.
      </Muted>
      <Segmented
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        options={[
          { value: 'lgs', label: 'LGS' },
          { value: 'yks', label: 'YKS' },
          { value: 'kpss', label: 'KPSS' },
        ]}
      />

      {tab === 'lgs' ? (
        <>
          <Card style={{ alignItems: 'center', gap: 4 }}>
            <Text style={s.label}>Tahmini LGS puanı</Text>
            <Text style={s.big}>{lgs.score.toFixed(3)}</Text>
            <Text style={s.small}>
              Toplam net {lgs.totalNet}/90 · Yüzdelik {lgs.percentile}
            </Text>
          </Card>
          <Card>
            <Text style={s.cardTitle}>LGS ders netleri</Text>
            <Text style={s.small}>3 yanlış 1 doğruyu götürür · toplam 90 soru</Text>
            {rows(LGS_SUBJECTS, (id) => lgs.nets[id])}
          </Card>
          <Card>
            <Stepper label="🎯 Hedef LGS puanım" value={target} min={200} max={500} step={5} onChange={setTarget} />
            <ProgressBar
              pct={Math.min(100, Math.max(0, Math.round((lgs.score / Math.max(200, target)) * 100)))}
              color={t.c.success}
            />
            {lgs.score >= target ? (
              <Text style={{ color: t.c.success, fontWeight: '800' }}>🎉 Hedef puanına ulaştın!</Text>
            ) : (
              <Text style={s.small}>
                Hedefe <Text style={s.bold}>{(target - lgs.score).toFixed(1)} puan</Text> kaldı (~
                {Math.max(1, Math.ceil((target - lgs.score) / 4.2))} ana ders neti).
              </Text>
            )}
          </Card>
          <Muted>Standart sapmaya göre gerçek MEB sonucunda ±3–6 puan farklılık olabilir.</Muted>
          <Button variant="ghost" label="LGS çıkmış sorularını çöz" onPress={() => router.push('/lgs')} />
        </>
      ) : null}

      {tab === 'yks' ? (
        <>
          <Card style={{ gap: space.sm }}>
            <Text style={s.label}>YKS puan özeti</Text>
            {band('TYT', yks.tytTotalNet, yks.tyt.ham, yks.tyt.yerlestirme, yks.tyt.rankEstimate)}
            {band('SAY (Sayısal)', yks.aytSayNet, yks.say.ham, yks.say.yerlestirme, yks.say.rankEstimate)}
            {band('EA (Eşit Ağırlık)', yks.aytEaNet, yks.ea.ham, yks.ea.yerlestirme, yks.ea.rankEstimate)}
            {band('SÖZ (Sözel)', yks.aytSozNet, yks.soz.ham, yks.soz.yerlestirme, yks.soz.rankEstimate)}
          </Card>
          <Card>
            <Text style={s.cardTitle}>TYT ve OBP</Text>
            <Text style={s.small}>4 yanlış 1 doğruyu götürür</Text>
            <Stepper label="Diploma notu" value={diploma} min={50} max={100} step={0.5} onChange={setDiploma} />
            <Toggle label="Kırık OBP (geçen yıl yerleştim)" value={broken} onChange={setBroken} />
            <Text style={{ color: t.c.primary, fontWeight: '800' }}>OBP katkısı: +{yks.obpBonus.toFixed(2)}</Text>
            {rows(TYT_SUBJECTS, (id) => yks.nets[id])}
          </Card>
          <Card>
            <Text style={s.cardTitle}>AYT dersleri (isteğe bağlı)</Text>
            {rows(AYT_SUBJECTS, (id) => yks.nets[id])}
          </Card>
          <Muted>ÖSYM yıllık standart sapma ve aday sayısına göre sıralamalar yaklaşık aralıktır.</Muted>
          <Button variant="ghost" label="YKS simülasyonuna git" onPress={() => router.push('/yks')} />
        </>
      ) : null}

      {tab === 'kpss' ? (
        <>
          <Card style={{ gap: space.sm }}>
            <Text style={s.label}>KPSS puanları · toplam net {kpss.totalNet}</Text>
            {(
              [
                ['P3 (Lisans)', kpss.p3],
                ['P93 (Ön lisans)', kpss.p93],
                ['P94 (Ortaöğretim)', kpss.p94],
              ] as const
            ).map(([k, v]) => (
              <View key={k} style={[s.band, s.between]}>
                <Text style={{ fontWeight: '800', color: t.c.text }}>KPSS {k}</Text>
                <Text style={[s.bold, { fontSize: 18 }]}>{v.toFixed(3)}</Text>
              </View>
            ))}
          </Card>
          <Card>
            <Text style={s.cardTitle}>Genel Yetenek ve Genel Kültür</Text>
            <Text style={s.small}>4 yanlış 1 doğruyu götürür · toplam 120 soru</Text>
            {rows(KPSS_SUBJECTS, (id) => (id === 'kpss_gy' ? kpss.gyNet : kpss.gkNet))}
          </Card>
          <Muted>KPSS standart sapmasına bağlı olarak gerçek ÖSYM puanında ±1–2 puan fark oluşabilir.</Muted>
          <Button variant="ghost" label="KPSS hazırlık sayfasına git" onPress={() => router.push('/kpss')} />
        </>
      ) : null}
      <Button variant="ghost" label="Temizle" icon="trash-outline" onPress={() => setInputs({})} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  label: { fontSize: 12, fontWeight: '900', color: t.c.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  big: { fontSize: 44, fontWeight: '900', color: t.c.text, fontVariant: ['tabular-nums'] },
  small: { fontSize: font.small, color: t.c.textMuted },
  bold: { fontWeight: '900', color: t.c.text },
  head: { fontSize: 12, fontWeight: '800', color: t.c.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cellW: { width: 58, textAlign: 'center' },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.sm,
    paddingVertical: 6,
    fontSize: 15,
    fontWeight: '700',
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  net: { width: 52, textAlign: 'right', fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  band: { borderWidth: 1, borderColor: t.c.border, borderRadius: radius.md, padding: space.sm, gap: 2 },
}));
