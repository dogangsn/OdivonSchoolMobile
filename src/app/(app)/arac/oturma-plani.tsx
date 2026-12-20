import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  ClassListEditor,
  Stepper,
  Toggle,
  ToolScreen,
  esc,
  printSheet,
  useClassList,
  useStyles,
} from '@/features/tools/kit';
import { arrangeSeats, swapSeats, syncSeats } from '@/shared/tools/seating';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const KEY = 'odivon_seating_plan';

interface Plan {
  rows: number;
  cols: number;
  pairs: boolean;
  seats: (string | null)[];
}

const seatLabel = (i: number, cols: number) => `${Math.floor(i / cols) + 1}-${String.fromCharCode(65 + (i % cols))}`;

/** Oturma planı (web /araclar/oturma-plani): karıştır, iki sıraya dokunup yer değiştir, yazdır. */
export default function SeatingPlan() {
  const t = useTheme();
  const s = useStyles();
  const [names, setNames, loaded] = useClassList();
  const [plan, setPlan] = useState<Plan>({ rows: 5, cols: 6, pairs: true, seats: [] });
  const [selected, setSelected] = useState<number | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const p = raw ? JSON.parse(raw) : null;
        if (p && Array.isArray(p.seats) && p.rows >= 1 && p.cols >= 1) {
          setPlan({ rows: Math.min(10, p.rows), cols: Math.min(10, p.cols), pairs: !!p.pairs, seats: p.seats });
        } else setPlan((x) => ({ ...x, seats: arrangeSeats(names, x.rows, x.cols, false) }));
      })
      .catch(() => undefined)
      .finally(() => (ready.current = true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Liste değişince planı koru: gidenler çıkar, yeniler boş yerlere oturur.
  useEffect(() => {
    if (!ready.current) return;
    setPlan((p) => {
      const seats = syncSeats(p.seats, names, p.rows * p.cols);
      return JSON.stringify(seats) === JSON.stringify(p.seats) ? p : { ...p, seats };
    });
  }, [names]);

  useEffect(() => {
    if (ready.current) void AsyncStorage.setItem(KEY, JSON.stringify(plan)).catch(() => undefined);
  }, [plan]);

  const total = plan.rows * plan.cols;
  const over = names.length - total;

  function resize(rows: number, cols: number) {
    const seats: (string | null)[] = Array(rows * cols).fill(null);
    plan.seats.forEach((x, i) => {
      const r = Math.floor(i / plan.cols);
      const c = i % plan.cols;
      if (x && r < rows && c < cols) seats[r * cols + c] = x;
    });
    setSelected(null);
    setPlan({ ...plan, rows, cols, seats: syncSeats(seats, names, rows * cols) });
  }

  function tap(i: number) {
    if (selected === null) return setSelected(i);
    if (selected !== i) setPlan((p) => ({ ...p, seats: swapSeats(p.seats, selected, i) }));
    setSelected(null);
  }

  const rows = useMemo(
    () => Array.from({ length: plan.rows }, (_, r) => plan.seats.slice(r * plan.cols, (r + 1) * plan.cols)),
    [plan]
  );

  function print() {
    const body = rows
      .map(
        (row, r) =>
          `<tr>${row
            .map(
              (x, c) =>
                `<td class="${plan.pairs && c % 2 === 1 && c !== plan.cols - 1 ? 'gap' : ''}"><small>${seatLabel(
                  r * plan.cols + c,
                  plan.cols
                )}</small>${esc(x ?? '—')}</td>`
            )
            .join('')}</tr>`
      )
      .join('');
    void printSheet(
      'Oturma Planı',
      `<h1>Oturma Planı</h1><div class="board">Tahta / Öğretmen masası</div><table>${body}</table>`,
      `.board{border:1.5px solid #000;border-radius:10px;padding:8px;text-align:center;font-weight:700;margin:0 auto 14px;width:60%}
       table{width:100%;border-collapse:separate;border-spacing:8px}td{border:1.5px solid #000;border-radius:10px;height:54px;text-align:center;font-weight:700;position:relative;font-size:13px}
       td small{position:absolute;top:3px;left:6px;font-size:9px;color:#555;font-weight:400}td.gap{border-right-width:6px}`
    );
  }

  return (
    <ToolScreen id="oturma-plani">
      <ClassListEditor names={names} onChange={setNames} />
      <View style={{ backgroundColor: '#1e293b', borderRadius: radius.md, padding: space.sm }}>
        <Text style={{ color: '#fff', fontWeight: '800', textAlign: 'center' }}>🧑‍🏫 Tahta / Öğretmen masası</Text>
      </View>
      <View style={{ gap: 6 }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
            {row.map((x, c) => {
              const i = r * plan.cols + c;
              const sel = selected === i;
              return (
                <Pressable
                  key={i}
                  accessibilityLabel={`${seatLabel(i, plan.cols)} ${x ?? 'boş'}`}
                  onPress={() => tap(i)}
                  style={{
                    flex: 1,
                    minHeight: 56,
                    marginRight: plan.pairs && c % 2 === 1 && c !== plan.cols - 1 ? 10 : 0,
                    borderRadius: radius.sm,
                    borderWidth: 2,
                    borderStyle: x ? 'solid' : 'dashed',
                    borderColor: sel ? t.c.primary : t.c.border,
                    backgroundColor: sel ? t.c.primarySoft : t.c.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 3,
                  }}>
                  <Text style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, color: t.c.textFaint }}>
                    {seatLabel(i, plan.cols)}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{
                      fontSize: plan.cols > 6 ? 10 : 12,
                      fontWeight: '800',
                      color: x ? t.c.text : t.c.textFaint,
                      textAlign: 'center',
                    }}>
                    {x ?? '—'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Muted>
        {selected !== null
          ? 'Şimdi yer değiştireceği sıraya dokunun.'
          : 'İki öğrencinin yerini değiştirmek için önce birine, sonra diğerine dokunun.'}
      </Muted>
      <Card>
        <Stepper label="Sıra (ön-arka)" value={plan.rows} min={1} max={10} onChange={(v) => resize(v, plan.cols)} />
        <Stepper label="Sütun (yan yana)" value={plan.cols} min={1} max={10} onChange={(v) => resize(plan.rows, v)} />
        <Toggle label="İkili sıralar (koridor)" value={plan.pairs} onChange={(pairs) => setPlan({ ...plan, pairs })} />
        <Text style={s.small}>
          {total} yer · {names.length} öğrenci
          {over > 0 ? <Text style={{ color: t.c.danger, fontWeight: '800' }}> · {over} öğrenciye yer yok</Text> : null}
        </Text>
      </Card>
      <Button
        label="Karıştır"
        icon="shuffle"
        disabled={!names.length}
        onPress={() => {
          setSelected(null);
          setPlan({ ...plan, seats: arrangeSeats(names, plan.rows, plan.cols, true) });
        }}
      />
      <Button
        variant="ghost"
        label="Alfabetik yerleştir"
        icon="text"
        disabled={!names.length}
        onPress={() => {
          setSelected(null);
          const sorted = [...names].sort((a, b) => a.localeCompare(b, 'tr'));
          setPlan({ ...plan, seats: arrangeSeats(sorted, plan.rows, plan.cols, false) });
        }}
      />
      <Button variant="ghost" label="Yazdır / PDF" icon="print-outline" onPress={print} />
    </ToolScreen>
  );
}
