import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Chip, Chips, ToolScreen, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Muted } from '@/ui';

interface Phase {
  label: string;
  seconds: number;
  size: 0 | 1;
}
const PATTERNS: { id: string; title: string; note: string; phases: Phase[] }[] = [
  {
    id: 'kutu',
    title: 'Kutu nefesi (4-4-4-4)',
    note: 'Sınav ve etkinlik öncesi odaklanmak için.',
    phases: [
      { label: 'Nefes al', seconds: 4, size: 1 },
      { label: 'Tut', seconds: 4, size: 1 },
      { label: 'Nefes ver', seconds: 4, size: 0 },
      { label: 'Bekle', seconds: 4, size: 0 },
    ],
  },
  {
    id: 'sakin',
    title: 'Sakinleş (4-7-8)',
    note: 'Teneffüs sonrası sınıfı yatıştırmak için.',
    phases: [
      { label: 'Nefes al', seconds: 4, size: 1 },
      { label: 'Tut', seconds: 7, size: 1 },
      { label: 'Yavaşça ver', seconds: 8, size: 0 },
    ],
  },
  {
    id: 'balon',
    title: 'Balon nefesi (küçükler)',
    note: 'Burnundan al, balonu şişir; ağzından yavaşça söndür.',
    phases: [
      { label: 'Balonu şişir', seconds: 3, size: 1 },
      { label: 'Söndür', seconds: 5, size: 0 },
    ],
  },
];

/** Nefes molası (web /araclar/nefes-molasi): büyüyüp küçülen daireyle nefes al ver. */
export default function Breathing() {
  const t = useTheme();
  const s = useStyles();
  const [pattern, setPattern] = useState(PATTERNS[0]);
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(pattern.phases[0].seconds);
  const [rounds, setRounds] = useState(0);
  const scale = useSharedValue(0.55);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) {
      scale.value = withTiming(0.55, { duration: 600 });
      return;
    }
    const ph = pattern.phases[index];
    scale.value = withTiming(ph.size ? 1 : 0.55, { duration: ph.seconds * 1000, easing: Easing.inOut(Easing.quad) });
    setLeft(ph.seconds);
    timer.current = setInterval(() => {
      setLeft((l) => {
        if (l > 1) return l - 1;
        clearInterval(timer.current!);
        const next = (index + 1) % pattern.phases.length;
        if (next === 0) setRounds((r) => r + 1);
        setIndex(next);
        return 0;
      });
    }, 1000);
    return () => clearInterval(timer.current!);
  }, [running, index, pattern, scale]);

  const ph = pattern.phases[index];
  return (
    <ToolScreen id="nefes-molasi">
      <Chips>
        {PATTERNS.map((p) => (
          <Chip
            key={p.id}
            label={p.title}
            on={p.id === pattern.id}
            onPress={() => {
              setRunning(false);
              setPattern(p);
              setIndex(0);
              setRounds(0);
            }}
          />
        ))}
      </Chips>
      <View style={{ height: 300, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            {
              width: 260,
              height: 260,
              borderRadius: 130,
              backgroundColor: t.c.infoSoft,
              borderWidth: 4,
              borderColor: t.c.info,
              alignItems: 'center',
              justifyContent: 'center',
            },
            a,
          ]}>
          <Text style={[s.cardTitle, { fontSize: 26, color: t.c.info }]}>{running ? ph.label : 'Hazır mısın?'}</Text>
          {running ? <Text style={[s.big, { fontSize: 48, color: t.c.info }]}>{left}</Text> : null}
        </Animated.View>
      </View>
      <Muted>{pattern.note}</Muted>
      <Button
        label={running ? 'Durdur' : 'Başla'}
        icon={running ? 'stop' : 'play'}
        onPress={() => {
          if (running) {
            setRunning(false);
            setIndex(0);
          } else {
            setRounds(0);
            setRunning(true);
          }
        }}
      />
      {rounds ? <Text style={[s.small, { textAlign: 'center' }]}>Tamamlanan tur: {rounds}</Text> : null}
      <View style={{ height: space.md }} />
    </ToolScreen>
  );
}
