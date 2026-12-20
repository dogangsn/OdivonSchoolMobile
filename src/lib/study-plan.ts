import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { dueCards } from '@/shared/core/learning';
import { weekOf } from '@/shared/core/mock-exam';
import { categoriesForGrade } from '@/shared/core/question-criteria';
import { buildStudyPlan, type StudyPlan } from '@/shared/core/study-plan';
import { localDay } from '@/shared/games/scoring';
import type { OutcomeStatsDoc, ReviewCard } from '@/shared/models/learning';
import type { TestAttempt } from '@/shared/models/test-attempt';
import type { TestCategory } from '@/shared/models/test-category';
import type { AppUser } from '@/shared/models/user';

import { db } from './firebase';
import { noteIndex } from './notebook';

export interface SavedPlan extends StudyPlan {
  done: string[];
}

/** Kişisel çalışma programı users/{uid}/plan/current (web StudyPlanService ile aynı). */
const ref = (uid: string) => doc(db, `users/${uid}/plan/current`);

export async function currentPlan(user: AppUser): Promise<SavedPlan | null> {
  const existing = await getDoc(ref(user.uid))
    .then((s) => (s.exists() ? (s.data() as SavedPlan) : null))
    .catch(() => null);
  const today = localDay(new Date());
  if (existing && existing.days.some((d) => d.date >= today)) return existing;
  return generatePlan(user);
}

export async function generatePlan(user: AppUser): Promise<SavedPlan | null> {
  const grade = user.grade ?? 0;
  if (!grade) return null;
  const [all, outcomes, cards, attempts, index] = await Promise.all([
    getDocs(collection(db, 'categories')).then((s) => s.docs.map((d) => ({ ...(d.data() as TestCategory), id: d.id }))),
    getDoc(doc(db, `users/${user.uid}/learning/outcomes`))
      .then((s) => (s.data() as OutcomeStatsDoc | undefined) ?? null)
      .catch(() => null),
    getDocs(collection(db, `users/${user.uid}/reviewCards`))
      .then((s) => s.docs.map((d) => d.data() as ReviewCard))
      .catch(() => [] as ReviewCard[]),
    getDocs(
      query(collection(db, 'testAttempts'), where('userId', '==', user.uid), orderBy('startedAt', 'desc'), limit(300))
    )
      .then((s) => s.docs.map((d) => d.data() as TestAttempt))
      .catch(() => [] as TestAttempt[]),
    noteIndex().catch(() => []),
  ]);
  const categories = categoriesForGrade(all, grade).filter((c) => c.level !== 'kpss');
  const norm = (s: string) => s.toLocaleLowerCase('tr').trim();
  const noteSlugs = new Map<string, string>();
  for (const c of categories) {
    const n = index.find(
      (x) => x.grade === grade && norm(x.subject) === norm(c.subject) && norm(x.title) === norm(c.topic)
    );
    if (n) noteSlugs.set(c.id, n.slug);
  }
  const plan = buildStudyPlan(
    {
      grade,
      categories,
      stats: Object.values(outcomes?.outcomes ?? {}),
      dueReview: dueCards(cards, Date.now(), 999).length,
      attempted: new Set(attempts.map((a) => a.categoryId)),
      noteSlugs,
      start: new Date(),
    },
    weekOf()
  );
  const saved: SavedPlan = { ...plan, done: [] };
  await setDoc(ref(user.uid), saved);
  return saved;
}

export async function setPlanDone(uid: string, done: string[]) {
  await updateDoc(ref(uid), { done: done.slice(-200) });
}

/** Testi çözülmüş kategoriler, gün gün (test görevleri kendiliğinden işaretlenir). */
export async function testedByDay(uid: string, since: number): Promise<Map<string, Set<string>>> {
  const snap = await getDocs(
    query(
      collection(db, 'testAttempts'),
      where('userId', '==', uid),
      where('startedAt', '>=', since),
      orderBy('startedAt', 'desc'),
      limit(200)
    )
  );
  const out = new Map<string, Set<string>>();
  for (const d of snap.docs) {
    const a = d.data() as TestAttempt;
    const day = localDay(new Date(a.startedAt));
    out.set(day, (out.get(day) ?? new Set()).add(a.categoryId));
  }
  return out;
}
