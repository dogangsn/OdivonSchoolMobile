// OTOMATIK KOPYA: OdivonSchool/src/app/tools/new-tools.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { arrangeSeats, swapSeats, syncSeats } from './seating';
import { makeProblem, makeWorksheet } from './worksheet';

function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

describe('işlem kağıdı', () => {
  it('never gives a negative subtraction or an inexact division', () => {
    const r = seeded(7);
    for (let i = 0; i < 300; i++) {
      const s = makeProblem('-', 2, 2, r);
      expect(s.answer).toBeGreaterThanOrEqual(0);
      const d = makeProblem('÷', 2, 1, r);
      expect(d.a % d.b).toBe(0);
      expect(d.a / d.b).toBe(d.answer);
      expect(d.b).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps operands within the chosen digits', () => {
    const r = seeded(11);
    for (let i = 0; i < 200; i++) {
      const p = makeProblem('+', 3, 1, r);
      expect(p.a).toBeGreaterThanOrEqual(100);
      expect(p.a).toBeLessThanOrEqual(999);
      expect(p.b).toBeLessThanOrEqual(9);
      expect(p.answer).toBe(p.a + p.b);
    }
  });

  it('makes the requested count and cycles through the operations', () => {
    const sheet = makeWorksheet({ ops: ['+', '×'], digitsA: 2, digitsB: 1, count: 20 }, seeded(3));
    expect(sheet.length).toBe(20);
    expect(sheet[0].op).toBe('+');
    expect(sheet[1].op).toBe('×');
  });
});

describe('oturma planı', () => {
  it('seats everyone once and leaves the rest empty', () => {
    const seats = arrangeSeats(['a', 'b', 'c'], 2, 3, true, seeded(5));
    expect(seats.length).toBe(6);
    expect(seats.filter(Boolean).sort()).toEqual(['a', 'b', 'c']);
  });

  it('keeps existing seats when the list changes', () => {
    const synced = syncSeats(['a', null, 'b', 'c'], ['a', 'c', 'd'], 4);
    expect(synced).toEqual(['a', 'd', null, 'c']);
  });

  it('swaps two seats', () => {
    expect(swapSeats(['a', null, 'b'], 0, 1)).toEqual([null, 'a', 'b']);
  });
});
