// OTOMATIK KOPYA: OdivonSchool/src/app/games/hero-home.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Kahraman Evi: a small 3D room the student furnishes with stars. Stars come
 * from XP (every game already gives XP), so nothing new has to be counted:
 * balance = stars earned from XP − cost of the items already bought.
 */

export type HomeItemId =
  | 'hali'
  | 'saksi'
  | 'saat'
  | 'lamba'
  | 'puf'
  | 'kitaplik'
  | 'kure'
  | 'masa'
  | 'duvar'
  | 'yatak'
  | 'teleskop'
  | 'akvaryum'
  | 'roket'
  | 'kupa'
  | 'pencere';

export interface HomeItemDef {
  id: HomeItemId;
  label: string;
  emoji: string;
  /** Price in stars. */
  cost: number;
  /** Premium (Pro) item: free for Pro, not sold otherwise. */
  premium?: boolean;
}

export const HOME_ITEMS: HomeItemDef[] = [
  { id: 'hali', label: 'Renkli halı', emoji: '🟪', cost: 4 },
  { id: 'saksi', label: 'Saksı çiçeği', emoji: '🪴', cost: 5 },
  { id: 'saat', label: 'Duvar saati', emoji: '🕰️', cost: 6 },
  { id: 'lamba', label: 'Ayaklı lamba', emoji: '💡', cost: 8 },
  { id: 'puf', label: 'Armut koltuk', emoji: '🛋️', cost: 10 },
  { id: 'kitaplik', label: 'Kitaplık', emoji: '📚', cost: 12 },
  { id: 'kure', label: 'Dünya küresi', emoji: '🌍', cost: 12 },
  { id: 'masa', label: 'Çalışma masası', emoji: '🪑', cost: 15 },
  { id: 'duvar', label: 'Gökyüzü duvar kâğıdı', emoji: '🎨', cost: 15 },
  { id: 'yatak', label: 'Yatak', emoji: '🛏️', cost: 18 },
  { id: 'teleskop', label: 'Teleskop', emoji: '🔭', cost: 20 },
  { id: 'akvaryum', label: 'Akvaryum', emoji: '🐠', cost: 25 },
  { id: 'roket', label: 'Oyuncak roket', emoji: '🚀', cost: 30 },
  { id: 'kupa', label: 'Altın kupa', emoji: '🏆', cost: 40 },
  { id: 'pencere', label: 'Uzay penceresi', emoji: '🌌', cost: 0, premium: true },
];

/** 1 star for every 25 XP. A typical game gives 30-100 XP, so 1-4 stars. */
export const XP_PER_HOME_STAR = 25;
/** Firestore rule limit for users.homeItems. */
export const HOME_MAX_ITEMS = 40;

export function homeItemById(id: string): HomeItemDef | undefined {
  return HOME_ITEMS.find((i) => i.id === id);
}

/** Known, unique item ids (whatever is stored on the user doc). */
export function ownedItems(raw: unknown): HomeItemId[] {
  if (!Array.isArray(raw)) return [];
  const out: HomeItemId[] = [];
  for (const id of raw) if (typeof id === 'string' && homeItemById(id) && !out.includes(id as HomeItemId)) out.push(id as HomeItemId);
  return out;
}

export function starsEarned(xp: number | null | undefined): number {
  return Math.floor(Math.max(0, xp ?? 0) / XP_PER_HOME_STAR);
}

export function starsSpent(owned: readonly string[]): number {
  return ownedItems(owned).reduce((n, id) => n + (homeItemById(id)?.cost ?? 0), 0);
}

export function starBalance(xp: number | null | undefined, owned: readonly string[]): number {
  return Math.max(0, starsEarned(xp) - starsSpent(owned));
}

export type BuyCheck = { ok: true } | { ok: false; reason: 'owned' | 'premium' | 'stars'; missing?: number };

export function canBuy(item: HomeItemDef, xp: number | null | undefined, owned: readonly string[], pro: boolean): BuyCheck {
  if (ownedItems(owned).includes(item.id)) return { ok: false, reason: 'owned' };
  if (item.premium && !pro) return { ok: false, reason: 'premium' };
  const left = starBalance(xp, owned);
  if (left < item.cost) return { ok: false, reason: 'stars', missing: item.cost - left };
  return { ok: true };
}

/** Items the room shows: Pro gets the premium ones without buying. */
export function shownItems(owned: readonly string[], pro: boolean): HomeItemId[] {
  const list = ownedItems(owned);
  if (pro) for (const i of HOME_ITEMS) if (i.premium && !list.includes(i.id)) list.push(i.id);
  return list;
}

/** Cheapest item the student can't afford yet, to show "x yıldız daha". */
export function nextGoal(xp: number | null | undefined, owned: readonly string[]): { item: HomeItemDef; missing: number } | null {
  const have = ownedItems(owned);
  const left = starBalance(xp, owned);
  const next = HOME_ITEMS.filter((i) => !i.premium && !have.includes(i.id) && i.cost > left).sort((a, b) => a.cost - b.cost)[0];
  return next ? { item: next, missing: next.cost - left } : null;
}
