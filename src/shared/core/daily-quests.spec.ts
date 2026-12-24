// OTOMATIK KOPYA: OdivonSchool/src/app/core/daily-quests.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { buildDailyQuests } from './daily-quests';
import type { TestAttempt } from '../models/test-attempt';

function makeAttempt(overrides: Partial<TestAttempt> = {}): TestAttempt {
  return {
    id: 'a1',
    userId: 'u1',
    categoryId: 'c1',
    categoryTitle: 'Matematik',
    subject: 'Matematik',
    totalCount: 10,
    correctCount: 9,
    wrongCount: 1,
    blankCount: 0,
    scorePercent: 90,
    startedAt: Date.UTC(2026, 4, 10, 10, 0),
    finishedAt: Date.UTC(2026, 4, 10, 10, 5),
    durationSec: 300,
    answers: [],
    ...overrides,
  } as TestAttempt;
}

describe('daily-quests', () => {
  const now = new Date(2026, 4, 10, 12, 0, 0);
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  it('starts with 0 completed quests when student has not studied today', () => {
    const res = buildDailyQuests({ dailyGoal: 10, goalDay: '2026-05-09', goalDone: 10 }, [], 3, now);
    expect(res.completedCount).toBe(0);
    expect(res.allDone).toBeFalse();
    expect(res.quests.length).toBe(3);
  });

  it('marks all 3 quests done when daily goal, 80%+ test, and no pending reviews are met', () => {
    const attempt = makeAttempt({ startedAt: now.getTime() - 60_000, correctCount: 8, totalCount: 10 });
    const res = buildDailyQuests(
      { dailyGoal: 10, goalDay: todayStr, goalDone: 12, lastPlayedDate: todayStr },
      [attempt],
      0,
      now,
    );
    expect(res.completedCount).toBe(3);
    expect(res.allDone).toBeTrue();
  });

  it('keeps accuracy quest pending when today test is below 80%', () => {
    const attempt = makeAttempt({ startedAt: now.getTime() - 60_000, correctCount: 7, totalCount: 10 });
    const res = buildDailyQuests(
      { dailyGoal: 10, goalDay: todayStr, goalDone: 10, lastPlayedDate: todayStr },
      [attempt],
      0,
      now,
    );
    expect(res.quests.find((q) => q.id === 'accuracy')?.done).toBeFalse();
    expect(res.completedCount).toBe(2);
  });
});
