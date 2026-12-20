import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';

import { hourHandAngle, minuteHandAngle, type ClockTime } from '@/shared/games/clock-game';
import { useTheme } from '@/theme/provider';

/** Analog saat (akrep kısa, yelkovan uzun); 60 dakika çizgisi ve 1-12 rakamları. */
export function ClockFace({
  time,
  size = 240,
  active,
}: {
  time: ClockTime;
  size?: number;
  active?: 'hour' | 'minute' | null;
}) {
  const t = useTheme();
  const R = 100;
  const at = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.sin(rad) * r, y: -Math.cos(rad) * r };
  };
  const m = at(minuteHandAngle(time), 78);
  const h = at(hourHandAngle(time), 52);
  return (
    <Svg width={size} height={size} viewBox="-110 -110 220 220">
      <Circle r={R} fill={t.c.surface} stroke={t.c.primary} strokeWidth={6} />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const a = at(i * 6, R - 4);
        const b = at(i * 6, R - (big ? 14 : 9));
        return (
          <Line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={big ? t.c.text : t.c.textFaint}
            strokeWidth={big ? 3 : 1.5}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const p = at((i + 1) * 30, R - 28);
        return (
          <SvgText key={i} x={p.x} y={p.y + 6} fontSize={17} fontWeight="bold" fill={t.c.text} textAnchor="middle">
            {i + 1}
          </SvgText>
        );
      })}
      <G>
        <Line
          x1={0}
          y1={0}
          x2={h.x}
          y2={h.y}
          stroke={active === 'hour' ? t.c.accent : t.c.text}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <Line
          x1={0}
          y1={0}
          x2={m.x}
          y2={m.y}
          stroke={active === 'minute' ? t.c.accent : t.c.primary}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <Circle r={7} fill={t.c.primary} />
      </G>
    </Svg>
  );
}
