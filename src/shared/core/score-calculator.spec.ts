// OTOMATIK KOPYA: OdivonSchool/src/app/core/score-calculator.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  calcNet,
  calculateKpss,
  calculateLgs,
  calculateYks,
  clampSubject,
  estimateLgsPercentile,
  estimateYksRank,
} from './score-calculator';

describe('score-calculator', () => {
  it('clamps wrong answers so correct + wrong never exceeds max', () => {
    expect(clampSubject({ correct: 18, wrong: 10 }, 20)).toEqual({ correct: 18, wrong: 2 });
    expect(clampSubject({ correct: -5, wrong: 3 }, 20)).toEqual({ correct: 0, wrong: 3 });
  });

  it('computes nets with 3-wrong (LGS) and 4-wrong (YKS/KPSS) rules', () => {
    expect(calcNet({ correct: 17, wrong: 3 }, 20, 3)).toBe(16);
    expect(calcNet({ correct: 36, wrong: 4 }, 40, 4)).toBe(35);
  });

  it('calculates full LGS score (500) and percentile', () => {
    const full = calculateLgs({
      turkce: { correct: 20, wrong: 0 },
      matematik: { correct: 20, wrong: 0 },
      fen: { correct: 20, wrong: 0 },
      inkilap: { correct: 10, wrong: 0 },
      din: { correct: 10, wrong: 0 },
      ingilizce: { correct: 10, wrong: 0 },
    });
    expect(full.totalNet).toBe(90);
    expect(full.score).toBe(500);
    expect(full.percentile).toBe('%0,1 – %0,5');
    expect(estimateLgsPercentile(410)).toBe('%6,5 – %11');
  });

  it('calculates YKS ham, yerlestirme, and broken OBP correctly', () => {
    const normal = calculateYks(
      {
        tyt_turkce: { correct: 35, wrong: 4 },
        tyt_sosyal: { correct: 16, wrong: 0 },
        tyt_mat: { correct: 32, wrong: 4 },
        tyt_fen: { correct: 15, wrong: 0 },
        ayt_mat: { correct: 30, wrong: 4 },
        ayt_fizik: { correct: 12, wrong: 0 },
        ayt_kimya: { correct: 11, wrong: 0 },
        ayt_biyo: { correct: 11, wrong: 0 },
      },
      90,
      false
    );
    expect(normal.obpBonus).toBe(54);
    expect(normal.tytTotalNet).toBe(96);
    expect(normal.say.yerlestirme).toBeCloseTo(normal.say.ham + 54, 2);
    expect(estimateYksRank(normal.say.yerlestirme)).toContain('000');

    const broken = calculateYks({}, 90, true);
    expect(broken.obpBonus).toBe(27);
  });

  it('calculates KPSS P3, P93, P94 scores within 40..100', () => {
    const res = calculateKpss({
      kpss_gy: { correct: 50, wrong: 4 },
      kpss_gk: { correct: 48, wrong: 4 },
    });
    expect(res.gyNet).toBe(49);
    expect(res.gkNet).toBe(47);
    expect(res.totalNet).toBe(96);
    expect(res.p3).toBeGreaterThan(85);
    expect(res.p3).toBeLessThanOrEqual(100);
    expect(res.p93).toBeGreaterThan(85);
    expect(res.p94).toBeGreaterThan(85);
  });
});
