import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { Chip, Chips, ToolScreen, useStyles } from '@/features/tools/kit';
import {
  formatNumber,
  intersections,
  niceStep,
  resolveAll,
  specialPoints,
  tickLabel,
  type Fn,
  type ResolvedLine,
  type SpecialPoint,
} from '@/shared/tools/graph-math';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

interface Row {
  id: number;
  text: string;
  color: string;
  hidden: boolean;
  min: number;
  max: number;
}
interface View2 {
  cx: number;
  cy: number;
  scale: number;
}

const COLORS = ['#2563eb', '#e11d48', '#059669', '#7c3aed', '#ea580c', '#0f172a', '#0891b2', '#ca8a04'];
const STORE_KEY = 'odivon.grafik.v1';
const H = 340;
const EXAMPLES: { title: string; lines: string[] }[] = [
  { title: 'Doğru: y = mx + n', lines: ['m = 2', 'n = 1', 'y = m x + n'] },
  { title: 'Parabol ve kökleri', lines: ['a = 1', 'b = -2', 'c = -3', 'y = a x^2 + b x + c'] },
  { title: 'İki doğrunun kesişimi', lines: ['y = 2x - 1', 'y = -x + 5'] },
  { title: 'Parabol ile doğru', lines: ['y = x^2', 'y = x + 2'] },
  { title: 'Sinüs dalgası', lines: ['A = 2', 'k = 1', 'y = A sin(k x)', 'y = cos x'] },
  { title: 'Çember', lines: ['r = 3', 'x^2 + y^2 = r^2'] },
  { title: 'Elips', lines: ['x^2/16 + y^2/9 = 1'] },
  { title: 'Eşitsizlik bölgesi', lines: ['y > x^2 - 4', 'y <= 2 - x'] },
  { title: 'Üstel ve logaritma', lines: ['y = 2^x', 'y = log_2(x)', 'y = x'] },
  { title: 'Mutlak değer', lines: ['y = |x - 2| - 3'] },
  { title: 'Fonksiyon ve türevi', lines: ['f(x) = x^3 - 3x', "y = f'(x)"] },
  { title: 'Noktalar', lines: ['(1, 2), (3, 5), (-2, -1)'] },
  { title: 'Parametrik eğri', lines: ['(3cos t, 2sin t)'] },
  { title: 'Kutupsal gül', lines: ['k = 4', 'r = 3 sin(k θ)'] },
  { title: 'Hesap makinesi', lines: ['2^10', 'sqrt(2)', 'sin(30°)', '5!', '3/4 + 1/6'] },
];
const KEYS = [
  'x',
  'y',
  '^2',
  '^',
  '√(',
  'π',
  'θ',
  '|',
  '(',
  ')',
  'sin(',
  'cos(',
  'tan(',
  'ln(',
  'log(',
  '°',
  '<',
  '>',
  '=',
];
const KEY_INS: Record<string, string> = { '√(': 'sqrt(' };

let nextId = 1;
const makeRow = (text: string, i: number): Row => ({
  id: nextId++,
  text,
  color: COLORS[i % COLORS.length],
  hidden: false,
  min: -10,
  max: 10,
});
const stepOf = (r: Row) => niceStep(Math.max(1e-6, (r.max - r.min) / 100));

type Seg = number[][];

function sample(
  f: (u: number) => number,
  alongX: boolean,
  W: number,
  map: (u: number, v: number) => number[],
  toU: (p: number) => number
) {
  const segs: Seg[] = [];
  let cur: Seg = [];
  const span = alongX ? W : H;
  const lim = alongX ? H : W;
  const outer = (p: number[]) => (alongX ? p[1] : p[0]);
  const clamp = (q: number) => Math.max(-lim * 2, Math.min(lim * 3, q));
  let prevU = NaN;
  for (let s = -2; s <= span + 2; s += 1.5) {
    const u = toU(s);
    const v = f(u);
    if (!Number.isFinite(v)) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
      prevU = NaN;
      continue;
    }
    const p = map(u, v);
    if (cur.length && Number.isFinite(prevU)) {
      const q = cur[cur.length - 1];
      if (Math.abs(outer(p) - outer(q)) > lim * 0.5) {
        const mid = f((u + prevU) / 2);
        const mp = Number.isFinite(mid) ? outer(map((u + prevU) / 2, mid)) : NaN;
        const lo = Math.min(outer(p), outer(q));
        const hi = Math.max(outer(p), outer(q));
        if (!(mp >= lo - 1 && mp <= hi + 1)) {
          if (cur.length > 1) segs.push(cur);
          cur = [];
        }
      }
    }
    if (alongX) p[1] = clamp(p[1]);
    else p[0] = clamp(p[0]);
    cur.push(p);
    prevU = u;
  }
  if (cur.length > 1) segs.push(cur);
  return segs;
}

