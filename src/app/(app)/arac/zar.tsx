import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Chip, Chips, Stepper, ToolScreen, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, Segmented, tap } from '@/ui';

type Tab = 'zar' | 'para' | 'sayi';
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
const roll = () => 1 + Math.floor(Math.random() * 6);

/** Zar, yazı-tura ve tekrarsız rastgele sayı (web /araclar/zar). */
export default function Dice() {
  const t = useTheme();
  const s = useStyles();
  const [tab, setTab] = useState<Tab>('zar');
  const [dice, setDice] = useState<number[]>([roll(), roll()]);
  const [coin, setCoin] = useState<string>('');
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(90);
  const [noRepeat, setNoRepeat] = useState(true);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [show, setShow] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const spin = useSharedValue(0);
  const a = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }, { scale: 1 - Math.abs(Math.sin((spin.value * Math.PI) / 180)) * 0.15 }],
  }));
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  function animate(step: () => void, done: () => void) {
    setRolling(true);
    tap();
    spin.value = withSequence(withTiming(360 * 2, { duration: 700 }), withTiming(0, { duration: 0 }));
    let n = 0;
    timer.current = setInterval(() => {
      step();
      if (++n >= 8) {
        clearInterval(timer.current!);
        done();
        setRolling(false);
        tap();
      }
    }, 80);
  }

  const total = max - min + 1;
  const left = Array.from({ length: Math.max(0, total) }, (_, i) => min + i).filter(
    (x) => !noRepeat || !drawn.includes(x)
  );

  return (
    <ToolScreen id="zar">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'zar', label: 'Zar' },
          { value: 'para', label: 'Yazı-Tura' },
          { value: 'sayi', label: 'Sayı' },
        ]}
      />
      {tab === 'zar' ? (
        <>
          <Animated.View
            style={[
              {
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: space.md,
                paddingVertical: space.lg,
              },
              a,
            ]}>
            {dice.map((d, i) => (
              <View
                key={i}
                accessibilityLabel={`${d}`}
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 18,
                  backgroundColor: '#fff',
                  padding: 10,
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  borderWidth: 2,
                  borderColor: t.c.border,
                }}>
                {Array.from({ length: 9 }, (_, c) => (
                  <View
                    key={c}
                    style={{ width: '33.33%', height: '33.33%', alignItems: 'center', justifyContent: 'center' }}>
                    {PIPS[d].includes(c) ? (
                      <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#1f2937' }} />
                    ) : null}
                  </View>
                ))}
              </View>
            ))}
          </Animated.View>
          {dice.length > 1 && !rolling ? (
            <Text style={[s.cardTitle, { textAlign: 'center' }]}>Toplam: {dice.reduce((x, y) => x + y, 0)}</Text>
          ) : null}
          <Button
            label="Zar at"
            icon="dice"
            disabled={rolling}
            onPress={() =>
              animate(
                () => setDice((d) => d.map(roll)),
                () => undefined
              )
            }
          />
          <Card>
            <Stepper
              label="Zar sayısı"
              value={dice.length}
              min={1}
              max={6}
              onChange={(n) => setDice(Array.from({ length: n }, roll))}
            />
          </Card>
        </>
      ) : tab === 'para' ? (
        <>
          <Animated.View
            style={[
              {
                alignSelf: 'center',
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: '#fbbf24',
                borderWidth: 6,
                borderColor: '#d97706',
                alignItems: 'center',
                justifyContent: 'center',
                marginVertical: space.lg,
              },
              a,
            ]}>
            <Text style={{ fontSize: 64 }}>{coin === 'Tura' ? '🦅' : '1'}</Text>
          </Animated.View>
          <Text style={[s.big, { fontSize: 36 }]}>{rolling ? '…' : coin || 'Yazı mı, tura mı?'}</Text>
          <Button
            label="Para at"
            icon="refresh"
            disabled={rolling}
            onPress={() =>
              animate(
                () => setCoin(Math.random() < 0.5 ? 'Yazı' : 'Tura'),
                () => undefined
              )
            }
          />
        </>
      ) : (
        <>
          <Text style={[s.big, { fontSize: 96 }]}>{show ?? '?'}</Text>
          <Button
            label={left.length ? 'Sayı çek' : 'Hepsi çekildi'}
            icon="shuffle"
            disabled={rolling || !left.length}
            onPress={() => {
              const pickOne = () => left[Math.floor(Math.random() * left.length)];
              animate(
                () => setShow(pickOne()),
                () => {
                  const x = pickOne();
                  setShow(x);
                  setDrawn((d) => [x, ...d]);
                }
              );
            }}
          />
          <Card>
            <Stepper label="En küçük" value={min} min={0} max={max - 1} onChange={(v) => (setMin(v), setDrawn([]))} />
            <Stepper
              label="En büyük"
              value={max}
              min={min + 1}
              max={999}
              step={max >= 100 ? 10 : 1}
              onChange={(v) => (setMax(v), setDrawn([]))}
            />
            <Chips>
              <Chip label="Tekrarsız (tombala)" on={noRepeat} onPress={() => setNoRepeat(!noRepeat)} />
              <Chip label="Sıfırla" on={false} onPress={() => setDrawn([])} />
            </Chips>
            {drawn.length ? (
              <Muted>
                Çekilenler ({drawn.length}): {drawn.join(', ')}
              </Muted>
            ) : null}
          </Card>
        </>
      )}
    </ToolScreen>
  );
}
