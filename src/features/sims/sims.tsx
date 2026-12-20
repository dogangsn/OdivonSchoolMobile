import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Chip, Chips, Stepper } from '@/features/tools/kit';
import {
  LIQUIDS,
  Pt,
  angleKind,
  circuitState,
  density,
  displayAngles,
  floatState,
  moonIllumination,
  moonLitPath,
  moonPhaseName,
  rectArea,
  rectPerimeter,
  triangleAngles,
  triangleByAngles,
  triangleBySides,
} from '@/shared/core/simulations';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button } from '@/ui';

import { Hint, Readout, SimStage, Slider, TaskList, useStickyTasks } from './kit';

const cos = (d: number) => Math.cos((d * Math.PI) / 180);
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Sahne + panel düzeni (web .sim: telefonda alt alta). */
function Layout({ stage, children }: { stage: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      {stage}
      {children}
    </View>
  );
}

// ------------------------------------------------------------------ Açılar
export function AngleSim() {
  const t = useTheme();
  const [deg, setDeg] = useState(40);
  const cx = 160,
    cy = 140;
  const kind = angleKind(deg);
  const end = { x: cx + 110 * cos(deg), y: cy - 110 * sin(deg) };
  const tasks = useStickyTasks([
    { text: '60° bir açı yap', ok: deg === 60 },
    { text: 'Dik açı yap', ok: kind === 'dik' },
    { text: 'Geniş açı yap', ok: kind === 'geniş' },
    { text: 'Doğru açı yap', ok: kind === 'doğru' },
  ]);
  const arc = () => {
    if (deg <= 0) return '';
    const r = 40;
    if (deg >= 360) return `M ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} Z`;
    return `M ${cx} ${cy} L ${cx + r} ${cy} A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${cx + r * cos(deg)} ${cy - r * sin(deg)} Z`;
  };
  const touch = (p: { x: number; y: number }) => {
    let a = (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI;
    if (a < 0) a += 360;
    let d = Math.round(a);
    for (const s of [0, 90, 180, 270, 360]) if (Math.abs(d - s) <= 2) d = s;
    setDeg(d === 360 && a < 180 ? 0 : d);
  };
  const ink = t.c.text;
  return (
    <Layout
      stage={
        <SimStage vw={320} vh={240} onTouch={touch}>
          <Circle cx={cx} cy={cy} r={90} fill="none" stroke={t.c.border} strokeDasharray="3 4" />
          {range(12).map((i) => (
            <Line
              key={i}
              x1={cx + 86 * cos(i * 30)}
              y1={cy - 86 * sin(i * 30)}
              x2={cx + 94 * cos(i * 30)}
              y2={cy - 94 * sin(i * 30)}
              stroke="#94a3b8"
            />
          ))}
          {deg > 0 ? <Path d={arc()} fill="rgba(99,102,241,0.18)" stroke="#6366f1" strokeWidth={2} /> : null}
          <Line x1={cx} y1={cy} x2={cx + 110} y2={cy} stroke={ink} strokeWidth={3} strokeLinecap="round" />
          <Line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke={ink} strokeWidth={3} strokeLinecap="round" />
          {deg === 90 ? (
            <Rect x={cx} y={cy - 16} width={16} height={16} fill="none" stroke="#ef4444" strokeWidth={2} />
          ) : null}
          <Circle cx={cx} cy={cy} r={4} fill={ink} />
          <Circle cx={end.x} cy={end.y} r={13} fill="#6366f1" />
          <SvgText
            x={cx + 30 * cos(deg / 2)}
            y={cy - 30 * sin(deg / 2) + 5}
            fontSize={14}
            fontWeight="700"
            fill="#6366f1"
            textAnchor="middle">
            {`${deg}°`}
          </SvgText>
        </SimStage>
      }>
      <Readout sub={`${kind} açı`}>{deg}°</Readout>
      <Slider label="Açıyı değiştir" value={deg} min={0} max={360} onChange={setDeg} />
      <Hint>
        Sahnede parmağını gezdir ya da kaydırıcıyı kullan. Dar açı 0°-90°, dik açı 90°, geniş açı 90°-180°, doğru açı
        180°.
      </Hint>
      <TaskList tasks={tasks} />
    </Layout>
  );
}

// ------------------------------------------------------------------ Üçgen
const TRI_COLORS = ['#ef4444', '#22c55e', '#3b82f6'];
const TRI_START: Pt[] = [
  { x: 70, y: 210 },
  { x: 290, y: 210 },
  { x: 150, y: 60 },
];

export function TriangleSim() {
  const [pts, setPts] = useState<Pt[]>(TRI_START);
  const drag = useRef(-1);
  const shown = displayAngles(triangleAngles(pts[0], pts[1], pts[2]));
  const byAngles = triangleByAngles(shown);
  const bySides = triangleBySides(pts[0], pts[1], pts[2]);
  const tasks = useStickyTasks([
    { text: 'Dik açılı bir üçgen yap', ok: byAngles === 'dik açılı' },
    { text: 'Geniş açılı bir üçgen yap', ok: byAngles === 'geniş açılı' },
    { text: 'İkizkenar bir üçgen yap', ok: bySides !== 'çeşitkenar' },
    { text: 'Bir açıyı 120°den büyük yap: diğer ikisi ne oldu?', ok: shown.some((x) => x > 120) },
  ]);
  const cx = (pts[0].x + pts[1].x + pts[2].x) / 3;
  const cy = (pts[0].y + pts[1].y + pts[2].y) / 3;
  const label = (p: Pt) => {
    const dx = p.x - cx,
      dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * 26, y: p.y + (dy / len) * 26 + 5 };
  };
  const touch = (p: { x: number; y: number }, first: boolean) => {
    if (first) {
      let best = -1,
        bd = 60;
      pts.forEach((q, i) => {
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < bd) [best, bd] = [i, d];
      });
      drag.current = best;
    }
    const i = drag.current;
    if (i < 0) return;
    const x = Math.max(14, Math.min(346, Math.round(p.x)));
    const y = Math.max(14, Math.min(246, Math.round(p.y)));
    setPts((list) => list.map((q, k) => (k === i ? { x, y } : q)));
  };
  return (
    <Layout
      stage={
        <SimStage vw={360} vh={260} onTouch={touch} onRelease={() => (drag.current = -1)}>
          <Polygon
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="rgba(99,102,241,0.12)"
            stroke="#4f46e5"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {pts.map((p, i) => {
            const l = label(p);
            return (
              <G key={i}>
                <SvgText x={l.x} y={l.y} fontSize={14} fontWeight="800" fill={TRI_COLORS[i]} textAnchor="middle">
                  {`${'ABC'[i]} ${shown[i]}°`}
                </SvgText>
                <Circle cx={p.x} cy={p.y} r={12} fill={TRI_COLORS[i]} />
              </G>
            );
          })}
        </SimStage>
      }>
      <Readout>
        <Text style={{ color: TRI_COLORS[0] }}>{shown[0]}°</Text> +{' '}
        <Text style={{ color: TRI_COLORS[1] }}>{shown[1]}°</Text> +{' '}
        <Text style={{ color: TRI_COLORS[2] }}>{shown[2]}°</Text> = 180°
      </Readout>
      <Hint>
        <Text style={{ fontWeight: '800' }}>{byAngles}</Text>, <Text style={{ fontWeight: '800' }}>{bySides}</Text>{' '}
        üçgen. Köşeleri sürükle. Üçgen ne kadar değişirse değişsin iç açıların toplamı 180° kalır.
      </Hint>
      <TaskList tasks={tasks} />
      <Button label="Başa dön" icon="refresh" variant="ghost" onPress={() => setPts(TRI_START)} />
    </Layout>
  );
}

