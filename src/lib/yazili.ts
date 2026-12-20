/**
 * Okul Yazılısı verisi (web core/services/yazili.ts ile aynı yollar):
 * users/{uid}/yazililar; seçilen ünitelerden kağıt kurma.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { loadSeen, questionsForCategory } from '@/lib/study';
import { categoriesForGrade } from '@/shared/core/question-criteria';
import {
  buildYazili,
  newYaziliDoc,
  type YaziliDoc,
  type YaziliDraft,
  type YaziliPoolCategory,
} from '@/shared/core/yazili';
import type { Question } from '@/shared/models/question';
import type { TestCategory } from '@/shared/models/test-category';

export type YaziliRow = YaziliDoc & { id: string };
const SCHOOL_KEY = 'odv-yazili-school';

/** Öğrencinin kendi sınıfının üniteleri (okul yazılısı yalnız o yılı kapsar). */
export function yaziliCategories(all: TestCategory[], grade: number): TestCategory[] {
  if (grade >= 9) {
    return all
      .filter((c) => c.level === 'lise' && (!c.grades?.length || c.grades.includes(grade)))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }
  return categoriesForGrade(all, grade)
    .filter((c) => c.level !== 'okuloncesi')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function loadYaziliCategories(grade: number): Promise<TestCategory[]> {
  const snap = await getDocs(collection(db, 'categories'));
  return yaziliCategories(
    snap.docs.map((d) => ({ ...(d.data() as TestCategory), id: d.id })),
    grade
  );
}

/** Seçilen ünitelerin onaylı sorularından kağıt taslağı (kaydedilmez). */
export async function buildYaziliDraft(
  cats: TestCategory[],
  uid: string,
  test: number,
  klasik: number
): Promise<YaziliDraft> {
  const pool = await Promise.all(
    cats.map(async (c): Promise<YaziliPoolCategory> => {
      const [qs, seen] = await Promise.all([
        questionsForCategory(c.id).catch(() => [] as Question[]),
        loadSeen(uid, c.id),
      ]);
      return { id: c.id, name: c.topic, order: c.order ?? 0, questions: qs, seen };
    })
  );
  return buildYazili(pool, test, klasik);
}

export async function createYazili(
  uid: string,
  meta: { title: string; term: string; school: string; grade: number; subject: string; minutes: number },
  draft: YaziliDraft
): Promise<string> {
  const ref = await addDoc(collection(db, `users/${uid}/yazililar`), newYaziliDoc(meta, draft, Date.now()));
  return ref.id;
}

export async function getYazili(uid: string, id: string): Promise<YaziliDoc | null> {
  const snap = await getDoc(doc(db, `users/${uid}/yazililar/${id}`));
  return snap.exists() ? (snap.data() as YaziliDoc) : null;
}

export async function updateYazili(uid: string, id: string, patch: Partial<YaziliDoc>): Promise<void> {
  await updateDoc(doc(db, `users/${uid}/yazililar/${id}`), patch as Record<string, unknown>);
}

export async function removeYazili(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, `users/${uid}/yazililar/${id}`));
}

export async function yaziliHistory(uid: string, n = 30): Promise<YaziliRow[]> {
  const snap = await getDocs(query(collection(db, `users/${uid}/yazililar`), orderBy('createdAt', 'desc'), limit(n)));
  return snap.docs.map((d) => ({ ...(d.data() as YaziliDoc), id: d.id }));
}

export async function savedSchool(): Promise<string> {
  return (await AsyncStorage.getItem(SCHOOL_KEY).catch(() => null)) ?? '';
}

export function rememberSchool(name: string): void {
  void AsyncStorage.setItem(SCHOOL_KEY, name).catch(() => undefined);
}
