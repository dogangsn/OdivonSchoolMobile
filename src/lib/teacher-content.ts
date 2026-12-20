import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { cleanSlide } from '@/shared/core/presentation';
import { sharedId } from '@/shared/core/shared-library';
import type { TeacherContent } from '@/shared/models/classroom';
import type { SharedContent, SharedKind } from '@/shared/models/shared-content';
import type { AppUser } from '@/shared/models/user';

/** Öğretmenin kendi testleri / eşleştirme setleri ve öğretmen kütüphanesi (web ClassroomService + SharedLibraryService). */

const clean = <T extends object>(obj: T): T =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;

export type ContentDraft = Omit<TeacherContent, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export function watchMyContent(uid: string, cb: (list: TeacherContent[]) => void, onError: (e: unknown) => void) {
  const q = query(collection(db, 'teacherContent'), where('ownerId', '==', uid), orderBy('updatedAt', 'desc'));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as TeacherContent), id: d.id }))), onError);
}

export async function contentById(id: string): Promise<TeacherContent | null> {
  const snap = await getDoc(doc(db, `teacherContent/${id}`));
  return snap.exists() ? { ...(snap.data() as TeacherContent), id: snap.id } : null;
}

export async function saveContent(uid: string, content: ContentDraft, id?: string): Promise<string> {
  const now = Date.now();
  if (id) {
    await updateDoc(doc(db, `teacherContent/${id}`), clean({ ...content, updatedAt: now }));
    return id;
  }
  const ref = doc(collection(db, 'teacherContent'));
  await setDoc(ref, clean({ ...content, ownerId: uid, createdAt: now, updatedAt: now }));
  return ref.id;
}

export const deleteContent = (id: string) => deleteDoc(doc(db, `teacherContent/${id}`));

// ------------------------------------------------------------------ kütüphane
export async function latestShared(): Promise<SharedContent[]> {
  const snap = await getDocs(query(collection(db, 'sharedContent'), orderBy('createdAt', 'desc'), limit(300)));
  return snap.docs.map((d) => d.data() as SharedContent);
}

export async function mySharedIds(uid: string): Promise<Set<string>> {
  const snap = await getDocs(query(collection(db, 'sharedContent'), where('ownerId', '==', uid)));
  return new Set(snap.docs.map((d) => (d.data() as SharedContent).id));
}

/** Test ya da eşleştirme setini kütüphanede paylaşır (varsa yeniler). */
export async function shareContent(user: AppUser, c: TeacherContent, description: string) {
  const now = Date.now();
  const kind = c.type;
  let data: SharedContent = {
    ownerId: user.uid,
    ownerName: (user.displayName || 'Öğretmen').slice(0, 80),
    school: (user.school || '').slice(0, 120),
    description: description.trim().slice(0, 500),
    updatedAt: now,
    id: sharedId(kind, c.id),
    kind,
    sourceId: c.id,
    title: c.title,
    subject: c.subject,
    grade: c.grade,
    ...(kind === 'quiz' ? { quizItems: c.quizItems ?? [] } : { pairs: c.pairs ?? [] }),
    itemCount: (kind === 'quiz' ? c.quizItems?.length : c.pairs?.length) ?? 0,
    copies: 0,
    createdAt: now,
  };
  const ref = doc(db, `sharedContent/${data.id}`);
  const prev = await getDoc(ref).catch(() => null);
  if (prev?.exists()) {
    const p = prev.data() as SharedContent;
    data = { ...data, copies: p.copies, createdAt: p.createdAt };
  }
  await setDoc(ref, data);
}

export const unshare = (id: string) => deleteDoc(doc(db, `sharedContent/${id}`));

/** Kütüphanedeki içeriği kendi içeriklerime / sunumlarıma kopyalar. */
export async function copyShared(user: AppUser, item: SharedContent): Promise<{ kind: SharedKind; id: string }> {
  let id: string;
  if (item.kind === 'deck') {
    const ref = doc(collection(db, 'presentations'));
    const now = Date.now();
    await setDoc(ref, {
      id: ref.id,
      ownerId: user.uid,
      title: item.title.trim().slice(0, 120),
      subject: item.subject,
      grade: item.grade,
      slides: (item.slides ?? []).map(cleanSlide),
      createdAt: now,
      updatedAt: now,
    });
    id = ref.id;
  } else {
    id = await saveContent(user.uid, {
      type: item.kind,
      title: item.title,
      subject: item.subject,
      grade: item.grade,
      ...(item.kind === 'quiz' ? { quizItems: item.quizItems ?? [] } : { pairs: item.pairs ?? [] }),
    });
  }
  if (item.ownerId !== user.uid)
    await updateDoc(doc(db, `sharedContent/${item.id}`), { copies: increment(1) }).catch(() => undefined);
  return { kind: item.kind, id };
}
