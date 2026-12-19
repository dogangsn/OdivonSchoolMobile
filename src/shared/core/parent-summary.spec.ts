// OTOMATIK KOPYA: OdivonSchool/src/app/core/parent-summary.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { makeParentCode, normalizeParentCode, parentTips, weekSummary } from './parent-summary';
import type { TestAttempt } from '../models/test-attempt';

const DAY = 86_400_000;

function attempt(at: number, correct: number, total = 10, subject = 'Matematik - Kesirler'): TestAttempt {
  return {
    id: String(at),
    userId: 'u',
    categoryId: 'c',
    level: 'ilkokul',
    subject,
    startedAt: at,
    answers: [],
    correctCount: correct,
    totalCount: total,
    successRate: Math.round((correct / total) * 100),
  };
}

describe('parent summary', () => {
  const now = new Date(2026, 10, 29, 15, 0).getTime();

  it('makes readable 6-character codes', () => {
    const code = makeParentCode();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(code).not.toMatch(/[01OIQWX]/);
    expect(normalizeParentCode(' ab-c d12 x9')).toBe('ABCD12');
  });

  it('summarises the last 7 days and compares with the week before', () => {
    const s = weekSummary(
      [attempt(now - 1000, 8), attempt(now - 2 * DAY, 6, 10, 'Türkçe - Okuma'), attempt(now - 9 * DAY, 4)],
      [{ createdAt: now - 3 * DAY, correct: 5, total: 5 }],
      now
    );
    expect(s.tests).toBe(2);
    expect(s.questions).toBe(20);
    expect(s.pct).toBe(70);
    expect(s.trend).toBe(30);
    expect(s.games).toBe(1);
    expect(s.activeDays.filter(Boolean).length).toBe(3);
    expect(s.activeDays[6]).toBeTrue();
    expect(s.subjects.map((x) => x.subject).sort()).toEqual(['Matematik', 'Türkçe']);
  });

  it('gives tips', () => {
    const empty = weekSummary([], [], now);
    expect(empty.pct).toBeNull();
    const tips = parentTips(empty, [], 3);
    expect(tips[0]).toContain('hiç çalışma yok');
    expect(tips.some((t) => t.includes('3 soru'))).toBeTrue();
  });
});
