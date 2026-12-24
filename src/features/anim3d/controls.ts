/**
 * Web anim-page.html'deki sahne kontrolleri, veri olarak. Her kontrol
 * sahnenin set(key, value) çağrısına gider (web ile aynı anahtarlar).
 */
import { ELEMENTS, MOLECULES_3D, SOLIDS, SURFACES_3D, WAVE_MODES } from '@/shared/core/animations3d';

type Val = number | string | boolean;
export type Control =
  | {
      kind: 'slider';
      key: string;
      state: string;
      min: number;
      max: number;
      step: number;
      label: (v: number) => string;
      also?: [string, Val][];
    }
  | { kind: 'toggle'; key: string; state: string; label: string }
  | { kind: 'choice'; key: string; state: string; options: { value: string | number; label: string }[] }
  | {
      kind: 'buttons';
      items: {
        label: (s: Record<string, Val>) => string;
        key: string;
        value: Val | ((s: Record<string, Val>) => Val);
        state?: [string, Val | ((s: Record<string, Val>) => Val)][];
      }[];
    };

export const INITIAL: Record<string, Val> = {
  speed: 30,
  labels: true,
  tilt: 23.5,
  orbitSpeed: 0.25,
  playing: true,
  membrane: true,
  solid: 'kup',
  wire: false,
  z: 6,
  dnaSpeed: 0.45,
  dnaUnzip: 0,
  waveMode: 'interference',
  waveFreq: 1.6,
  waveAmp: 1.1,
  surface: 'saddle',
  paramA: 1.2,
  autoRotate: true,
  magStrength: 1,
  compassDeg: 60,
  molecule: 'h2o',
  electronCloud: true,
  earthExplode: 0,
  earthAtmo: true,
  fractalMode: 'tree',
  fractalDepth: 4,
  fractalAngle: 28,
  bpm: 75,
  circuitMode: 'series',
  voltage: 12,
  resistance: 4,
  prismAngle: 22,
  prismIor: 1.52,
  moonAngle: 90,
  moonPlaying: true,
};

const fx = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

