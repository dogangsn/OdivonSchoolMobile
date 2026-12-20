/**
 * Defter Notları (web core/services/notebook.ts + my-notes.ts):
 * MEB tema notları sitedeki statik JSON'dan (/defter), kişisel notlar users/{uid}/notes.
 */
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore';

import { WEB_URL } from '@/lib/config';
import { db } from '@/lib/firebase';
import type { TopicVideo, TopicVideoDoc } from '@/shared/core/topic-videos';
import type { EducationLevel } from '@/shared/models/test-category';

export interface NoteSummary {
  slug: string;
  file: string;
  level: EducationLevel;
  grade: number;
  subject: string;
  order: number;
  title: string;
  intro: string;
  hasNote: boolean;
}

export interface NoteSection {
  title: string;
  text: string;
  points: string[];
}

export interface NoteBody {
  intro: string;
  sections: NoteSection[];
  keyTerms: { term: string; meaning: string }[];
  example: { question: string; solution: string } | null;
  remember: string[];
}

export interface NoteDetail {
  slug: string;
  level: EducationLevel;
  grade: number;
  subject: string;
  order: number;
  title: string;
  hours: number | null;
  sourceUrl: string | null;
  categoryId: string | null;
  keyConcepts: string[];
  outcomes: { code: string; text: string }[];
  note: NoteBody | null;
}

export const SUBJECT_ICONS: Record<string, string> = {
  Türkçe: '📝',
  'Türk Dili ve Edebiyatı': '🖋️',
  Matematik: '➗',
  'Hayat Bilgisi': '🏡',
  'Fen Bilimleri': '🔬',
  Fizik: '🧲',
  Kimya: '⚗️',
  Biyoloji: '🧬',
  'Sosyal Bilgiler': '🌍',
  'T.C. İnkılap Tarihi ve Atatürkçülük': '🇹🇷',
  Tarih: '🏛️',
  Coğrafya: '🗺️',
  İngilizce: '🇬🇧',
};

let indexPromise: Promise<NoteSummary[]> | null = null;
const files = new Map<string, Promise<Record<string, NoteDetail>>>();

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${WEB_URL}${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

export function noteIndex(): Promise<NoteSummary[]> {
  indexPromise ??= getJson<NoteSummary[]>('/defter/index.json').catch((err) => {
    indexPromise = null;
    throw err;
  });
  return indexPromise;
}

export async function noteDetail(slug: string): Promise<NoteDetail | null> {
  const row = (await noteIndex()).find((n) => n.slug === slug);
  if (!row) return null;
  let file = files.get(row.file);
  if (!file) {
    file = getJson<Record<string, NoteDetail>>(`/defter/${row.file}.json`);
    files.set(row.file, file);
    file.catch(() => files.delete(row.file));
  }
  return (await file)[slug] ?? null;
}

export async function topicVideos(slug: string): Promise<TopicVideo[]> {
  const snap = await getDoc(doc(db, `topicVideos/${slug}`));
  return snap.exists() ? ((snap.data() as TopicVideoDoc).videos ?? []) : [];
}

// ---------------------------------------------------------------- Notlarım
// (web core/services/my-notes.ts; servis dosyası Angular'a bağlı olduğu için ortak koda kopyalanmıyor)

export const NOTE_COLORS = ['sari', 'mavi', 'yesil', 'pembe', 'mor'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export const NOTE_LIMITS = { title: 120, subject: 60, body: 20000 };

export interface MyNote {
  id: string;
  title: string;
  subject: string;
  grade: number | null;
  body: string;
  color: NoteColor;
  linkedSlug: string | null;
  createdAt: number;
  updatedAt: number;
}

export type MyNoteDraft = Omit<MyNote, 'id' | 'createdAt' | 'updatedAt'>;

export type NoteBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'remember'; text: string }
  | { kind: 'text'; text: string };

/** "# Başlık", "- madde", "! not" ve paragraflar. */
export function parseNoteBody(body: string): NoteBlock[] {
  const blocks: NoteBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'text', text: para.join('\n') });
    para = [];
  };
  for (const raw of body.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    const heading = /^#{1,3}\s+(.*)$/.exec(line);
    const item = /^[-*•](?:\s+(.*))?$/.exec(line);
    const remember = /^!\s*(.*)$/.exec(line);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ kind: 'heading', text: heading[1] });
    } else if (item) {
      flush();
      const last = blocks[blocks.length - 1];
      const text = item[1] ?? '';
      if (last?.kind === 'list') last.items.push(text);
      else blocks.push({ kind: 'list', items: [text] });
    } else if (remember && remember[1]) {
      flush();
      blocks.push({ kind: 'remember', text: remember[1] });
    } else para.push(line);
  }
  flush();
  return blocks;
}

export function cleanDraft(d: MyNoteDraft): MyNoteDraft {
  const grade = typeof d.grade === 'number' && d.grade >= 1 && d.grade <= 12 ? Math.round(d.grade) : null;
  return {
    title: d.title.trim().slice(0, NOTE_LIMITS.title),
    subject: d.subject.trim().slice(0, NOTE_LIMITS.subject),
    grade,
    body: d.body.slice(0, NOTE_LIMITS.body),
    color: NOTE_COLORS.includes(d.color) ? d.color : 'sari',
    linkedSlug: d.linkedSlug ? d.linkedSlug.slice(0, 160) : null,
  };
}

export function watchMyNotes(uid: string, next: (notes: MyNote[]) => void): () => void {
  return onSnapshot(
    query(collection(db, `users/${uid}/notes`), orderBy('updatedAt', 'desc')),
    (snap) => next(snap.docs.map((d) => ({ ...(d.data() as Omit<MyNote, 'id'>), id: d.id }))),
    () => next([])
  );
}

export async function getMyNote(uid: string, id: string): Promise<MyNote | null> {
  const snap = await getDoc(doc(db, `users/${uid}/notes/${id}`));
  return snap.exists() ? ({ ...(snap.data() as Omit<MyNote, 'id'>), id: snap.id } as MyNote) : null;
}

export async function saveMyNote(
  uid: string,
  id: string | null,
  draft: MyNoteDraft,
  createdAt?: number
): Promise<string> {
  const now = Date.now();
  const data = { ...cleanDraft(draft), createdAt: createdAt ?? now, updatedAt: now };
  if (!id) return (await addDoc(collection(db, `users/${uid}/notes`), data)).id;
  await setDoc(doc(db, `users/${uid}/notes/${id}`), data);
  return id;
}

export function removeMyNote(uid: string, id: string): Promise<void> {
  return deleteDoc(doc(db, `users/${uid}/notes/${id}`));
}
