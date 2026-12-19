import { panelFor } from './roles';

describe('panelFor', () => {
  it('routes each role to its panel', () => {
    expect(panelFor({ role: 'student' })).toBe('student');
    expect(panelFor({ role: 'user' })).toBe('student');
    expect(panelFor({ role: 'teacher' })).toBe('teacher');
    expect(panelFor({ role: 'admin' })).toBe('teacher');
    expect(panelFor({ role: 'parent' })).toBe('parent');
  });
  it('falls back to the student panel while the profile loads', () => {
    expect(panelFor(null)).toBe('student');
  });
});
