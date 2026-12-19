// OTOMATIK KOPYA: OdivonSchool/src/app/core/behavior.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { BEHAVIOR_SKILLS, behaviorTotals, isUnread, startOfWeek, topSkills, totalsByStudent } from './behavior';
import type { BehaviorEvent, FamilyThread } from '../models/family';

const ev = (uid: string, skillId: string, points: number, createdAt = 10): BehaviorEvent => {
  const s = BEHAVIOR_SKILLS.find((x) => x.id === skillId)!;
  return { id: Math.random().toString(), classId: 'c', studentUid: uid, studentName: uid, skillId, label: s.label, emoji: s.emoji, points, note: '', teacherId: 't', createdAt };
};

describe('behavior', () => {
  it('totals plus, minus and positive share', () => {
    expect(behaviorTotals([ev('a', 'katilim', 1), ev('a', 'yardim', 2), ev('a', 'gec', -1)])).toEqual({ plus: 3, minus: 1, net: 2, positivePct: 75 });
    expect(behaviorTotals([]).positivePct).toBeNull();
  });

  it('groups by student and respects since', () => {
    const t = totalsByStudent([ev('a', 'katilim', 1, 5), ev('a', 'katilim', 1, 20), ev('b', 'gec', -1, 20)], 10);
    expect(t['a'].net).toBe(1);
    expect(t['b'].net).toBe(-1);
  });

  it('ranks top skills', () => {
    const top = topSkills([ev('a', 'katilim', 1), ev('a', 'katilim', 1), ev('a', 'gec', -1)]);
    expect(top[0].label).toBe('Derse katılım');
    expect(top[0].count).toBe(2);
  });

  it('starts the week on Monday', () => {
    const d = new Date(startOfWeek(new Date(2026, 10, 29, 15))); // Sunday 29 Nov 2026
    expect(d.getDay()).toBe(1);
    expect(d.getDate()).toBe(23);
  });

  it('detects unread threads', () => {
    const t: FamilyThread = { studentUid: 'a', studentName: 'A', lastAt: 100, lastText: 'x', lastFrom: 'parent', teacherSeenAt: 50, parentSeenAt: 100 };
    expect(isUnread(t, 'teacher')).toBeTrue();
    expect(isUnread(t, 'parent')).toBeFalse();
    expect(isUnread({ ...t, teacherSeenAt: 120 }, 'teacher')).toBeFalse();
  });
});
