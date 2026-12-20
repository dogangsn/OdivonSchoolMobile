import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Chip, ToolScreen, printSheet } from '@/features/tools/kit';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';

type Bg = 'bos' | 'kareli' | 'cizgili' | 'nokta';
interface Stroke {
  color: string;
  size: number;
  pts: number[];
}

const COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#9333ea'];
const SIZES = [3, 6, 12, 24];
const BGS: { id: Bg; label: string }[] = [
  { id: 'bos', label: 'Boş' },
  { id: 'kareli', label: 'Kareli' },
  { id: 'cizgili', label: 'Çizgili' },
  { id: 'nokta', label: 'Noktalı' },
];
const STEP = 32;

function toPath(p: number[]) {
  if (p.length === 2) return '';
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) {
    d += ` Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  }
  return d + ` L${p[p.length - 2]} ${p[p.length - 1]}`;
}

/** Silgi: dokunulan noktaya yakın geçen çizgiyi bütünüyle siler. */
function hits(s: Stroke, x: number, y: number, r: number) {
  for (let i = 0; i < s.pts.length; i += 2) {
    if (Math.hypot(s.pts[i] - x, s.pts[i + 1] - y) < r + s.size / 2) return true;
  }
  return false;
}

/** Beyaz tahta (web /araclar/beyaz-tahta): kalem, silgi, geri al, zemin, çok sayfa, yazdır. */
export default function Whiteboard() {
  const t = useTheme();
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(6);
  const [erase, setErase] = useState(false);
  const [bg, setBg] = useState<Bg>('kareli');
  const [pages, setPages] = useState<Stroke[][]>([[]]);
  const [page, setPage] = useState(0);
  const [live, setLive] = useState<Stroke | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const redo = useRef<Stroke[]>([]);
  const cfg = useRef({ color, size, erase, page });
  cfg.current = { color, size, erase, page };
  const cur = useRef<Stroke | null>(null);

  const eraseAt = (x: number, y: number) =>
    setPages((ps) => ps.map((p, i) => (i === cfg.current.page ? p.filter((s) => !hits(s, x, y, 14)) : p)));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          if (cfg.current.erase) return eraseAt(x, y);
          cur.current = { color: cfg.current.color, size: cfg.current.size, pts: [x, y] };
          redo.current = [];
          setLive({ ...cur.current });
        },
        onPanResponderMove: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          if (cfg.current.erase) return eraseAt(x, y);
          if (!cur.current) return;
          cur.current.pts.push(x, y);
          setLive({ ...cur.current, pts: [...cur.current.pts] });
        },
        onPanResponderRelease: () => {
          const s = cur.current;
          cur.current = null;
          setLive(null);
          if (s) setPages((ps) => ps.map((p, i) => (i === cfg.current.page ? [...p, s].slice(-500) : p)));
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const strokes = pages[page];
  const undo = () => {
    if (!strokes.length) return;
    redo.current.push(strokes[strokes.length - 1]);
    setPages((ps) => ps.map((p, i) => (i === page ? p.slice(0, -1) : p)));
  };
  const redoOne = () => {
    const s = redo.current.pop();
    if (s) setPages((ps) => ps.map((p, i) => (i === page ? [...p, s] : p)));
  };
  const go = (i: number) => {
    if (i < 0 || i >= pages.length) return;
    setPage(i);
    redo.current = [];
  };

  const grid = (forPrint = false) => {
    const out: string[] = [];
    const els: React.ReactNode[] = [];
    const stroke = '#dbe3ee';
    if (bg === 'kareli' || bg === 'cizgili') {
      for (let y = STEP; y < box.h; y += STEP) {
        out.push(`<line x1="0" y1="${y}" x2="${box.w}" y2="${y}" stroke="${stroke}"/>`);
        els.push(<Line key={`h${y}`} x1={0} y1={y} x2={box.w} y2={y} stroke={stroke} strokeWidth={1} />);
      }
      if (bg === 'kareli')
        for (let x = STEP; x < box.w; x += STEP) {
          out.push(`<line x1="${x}" y1="0" x2="${x}" y2="${box.h}" stroke="${stroke}"/>`);
          els.push(<Line key={`v${x}`} x1={x} y1={0} x2={x} y2={box.h} stroke={stroke} strokeWidth={1} />);
        }
    } else if (bg === 'nokta') {
      for (let y = STEP; y < box.h; y += STEP)
        for (let x = STEP; x < box.w; x += STEP) {
          out.push(`<circle cx="${x}" cy="${y}" r="1.5" fill="#c3cfdd"/>`);
          els.push(<Circle key={`${x}-${y}`} cx={x} cy={y} r={1.5} fill="#c3cfdd" />);
        }
    }
    return forPrint ? out.join('') : els;
  };

  const renderStroke = (s: Stroke, k: number | string) =>
    s.pts.length === 2 ? (
      <Circle key={k} cx={s.pts[0]} cy={s.pts[1]} r={s.size / 2} fill={s.color} />
    ) : (
      <Path
        key={k}
        d={toPath(s.pts)}
        stroke={s.color}
        strokeWidth={s.size}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );

  function print() {
    const paths = strokes
      .map((s) =>
        s.pts.length === 2
          ? `<circle cx="${s.pts[0]}" cy="${s.pts[1]}" r="${s.size / 2}" fill="${s.color}"/>`
          : `<path d="${toPath(s.pts)}" stroke="${s.color}" stroke-width="${s.size}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      )
      .join('');
    void printSheet(
      `Beyaz tahta ${page + 1}`,
      `<svg viewBox="0 0 ${box.w} ${box.h}" style="width:100%;border:1px solid #cbd5e1">${grid(true)}${paths}</svg>`
    );
  }

  const IconBtn = ({
    icon,
    label,
    onPress,
    on,
    disabled,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
    on?: boolean;
    disabled?: boolean;
  }) => (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? t.c.primary : t.c.surface,
        borderWidth: 1,
        borderColor: t.c.border,
        opacity: disabled ? 0.4 : 1,
      }}>
      <Ionicons name={icon} size={18} color={on ? '#fff' : t.c.text} />
    </Pressable>
  );

  return (
    <ToolScreen id="beyaz-tahta" scroll={false}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
        {COLORS.map((c) => (
          <Pressable
            key={c}
            accessibilityLabel={`Renk ${c}`}
            onPress={() => (setColor(c), setErase(false))}
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: c,
              borderWidth: 3,
              borderColor: !erase && color === c ? t.c.primary : 'transparent',
            }}
          />
        ))}
        <View style={{ width: 8 }} />
        {SIZES.map((v) => (
          <Pressable
            key={v}
            accessibilityLabel={`Kalınlık ${v}`}
            onPress={() => setSize(v)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: size === v ? t.c.primarySoft : 'transparent',
            }}>
            <View
              style={{
                width: Math.min(22, v + 2),
                height: Math.min(22, v + 2),
                borderRadius: 12,
                backgroundColor: t.c.text,
              }}
            />
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <IconBtn icon="arrow-undo" label="Geri al" onPress={undo} disabled={!strokes.length} />
        <IconBtn icon="arrow-redo" label="Yinele" onPress={redoOne} />
        <IconBtn
          icon="trash-outline"
          label="Sayfayı temizle"
          onPress={() => setPages((ps) => ps.map((p, i) => (i === page ? [] : p)))}
          disabled={!strokes.length}
        />
        <IconBtn icon="print-outline" label="Yazdır / PDF" onPress={print} />
        <View style={{ flex: 1 }} />
        <IconBtn icon="chevron-back" label="Önceki sayfa" onPress={() => go(page - 1)} disabled={page === 0} />
        <Text style={{ fontWeight: '800', color: t.c.text }}>
          {page + 1}/{pages.length}
        </Text>
        <IconBtn
          icon="chevron-forward"
          label="Sonraki sayfa"
          onPress={() => go(page + 1)}
          disabled={page >= pages.length - 1}
        />
        <IconBtn
          icon="add"
          label="Yeni sayfa"
          onPress={() => {
            setPages((ps) => [...ps, []].slice(0, 20));
            setPage(Math.min(19, pages.length));
            redo.current = [];
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Chip label="🧽 Silgi" on={erase} onPress={() => setErase(!erase)} />
        {BGS.map((b) => (
          <Chip key={b.id} label={b.label} on={bg === b.id} onPress={() => setBg(b.id)} />
        ))}
      </View>
      <View
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={{
          flex: 1,
          minHeight: 300,
          borderRadius: radius.md,
          backgroundColor: '#fff',
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: t.c.border,
        }}>
        <View style={{ flex: 1 }} {...pan.panHandlers}>
          <Svg width={box.w} height={box.h} pointerEvents="none">
            {grid()}
            {strokes.map((s, i) => renderStroke(s, i))}
            {live ? renderStroke(live, 'live') : null}
          </Svg>
        </View>
      </View>
      {erase ? (
        <Text style={{ color: t.c.textMuted, fontSize: 12, marginTop: -space.sm }}>
          Silgi açık: dokunduğun çizgi silinir.
        </Text>
      ) : null}
    </ToolScreen>
  );
}
