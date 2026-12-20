// OTOMATIK KOPYA: OdivonSchool/src/app/tools/classroom.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Logic for the board tools: ses ölçer, rastgele öğrenci. */

/** Time-domain samples (0-255, 128 = silence) → loudness 0-100 on a log scale. */
export function loudness(samples: Uint8Array | number[], sensitivity = 1): number {
  if (!samples.length) return 0;
  let sum = 0;
  for (const v of samples) {
    const x = (v - 128) / 128;
    sum += x * x;
  }
  const rms = Math.sqrt(sum / samples.length) * sensitivity;
  if (rms <= 0.0005) return 0;
  // -60 dBFS → 0, 0 dBFS → 100
  const db = 20 * Math.log10(rms);
  return Math.max(0, Math.min(100, Math.round(((db + 60) / 60) * 100)));
}

export type NoiseZone = 'sessiz' | 'normal' | 'yuksek';
export function noiseZone(level: number, limit: number): NoiseZone {
  if (level >= limit) return 'yuksek';
  if (level >= limit * 0.7) return 'normal';
  return 'sessiz';
}

/** Exponential smoothing so the needle does not jump on every clap. */
export const smooth = (prev: number, next: number, k = 0.25) => prev + (next - prev) * k;

// ------------------------------------------------------------ fair picker

export interface PickerState {
  remaining: string[]; // not yet picked in this round
  history: string[]; // newest first
}

export function freshPicker(names: string[]): PickerState {
  return { remaining: [...names], history: [] };
}

/** Keeps the round in step with an edited list: new names join, removed names leave. */
export function syncPicker(s: PickerState, names: string[]): PickerState {
  const set = new Set(names);
  const picked = new Set(s.history.filter((n) => set.has(n)));
  const remaining = names.filter((n) => s.remaining.includes(n) || (!picked.has(n) && !s.remaining.includes(n)));
  return { remaining, history: s.history.filter((n) => set.has(n)) };
}

/**
 * Draws `count` names. With `noRepeat`, nobody is picked twice until everyone
 * had a turn; then a new round starts automatically.
 */
export function pick(s: PickerState, names: string[], count: number, noRepeat: boolean, rnd = Math.random): { picked: string[]; state: PickerState; newRound: boolean } {
  const picked: string[] = [];
  let remaining = noRepeat ? [...s.remaining] : [...names];
  let newRound = false;
  const n = Math.max(1, Math.min(count, names.length));
  while (picked.length < n && names.length) {
    if (!remaining.length) {
      remaining = names.filter((x) => !picked.includes(x));
      newRound = true;
      if (!remaining.length) break;
    }
    const i = Math.floor(rnd() * remaining.length);
    const [name] = remaining.splice(i, 1);
    picked.push(name);
    if (!noRepeat) remaining = names.filter((x) => !picked.includes(x));
  }
  return {
    picked,
    state: { remaining: noRepeat ? remaining : [...names], history: [...picked, ...s.history].slice(0, 100) },
    newRound,
  };
}
