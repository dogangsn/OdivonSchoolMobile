import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Chip, Chips, Stepper, Toggle, ToolScreen, esc, printSheet, useStyles } from '@/features/tools/kit';
import { makeWorksheet, type Op, type Problem } from '@/shared/tools/worksheet';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const OPS: { op: Op; label: string }[] = [
  { op: '+', label: 'Toplama' },
  { op: '-', label: 'Çıkarma' },
  { op: '×', label: 'Çarpma' },
  { op: '÷', label: 'Bölme' },
];
const sign = (op: Op) => (op === '-' ? '−' : op);

/** İşlem kağıdı (web /araclar/islem-kagidi): dört işlem alıştırması, cevap anahtarı, yazdır. */
export default function WorksheetMaker() {
  const t = useTheme();
  const s = useStyles();
  const [title, setTitle] = useState('Dört İşlem Alıştırması');
  const [ops, setOps] = useState<Op[]>(['+', '-']);
  const [digitsA, setDigitsA] = useState(2);
  const [digitsB, setDigitsB] = useState(2);
  const [count, setCount] = useState(24);
  const [vertical, setVertical] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const gen = (o: Partial<{ ops: Op[]; digitsA: number; digitsB: number; count: number }> = {}) =>
    makeWorksheet({ ops, digitsA, digitsB, count, ...o });
  const [problems, setProblems] = useState<Problem[]>(() =>
    makeWorksheet({ ops: ['+', '-'], digitsA: 2, digitsB: 2, count: 24 })
  );

  function toggle(op: Op) {
    const next = ops.includes(op) ? ops.filter((o) => o !== op) : [...ops, op];
    if (!next.length) return;
    const ordered = OPS.map((o) => o.op).filter((o) => next.includes(o));
    setOps(ordered);
    setProblems(gen({ ops: ordered }));
  }

  function print() {
    const items = problems
      .map((p, i) =>
        vertical
          ? `<div class="v"><small>${i + 1})</small><div class="vb"><span>${p.a}</span><span class="l"><i>${sign(p.op)}</i>${p.b}</span><span class="a">${showAnswers ? p.answer : '&nbsp;'}</span></div></div>`
          : `<div class="h"><small>${i + 1})</small><span>${p.a} ${sign(p.op)} ${p.b} =</span><b>${showAnswers ? p.answer : ''}</b></div>`
      )
      .join('');
    void printSheet(
      title,
      `<h1>${esc(title)}</h1><p class="name">Ad Soyad: .............................. Sınıf: .......... Tarih: ...../...../.....</p>
       <div class="g" style="grid-template-columns:repeat(${vertical ? 5 : 3},1fr)">${items}</div>`,
      `.g{display:grid;gap:22px 28px}.h{display:flex;gap:8px;align-items:baseline;font-size:19px}small{color:#64748b;font-size:12px;min-width:24px}
       .h b{display:inline-block;min-width:70px;border-bottom:2px solid #94a3b8;text-align:center;color:#dc2626}
       .v{display:flex;gap:6px}.vb{display:flex;flex-direction:column;align-items:flex-end;font:20px monospace;min-width:80px}
       .vb .l{border-bottom:2px solid #0f172a;width:100%;text-align:right}.vb i{font-style:normal;float:left}.vb .a{color:#dc2626}`
    );
  }

  return (
    <ToolScreen id="islem-kagidi">
      <Card>
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>{title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
          {problems.map((p, i) => (
            <View key={i} style={{ width: vertical ? '33.3%' : '50%', flexDirection: 'row', gap: 4 }}>
              <Text style={{ color: t.c.textFaint, fontSize: 11, minWidth: 22 }}>{i + 1})</Text>
              {vertical ? (
                <View style={{ alignItems: 'flex-end', minWidth: 60 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: t.c.text, fontVariant: ['tabular-nums'] }}>
                    {p.a}
                  </Text>
                  <Text
                    style={{
                      fontSize: 17,
                      fontWeight: '700',
                      color: t.c.text,
                      borderBottomWidth: 2,
                      borderColor: t.c.text,
                      alignSelf: 'stretch',
                      textAlign: 'right',
                      fontVariant: ['tabular-nums'],
                    }}>
                    {sign(p.op)} {p.b}
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: t.c.danger, minHeight: 22 }}>
                    {showAnswers ? p.answer : ''}
                  </Text>
                </View>
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: t.c.text, fontVariant: ['tabular-nums'] }}>
                  {p.a} {sign(p.op)} {p.b} ={' '}
                  <Text style={{ color: t.c.danger }}>{showAnswers ? p.answer : '____'}</Text>
                </Text>
              )}
            </View>
          ))}
        </View>
      </Card>
      <Card>
        <Text style={s.small}>Başlık</Text>
        <TextInput value={title} onChangeText={setTitle} style={s.input} maxLength={60} />
        <Text style={s.small}>İşlemler</Text>
        <Chips>
          {OPS.map((o) => (
            <Chip key={o.op} label={`${sign(o.op)} ${o.label}`} on={ops.includes(o.op)} onPress={() => toggle(o.op)} />
          ))}
        </Chips>
        <Stepper
          label="Birinci sayı"
          value={digitsA}
          min={1}
          max={4}
          unit="basamak"
          onChange={(v) => (setDigitsA(v), setProblems(gen({ digitsA: v })))}
        />
        <Stepper
          label="İkinci sayı"
          value={digitsB}
          min={1}
          max={3}
          unit="basamak"
          onChange={(v) => (setDigitsB(v), setProblems(gen({ digitsB: v })))}
        />
        <Stepper
          label="Soru sayısı"
          value={count}
          min={6}
          max={60}
          step={3}
          onChange={(v) => (setCount(v), setProblems(gen({ count: v })))}
        />
        <Toggle label="Alt alta yazılış" value={vertical} onChange={setVertical} />
        <Toggle label="Cevapları göster" value={showAnswers} onChange={setShowAnswers} />
      </Card>
      <Button label="Yeni sorular" icon="dice" onPress={() => setProblems(gen())} />
      <Button variant="ghost" label="Yazdır / PDF" icon="print-outline" onPress={print} />
      <Muted>Çıkarmada sonuç hiç negatif olmaz, bölmeler hep kalansızdır.</Muted>
    </ToolScreen>
  );
}
