import type { WrittenPrompt } from '@/shared/models/classroom';

/** Ekranlar arası tek seferlik taslak (web sessionStorage WRITTEN_DRAFT_KEY karşılığı). */
export interface WrittenDraft {
  title: string;
  subject?: string;
  prompts: WrittenPrompt[];
}

let written: WrittenDraft | null = null;
export const setWrittenDraft = (d: WrittenDraft) => {
  written = d;
};
export const takeWrittenDraft = () => {
  const d = written;
  written = null;
  return d;
};

/** Yeni açılan hesapların şifreleri (yalnız bu oturumda; web StudentAccountService.freshResults). */
const fresh = new Map<string, Map<string, string>>();
export const setFreshPasswords = (classId: string, list: { uid: string; password: string }[]) =>
  fresh.set(classId, new Map(list.map((x) => [x.uid, x.password])));
export const freshPasswords = (classId: string) => fresh.get(classId) ?? new Map<string, string>();
