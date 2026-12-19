// OTOMATIK KOPYA: OdivonSchool/src/app/core/question-rotation.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Soru rotasyonu: bir öğrencinin çözdüğü sorular aynı konuda tekrar
 * çözdüğünde gelmesin. Önce hiç görmediği sorular gelir; havuz biterse
 * önce son denemede yanlış/boş bıraktıkları, sonra en uzun süredir
 * görmedikleri tekrar gelir. Böylece havuz döngü hâlinde döner.
 *
 * Akıllı Tekrar (reviewCards) bundan bağımsızdır: orası yanlışları günü
 * gelince sorar; buradaki kayıt yalnızca normal testte hangi sorunun
 * seçileceğini belirler. nextCard, vaktinden önce doğru cevaplanan kartın
 * takvimini zaten bozmaz.
 */

/** Bir sorunun son görülme zamanı (ms) ve son cevabın doğru olup olmadığı. */
export interface SeenEntry {
  t: number;
  c: boolean;
}

/** users/{uid}/seenQuestions/{categoryId} -> { q: SeenMap, updatedAt } */
export type SeenMap = Record<string, SeenEntry>;

export interface RotationPick<T> {
  questions: T[];
  /** Bu testte ilk kez gelen soru sayısı. */
  fresh: number;
  /** Daha önce çözülüp tekrar gelen soru sayısı. */
  repeated: number;
  /** Konudaki toplam onaylı soru sayısı. */
  poolSize: number;
  /** Test başlamadan önce öğrencinin görmediği soru sayısı. */
  unseenBefore: number;
}

export interface SeenAnswer {
  questionId: string;
  categoryId: string;
  correct: boolean;
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * `count` soru seçer: görülmemişler (karışık) önce, eksik kalırsa görülmüşler
 * yanlış olanlar önce ve en eski görülen önce. Sonuç yeniden karıştırılır ki
 * tekrar soruları hep sonda toplanmasın.
 */
export function pickRotating<T extends { id: string }>(
  pool: T[],
  seen: SeenMap,
  count: number,
  rng: () => number = Math.random
): RotationPick<T> {
  const unseen = pool.filter((q) => !seen[q.id]);
  const seenQs = pool.filter((q) => !!seen[q.id]);
  const fresh = shuffle(unseen, rng).slice(0, count);
  const need = Math.max(0, Math.min(count, pool.length) - fresh.length);
  const repeats = need
    ? shuffle(seenQs, rng) // eşitlikte rastgele
        .sort((a, b) => {
          const sa = seen[a.id];
          const sb = seen[b.id];
          if (sa.c !== sb.c) return sa.c ? 1 : -1;
          return sa.t - sb.t;
        })
        .slice(0, need)
    : [];
  return {
    questions: shuffle([...fresh, ...repeats], rng),
    fresh: fresh.length,
    repeated: repeats.length,
    poolSize: pool.length,
    unseenBefore: unseen.length,
  };
}

/**
 * Havuzun tamamını öncelik sırasıyla verir (karıştırmadan): önce görülmemişler
 * (rastgele), sonra son cevabı yanlış olanlar, sonra en eski görülenler.
 * Deneme sınavı bir konudan birkaç soru alırken bu sırayla alır.
 */
export function rotationOrder<T extends { id: string }>(pool: T[], seen: SeenMap, rng: () => number = Math.random): T[] {
  const unseen = shuffle(pool.filter((q) => !seen[q.id]), rng);
  const seenQs = shuffle(pool.filter((q) => !!seen[q.id]), rng).sort((a, b) => {
    const sa = seen[a.id];
    const sb = seen[b.id];
    if (sa.c !== sb.c) return sa.c ? 1 : -1;
    return sa.t - sb.t;
  });
  return [...unseen, ...seenQs];
}

/** Cevapları kategori başına görülme kayıtlarına çevirir. */
export function seenUpdates(answers: SeenAnswer[], now: number): Map<string, SeenMap> {
  const out = new Map<string, SeenMap>();
  for (const a of answers) {
    if (!a.questionId || !a.categoryId) continue;
    const m = out.get(a.categoryId) ?? {};
    m[a.questionId] = { t: now, c: a.correct };
    out.set(a.categoryId, m);
  }
  return out;
}

/** Öğrenciye gösterilecek kısa not (gerekmiyorsa null). */
export function rotationNote(p: RotationPick<unknown>): string | null {
  if (p.questions.length === 0 || p.repeated === 0) return null;
  if (p.fresh === 0) {
    return `Bu konudaki ${p.poolSize} sorunun hepsini çözdün. Şimdi önce yanlışlarını, sonra en uzun süredir görmediğin soruları tekrar ediyorsun.`;
  }
  return `${p.fresh} yeni soru var; bu konuda kalan son yeni sorular bunlar. Testi tamamlamak için ${p.repeated} soruyu tekrar soruyoruz (önce yanlışların).`;
}
