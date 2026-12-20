// OTOMATIK KOPYA: OdivonSchool/src/app/tools/seating.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { shuffled } from './class-list';

/**
 * Oturma planı: öğrencileri sıra × sütun düzenindeki masalara yerleştirir.
 * Boş kalan yerler null olur. `seats` satır satır (ön sıradan arkaya) okunur.
 */
export function arrangeSeats(
  names: readonly string[],
  rows: number,
  cols: number,
  shuffle = true,
  rand: () => number = Math.random,
): (string | null)[] {
  const total = Math.max(1, rows) * Math.max(1, cols);
  const list = shuffle ? shuffled(names, rand) : [...names];
  return Array.from({ length: total }, (_, i) => list[i] ?? null);
}

/** Yeni bir sınıf listesi geldiğinde mevcut planı korur: gidenler çıkar, yeniler boş yerlere oturur. */
export function syncSeats(seats: readonly (string | null)[], names: readonly string[], total: number): (string | null)[] {
  const wanted = new Set(names);
  const out: (string | null)[] = Array.from({ length: total }, (_, i) => {
    const s = seats[i] ?? null;
    return s && wanted.has(s) ? s : null;
  });
  const placed = new Set(out.filter((s): s is string => !!s));
  const waiting = names.filter((n) => !placed.has(n));
  for (let i = 0; i < out.length && waiting.length; i++) {
    if (out[i] === null) out[i] = waiting.shift()!;
  }
  return out;
}

export function swapSeats<T>(seats: readonly T[], i: number, j: number): T[] {
  const s = [...seats];
  [s[i], s[j]] = [s[j], s[i]];
  return s;
}