function sampleParam(
  f: (t: number) => [number, number],
  t1: number,
  n: number,
  sx: (x: number) => number,
  sy: (y: number) => number
) {
  const segs: Seg[] = [];
  let cur: Seg = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = f((t1 * i) / n);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
      continue;
    }
    const p = [sx(x), sy(y)];
    const q = cur[cur.length - 1];
    if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) > H) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
    }
    cur.push(p);
  }
  if (cur.length > 1) segs.push(cur);
  return segs;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const segPath = (segs: Seg[]) => segs.map((s) => 'M' + s.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L')).join(' ');
const shadePath = (segs: Seg[], edge: (p: number[]) => number[]) =>
  segs
    .map((s) => {
      const a = edge(s[s.length - 1]);
      const b = edge(s[0]);
      return 'M' + s.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L') + ` L${a[0]} ${a[1]} L${b[0]} ${b[1]} Z`;
    })
    .join(' ');

function implicit(F: Fn, rel: string, W: number, ux: (p: number) => number, uy: (p: number) => number) {
  const c = 6;
  const nx = Math.ceil(W / c) + 1;
  const ny = Math.ceil(H / c) + 1;
  const vals = new Float64Array(nx * ny);
  const scope = { x: 0, y: 0 };
  for (let j = 0; j < ny; j++) {
    scope.y = uy(j * c);
    for (let i = 0; i < nx; i++) {
      scope.x = ux(i * c);
      vals[j * nx + i] = F(scope);
    }
  }
  const at = (i: number, j: number) => vals[j * nx + i];
  let fill = '';
  if (rel !== '=') {
    const want = (v: number) => (rel === '<' ? v < 0 : rel === '<=' ? v <= 0 : rel === '>' ? v > 0 : v >= 0);
    for (let j = 0; j < ny - 1; j++) {
      let start = -1;
      for (let i = 0; i <= nx - 1; i++) {
        const ok = i < nx - 1 && want((at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1)) / 4);
        if (ok && start < 0) start = i;
        if (!ok && start >= 0) {
          fill += `M${start * c} ${j * c} h${(i - start) * c} v${c} h${-(i - start) * c} Z `;
          start = -1;
        }
      }
    }
  }
  let line = '';
  const lerp = (a: number, b: number) => a / (a - b);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = at(i, j),
        b = at(i + 1, j),
        d = at(i, j + 1),
        e = at(i + 1, j + 1);
      if (![a, b, d, e].every(Number.isFinite)) continue;
      const pts: number[][] = [];
      const X = i * c,
        Y = j * c;
      if (a < 0 !== b < 0) pts.push([X + lerp(a, b) * c, Y]);
      if (b < 0 !== e < 0) pts.push([X + c, Y + lerp(b, e) * c]);
      if (d < 0 !== e < 0) pts.push([X + lerp(d, e) * c, Y + c]);
      if (a < 0 !== d < 0) pts.push([X, Y + lerp(a, d) * c]);
      if (pts.length >= 2) {
        const mx = Math.max(Math.abs(a), Math.abs(b), Math.abs(d), Math.abs(e));
        const mn = Math.min(Math.abs(a), Math.abs(b), Math.abs(d), Math.abs(e));
        if (mx > 1e3 * (mn + 1e-9) && mx > 1e6) continue;
        line += `M${r1(pts[0][0])} ${r1(pts[0][1])} L${r1(pts[1][0])} ${r1(pts[1][1])} `;
        if (pts.length === 4) line += `M${r1(pts[2][0])} ${r1(pts[2][1])} L${r1(pts[3][0])} ${r1(pts[3][1])} `;
      }
    }
  }
  return { fill, line };
}

