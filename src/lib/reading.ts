import { doc, getDoc, setDoc } from 'firebase/firestore';

import { nextReadingSummary, type ReadingSession, type ReadingSummary } from '@/shared/games/reading-summary';
import type { AppUser } from '@/shared/models/user';

import { db } from './firebase';

/** Sesli Okuma Koçu: öğretmen için sınıf özeti classes/{classId}/reading/{uid} (web ReadingService.record). */
export async function recordReading(user: AppUser, session: ReadingSession) {
  await Promise.all(
    (user.classIds ?? []).map(async (classId) => {
      const ref = doc(db, `classes/${classId}/reading/${user.uid}`);
      try {
        const snap = await getDoc(ref);
        const prev = snap.exists() ? (snap.data() as ReadingSummary) : null;
        await setDoc(ref, nextReadingSummary(prev, user, session));
      } catch {
        /* sınıf özeti kaydedilemedi */
      }
    })
  );
}
