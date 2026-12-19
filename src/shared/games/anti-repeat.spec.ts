// OTOMATIK KOPYA: OdivonSchool/src/app/games/anti-repeat.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { clearSeenPool, markSeen, orderUnseenFirst } from './anti-repeat';

describe('anti-repeat', () => {
  const poolKey = 'test_pool_unit';
  const items = ['a', 'b', 'c', 'd', 'e', 'f'];

  beforeEach(() => clearSeenPool(poolKey));
  afterEach(() => clearSeenPool(poolKey));

  it('serves unseen items before repeating seen ones across rounds', () => {
    const first = orderUnseenFirst(poolKey, items, (x) => x).slice(0, 3);
    markSeen(poolKey, first, items.length, (x) => x);

    const second = orderUnseenFirst(poolKey, items, (x) => x).slice(0, 3);
    const overlap = second.filter((x) => first.includes(x));
    expect(overlap.length).toBe(0);
    expect(new Set([...first, ...second]).size).toBe(6);
  });

  it('resets gracefully once the entire pool has been seen without immediate repeats', () => {
    markSeen(poolKey, ['a', 'b', 'c'], items.length, (x) => x);
    markSeen(poolKey, ['d', 'e', 'f'], items.length, (x) => x);
    const next = orderUnseenFirst(poolKey, items, (x) => x).slice(0, 3);
    // Son tur ['d','e','f'] olduğu için yeni turda önce ['a','b','c'] gelmeli.
    expect(next.sort()).toEqual(['a', 'b', 'c']);
  });
});
