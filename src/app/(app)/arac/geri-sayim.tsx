import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Chip, Chips, Stepper, ToolScreen, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, tap } from '@/ui';

const PRESETS = [1, 3, 5, 10, 15, 20, 30, 40];

/** Geri sayım (web /araclar/geri-sayim): etkinlik ve sınav süresi. */
export default function ClassTimer() {
  const t = useTheme();
  const s = useStyles();
  const [total, setTotal] = useState(5 * 60);
  const [left, setLeft] = useState(5 * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!endAt) return;
    const id = setInterval(() => {
      const l = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        setEndAt(null);
        setFinished(true);
        tap();
        setTimeout(tap, 300);
        setTimeout(tap, 600);
      }
    }, 250);
    return () => clearInterval(id);
  }, [endAt]);

  const set = (sec: number) => {
    setEndAt(null);
    setFinished(false);
    setTotal(sec);
    setLeft(sec);
  };
  const R = 120;
  const C = 2 * Math.PI * R;
  const pct = total ? left / total : 0;
  const color = finished ? t.c.danger : pct < 0.2 ? t.c.warning : t.c.primary;
  const mm = Math.floor(left / 60);

  return (
    <ToolScreen id="geri-sayim">
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={280} height={280}>
          <Circle cx={140} cy={140} r={R} stroke={t.c.track} strokeWidth={16} fill="none" />
          <Circle
            cx={140}
            cy={140}
            r={R}
            stroke={color}
            strokeWidth={16}
            fill="none"
            strokeDasharray={`${C}`}
            strokeDashoffset={C * (1 - pct)}
            strokeLinecap="round"
            transform="rotate(-90 140 140)"
          />
        </Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}>
          <Text style={[s.big, { color }]}>
            {finished ? 'Süre bitti!' : `${mm}:${String(left % 60).padStart(2, '0')}`}
          </Text>
        </View>
      </View>
      <Button
        label={endAt ? 'Duraklat' : left < total && !finished ? 'Devam et' : 'Başlat'}
        icon={endAt ? 'pause' : 'play'}
        disabled={finished || left <= 0}
        onPress={() => (endAt ? setEndAt(null) : setEndAt(Date.now() + left * 1000))}
      />
      <Button variant="ghost" label="Sıfırla" icon="refresh" onPress={() => set(total)} />
      <Chips>
        {PRESETS.map((m) => (
          <Chip key={m} label={`${m} dk`} on={total === m * 60} onPress={() => set(m * 60)} />
        ))}
      </Chips>
      <Card>
        <Stepper
          label="Dakika"
          value={Math.floor(total / 60)}
          min={0}
          max={180}
          onChange={(v) => set(v * 60 + (total % 60))}
        />
        <Stepper
          label="Saniye"
          value={total % 60}
          min={0}
          max={55}
          step={5}
          onChange={(v) => set(Math.floor(total / 60) * 60 + v)}
        />
      </Card>
      <View style={{ height: space.md }} />
    </ToolScreen>
  );
}
