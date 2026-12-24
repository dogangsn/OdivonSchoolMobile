/**
 * Öğretmen soru bankası (web core/services/question-bank.ts ile aynı yollar):
 * teacherQuestions/{id}, havuz kopyası questions/t_<id> (taslak, admin onaylar).
 */
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { approvedQuestions } from '@/lib/read-cache';
import { toPoolQuestion } from '@/shared/core/question-criteria';
import type { Question } from '@/shared/models/question';
import {
  poolIdFor,
  type PoolState,
  type TeacherQuestion,
  type TeacherQuestionDraft,
} from '@/shared/models/teacher-question';
import type { AppUser } from '@/shared/models/user';

export function watchMyQuestions(uid: string, next: (l: TeacherQuestion[]) => void): () => void {
  return onSnapshot(
    query(collection(db, 'teacherQuestions'), where('ownerId', '==', uid)),
    (snap) =>
      next(
        snap.docs.map((d) => ({ ...(d.data() as TeacherQuestion), id: d.id })).sort((a, b) => b.updatedAt - a.updatedAt)
      ),
    () => next([])
  );
}

/** Öğretmenin havuzdaki kopyaları (taslak ya da onaylı). */
export function watchMyPoolCopies(uid: string, next: (l: Question[]) => void): () => void {
  return onSnapshot(
    query(collection(db, 'questions'), where('authorId', '==', uid)),
    (snap) => next(snap.docs.map((d) => ({ ...(d.data() as Question), id: d.id }))),
    () => next([])
  );
}

export function poolState(q: TeacherQuestion, copies: Map<string, Question>): PoolState {
  const copy = copies.get(poolIdFor(q.id));
  if (copy) return copy.reviewStatus === 'approved' ? 'approved' : 'pending';
  return q.poolSubmittedAt ? 'removed' : 'none';
}

export async function questionById(id: string): Promise<TeacherQuestion | null> {
  const snap = await getDoc(doc(db, `teacherQuestions/${id}`));
  return snap.exists() ? { ...(snap.data() as TeacherQuestion), id: snap.id } : null;
}

export async function saveQuestion(me: AppUser, draft: TeacherQuestionDraft, id?: string): Promise<TeacherQuestion> {
  const now = Date.now();
  const data = {
    ...draft,
    prompt: draft.prompt.trim(),
    options: draft.options.map((o) => o.trim()),
    explanation: draft.explanation.trim(),
  };
  if (id) {
    const prev = await questionById(id);
    const next: TeacherQuestion = {
      ...data,
      id,
      ownerId: me.uid,
      ownerName: (prev?.ownerName ?? me.displayName ?? 'Öğretmen').slice(0, 80),
      poolSubmittedAt: prev?.poolSubmittedAt ?? null,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };
    const { id: _id, ...rest } = next;
    await setDoc(doc(db, `teacherQuestions/${id}`), rest);
    return next;
  }
  const ref = doc(collection(db, 'teacherQuestions'));
  const created: TeacherQuestion = {
    ...data,
    id: ref.id,
    ownerId: me.uid,
    ownerName: (me.displayName || 'Öğretmen').slice(0, 80),
    poolSubmittedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const { id: _id, ...rest } = created;
  await setDoc(ref, rest);
  return created;
}

export async function submitToPool(q: TeacherQuestion): Promise<void> {
  const now = Date.now();
  await setDoc(doc(db, `questions/${poolIdFor(q.id)}`), toPoolQuestion(q, now));
  await updateDoc(doc(db, `teacherQuestions/${q.id}`), { poolSubmittedAt: now });
}

export async function withdrawFromPool(q: TeacherQuestion): Promise<void> {
  await deleteDoc(doc(db, `questions/${poolIdFor(q.id)}`));
  await updateDoc(doc(db, `teacherQuestions/${q.id}`), { poolSubmittedAt: null });
}

export async function deleteQuestion(q: TeacherQuestion, state: PoolState): Promise<void> {
  // Onay bekleyen kopya da gider; onaylı olan havuzda kalır.
  if (state === 'pending') await withdrawFromPool(q).catch(() => undefined);
  await deleteDoc(doc(db, `teacherQuestions/${q.id}`));
}

/** Benzer soru kontrolü için konunun onaylı soruları (önbellekli). */
export const approvedForCategory = (categoryId: string) => approvedQuestions(categoryId);