// ------------------------------------------------------------------ Alan ve çevre
export function AreaSim() {
  const t = useTheme();
  const [w, setW] = useState(4);
  const [h, setH] = useState(3);
  const u = 18,
    ox = 20,
    oy = 10;
  const area = rectArea(w, h);
  const perim = rectPerimeter(w, h);
  const tasks = useStickyTasks([
    { text: 'Alanı 24 birimkare olan bir dikdörtgen yap', ok: area === 24 },
    { text: 'Alanı 24 ama çevresi 20 olan dikdörtgeni bul', ok: area === 24 && perim === 20 },
    { text: 'Çevresi 20 olan en büyük alanlı dikdörtgeni bul', ok: perim === 20 && area === 25 },
    { text: 'Çevresi 20, alanı 9 olsun', ok: perim === 20 && area === 9 },
  ]);
  // Sahneye dokununca köşe oraya gelir.
  const touch = (p: { x: number; y: number }) => {
    setW(Math.max(1, Math.min(12, Math.round((p.x - ox) / u))));
    setH(Math.max(1, Math.min(12, Math.round((oy + 12 * u - p.y) / u))));
  };
  return (
    <Layout
      stage={
        <SimStage vw={340} vh={260} onTouch={touch}>
          {range(13).map((i) => (
            <G key={i}>
              <Line x1={ox + i * u} y1={oy} x2={ox + i * u} y2={oy + 12 * u} stroke={t.c.border} />
              <Line x1={ox} y1={oy + i * u} x2={ox + 12 * u} y2={oy + i * u} stroke={t.c.border} />
            </G>
          ))}
          <Rect
            x={ox}
            y={oy + (12 - h) * u}
            width={w * u}
            height={h * u}
            fill="rgba(34,197,94,0.35)"
            stroke="#15803d"
            strokeWidth={3}
          />
          <Circle cx={ox + w * u} cy={oy + (12 - h) * u} r={8} fill="#15803d" />
          <SvgText
            x={ox + (w * u) / 2}
            y={oy + 12 * u + 16}
            fontSize={13}
            textAnchor="middle"
            fontWeight="700"
            fill={t.c.text}>
            {`${w} birim`}
          </SvgText>
          <SvgText x={ox + w * u + 8} y={oy + (12 - h / 2) * u + 4} fontSize={13} fontWeight="700" fill={t.c.text}>
            {`${h} birim`}
          </SvgText>
        </SimStage>
      }>
      <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
        <Readout sub="birimkare">Alan {area}</Readout>
        <Readout sub="birim">Çevre {perim}</Readout>
      </View>
      <Slider label={`Genişlik: ${w}`} value={w} min={1} max={12} onChange={setW} />
      <Slider label={`Yükseklik: ${h}`} value={h} min={1} max={12} onChange={setH} />
      <Hint>
        Alan = genişlik × yükseklik (içindeki kare sayısı). Çevre = 2 × (genişlik + yükseklik). Aynı alanlı
        dikdörtgenlerin çevresi farklı olabilir. Izgaraya dokunarak da köşeyi taşıyabilirsin.
      </Hint>
      <TaskList tasks={tasks} />
    </Layout>
  );
}

