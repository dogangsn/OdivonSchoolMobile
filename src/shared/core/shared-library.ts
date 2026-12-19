// OTOMATIK KOPYA: OdivonSchool/src/app/core/shared-library.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { SharedContent, SharedKind } from '../models/shared-content';

export const SHARED_KIND_LABEL: Record<SharedKind, string> = {
  quiz: '✍️ Test',
  match: '🧠 Eşleştirme',
  deck: '🖥️ Sunum',
};

export interface LibraryFilter {
  text: string;
  subject: string; // '' = all
  grade: number; // 0 = all
  kind: SharedKind | '';
  sort: 'yeni' | 'populer';
}

const norm = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

export function filterLibrary(list: SharedContent[], f: LibraryFilter): SharedContent[] {
  const words = norm(f.text).split(/\s+/).filter(Boolean);
  return list
    .filter((c) => (!f.subject || c.subject === f.subject) && (!f.grade || c.grade === f.grade) && (!f.kind || c.kind === f.kind))
    .filter((c) => {
      if (!words.length) return true;
      const hay = norm(`${c.title} ${c.description} ${c.ownerName} ${c.subject}`);
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => (f.sort === 'populer' ? b.copies - a.copies || b.createdAt - a.createdAt : b.createdAt - a.createdAt));
}

export const sharedId = (kind: SharedKind, sourceId: string) => `${kind}_${sourceId}`;
