import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Chip, ToolScreen, useStyles } from '@/features/tools/kit';
import { UNIT_CATEGORIES, convertUnit, type UnitCategoryId } from '@/shared/tools/unit-converter';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card, Muted, PressableScale } from '@/ui';

/** Birim çevirici (web /araclar/birim-cevirici). */
export default function UnitConverter() {
  const t = useTheme();
  const s = useStyles();
  const [cat, setCat] = useState<UnitCategoryId>('length');
  const c = UNIT_CATEGORIES.find((x) => x.id === cat)!;
  const [from, setFrom] = useState(c.units[0].id);
  const [to, setTo] = useState(c.units[1].id);
  const [value, setValue] = useState('1');
  const num = Number(value.replace(',', '.'));
  const out = convertUnit(cat, Number.isFinite(num) ? num : 0, from, to);
  const sym = (id: string) => c.units.find((u) => u.id === id)?.symbol ?? id;

  const Units = ({ value: v, onPick }: { value: string; onPick: (id: string) => void }) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
      {c.units.map((u) => (
        <Chip key={u.id} label={`${u.label} (${u.symbol})`} on={u.id === v} onPress={() => onPick(u.id)} />
      ))}
    </ScrollView>
  );

  return (
    <ToolScreen id="birim-cevirici">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {UNIT_CATEGORIES.map((x) => (
          <Chip
            key={x.id}
            label={x.label}
            on={x.id === cat}
            onPress={() => {
              setCat(x.id);
              setFrom(x.units[0].id);
              setTo(x.units[1].id);
            }}
          />
        ))}
      </ScrollView>
      <Card>
        <Text style={s.small}>Değer</Text>
        <TextInput
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          style={[s.input, { fontSize: 28, fontWeight: '900' }]}
        />
        <Text style={s.small}>Bu birimden</Text>
        <Units value={from} onPick={setFrom} />
        <View style={{ alignItems: 'center' }}>
          <PressableScale
            accessibilityLabel="Birimleri değiştir"
            onPress={() => {
              setFrom(to);
              setTo(from);
            }}
            style={{ padding: 8, borderRadius: 20, backgroundColor: t.c.primarySoft }}>
            <Ionicons name="swap-vertical" size={22} color={t.c.primary} />
          </PressableScale>
        </View>
        <Text style={s.small}>Bu birime</Text>
        <Units value={to} onPick={setTo} />
      </Card>
      <Card>
        <Text style={[s.big, { fontSize: 40 }]} selectable>
          {out.value.toLocaleString('tr-TR', { maximumFractionDigits: 8 })} {sym(to)}
        </Text>
        {out.formula ? <Muted>{out.formula}</Muted> : null}
      </Card>
    </ToolScreen>
  );
}