// ------------------------------------------------------------------ Ay'ın evreleri
export function MoonSim() {
  const [theta, setTheta] = useState(45);
  const [playing, setPlaying] = useState(false);
  const ex = 170,
    ey = 130,
    R = 90;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTheta((x) => (x + 2) % 360), 60);
    return () => clearInterval(id);
  }, [playing]);
  const mx = ex - R * cos(theta);
  const my = ey + R * sin(theta);
  const phase = moonPhaseName(theta);
  const tasks = useStickyTasks([
    { text: 'Dolunay yap', ok: phase === 'Dolunay' },
    { text: 'İlk Dördün yap', ok: phase === 'İlk Dördün' },
    { text: 'Yeni Ay yap: neden hiç görünmüyor?', ok: phase === 'Yeni Ay' },
    { text: 'Son Dördün yap', ok: phase === 'Son Dördün' },
  ]);
  const touch = (p: { x: number; y: number }) => {
    setPlaying(false);
    let a = (Math.atan2(p.y - ey, ex - p.x) * 180) / Math.PI;
    if (a < 0) a += 360;
    setTheta(Math.round(a) % 360);
  };
  return (
    <Layout
      stage={
        <View style={{ gap: space.sm }}>
          <SimStage vw={300} vh={260} onTouch={touch} bg="#0f172a">
            <Defs>
              <LinearGradient id="sunlight" x1="0" x2="1" y1="0" y2="0">
                <Stop offset="0" stopColor="#fde68a" />
                <Stop offset="1" stopColor="#fde68a" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={60} height={260} fill="url(#sunlight)" opacity={0.6} />
            {[40, 90, 140, 190, 230].map((y) => (
              <Line key={y} x1={8} y1={y} x2={44} y2={y} stroke="#fde68a" strokeWidth={2} />
            ))}
            <SvgText x={10} y={20} fill="#fde68a" fontSize={11} fontWeight="700">
              ☀ Güneş ışığı
            </SvgText>
            <Circle cx={ex} cy={ey} r={R} fill="none" stroke="#334155" strokeDasharray="4 5" />
            <Circle cx={ex} cy={ey} r={22} fill="#2563eb" />
            <Path d={`M ${ex} ${ey - 22} A 22 22 0 0 1 ${ex} ${ey + 22} Z`} fill="#0f172a" opacity={0.55} />
            <SvgText x={ex} y={ey + 40} fill="#94a3b8" fontSize={11} textAnchor="middle">
              Dünya
            </SvgText>
            <Circle cx={mx} cy={my} r={13} fill="#475569" />
            <Path d={`M ${mx} ${my - 13} A 13 13 0 0 0 ${mx} ${my + 13} Z`} fill="#f8fafc" />
          </SimStage>
          <View style={{ alignSelf: 'center', width: 160 }}>
            <SimStage vw={160} vh={160} bg="#0f172a">
              <Circle cx={80} cy={80} r={56} fill="#1e293b" />
              <Path d={moonLitPath(theta, 80, 80, 56)} fill="#f8fafc" />
              <SvgText x={80} y={152} fill="#94a3b8" fontSize={10} textAnchor="middle">
                Dünya&apos;dan görünüş
              </SvgText>
            </SimStage>
          </View>
        </View>
      }>
      <Readout>{phase}</Readout>
      <Hint>
        Görünen aydınlık kısım: <Text style={{ fontWeight: '800' }}>%{Math.round(moonIllumination(theta) * 100)}</Text>{' '}
        · Yeni Ay&apos;dan bu yana yaklaşık{' '}
        <Text style={{ fontWeight: '800' }}>{Math.round((theta / 360) * 29.5)}</Text> gün
      </Hint>
      <Slider
        label="Ay'ın yeri"
        value={theta}
        min={0}
        max={359}
        onChange={(v) => {
          setPlaying(false);
          setTheta(v);
        }}
      />
      <Button
        label={playing ? 'Durdur' : 'Bir ay boyunca izle'}
        icon={playing ? 'pause' : 'play'}
        onPress={() => setPlaying(!playing)}
      />
      <Hint>
        Ay&apos;ın her zaman yarısı Güneş&apos;ten aydınlanır. Evreler, bu aydınlık yarının Dünya&apos;dan ne kadarını
        gördüğümüze göre değişir. Bir tur yaklaşık 29,5 gün sürer.
      </Hint>
      <TaskList tasks={tasks} />
    </Layout>
  );
}

