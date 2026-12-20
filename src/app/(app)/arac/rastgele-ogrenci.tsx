import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Chip, Chips, ClassListEditor, Stepper, ToolScreen, useClassList, useStyles } from '@/features/tools/kit';
import { freshPicker, pick, syncPicker, type PickerState } from '@/shared/tools/classroom';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, tap } from '@/ui';

/** Rastgele öğrenci (web /araclar/rastgele-ogrenci): herkes bir kez seçilmeden kimse tekrar gelmez. */
export default function RandomStudent() {
  const t = useTheme();
  const s = useStyles();
  const [names, setNames] = useClassList();
  const [state, setState] = useState<PickerState>(freshPicker([]));
  const [picked, setPicked] = useState<string[]>([]);
  const [count, setCount] = useState(1);
  const [noRepeat, setNoRepeat] = useState(true);
  const [info, setInfo] = useState<string | null>(null);
  const [rolling, setRolling] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => setState((st) => syncPicker(st, names)), [names]);

  function draw() {
    if (!names.length) return;
    let n = 0;
    timer.current = setInterval(() => {
      setRolling(names[Math.floor(Math.random() * names.length)]);
      tap();
      if (++n >= 12) {
        clearInterval(timer.current!);
        setRolling(null);
        const r = pick(state, names, count, noRepeat);
        setPicked(r.picked);
        setState(r.state);
        setInfo(r.newRound ? 'Herkes seçildi, yeni tur başladı.' : null);
      }
    }, 70);
  }

  return (
    <ToolScreen id="rastgele-ogrenci">
      <ClassListEditor names={names} onChange={setNames} />
      <Card>
        {rolling ? (
          <Text style={[s.big, { fontSize: 40, color: t.c.textMuted }]}>{rolling}</Text>
        ) : picked.length ? (
          picked.map((p) => (
            <Animated.Text key={p} entering={ZoomIn.springify()} style={[s.big, { fontSize: 40, color: t.c.primary }]}>
              {p}
            </Animated.Text>
          ))
        ) : (
          <Text style={[s.big, { fontSize: 32, color: t.c.textFaint }]}>Kim seçilecek?</Text>
        )}
        {info ? <Muted>{info}</Muted> : null}
      </Card>
      <Button label="Öğrenci seç" icon="shuffle" disabled={!names.length || !!rolling} onPress={draw} />
      <Card>
        <Stepper
          label="Kaç kişi"
          value={count}
          min={1}
          max={Math.max(1, Math.min(10, names.length))}
          onChange={setCount}
        />
        <Chips>
          <Chip label="Tekrarsız" on={noRepeat} onPress={() => setNoRepeat(!noRepeat)} />
          <Chip
            label="Turu sıfırla"
            on={false}
            onPress={() => {
              setState(freshPicker(names));
              setPicked([]);
            }}
          />
        </Chips>
        {noRepeat ? <Muted>Bu turda sırası gelmeyen: {state.remaining.length}</Muted> : null}
        {state.history.length ? <Muted>Son seçilenler: {state.history.slice(0, 10).join(', ')}</Muted> : null}
      </Card>
    </ToolScreen>
  );
}
