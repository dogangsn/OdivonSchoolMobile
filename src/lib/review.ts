import { collection, getCountFromServer, query, where } from 'firebase/firestore';

import { db } from './firebase';

/**
 * Bugün tekrar zamanı gelmiş kart sayısı (users/{uid}/reviewCards, dueAt <= şimdi).
 * Sayım sorgusu 1000 belge başına tek okuma sayılır (Firestore kotası).
 */
export async function dueReviewCount(uid: string, now = Date.now()): Promise<number> {
  const q = query(collection(db, `users/${uid}/reviewCards`), where('dueAt', '<=', now));
  const snap = await getCountFromServer(q);
  return snap.data().count;
}
