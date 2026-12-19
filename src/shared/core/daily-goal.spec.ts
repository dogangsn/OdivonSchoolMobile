// OTOMATIK KOPYA: OdivonSchool/src/app/core/daily-goal.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { applyStudy, currentStreak, daysBetween, goalProgress, streakAtRisk } from './daily-goal';

describe('daily goal & streak', () => {
  const at = (d: string, h = 15) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);

  it('counts calendar days', () => {
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetween('2026-11-27', '2026-11-29')).toBe(2);
  });

  it('continues from yesterday and starts fresh after a long break', () => {
    expect(applyStudy({ lastPlayedDate: '2026-11-28', streakDays: 4 }, 5, at('2026-11-29'), 1).update.streakDays).toBe(5);
    expect(applyStudy({ lastPlayedDate: '2026-11-20', streakDays: 4 }, 5, at('2026-11-29'), 1).update.streakDays).toBe(1);
    expect(applyStudy({ lastPlayedDate: '2026-11-29', streakDays: 4 }, 5, at('2026-11-29'), 1).update.streakDays).toBe(4);
  });

  it('a freeze covers a missed day', () => {
    const r = applyStudy({ lastPlayedDate: '2026-11-27', streakDays: 4, streakFreezes: 1 }, 5, at('2026-11-29'), 1);
    expect(r.update.streakDays).toBe(5);
    expect(r.freezesUsed).toBe(1);
    expect(r.update.streakFreezes).toBe(0);
    const two = applyStudy({ lastPlayedDate: '2026-11-26', streakDays: 4, streakFreezes: 1 }, 5, at('2026-11-29'), 1);
    expect(two.update.streakDays).toBe(1);
  });

  it('earns a freeze every 7 days up to the plan cap', () => {
    const r = applyStudy({ lastPlayedDate: '2026-11-28', streakDays: 6, streakFreezes: 0 }, 1, at('2026-11-29'), 1);
    expect(r.freezeEarned).toBeTrue();
    expect(r.update.streakFreezes).toBe(1);
    const capped = applyStudy({ lastPlayedDate: '2026-11-28', streakDays: 13, streakFreezes: 1 }, 1, at('2026-11-29'), 1);
    expect(capped.freezeEarned).toBeFalse();
    const pro = applyStudy({ lastPlayedDate: '2026-11-28', streakDays: 13, streakFreezes: 1 }, 1, at('2026-11-29'), 3);
    expect(pro.update.streakFreezes).toBe(2);
  });

  it('tracks the daily goal and resets it each day', () => {
    const a = applyStudy({ dailyGoal: 10, goalDay: '2026-11-29', goalDone: 6, lastPlayedDate: '2026-11-29', streakDays: 1 }, 5, at('2026-11-29'), 1);
    expect(a.update.goalDone).toBe(11);
    expect(a.goalReachedNow).toBeTrue();
    const b = applyStudy({ dailyGoal: 10, goalDay: '2026-11-28', goalDone: 9 }, 3, at('2026-11-29'), 1);
    expect(b.update.goalDone).toBe(3);
    expect(goalProgress({ dailyGoal: 20, goalDay: '2026-11-29', goalDone: 5 }, at('2026-11-29')).pct).toBe(25);
    expect(goalProgress({ dailyGoal: 20, goalDay: '2026-11-28', goalDone: 5 }, at('2026-11-29')).done).toBe(0);
  });

  it('knows when the streak is at risk', () => {
    expect(streakAtRisk({ lastPlayedDate: '2026-11-28', streakDays: 3 }, at('2026-11-29'))).toBeTrue();
    expect(streakAtRisk({ lastPlayedDate: '2026-11-29', streakDays: 3 }, at('2026-11-29'))).toBeFalse();
    expect(currentStreak({ lastPlayedDate: '2026-11-25', streakDays: 3 }, at('2026-11-29'))).toBe(0);
  });
});
