import { SECTIONS, groupsFor, sectionsIn } from './sections';

describe('sections', () => {
  it('has unique ids and absolute web paths', () => {
    const ids = SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    SECTIONS.forEach((s) => expect(s.webPath.startsWith('/')).toBeTrue());
  });

  it('shows teachers their tools first and parents the veli panel', () => {
    expect(groupsFor({ role: 'teacher' })[0]).toBe('ogretmen');
    expect(groupsFor({ role: 'parent' })).toContain('veli');
    expect(groupsFor({ role: 'student' })).toEqual(['calis', 'oyna']);
    expect(groupsFor({ role: 'user' })).toEqual(['calis', 'oyna']);
  });

  it('puts every section in a group', () => {
    const total = (['calis', 'oyna', 'ogretmen', 'veli'] as const).reduce((n, g) => n + sectionsIn(g).length, 0);
    expect(total).toBe(SECTIONS.length);
  });
});
