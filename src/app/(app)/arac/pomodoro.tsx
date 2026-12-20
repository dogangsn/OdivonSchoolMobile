import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Chip, Chips, Stepper, ToolScreen, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, tap } from '@/ui';

type Phase = 'odak' | 'kisa' | 'uzun';
const LABEL: Record<Phase, string> = { odak: 'Odaklanma', kisa: 'Kısa mola', uzun: 'Uzun mola' };

/** Pomodoro (web /araclar/pomodoro): odak + mola döngüsü, tur sayacı. */
export default function Pomodoro() {
  const t = useTheme();
  const s = useStyles();
  const [mins, setMins] = useState<Record<Phase, number>>({ odak: 25, kisa: 5, uzun: 15 });
  const [phase, setPhase] = useState<Phase>('odak');
  const [left, setLeft] = useState(25 * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [done, setDone] = useState(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const total = mins[phase] * 60;

  useEffect(() => {
    if (!endAt) return;
    tick.current = setInterval(() => {
      const l = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(tick.current!);
        tap();
        setEndAt(null);
        if (phase === 'odak') {
          const n = done + 1;
          setDone(n);
          const next: Phase = n % 4 === 0 ? 'uzun' : 'kisa';
          setPhase(next);
          setLeft(mins[next] * 60);
        } else {
          setPhase('odak');
          setLeft(mins.odak * 60);
        }
      }
    }, 250);
    return () => clearInterval(tick.current!);
  }, [endAt, phase, done, mins]);

  const switchTo = (p: Phase) => {
    setEndAt(null);
    setPhase(p);
    setLeft(mins[p] * 60);
  };
  const R = 110;
  const C = 2 * Math.PI * R;
  const pct = total ? left / total : 0;
  const color = phase === 'odak' ? t.c.danger : t.c.success;

  return (
    <ToolScreen id="pomodoro">
      <Chips>
        {(Object.keys(LABEL) as Phase[]).map((p) => (
          <Chip key={p} label={LABEL[p]} on={p === phase} onPress={() => switchTo(p)} />
        ))}
      </Chips>
      <View style={{ alignItems: 'center', justifyContent: 'center', marginVertical: space.md }}>
        <Svg width={260} height={260}>
          <Circle cx={130} cy={130} r={R} stroke={t.c.track} strokeWidth={14} fill="none" />
          <Circle
            cx={130}
            cy={130}
            r={R}
            stroke={color}
            strokeWidth={14}
            fill="none"
            strokeDasharray={`${C}`}
            strokeDashoffset={C * (1 - pct)}
            strokeLinecap="round"
            transform="rotate(-90 130 130)"
          />
        </Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}>
          <Text style={s.big}>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </Text>
          <Text style={[s.small, { fontWeight: '800', color }]}>{LABEL[phase]}</Text>
        </View>
      </View>
      <Button
        label={endAt ? 'Duraklat' : left < total ? 'Devam et' : 'Başlat'}
        icon={endAt ? 'pause' : 'play'}
        onPress={() => (endAt ? (setEndAt(null), void 0) : setEndAt(Date.now() + left * 1000))}
      />
      <Button variant="ghost" label="Sıfırla" icon="refresh" onPress={() => switchTo(phase)} />
      <Muted>Bugün tamamlanan odak turu: {done} 🍅 · Her 4 turda bir uzun mola.</Muted>
      <Card>
        {(Object.keys(LABEL) as Phase[]).map((p) => (
          <Stepper
            key={p}
            label={LABEL[p]}
            value={mins[p]}
            min={1}
            max={90}
            unit="dk"
            onChange={(v) => {
              setMins({ ...mins, [p]: v });
              if (p === phase && !endAt) setLeft(v * 60);
            }}
          />
        ))}
      </Card>
    </ToolScreen>
  );
}