export const CONTROLS: Record<string, Control[]> = {
  'gunes-sistemi': [
    { kind: 'slider', key: 'speed', state: 'speed', min: 0, max: 400, step: 5, label: (v) => `Hız: saniyede ${v} gün` },
    { kind: 'toggle', key: 'labels', state: 'labels', label: 'İsimleri göster' },
  ],
  mevsimler: [
    {
      kind: 'slider',
      key: 'tilt',
      state: 'tilt',
      min: 0,
      max: 45,
      step: 0.5,
      label: (v) => `Eksen eğikliği: ${fx(v)}°`,
    },
    { kind: 'slider', key: 'speed', state: 'orbitSpeed', min: 0.05, max: 1.5, step: 0.05, label: () => 'Dolanma hızı' },
    {
      kind: 'buttons',
      items: [
        {
          label: (s) => (s.playing ? '⏸ Durdur' : '▶ Oynat'),
          key: 'play',
          value: (s) => !s.playing,
          state: [['playing', (s) => !s.playing]],
        },
        { label: () => '21 Haziran', key: 'jump', value: 0 },
        { label: () => '23 Eylül', key: 'jump', value: 1.5708 },
        { label: () => '21 Aralık', key: 'jump', value: 3.1416 },
        { label: () => '21 Mart', key: 'jump', value: 4.7124 },
      ],
    },
  ],
  hucre: [{ kind: 'toggle', key: 'membrane', state: 'membrane', label: 'Hücre zarını göster' }],
  'geometrik-cisimler': [
    { kind: 'choice', key: 'solid', state: 'solid', options: SOLIDS.map((x) => ({ value: x.id, label: x.name })) },
    { kind: 'toggle', key: 'wire', state: 'wire', label: 'İçini gör (saydam)' },
  ],
  'atom-modeli': [
    {
      kind: 'slider',
      key: 'z',
      state: 'z',
      min: 1,
      max: 20,
      step: 1,
      label: (v) => `Element: ${ELEMENTS[v - 1]?.name} (${ELEMENTS[v - 1]?.symbol}), Z = ${v}`,
    },
  ],
  'dna-sarmali': [
    {
      kind: 'slider',
      key: 'unzip',
      state: 'dnaUnzip',
      min: 0,
      max: 100,
      step: 2,
      label: (v) => `Sarmalı aç (helikaz eşlenme): %${v}`,
    },
    {
      kind: 'slider',
      key: 'rotSpeed',
      state: 'dnaSpeed',
      min: 0,
      max: 1.5,
      step: 0.05,
      label: (v) => `Dönüş hızı: ${fx(v, 2)}`,
    },
  ],
  'dalga-laboratuvari': [
    {
      kind: 'choice',
      key: 'mode',
      state: 'waveMode',
      options: WAVE_MODES.map((m) => ({ value: m.id, label: m.label })),
    },
    {
      kind: 'slider',
      key: 'freq',
      state: 'waveFreq',
      min: 0.5,
      max: 3.5,
      step: 0.1,
      label: (v) => `Frekans: ${fx(v)} Hz`,
    },
    { kind: 'slider', key: 'amp', state: 'waveAmp', min: 0.3, max: 2.2, step: 0.1, label: (v) => `Genlik: ${fx(v)}` },
  ],
  '3b-fonksiyon-yuzeyi': [
    {
      kind: 'choice',
      key: 'surface',
      state: 'surface',
      options: SURFACES_3D.map((x) => ({ value: x.id, label: x.name })),
    },
    {
      kind: 'slider',
      key: 'paramA',
      state: 'paramA',
      min: 0.4,
      max: 2.5,
      step: 0.1,
      label: (v) => `Parametre (a): ${fx(v)}`,
    },
    { kind: 'toggle', key: 'wire', state: 'wire', label: 'Kafes görünümü' },
    { kind: 'toggle', key: 'autoRotate', state: 'autoRotate', label: 'Otomatik döndür' },
  ],
  'manyetik-alan': [
    {
      kind: 'slider',
      key: 'compassDeg',
      state: 'compassDeg',
      min: 0,
      max: 360,
      step: 5,
      label: (v) => `Pusula konumu: ${v}°`,
    },
    {
      kind: 'slider',
      key: 'strength',
      state: 'magStrength',
      min: 0.4,
      max: 2.2,
      step: 0.1,
      label: (v) => `Mıknatıs gücü: ${fx(v)}×`,
    },
    { kind: 'buttons', items: [{ label: () => '⇄ Kutupları ters çevir (N ↔ S)', key: 'flip', value: true }] },
  ],
  'kimyasal-molekuller': [
    {
      kind: 'choice',
      key: 'molecule',
      state: 'molecule',
      options: MOLECULES_3D.map((m) => ({ value: m.id, label: `${m.name} (${m.formula})` })),
    },
    { kind: 'toggle', key: 'cloud', state: 'electronCloud', label: 'Elektron bulutunu göster' },
  ],
  'dunya-katmanlari': [
    {
      kind: 'slider',
      key: 'explode',
      state: 'earthExplode',
      min: 0,
      max: 100,
      step: 2,
      label: (v) => `Katmanları ayır (kesit): %${v}`,
    },
    { kind: 'toggle', key: 'atmo', state: 'earthAtmo', label: 'Atmosfer halesini göster' },
  ],
  'fraktal-agac': [
    {
      kind: 'choice',
      key: 'mode',
      state: 'fractalMode',
      options: [
        { value: 'tree', label: '🌿 3B fraktal ağaç' },
        { value: 'spiral', label: '🌻 Altın oran spirali' },
      ],
    },
    {
      kind: 'slider',
      key: 'depth',
      state: 'fractalDepth',
      min: 2,
      max: 5,
      step: 1,
      label: (v) => `Derinlik / yoğunluk: ${v}`,
    },
    {
      kind: 'slider',
      key: 'angle',
      state: 'fractalAngle',
      min: 15,
      max: 55,
      step: 1,
      label: (v) => `Dallanma açısı: ${v}°`,
    },
  ],
  'kalp-dolasim': [
    { kind: 'slider', key: 'bpm', state: 'bpm', min: 50, max: 160, step: 5, label: (v) => `Nabız: ${v} atım/dk` },
    {
      kind: 'buttons',
      items: [
        { label: () => '🧘 Dinlenme (65)', key: 'bpm', value: 65, state: [['bpm', 65]] },
        { label: () => '🚶 Yürüyüş (100)', key: 'bpm', value: 100, state: [['bpm', 100]] },
        { label: () => '🏃 Koşu (145)', key: 'bpm', value: 145, state: [['bpm', 145]] },
      ],
    },
  ],
  'elektrik-devresi': [
    {
      kind: 'choice',
      key: 'mode',
      state: 'circuitMode',
      options: [
        { value: 'series', label: 'Seri devre' },
        { value: 'parallel', label: 'Paralel devre' },
      ],
    },
    { kind: 'slider', key: 'voltage', state: 'voltage', min: 3, max: 24, step: 1, label: (v) => `Pil voltajı: ${v} V` },
    {
      kind: 'slider',
      key: 'resistance',
      state: 'resistance',
      min: 1,
      max: 12,
      step: 1,
      label: (v) => `Ampul direnci: ${v} Ω`,
    },
  ],
  'optik-prizma': [
    {
      kind: 'choice',
      key: 'ior',
      state: 'prismIor',
      options: [
        { value: 1.33, label: '💧 Su (1,33)' },
        { value: 1.52, label: '🪟 Cam (1,52)' },
        { value: 2.42, label: '💎 Elmas (2,42)' },
      ],
    },
    {
      kind: 'slider',
      key: 'angle',
      state: 'prismAngle',
      min: 5,
      max: 45,
      step: 1,
      label: (v) => `Işık geliş açısı: ${v}°`,
    },
  ],
  'ay-evreleri': [
    {
      kind: 'slider',
      key: 'angle',
      state: 'moonAngle',
      min: 0,
      max: 360,
      step: 5,
      label: (v) => `Ay’ın yörünge açısı: ${v}°`,
      also: [['moonPlaying', false]],
    },
    {
      kind: 'buttons',
      items: [
        {
          label: (s) => (s.moonPlaying ? '⏸ Durdur' : '▶ Döndür'),
          key: 'play',
          value: (s) => !s.moonPlaying,
          state: [['moonPlaying', (s) => !s.moonPlaying]],
        },
        {
          label: () => '🌑 Yeni Ay',
          key: 'angle',
          value: 0,
          state: [
            ['moonAngle', 0],
            ['moonPlaying', false],
          ],
        },
        {
          label: () => '🌓 İlk dördün',
          key: 'angle',
          value: 90,
          state: [
            ['moonAngle', 90],
            ['moonPlaying', false],
          ],
        },
        {
          label: () => '🌕 Dolunay',
          key: 'angle',
          value: 180,
          state: [
            ['moonAngle', 180],
            ['moonPlaying', false],
          ],
        },
        {
          label: () => '🌗 Son dördün',
          key: 'angle',
          value: 270,
          state: [
            ['moonAngle', 270],
            ['moonPlaying', false],
          ],
        },
      ],
    },
  ],
};
