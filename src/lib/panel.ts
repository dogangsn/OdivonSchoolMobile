/**
 * Öğrenci panelinin okumaları (web: WeeklyLeagueService.leaderboard$,
 * QuestionFeedbackService bookmarks, FirestoreService.attemptsForUser).
 */
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, setDoc, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { isoWeekId, rankLeagueEntries, type LeagueTier, type WeeklyLeagueEntry } from '@/shared/core/weekly-league';
import type { Question } from '@/shared/models/question';
import type { TestAttempt } from '@/shared/models/test-attempt';

export interface BookmarkedQuestion {
  questionId: string;
  categoryId: string;
  subject: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  savedAt: number;
}

export function watchLeague(
  tier: LeagueTier,
  next: (l: WeeklyLeagueEntry[]) => void,
  weekId = isoWeekId()
): () => void {
  const q = query(
    collection(db, `weeklyLeagues/${weekId}/entries`),
    where('tier', '==', tier),
    orderBy('weeklyXp', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => next(rankLeagueEntries(snap.docs.map((d) => d.data() as WeeklyLeagueEntry))),
    () => next([])
  );
}

export function watchAttempts(uid: string, next: (l: TestAttempt[]) => void, max = 100): () => void {
  const q = query(collection(db, 'testAttempts'), where('userId', '==', uid), orderBy('startedAt', 'desc'), limit(max));
  return onSnapshot(
    q,
    (snap) => next(snap.docs.map((d) => ({ ...(d.data() as TestAttempt), id: d.id }))),
    () => next([])
  );
}

export function watchBookmarks(uid: string, next: (l: BookmarkedQuestion[]) => void): () => void {
  const q = query(collection(db, `users/${uid}/bookmarks`), orderBy('savedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => next(snap.docs.map((d) => d.data() as BookmarkedQuestion)),
    () => next([])
  );
}

export async function saveBookmark(uid: string, question: Question): Promise<void> {
  const data: BookmarkedQuestion = {
    questionId: question.id,
    categoryId: question.categoryId,
    subject: question.subject ?? '',
    prompt: question.prompt.slice(0, 1000),
    options: (question.options ?? []).slice(0, 5).map((o) => ({ id: o.id, text: o.text.slice(0, 300) })),
    correctOptionId: question.correctOptionId,
    explanation: (question.explanation ?? '').slice(0, 1000),
    savedAt: Date.now(),
  };
  await setDoc(doc(db, `users/${uid}/bookmarks/${question.id}`), data);
}

export async function removeBookmark(uid: string, questionId: string): Promise<void> {
  await deleteDoc(doc(db, `users/${uid}/bookmarks/${questionId}`));
}
