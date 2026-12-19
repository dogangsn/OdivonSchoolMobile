// OTOMATIK KOPYA: OdivonSchool/src/app/core/shared-library.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { filterLibrary, sharedId } from './shared-library';
import type { SharedContent } from '../models/shared-content';

const item = (p: Partial<SharedContent>): SharedContent =>
  ({ id: 'x', ownerId: 'o', ownerName: 'Ayşe Öğretmen', school: '', kind: 'quiz', sourceId: 's', title: '', subject: 'Matematik', grade: 4, description: '', itemCount: 1, copies: 0, createdAt: 1, updatedAt: 1, ...p }) as SharedContent;

describe('shared library', () => {
  const list = [
    item({ id: 'a', title: 'Kesirler testi', copies: 5, createdAt: 1 }),
    item({ id: 'b', title: 'Çarpım tablosu', kind: 'match', copies: 1, createdAt: 3 }),
    item({ id: 'c', title: 'Fiiller', subject: 'Türkçe', grade: 3, kind: 'deck', createdAt: 2 }),
  ];
  const f = { text: '', subject: '', grade: 0, kind: '' as const, sort: 'yeni' as const };
  it('filters and sorts', () => {
    expect(filterLibrary(list, f).map((c) => c.id)).toEqual(['b', 'c', 'a']);
    expect(filterLibrary(list, { ...f, sort: 'populer' }).map((c) => c.id)).toEqual(['a', 'b', 'c']);
    expect(filterLibrary(list, { ...f, subject: 'Türkçe' }).map((c) => c.id)).toEqual(['c']);
    expect(filterLibrary(list, { ...f, kind: 'match' }).map((c) => c.id)).toEqual(['b']);
    expect(filterLibrary(list, { ...f, text: 'carpim' }).map((c) => c.id)).toEqual(['b']);
    expect(filterLibrary(list, { ...f, text: 'ayse kesir' }).map((c) => c.id)).toEqual(['a']);
  });
  it('makes stable ids', () => {
    expect(sharedId('deck', 'abc')).toBe('deck_abc');
  });
});
