import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, where } from 'firebase/firestore';

import { bookwormSummary, type BookDraft, type BookEntry, type BookwormSummary } from '@/shared/games/bookworm';
import type { Classroom } from '@/shared/models/classroom';
import type { AppUser } from '@/shared/models/user';

import { db } from './firebase';

/**
 * Okuma Kurdu (web BookwormService): öğrencinin kitap listesi users/{uid}/books,
 * sınıf haritası için özet classes/{classId}/bookworm/{uid}. Yazımlar web ile aynı.
 */
export function watchMyBooks(uid: string, cb: (books: BookEntry[]) => void) {
  const q = query(collection(db, `users/${uid}/books`), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as BookEntry), id: d.id }))),
    () => cb([])
  );
}

export async function addBook(user: AppUser, book: BookDraft, current: BookEntry[]) {
  const createdAt = Date.now();
  const ref = await addDoc(collection(db, `users/${user.uid}/books`), { ...book, createdAt });
  await syncClasses(user, [{ ...book, id: ref.id, createdAt }, ...current]);
}

export async function removeBook(user: AppUser, id: string, current: BookEntry[]) {
  await deleteDoc(doc(db, `users/${user.uid}/books/${id}`));
  await syncClasses(
    user,
    current.filter((b) => b.id !== id)
  );
}

export function watchClassBookworms(classId: string, cb: (rows: BookwormSummary[]) => void) {
  return onSnapshot(
    collection(db, `classes/${classId}/bookworm`),
    (s) => cb(s.docs.map((d) => d.data() as BookwormSummary)),
    () => cb([])
  );
}

/** Öğrencinin sınıfları (arşivliler hariç) ya da öğretmenin açık sınıfları. */
export function watchBookwormClasses(user: AppUser, student: boolean, cb: (list: Classroom[]) => void) {
  if (!student) {
    const q = query(collection(db, 'classes'), where('teacherId', '==', user.uid));
    return onSnapshot(
      q,
      (s) => cb(s.docs.map((d) => ({ ...(d.data() as Classroom), id: d.id })).filter((c) => !c.archived)),
      () => cb([])
    );
  }
  const ids = user.classIds ?? [];
  const found = new Map<string, Classroom | null>();
  const emit = () => cb(ids.map((id) => found.get(id)).filter((c): c is Classroom => !!c && !c.archived));
  if (!ids.length) {
    cb([]);
    return () => undefined;
  }
  const unsubs = ids.map((id) =>
    onSnapshot(
      doc(db, `classes/${id}`),
      (s) => {
        found.set(id, s.exists() ? { ...(s.data() as Classroom), id: s.id } : null);
        emit();
      },
      () => {
        found.set(id, null);
        emit();
      }
    )
  );
  return () => unsubs.forEach((u) => u());
}

async function syncClasses(user: AppUser, books: BookEntry[]) {
  const summary = bookwormSummary(user.uid, user.displayName || '', books, Date.now());
  await Promise.all(
    (user.classIds ?? []).map((classId) =>
      setDoc(doc(db, `classes/${classId}/bookworm/${user.uid}`), summary).catch(() => undefined)
    )
  );
}