/** Grafik hesap makinesi (web /araclar/grafik-hesap-makinesi): ifade yaz, grafiği gör. */
export default function GraphingCalc() {
  const t = useTheme();
  const s = useStyles();
  const [rows, setRows] = useState<Row[]>(() => EXAMPLES[1].lines.map(makeRow));
  const [degrees, setDegrees] = useState(false);
  const [view, setView] = useState<View2>({ cx: 0, cy: 0, scale: 32 });
  const [W, setW] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState<{ id: number; sel: number } | null>(null);
  const [examples, setExamples] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY)
      .then((raw) => {
        const d = raw ? JSON.parse(raw) : null;
        if (d && Array.isArray(d.rows) && d.rows.length) {
          setRows(
            d.rows.slice(0, 40).map((r: Partial<Row>, i: number) => ({
              ...makeRow(String(r.text ?? ''), i),
              color: typeof r.color === 'string' ? r.color : COLORS[i % COLORS.length],
              hidden: !!r.hidden,
              min: Number.isFinite(r.min) ? Number(r.min) : -10,
              max: Number.isFinite(r.max) ? Number(r.max) : 10,
            }))
          );
          setDegrees(!!d.degrees);
        }
      })
      .catch(() => undefined)
      .finally(() => (loaded.current = true));
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const data = {
      rows: rows.map(({ text, hidden, min, max, color }) => ({ text, hidden, min, max, color })),
      degrees,
    };
    void AsyncStorage.setItem(STORE_KEY, JSON.stringify(data)).catch(() => undefined);
  }, [rows, degrees]);

  const resolved = useMemo(
    () =>
      resolveAll(
        rows.map((r) => r.text),
        degrees
      ),
    [rows, degrees]
  );

  const sx = (x: number) => W / 2 + (x - view.cx) * view.scale;
  const sy = (y: number) => H / 2 - (y - view.cy) * view.scale;
  const ux = (p: number) => view.cx + (p - W / 2) / view.scale;
  const uy = (p: number) => view.cy - (p - H / 2) / view.scale;
  const x0 = ux(0),
    x1 = ux(W),
    y0 = uy(H),
    y1 = uy(0);

  // Sürükle = kaydır, iki parmak = yakınlaştır.
  const gesture = useRef({ cx: 0, cy: 0, scale: 32, dist: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          gesture.current = { ...viewRef.current, dist: 0 };
        },
        onPanResponderMove: (e, g) => {
          const touches = e.nativeEvent.touches;
          if (touches.length >= 2) {
            const d = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
            if (!gesture.current.dist) {
              gesture.current = { ...viewRef.current, dist: d };
              return;
            }
            const scale = Math.max(2, Math.min(4000, (gesture.current.scale * d) / gesture.current.dist));
            setView((v) => ({ ...v, scale }));
            return;
          }
          if (gesture.current.dist) return;
          const g0 = gesture.current;
          setView({ cx: g0.cx - g.dx / g0.scale, cy: g0.cy + g.dy / g0.scale, scale: g0.scale });
        },
      }),
    []
  );

  const zoom = (k: number) => setView((v) => ({ ...v, scale: Math.max(2, Math.min(4000, v.scale * k)) }));

  const plot = useMemo(() => {
    if (!W) return null;
    const step = niceStep(110 / view.scale);
    const mant = Math.round(step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9)));
    const minor = step / (mant === 2 ? 4 : 5);
    const grid = (st: number) => {
      let d = '';
      for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) d += `M${r1(sx(x))} 0 V${H} `;
      for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) d += `M0 ${r1(sy(y))} H${W} `;
      return d;
    };
    const ticks: { x: number; y: number; label: string; anchor: 'middle' | 'end' | 'start' }[] = [];
    const ax = sy(0);
    const ay = sx(0);
    const labelY = Math.min(H - 6, Math.max(14, ax + 14));
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) {
      if (Math.abs(x) < step / 2) continue;
      ticks.push({ x: sx(x), y: labelY, label: tickLabel(x, step), anchor: 'middle' });
    }
    const leftSide = ay - 8 > 30;
    const labelX = leftSide ? Math.min(W - 6, ay - 6) : Math.max(6, ay + 6);
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
      if (Math.abs(y) < step / 2) continue;
      ticks.push({ x: labelX, y: sy(y) + 4, label: tickLabel(y, step), anchor: leftSide ? 'end' : 'start' });
    }

    const curves: { d: string; fill?: string; color: string; dash: boolean; bold: boolean }[] = [];
    const dots: { x: number; y: number; color: string }[] = [];
    const explicit: { f: (x: number) => number; id: number; color: string }[] = [];
    resolved.lines.forEach((l: ResolvedLine, i) => {
      const row = rows[i];
      if (!row || row.hidden || l.error) return;
      const k = l.kind;
      const strict = 'rel' in k && (k.rel === '<' || k.rel === '>');
      const bold = selected === row.id;
      if ((k.kind === 'yfx' || k.kind === 'func') && l.f) {
        const f = l.f;
        const segs = sample(
          (x) => f({ x }),
          true,
          W,
          (u, v) => [sx(u), sy(v)],
          ux
        );
        let fill: string | undefined;
        if (k.kind === 'yfx' && k.rel !== '=') {
          const above = k.rel === '>' || k.rel === '>=';
          fill = shadePath(segs, (p) => [p[0], above ? -5 : H + 5]);
        }
        curves.push({ d: segPath(segs), fill, color: row.color, dash: strict, bold });
        if (k.kind === 'func' || k.rel === '=') explicit.push({ f: (x) => f({ x }), id: row.id, color: row.color });
      } else if (k.kind === 'xfy' && l.f) {
        const f = l.f;
        const segs = sample(
          (y) => f({ y }),
          false,
          W,
          (u, v) => [sx(v), sy(u)],
          uy
        );
        let fill: string | undefined;
        if (k.rel !== '=') {
          const right = k.rel === '>' || k.rel === '>=';
          fill = shadePath(segs, (p) => [right ? W + 5 : -5, p[1]]);
        }
        curves.push({ d: segPath(segs), fill, color: row.color, dash: strict, bold });
      } else if (k.kind === 'implicit' && l.f) {
        const r = implicit(l.f, k.rel, W, ux, uy);
        curves.push({ d: r.line, fill: r.fill || undefined, color: row.color, dash: strict, bold });
      } else if (k.kind === 'polar' && l.f) {
        const f = l.f;
        const full = degrees ? 360 : 2 * Math.PI;
        const rad = degrees ? Math.PI / 180 : 1;
        const segs = sampleParam(
          (th) => {
            const r = f({ theta: th });
            return [r * Math.cos(th * rad), r * Math.sin(th * rad)];
          },
          full,
          900,
          sx,
          sy
        );
        curves.push({ d: segPath(segs), color: row.color, dash: false, bold });
      } else if (k.kind === 'param' && l.fx && l.fy) {
        const fx = l.fx,
          fy = l.fy;
        const segs = sampleParam((tt) => [fx({ t: tt }), fy({ t: tt })], degrees ? 360 : 2 * Math.PI, 800, sx, sy);
        curves.push({ d: segPath(segs), color: row.color, dash: false, bold });
      } else if (k.kind === 'points' && l.points) {
        for (const [x, y] of l.points)
          if (Number.isFinite(x) && Number.isFinite(y)) dots.push({ x: sx(x), y: sy(y), color: row.color });
      }
    });

    let special: (SpecialPoint & { color: string })[] = [];
    const me = explicit.find((e) => e.id === selected);
    if (me) {
      const n = Math.min(500, Math.max(200, Math.round(W)));
      special = specialPoints(me.f, x0, x1, n).map((p) => ({ ...p, color: me.color }));
      for (const o of explicit) {
        if (o.id === me.id) continue;
        special.push(...intersections(me.f, o.f, x0, x1, n).map((p) => ({ ...p, color: '#334155' })));
      }
      special = special.filter((p) => p.y >= y0 - 1e-9 && p.y <= y1 + 1e-9);
    }
    return { minor: grid(minor), major: grid(step), ax, ay, ticks, curves, dots, special };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, view, resolved, rows, selected, degrees]);

  const patch = (id: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  function insert(key: string) {
    const ins = KEY_INS[key] ?? key;
    const target = focus ? rows.find((r) => r.id === focus.id) : rows[rows.length - 1];
    if (!target) return;
    const at = focus?.id === target.id ? Math.min(focus.sel, target.text.length) : target.text.length;
    patch(target.id, { text: target.text.slice(0, at) + ins + target.text.slice(at) });
    setFocus({ id: target.id, sel: at + ins.length });
  }

  function setSlider(row: Row, name: string, v: number) {
    const st = stepOf(row);
    const dec = Math.max(0, -Math.floor(Math.log10(st) + 1e-9));
    patch(row.id, { text: `${name} = ${Number(Math.max(row.min, Math.min(row.max, v)).toFixed(dec))}` });
  }

  return (
    <ToolScreen id="grafik-hesap-makinesi">
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{
          height: H,
          borderRadius: radius.md,
          overflow: 'hidden',
          backgroundColor: '#fff',
          borderWidth: 1,
          borderColor: t.c.border,
        }}
        {...pan.panHandlers}>
        {plot ? (
          <Svg width={W} height={H} pointerEvents="none">
            <Path d={plot.minor} stroke="#f1f4f8" strokeWidth={1} />
            <Path d={plot.major} stroke="#dde3ec" strokeWidth={1} />
            {plot.ax >= 0 && plot.ax <= H ? (
              <Line x1={0} y1={plot.ax} x2={W} y2={plot.ax} stroke="#334155" strokeWidth={1.5} />
            ) : null}
            {plot.ay >= 0 && plot.ay <= W ? (
              <Line x1={plot.ay} y1={0} x2={plot.ay} y2={H} stroke="#334155" strokeWidth={1.5} />
            ) : null}
            {plot.ticks.map((tk, i) => (
              <SvgText key={i} x={tk.x} y={tk.y} fontSize={11} fontWeight="600" fill="#475569" textAnchor={tk.anchor}>
                {tk.label}
              </SvgText>
            ))}
            {plot.curves.map((c, i) => (
              <G key={i}>
                {c.fill ? <Path d={c.fill} fill={c.color} fillOpacity={0.16} stroke="none" /> : null}
                <Path
                  d={c.d}
                  stroke={c.color}
                  strokeWidth={c.bold ? 3.2 : 2.6}
                  strokeDasharray={c.dash ? '8 6' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </G>
            ))}
            {plot.dots.map((d, i) => (
              <Circle key={i} cx={d.x} cy={d.y} r={5.5} fill={d.color} />
            ))}
            {plot.special.map((p, i) => (
              <Circle key={`s${i}`} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill="#fff" stroke="#64748b" strokeWidth={2} />
            ))}
          </Svg>
        ) : null}
        <View style={{ position: 'absolute', right: 8, top: 8, gap: 6 }}>
          {(
            [
              ['add', 'Yakınlaştır', () => zoom(1.4)],
              ['remove', 'Uzaklaştır', () => zoom(1 / 1.4)],
              ['home-outline', 'Ortala', () => setView({ cx: 0, cy: 0, scale: 32 })],
            ] as const
          ).map(([icon, label, fn]) => (
            <Pressable
              key={icon}
              accessibilityLabel={label}
              onPress={fn}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.95)',
                borderWidth: 1,
                borderColor: '#cbd5e1',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name={icon} size={18} color="#0f172a" />
            </Pressable>
          ))}
        </View>
      </View>
      {plot?.special.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {plot.special.slice(0, 8).map((p, i) => (
            <Text
              key={i}
              style={{
                fontSize: 12,
                color: t.c.text,
                backgroundColor: t.c.surface,
                borderWidth: 1,
                borderColor: p.color,
                borderRadius: 8,
                paddingHorizontal: 6,
                paddingVertical: 3,
              }}>
              {p.label} ({formatNumber(p.x, 4)}, {formatNumber(p.y, 4)})
            </Text>
          ))}
        </View>
      ) : (
        <Muted>
          Grafiği sürükle, iki parmakla yakınlaştır. Bir satıra dokun: kökler, tepe noktaları ve kesişimler görünsün.
        </Muted>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ gap: 6 }}>
        {KEYS.map((k) => (
          <Pressable
            key={k}
            onPress={() => insert(k)}
            style={{
              minWidth: 38,
              height: 36,
              paddingHorizontal: 8,
              borderRadius: 10,
              backgroundColor: t.c.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontWeight: '800', color: t.c.primary }}>{k}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Card style={{ gap: 0, padding: 0, overflow: 'hidden' }}>
        {rows.map((row, i) => {
          const res = resolved.lines[i];
          const k = res?.kind;
          return (
            <Pressable
              key={row.id}
              onPress={() => setSelected(selected === row.id ? null : row.id)}
              style={{
                padding: space.sm,
                gap: 4,
                borderBottomWidth: 1,
                borderColor: t.c.border,
                backgroundColor: selected === row.id ? t.c.primarySoft : 'transparent',
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  accessibilityLabel={row.hidden ? 'Göster' : 'Gizle'}
                  onPress={() => patch(row.id, { hidden: !row.hidden })}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: 2,
                    borderColor: row.color,
                    backgroundColor: row.hidden ? 'transparent' : row.color,
                  }}
                />
                <TextInput
                  value={row.text}
                  onChangeText={(text) => patch(row.id, { text })}
                  onFocus={() => setFocus({ id: row.id, sel: row.text.length })}
                  onSelectionChange={(e) => setFocus({ id: row.id, sel: e.nativeEvent.selection.start })}
                  placeholder="ifade yaz: y = x^2"
                  placeholderTextColor={t.c.textFaint}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={{ flex: 1, minWidth: 0, fontSize: 16, color: t.c.text, paddingVertical: 6, fontWeight: '600' }}
                />
                <Pressable
                  accessibilityLabel="Satırı sil"
                  hitSlop={6}
                  onPress={() => setRows((rs) => rs.filter((r) => r.id !== row.id))}>
                  <Ionicons name="close" size={18} color={t.c.textFaint} />
                </Pressable>
              </View>
              {res?.error ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={{ color: t.c.danger, fontSize: 12 }}>{res.error}</Text>
                  {res.missing?.length ? (
                    <Pressable
                      onPress={() =>
                        setRows((rs) => {
                          const at = rs.findIndex((r) => r.id === row.id);
                          const fresh = res.missing!.map((m, j) => makeRow(`${m} = 1`, rs.length + j));
                          return [...rs.slice(0, at), ...fresh, ...rs.slice(at)];
                        })
                      }>
                      <Text style={{ color: t.c.primary, fontWeight: '800', fontSize: 12 }}>
                        + kaydırıcı: {res.missing.join(', ')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : k?.kind === 'slider' ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 11, color: t.c.textMuted }}>{row.min}</Text>
                  {[-10, -1, 1, 10].map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setSlider(row, k.name, (res.value ?? 0) + m * stepOf(row))}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: t.c.primarySoft,
                      }}>
                      <Text style={{ color: t.c.primary, fontWeight: '800', fontSize: 12 }}>
                        {m > 0 ? '+' : '−'}
                        {Math.abs(m) === 10 ? '10' : ''}
                      </Text>
                    </Pressable>
                  ))}
                  <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: t.c.border }}>
                    <View
                      style={{
                        width: `${Math.max(0, Math.min(100, (((res.value ?? 0) - row.min) / (row.max - row.min)) * 100))}%`,
                        height: '100%',
                        borderRadius: 3,
                        backgroundColor: row.color,
                      }}
                    />
                  </View>
                  <Text style={{ fontSize: 11, color: t.c.textMuted }}>{row.max}</Text>
                </View>
              ) : res?.value !== undefined && Number.isFinite(res.value) ? (
                <Text style={{ color: t.c.textMuted, fontWeight: '800', textAlign: 'right' }}>
                  = {formatNumber(res.value)}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </Card>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="Satır ekle"
            icon="add"
            disabled={rows.length >= 40}
            onPress={() => setRows((rs) => [...rs, makeRow('', rs.length)])}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button variant="ghost" label="Örnekler" icon="bulb-outline" onPress={() => setExamples(true)} />
        </View>
      </View>
      <Chips>
        <Chip label="Radyan" on={!degrees} onPress={() => setDegrees(false)} />
        <Chip label="Derece" on={degrees} onPress={() => setDegrees(true)} />
        <Chip label="Temizle" on={false} onPress={() => setRows([makeRow('', 0)])} />
      </Chips>
      <Modal visible={examples} transparent animationType="slide" onRequestClose={() => setExamples(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => setExamples(false)} />
        <View
          style={{
            backgroundColor: t.c.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            padding: space.lg,
            maxHeight: '70%',
          }}>
          <Text style={[s.cardTitle, { marginBottom: space.sm }]}>Örnekler</Text>
          <ScrollView>
            {EXAMPLES.map((ex) => (
              <Pressable
                key={ex.title}
                onPress={() => {
                  setRows(ex.lines.map(makeRow));
                  setView({ cx: 0, cy: 0, scale: 32 });
                  setSelected(null);
                  setExamples(false);
                }}
                style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: t.c.border }}>
                <Text style={{ fontWeight: '800', color: t.c.text }}>{ex.title}</Text>
                <Text style={{ color: t.c.textMuted, fontSize: 12 }}>{ex.lines.join('   ·   ')}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </ToolScreen>
  );
}
