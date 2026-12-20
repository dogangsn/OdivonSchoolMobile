import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';

import { Chip, Chips, ClassListEditor, ToolScreen, useClassList, useStyles } from '@/features/tools/kit';
import { useTheme } from '@/theme/provider';
import { Button, Card, tap } from '@/ui';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
const SIZE = 300;

/** Şans çarkı (web /araclar/sans-carki): listeden rastgele öğrenci, istenirse çarktan çıkar. */
export default function LuckyWheel() {
  const t = useTheme();
  const s = useStyles();
  const [names, setNames] = useClassList();
  const [removed, setRemoved] = useState<string[]>([]);
  const [removeWinner, setRemoveWinner] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const rot = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));

  const items = names.filter((n) => !removed.includes(n));
  const slice = items.length ? 360 / items.length : 360;

  function finish(index: number) {
    setSpinning(false);
    tap();
    const w = items[index];
    setWinner(w);
    if (removeWinner) setTimeout(() => setRemoved((r) => [...r, w]), 1200);
  }

  function spin() {
    if (items.length < 2 || spinning) return;
    setSpinning(true);
    setWinner(null);
    const index = Math.floor(Math.random() * items.length);
    // İşaretçi üstte: seçilen dilimin ortası 0 dereceye gelsin.
    const target = 360 * 6 + (360 - (index * slice + slice / 2));
    const base = rot.value - (rot.value % 360);
    rot.value = withTiming(base + target, { duration: 4200, easing: Easing.out(Easing.cubic) }, (ok) => {
      if (ok) runOnJS(finish)(index);
    });
  }

  const r = SIZE / 2;
  const arc = (i: number) => {
    const a0 = ((i * slice - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * slice - 90) * Math.PI) / 180;
    const large = slice > 180 ? 1 : 0;
    return `M${r},${r} L${r + r * Math.cos(a0)},${r + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${r + r * Math.cos(a1)},${r + r * Math.sin(a1)} Z`;
  };

  return (
    <ToolScreen id="sans-carki">
      <ClassListEditor names={names} onChange={(n) => (setNames(n), setRemoved([]))} />
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 34, marginBottom: -12, zIndex: 2 }}>🔻</Text>
        <Animated.View style={style}>
          <Svg width={SIZE} height={SIZE}>
            {items.length === 0 ? (
              <Path d={`M${r},0 A${r},${r} 0 1 1 ${r - 0.01},0 Z`} fill={t.c.primarySoft} />
            ) : items.length === 1 ? (
              <Path d={`M${r},0 A${r},${r} 0 1 1 ${r - 0.01},0 Z`} fill={COLORS[0]} />
            ) : (
              items.map((n, i) => {
                const mid = ((i + 0.5) * slice - 90) * (Math.PI / 180);
                const tx = r + r * 0.62 * Math.cos(mid);
                const ty = r + r * 0.62 * Math.sin(mid);
                return (
                  <G key={n}>
                    <Path d={arc(i)} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2} />
                    <SvgText
                      x={tx}
                      y={ty}
                      fill="#fff"
                      fontSize={items.length > 20 ? 9 : items.length > 12 ? 11 : 14}
                      fontWeight="bold"
                      textAnchor="middle"
                      alignmentBaseline="middle"
                      transform={`rotate(${(i + 0.5) * slice} ${tx} ${ty})`}>
                      {n.length > 12 ? n.slice(0, 11) + '…' : n}
                    </SvgText>
                  </G>
                );
              })
            )}
          </Svg>
        </Animated.View>
      </View>
      {winner ? <Text style={[s.big, { fontSize: 40, color: t.c.primary }]}>🎉 {winner}</Text> : null}
      <Button
        label={spinning ? 'Dönüyor…' : 'Çarkı çevir'}
        icon="sync"
        disabled={items.length < 2 || spinning}
        onPress={spin}
      />
      <Card>
        <Chips>
          <Chip label="Seçileni çarktan çıkar" on={removeWinner} onPress={() => setRemoveWinner(!removeWinner)} />
          {removed.length ? (
            <Chip label={`Çıkanları geri al (${removed.length})`} on={false} onPress={() => setRemoved([])} />
          ) : null}
        </Chips>
        {items.length < 2 ? <Text style={s.small}>Çark için en az 2 ad gerekir.</Text> : null}
      </Card>
    </ToolScreen>
  );
}