// ------------------------------------------------------------------ Elektrik devresi
export function CircuitSim() {
  const t = useTheme();
  const [batteries, setBatteries] = useState(1);
  const [bulbs, setBulbs] = useState(1);
  const [parallel, setParallel] = useState(false);
  const [closed, setClosed] = useState(true);
  const st = circuitState({ batteries, bulbs, parallel, closed });
  const glow = Math.min(0.9, st.brightness * 0.22);
  const b = st.brightness;
  const label = !b
    ? 'Ampuller sönük: devre açık'
    : b >= 9
      ? 'Çok parlak! Gerçekte ampul yanabilir'
      : b > 1
        ? `Daha parlak (×${b})`
        : b < 1
          ? `Daha sönük (×${b})`
          : 'Normal parlaklık';
  const tasks = useStickyTasks([
    { text: 'Ampulü söndür ama hiçbir şeyi çıkarma', ok: !closed },
    { text: 'İki ampulü seri bağla: ne oldu?', ok: closed && !parallel && bulbs === 2 },
    { text: 'Üç ampulü de normal parlaklıkta yak', ok: bulbs === 3 && b === 1 },
    { text: 'Tek ampulü daha parlak yak', ok: bulbs === 1 && b > 1 },
  ]);
  const wire = '#334155';
  const bulb = (x: number, y: number, key: number) => (
    <G key={key}>
      <Circle cx={x} cy={y} r={26} fill={`rgba(250,204,21,${glow.toFixed(2)})`} />
      <Circle cx={x} cy={y} r={13} fill={b ? '#fde047' : '#e2e8f0'} stroke="#0f172a" strokeWidth={2} />
      <Path
        d={`M ${x - 6} ${y + 4} L ${x - 2} ${y - 4} L ${x + 2} ${y + 4} L ${x + 6} ${y - 4}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth={1.5}
      />
    </G>
  );
  // Anahtara (sağ alt) dokunmak onu açıp kapatır.
  const touch = (p: { x: number; y: number }, first: boolean) => {
    if (first && p.x > 130 && p.x < 230 && p.y > 150) setClosed((c) => !c);
  };
  return (
    <Layout
      stage={
        <SimStage vw={340} vh={240} onTouch={touch} bg="#f8fafc">
          <Path d="M 40 200 L 40 40 L 300 40 L 300 200 L 210 200" fill="none" stroke={wire} strokeWidth={3} />
          <Path d="M 150 200 L 40 200" fill="none" stroke={wire} strokeWidth={3} />
          <Circle cx={150} cy={200} r={4} fill={wire} />
          <Circle cx={210} cy={200} r={4} fill={wire} />
          <Line
            x1={150}
            y1={200}
            x2={closed ? 210 : 200}
            y2={closed ? 200 : 172}
            stroke={wire}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <SvgText x={180} y={228} fontSize={11} textAnchor="middle" fill="#64748b">
            {`Anahtar (${closed ? 'kapalı' : 'açık'})`}
          </SvgText>
          {range(batteries).map((i) => (
            <G key={i} transform={`translate(40, ${70 + i * 30})`}>
              <Rect x={-11} y={-12} width={22} height={24} fill="#f8fafc" />
              <Line x1={-12} y1={-6} x2={12} y2={-6} stroke="#0f172a" strokeWidth={3} />
              <Line x1={-7} y1={6} x2={7} y2={6} stroke="#0f172a" strokeWidth={5} />
              <SvgText x={18} y={4} fontSize={10} fill="#64748b">
                1,5 V
              </SvgText>
            </G>
          ))}
          {parallel
            ? range(bulbs).map((i) => (
                <G key={i}>
                  <Line x1={100 + i * 55} y1={40} x2={100 + i * 55} y2={200} stroke={wire} strokeWidth={2} />
                  {bulb(100 + i * 55, 120, i)}
                </G>
              ))
            : range(bulbs).map((i) => bulb(100 + i * 55, 40, i))}
        </SimStage>
      }>
      <Readout>{label}</Readout>
      <Hint>
        Gerilim <Text style={{ fontWeight: '800' }}>{st.voltage} V</Text> · Devreden geçen akım{' '}
        <Text style={{ fontWeight: '800', color: t.c.text }}>{st.current} A</Text>
      </Hint>
      <Stepper label="Pil" value={batteries} min={1} max={4} onChange={setBatteries} />
      <Stepper label="Ampul" value={bulbs} min={1} max={4} onChange={setBulbs} />
      <Chips>
        <Chip label="Seri bağla" on={!parallel} onPress={() => setParallel(false)} />
        <Chip label="Paralel bağla" on={parallel} onPress={() => setParallel(true)} />
        <Chip label={closed ? 'Anahtarı aç' : 'Anahtarı kapat'} on={false} onPress={() => setClosed(!closed)} />
      </Chips>
      <Hint>
        Seri bağlı ampuller arttıkça her biri sönükleşir. Paralel bağlıysa her ampul pilin gerilimini alır, parlaklık
        değişmez ama pil daha çabuk biter. Pil sayısı artınca ampuller parlaklaşır.
      </Hint>
      <TaskList tasks={tasks} />
    </Layout>
  );
}

// ------------------------------------------------------------------ Yoğunluk
export function DensitySim() {
  const [mass, setMass] = useState(150);
  const [volume, setVolume] = useState(200);
  const [liquidId, setLiquidId] = useState('su');
  const liquid = LIQUIDS.find((l) => l.id === liquidId) ?? LIQUIDS[1];
  const d = density(mass, volume);
  const fs = floatState(d, liquid.density);
  const surface = 100;
  const side = Math.round(30 + (volume / 500) * 50);
  const blockY =
    fs.state === 'batar'
      ? 238 - side
      : fs.state === 'askıda'
        ? (surface + 238) / 2 - side / 2
        : surface - side * (1 - fs.submerged);
  const tasks = useStickyTasks([
    { text: 'Suda batan bir cisim yap', ok: liquidId === 'su' && fs.state === 'batar' },
    { text: 'Suda batan cismi balda yüzdür', ok: liquidId === 'bal' && fs.state === 'yüzer' && d > 1 },
    { text: 'Suda askıda kalan bir cisim yap', ok: liquidId === 'su' && fs.state === 'askıda' },
    { text: 'Yarısı suyun içinde yüzen bir cisim yap', ok: liquidId === 'su' && d === 0.5 },
  ]);
  return (
    <Layout
      stage={
        <SimStage vw={300} vh={260} bg="#f8fafc">
          <Rect x={60} y={60} width={180} height={180} rx={8} fill="none" stroke="#94a3b8" strokeWidth={3} />
          <Rect x={62} y={surface} width={176} height={238 - surface} fill={liquid.color} opacity={0.55} />
          <Rect
            x={150 - side / 2}
            y={blockY}
            width={side}
            height={side}
            rx={4}
            fill="#78350f"
            stroke="#451a03"
            strokeWidth={2}
          />
          <SvgText x={150} y={blockY + side / 2 + 4} fontSize={10} fill="#fff" textAnchor="middle" fontWeight="700">
            {String(d)}
          </SvgText>
          <SvgText x={244} y={surface + 14} fontSize={11} fill="#0f172a">
            {liquid.label}
          </SvgText>
          <SvgText x={244} y={surface + 28} fontSize={11} fill="#0f172a">
            {String(liquid.density)}
          </SvgText>
        </SimStage>
      }>
      <Readout sub={fs.state === 'yüzer' ? `%${(fs.submerged * 100).toFixed(0)}'i sıvının içinde` : undefined}>
        {fs.state === 'yüzer' ? 'Yüzer' : fs.state === 'batar' ? 'Batar' : 'Askıda kalır'}
      </Readout>
      <Hint>
        Yoğunluk = kütle ÷ hacim = {mass} ÷ {volume} = <Text style={{ fontWeight: '800' }}>{d} g/cm³</Text>
      </Hint>
      <Slider label={`Kütle: ${mass} g`} value={mass} min={10} max={600} step={5} onChange={setMass} />
      <Slider label={`Hacim: ${volume} cm³`} value={volume} min={50} max={500} step={5} onChange={setVolume} />
      <Chips>
        {LIQUIDS.map((l) => (
          <Chip key={l.id} label={`${l.label} ${l.density}`} on={l.id === liquidId} onPress={() => setLiquidId(l.id)} />
        ))}
      </Chips>
      <Hint>Cismin yoğunluğu sıvınınkinden küçükse yüzer, büyükse batar, eşitse askıda kalır.</Hint>
      <TaskList tasks={tasks} />
    </Layout>
  );
}

export const SIM_SCREENS: Record<string, () => React.JSX.Element> = {
  acilar: AngleSim,
  ucgen: TriangleSim,
  'alan-cevre': AreaSim,
  'ayin-evreleri': MoonSim,
  'elektrik-devresi': CircuitSim,
  yogunluk: DensitySim,
};
