/**
 * Öğretmen soru bankası (web core/services/question-bank.ts ile aynı yollar):
 * teacherQuestions/{id}, havuz kopyası questions/t_<id> (taslak, admin onaylar).
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { approvedQuestions } from '@/lib/read-cache';
import { toPoolQuestion } from '@/shared/core/question-criteria';
import type { Assignment } from '@/shared/models/classroom';
import type { Question } from '@/shared/models/question';
import {
  poolIdFor,
  type ExamKey,
  type ExamQuestion,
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

// ------------------------------------------------------------------ sınav

export interface ExamItem {
  question: ExamQuestion;
  correct: number;
  explanation: string;
  /** Seçicideki anahtar: `b:<bankId>` ya da `p:<poolId>`. */
  ref: string;
}

export interface NewExam {
  title: string;
  subject: string;
  dueAt: number | null;
  timeLimitMin: number;
  showAnswers: boolean;
  shuffle: boolean;
  items: ExamItem[];
}

function clean<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function bankItem(q: TeacherQuestion): ExamItem {
  return {
    ref: `b:${q.id}`,
    correct: q.correctIndex,
    explanation: q.explanation,
    question: {
      prompt: q.prompt,
      options: [...q.options],
      subject: q.subject,
      categoryId: q.categoryId,
      topic: q.topic,
      outcomeCode: q.outcomeCode,
      poolId: null,
    },
  };
}

export function poolItem(q: Question, topic: string | null): ExamItem {
  const options = [...q.options].sort((a, b) => a.id.localeCompare(b.id));
  return {
    ref: `p:${q.id}`,
    correct: Math.max(
      0,
      options.findIndex((o) => o.id === q.correctOptionId)
    ),
    explanation: q.explanation ?? '',
    question: {
      prompt: q.prompt,
      options: options.map((o) => o.text),
      subject: q.subject ?? '',
      categoryId: q.categoryId,
      topic,
      outcomeCode: q.outcomeCode ?? null,
      poolId: q.id,
    },
  };
}

/** Web createExam ile aynı: her sınıfa assignments/{id} + examKey/key (tek batch). */
export async function createExam(me: AppUser, classIds: string[], exam: NewExam): Promise<void> {
  const now = Date.now();
  for (const classId of classIds) {
    const batch = writeBatch(db);
    const ref = doc(collection(db, `classes/${classId}/assignments`));
    const assignment: Omit<Assignment, 'id'> = clean({
      classId,
      teacherId: me.uid,
      kind: 'exam' as const,
      title: exam.title.slice(0, 120),
      subject: exam.subject.slice(0, 60),
      dueAt: exam.dueAt,
      createdAt: now,
      examQuestions: exam.items.map((i) => i.question),
      questionCount: exam.items.length,
      timeLimitMin: exam.timeLimitMin,
      showAnswers: exam.showAnswers,
      shuffle: exam.shuffle,
    });
    const key: ExamKey = {
      correct: exam.items.map((i) => i.correct),
      explanations: exam.items.map((i) => i.explanation.slice(0, 1000)),
    };
    batch.set(ref, assignment);
    batch.set(doc(db, `classes/${classId}/assignments/${ref.id}/examKey/key`), key);
    await batch.commit();
  }
}
