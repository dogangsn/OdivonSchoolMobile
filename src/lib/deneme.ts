/**
 * Deneme Merkezi verisi (web core/services/deneme.ts ile aynı yollar):
 * users/{uid}/denemeler, denemeScores; havuzdan deneme kurma.
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { questionsForCategory } from '@/lib/study';
import {
  assemble,
  matchesSubjects,
  newDenemeDoc,
  rankScopes,
  type Assembled,
  type DenemeDoc,
  type DenemeScore,
  type DenemeTemplate,
  type PoolCategory,
  type RankPlace,
  type RankRow,
  type SessionSpec,
} from '@/shared/core/deneme';
import type { SeenMap } from '@/shared/core/question-rotation';
import { categoriesForGrade } from '@/shared/core/question-criteria';
import type { Question } from '@/shared/models/question';
import type { TestCategory } from '@/shared/models/test-category';

export type DenemeRow = DenemeDoc & { id: string };

/** Bir sınıfın denemesinin çektiği konular (lise: 9. sınıftan bu sınıfa kadar). */
export function denemeCategories(all: TestCategory[], grade: number): TestCategory[] {
  if (grade === 0) return all.filter((c) => c.level === 'kpss');
  if (grade >= 9) return all.filter((c) => c.level === 'lise' && (!c.grades?.length || c.grades.some((g) => g <= grade)));
  return categoriesForGrade(all, grade);
}

async function allCategories(): Promise<TestCategory[]> {
  const snap = await getDocs(collection(db, 'categories'));
  return snap.docs.map((d) => ({ ...(d.data() as TestCategory), id: d.id }));
}

async function seenMap(uid: string, categoryId: string): Promise<SeenMap> {
  try {
    const snap = await getDoc(doc(db, `users/${uid}/seenQuestions/${categoryId}`));
    return (snap.data()?.['q'] as SeenMap | undefined) ?? {};
  } catch {
    return {};
  }
}

async function pool(sessions: SessionSpec[], grade: number, uid: string): Promise<PoolCategory[]> {
  const all = await allCategories();
  const subjects = sessions.flatMap((s) => s.sections.flatMap((x) => x.parts.flatMap((p) => p.subjects)));
  const ids = new Set(sessions.flatMap((s) => s.sections.flatMap((x) => x.parts.flatMap((p) => p.categoryIds ?? []))));
  const cats = denemeCategories(all, grade).filter((c) => ids.has(c.id) || matchesSubjects(c.subject, subjects));
  const list = await Promise.all(
    cats.map(async (c): Promise<PoolCategory> => {
      const [qs, seen] = await Promise.all([questionsForCategory(c.id).catch(() => [] as Question[]), seenMap(uid, c.id)]);
      return { id: c.id, subject: c.subject, topic: c.topic, order: c.order ?? 0, questions: qs.map((q) => ({ id: q.id })), seen };
    })
  );
  return list.filter((c) => c.questions.length > 0);
}

export async function buildDeneme(t: DenemeTemplate, uid: string): Promise<Assembled> {
  return assemble(t.sessions, await pool(t.sessions, t.grade, uid));
}

export async function createDeneme(uid: string, t: DenemeTemplate, a: Assembled): Promise<string> {
  const ref = await addDoc(collection(db, `users/${uid}/denemeler`), newDenemeDoc(t, a, Date.now()));
  return ref.id;
}

export async function getDeneme(uid: string, id: string): Promise<DenemeDoc | null> {
  const snap = await getDoc(doc(db, `users/${uid}/denemeler/${id}`));
  return snap.exists() ? (snap.data() as DenemeDoc) : null;
}

export async function updateDeneme(uid: string, id: string, patch: Partial<DenemeDoc>): Promise<void> {
  await updateDoc(doc(db, `users/${uid}/denemeler/${id}`), patch as Record<string, unknown>);
}

export async function removeDeneme(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, `users/${uid}/denemeler/${id}`));
}

export async function denemeHistory(uid: string, n = 30): Promise<DenemeRow[]> {
  const snap = await getDocs(query(collection(db, `users/${uid}/denemeler`), orderBy('createdAt', 'desc'), limit(n)));
  return snap.docs.map((d) => ({ ...(d.data() as DenemeDoc), id: d.id }));
}

export async function publishScore(score: DenemeScore): Promise<void> {
  await setDoc(doc(db, `denemeScores/${score.templateId}_${score.uid}`), score);
}

export async function denemeRanks(templateId: string, net: number, place: RankPlace): Promise<RankRow[]> {
  const col = collection(db, 'denemeScores');
  const rows = await Promise.all(
    rankScopes(place).map(async (scope) => {
      const base: QueryConstraint[] = [where('templateId', '==', templateId)];
      if (scope.field && scope.value) base.push(where(scope.field, '==', scope.value));
      try {
        const [above, all] = await Promise.all([
          getCountFromServer(query(col, ...base, where('net', '>', net))),
          getCountFromServer(query(col, ...base)),
        ]);
        return { scope, rank: above.data().count + 1, of: Math.max(1, all.data().count) } as RankRow;
      } catch {
        return null;
      }
    })
  );
  return rows.filter((r): r is RankRow => !!r);
}
