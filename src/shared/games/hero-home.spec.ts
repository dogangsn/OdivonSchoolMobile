// OTOMATIK KOPYA: OdivonSchool/src/app/games/hero-home.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { HOME_ITEMS, HOME_MAX_ITEMS, canBuy, homeItemById, nextGoal, ownedItems, shownItems, starBalance, starsEarned } from './hero-home';

describe('hero-home', () => {
  it('turns XP into stars and subtracts what was bought', () => {
    expect(starsEarned(0)).toBe(0);
    expect(starsEarned(124)).toBe(4);
    expect(starsEarned(undefined)).toBe(0);
    expect(starBalance(500, ['hali', 'saksi'])).toBe(20 - 4 - 5);
    expect(starBalance(50, ['kupa'])).toBe(0);
  });

  it('cleans what is stored on the user', () => {
    expect(ownedItems(['hali', 'hali', 'yok-boyle', 3, 'kupa'])).toEqual(['hali', 'kupa']);
    expect(ownedItems(null)).toEqual([]);
  });

  it('checks a purchase', () => {
    const hali = homeItemById('hali')!;
    const kupa = homeItemById('kupa')!;
    const pencere = homeItemById('pencere')!;
    expect(canBuy(hali, 100, [], false)).toEqual({ ok: true });
    expect(canBuy(hali, 100, ['hali'], false)).toEqual({ ok: false, reason: 'owned' });
    expect(canBuy(kupa, 100, [], false)).toEqual({ ok: false, reason: 'stars', missing: 36 });
    expect(canBuy(pencere, 0, [], false)).toEqual({ ok: false, reason: 'premium' });
    expect(canBuy(pencere, 0, [], true)).toEqual({ ok: true });
  });

  it('shows premium items to Pro without buying', () => {
    expect(shownItems(['hali'], false)).toEqual(['hali']);
    expect(shownItems(['hali'], true)).toEqual(['hali', 'pencere']);
  });

  it('points to the cheapest item still out of reach', () => {
    expect(nextGoal(0, [])).toEqual({ item: homeItemById('hali')!, missing: 4 });
    expect(nextGoal(150, ['hali'])).toEqual({ item: homeItemById('saksi')!, missing: 3 });
  });

  it('keeps the catalogue valid', () => {
    expect(new Set(HOME_ITEMS.map((i) => i.id)).size).toBe(HOME_ITEMS.length);
    expect(HOME_ITEMS.length).toBeLessThanOrEqual(HOME_MAX_ITEMS);
  });
});
