// OTOMATIK KOPYA: OdivonSchool/src/app/games/anti-repeat.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { shuffled } from './math-generator';

const STORAGE_PREFIX = 'odivon_game_seen_v1_';

function readSeen(poolKey: string): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + poolKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSeen(poolKey: string, keys: string[]): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + poolKey, JSON.stringify(keys));
  } catch {
    // private mode / quota full: sessizce geç
  }
}

/**
 * Oturumlar arası tekrar önleyici seçici:
 * Önce öğrencinin son turlarda görmediği öğeleri getirir; havuz bitince
 * döngüyü sıfırlar ve seçilen öğeleri kaydeder.
 */
export function orderUnseenFirst<T>(
  poolKey: string | undefined,
  items: readonly T[],
  keyOf: (item: T) => string,
  rng: () => number = Math.random
): T[] {
  if (!poolKey || rng !== Math.random) return shuffled(rng, items);
  const seenSet = new Set(readSeen(poolKey));
  const unseen: T[] = [];
  const seen: T[] = [];
  for (const it of items) {
    if (seenSet.has(keyOf(it))) seen.push(it);
    else unseen.push(it);
  }
  return [...shuffled(rng, unseen), ...shuffled(rng, seen)];
}

/** Seçilen öğeleri görüldü listesine ekler; tüm havuz görüldüyse yeni döngü başlatır. */
export function markSeen<T>(
  poolKey: string | undefined,
  picked: readonly T[],
  totalPoolSize: number,
  keyOf: (item: T) => string
): void {
  if (!poolKey) return;
  const pickedKeys = picked.map(keyOf);
  const merged = Array.from(new Set([...readSeen(poolKey), ...pickedKeys]));
  // Tüm havuz tüketildiyse yalnızca son turu bırak ki bir sonraki turda hemen aynıları gelmesin.
  writeSeen(poolKey, merged.length >= totalPoolSize ? pickedKeys : merged);
}

/** Testler için görüldü belleğini temizler. */
export function clearSeenPool(poolKey: string): void {
  try {
    localStorage.removeItem(STORAGE_PREFIX + poolKey);
  } catch {
    // ignore
  }
}
