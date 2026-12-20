import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Chip, Chips, ToolScreen, useStyles } from '@/features/tools/kit';
import { EYE_PATTERNS, eyePoint, peripheralCorner, type EyePattern } from '@/shared/tools/eye-paths';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, tap } from '@/ui';

const SPEEDS = [0.3, 0.5, 0.8, 1.1];
const DURATIONS = [20, 30, 60];
const DOT = 34;

/** Göz jimnastiği (web /araclar/goz-jimnastigi): topu yalnız gözlerinle takip et. */
export default function EyeGym() {
  const t = useTheme();
  const s = useStyles();
  const [pattern, setPattern] = useState<EyePattern>('yatay');
  const [speed, setSpeed] = useState(0.5);
  const [duration, setDuration] = useState(30);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const raf = useRef(0);

  useEffect(() => {
    if (!running) return;
    const start = Date.now() - elapsed * 1000;
    const loop = () => {
      const e = (Date.now() - start) / 1000;
      if (e >= duration) {
        setElapsed(duration);
        setRunning(false);
        tap();
        return;
      }
      setElapsed(e);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, duration]);

  const info = EYE_PATTERNS.find((p) => p.id === pattern)!;
  const pt = eyePoint(pattern, elapsed, speed);
  const corner = peripheralCorner(elapsed, speed);
  const left = Math.max(0, Math.ceil(duration - elapsed));
  const corners = [
    { top: 12, left: 12 },
    { top: 12, right: 12 },
    { bottom: 12, right: 12 },
    { bottom: 12, left: 12 },
  ];

  return (
    <ToolScreen id="goz-jimnastigi">
      <Chips>
        {EYE_PATTERNS.map((p) => (
          <Chip
            key={p.id}
            label={p.title}
            on={pattern === p.id}
            onPress={() => {
              setRunning(false);
              setPattern(p.id);
              setElapsed(0);
            }}
          />
        ))}
      </Chips>
      <View style={s.between}>
        <Text style={s.cardTitle}>{info.title}</Text>
        <Text style={{ fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] }}>{left} sn</Text>
      </View>
      <View
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={{ height: 300, borderRadius: radius.lg, backgroundColor: '#0f172a', overflow: 'hidden' }}>
        {pattern === 'cevresel' ? (
          <>
            <View
              style={{
                position: 'absolute',
                left: box.w / 2 - 7,
                top: box.h / 2 - 7,
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: '#fff',
              }}
            />
            {corners.map((pos, i) => (
              <Text
                key={i}
                style={{
                  position: 'absolute',
                  ...pos,
                  fontSize: 34,
                  color: running && corner === i ? '#facc15' : '#334155',
                }}>
                ★
              </Text>
            ))}
          </>
        ) : (
          <View
            style={{
              position: 'absolute',
              left: pt.x * box.w - DOT / 2,
              top: pt.y * box.h - DOT / 2,
              width: DOT,
              height: DOT,
              borderRadius: DOT / 2,
              backgroundColor: '#f97316',
              borderWidth: 3,
              borderColor: '#fff',
            }}
          />
        )}
      </View>
      <Muted>{info.hint}</Muted>
      {running ? (
        <Button variant="ghost" label="Durdur" icon="pause" onPress={() => setRunning(false)} />
      ) : (
        <Button
          label={elapsed > 0 ? 'Tekrar' : 'Başla'}
          icon="play"
          onPress={() => {
            setElapsed(0);
            setRunning(true);
          }}
        />
      )}
      <Card>
        <Text style={s.small}>Hız</Text>
        <Chips>
          {SPEEDS.map((v, i) => (
            <Chip
              key={v}
              label={['Yavaş', 'Normal', 'Hızlı', 'Çok hızlı'][i]}
              on={speed === v}
              onPress={() => setSpeed(v)}
            />
          ))}
        </Chips>
        <Text style={[s.small, { marginTop: space.sm }]}>Süre</Text>
        <Chips>
          {DURATIONS.map((v) => (
            <Chip key={v} label={v === 60 ? '1 dk' : `${v} sn`} on={duration === v} onPress={() => setDuration(v)} />
          ))}
        </Chips>
      </Card>
    </ToolScreen>
  );
}
