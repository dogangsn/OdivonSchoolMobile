// OTOMATIK KOPYA: OdivonSchool/src/app/games/review-garden.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { ReviewCard } from '../models/learning';

/**
 * Tekrar Bahçesi: every Akıllı Tekrar card is a plant. The card's Leitner box
 * (1-5) is its growth stage; a card due today is a thirsty plant that a review
 * "waters". Pure layout so the 3D scene only draws.
 */

export interface GardenPlant {
  id: string;
  subject: string;
  /** 1 sprout … 5 in bloom. */
  stage: number;
  thirsty: boolean;
  x: number;
  z: number;
  /** Index into the flower palette, stable per subject. */
  color: number;
}

export interface GardenState {
  plants: GardenPlant[];
  total: number;
  thirsty: number;
  blooming: number;
}

export const GARDEN_MAX = 24;
export const GARDEN_COLS = 6;
export const GARDEN_GAP = 1.5;
export const FLOWER_COLORS = [0xf472b6, 0xfbbf24, 0xa78bfa, 0xf87171, 0x60a5fa, 0xfb923c, 0x2dd4bf];

export function subjectColor(subject: string): number {
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % FLOWER_COLORS.length;
}

export function gardenState(cards: ReviewCard[], now: number, max = GARDEN_MAX): GardenState {
  const isThirsty = (c: ReviewCard) => c.dueAt <= now;
  const sorted = [...cards].sort(
    (a, b) => Number(isThirsty(b)) - Number(isThirsty(a)) || b.updatedAt - a.updatedAt || a.questionId.localeCompare(b.questionId)
  );
  const shown = sorted.slice(0, max);
  const rows = Math.ceil(shown.length / GARDEN_COLS);
  const plants = shown.map((c, i) => {
    const row = Math.floor(i / GARDEN_COLS);
    const inRow = Math.min(GARDEN_COLS, shown.length - row * GARDEN_COLS);
    const col = i % GARDEN_COLS;
    return {
      id: c.questionId,
      subject: c.subject,
      stage: Math.min(5, Math.max(1, Math.round(c.box) || 1)),
      thirsty: isThirsty(c),
      x: (col - (inRow - 1) / 2) * GARDEN_GAP,
      // Thirsty plants come first, so they stand in the front rows.
      z: ((rows - 1) / 2 - row) * GARDEN_GAP,
      color: subjectColor(c.subject),
    };
  });
  return {
    plants,
    total: cards.length,
    thirsty: cards.filter(isThirsty).length,
    blooming: cards.filter((c) => c.box >= 4).length,
  };
}
