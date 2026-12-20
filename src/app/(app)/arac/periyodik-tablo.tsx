import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ToolScreen, useStyles } from '@/features/tools/kit';
import {
  ELEMENTS,
  ELEMENT_CATEGORIES,
  electronShells,
  type ChemicalElement,
  type ElementCategory,
} from '@/shared/tools/periodic-table';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, tap } from '@/ui';

const CELL = 50;
const GAP = 3;
const CATS = Object.keys(ELEMENT_CATEGORIES) as ElementCategory[];
const realPeriod = (p: number) => (p <= 7 ? p : p === 8 ? 6 : 7);
// Lantanit/aktinit satırlarını ana tablodan biraz ayır.
const rowTop = (p: number) => (p - 1) * (CELL + GAP) + (p >= 8 ? 10 : 0);

/** İnteraktif periyodik tablo (web /araclar/periyodik-tablo): 118 element, filtre, element bulmaca. */
export default function PeriodicTable() {
  const t = useTheme();
  const s = useStyles();
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<ElementCategory | 'all'>('all');
  const [selected, setSelected] = useState<ChemicalElement>(ELEMENTS[0]);
  const [quiz, setQuiz] = useState(false);
  const [target, setTarget] = useState<ChemicalElement | null>(null);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState('');

  const nextQ = () => {
    const pool = ELEMENTS.slice(0, 36);
    setTarget(pool[Math.floor(Math.random() * pool.length)]);
  };

  function matches(el: ChemicalElement) {
    if (cat !== 'all' && el.cat !== cat) return false;
    const q = search.trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return el.name.toLocaleLowerCase('tr').includes(q) || el.symbol.toLowerCase().includes(q) || String(el.z) === q;
  }

  function pick(el: ChemicalElement) {
    setSelected(el);
    if (!quiz || !target) return;
    tap();
    if (el.z === target.z) {
      setStreak((x) => x + 1);
      setFeedback(`Doğru! ${el.symbol} (${el.name}) 🎉`);
      nextQ();
    } else {
      setStreak(0);
      setFeedback(`Bu ${el.name} (${el.symbol}) idi, tekrar dene!`);
    }
  }

  const meta = ELEMENT_CATEGORIES[selected.cat];

  return (
    <ToolScreen id="periyodik-tablo">
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Element ara (ör. Demir, Fe, 26)"
        placeholderTextColor={t.c.textFaint}
        style={s.input}
      />
      <Button
        variant={quiz ? 'primary' : 'ghost'}
        label={quiz ? 'Oyunu bitir' : 'Element bulmaca'}
        icon="locate"
        onPress={() => {
          const next = !quiz;
          setQuiz(next);
          setStreak(0);
          setFeedback('');
          if (next) nextQ();
        }}
      />
      {quiz && target ? (
        <View
          style={{
            backgroundColor: '#fefce8',
            borderColor: '#fde047',
            borderWidth: 1,
            borderRadius: radius.md,
            padding: space.md,
            gap: 4,
          }}>
          <Text style={{ color: '#1e1b4b' }}>
            Tablodan bul: <Text style={{ fontSize: 20, fontWeight: '900' }}>{target.name}</Text> (Atom No: {target.z})
          </Text>
          <Text style={{ color: '#334155' }}>
            Seri: <Text style={{ fontWeight: '900' }}>{streak}</Text>
            {feedback ? `  ·  ${feedback}` : ''}
          </Text>
        </View>
      ) : null}
      <Card
        style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', borderWidth: 2, borderColor: meta.color }}>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 14,
            backgroundColor: meta.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: meta.color, fontSize: 11, fontWeight: '700' }}>{selected.z}</Text>
          <Text style={{ color: meta.color, fontSize: 26, fontWeight: '900' }}>{selected.symbol}</Text>
          <Text style={{ color: meta.color, fontSize: 10, fontWeight: '700' }} numberOfLines={1}>
            {selected.name}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.cardTitle}>
            {selected.name} ({selected.symbol})
          </Text>
          <Text style={{ color: meta.color, fontWeight: '800', fontSize: 12 }}>{meta.label}</Text>
          <Text style={s.small}>
            Atom kütlesi {selected.mass} · Periyot {realPeriod(selected.period)} · Grup {selected.group}
          </Text>
          <Text style={s.small}>Katman dizilimi: {electronShells(selected.z).join(' – ')}</Text>
        </View>
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {(['all', ...CATS] as const).map((c) => {
          const m = c === 'all' ? { label: 'Tümü', bg: t.c.surface, color: t.c.text } : ELEMENT_CATEGORIES[c];
          return (
            <Pressable
              key={c}
              onPress={() => setCat(c)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: m.bg,
                borderWidth: 2,
                borderColor: cat === c ? t.c.text : 'transparent',
              }}>
              <Text style={{ color: m.color, fontWeight: '800', fontSize: 12 }}>{m.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={{ width: 18 * (CELL + GAP), height: rowTop(9) + CELL }}>
          {ELEMENTS.map((el) => {
            const m = ELEMENT_CATEGORIES[el.cat];
            const on = matches(el);
            const sel = selected.z === el.z;
            return (
              <Pressable
                key={el.z}
                accessibilityLabel={`${el.z} ${el.name}`}
                onPress={() => pick(el)}
                style={{
                  position: 'absolute',
                  left: (el.group - 1) * (CELL + GAP),
                  top: rowTop(el.period),
                  width: CELL,
                  height: CELL,
                  borderRadius: 7,
                  backgroundColor: m.bg,
                  borderWidth: sel ? 2.5 : 1,
                  borderColor: sel ? '#1e1b4b' : 'rgba(15,23,42,0.12)',
                  opacity: on ? 1 : 0.22,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ position: 'absolute', top: 2, left: 4, fontSize: 8, color: m.color }}>{el.z}</Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: m.color }}>{quiz ? '?' : el.symbol}</Text>
                <Text style={{ fontSize: 7, color: m.color }} numberOfLines={1}>
                  {quiz ? el.z : el.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </ToolScreen>
  );
}
