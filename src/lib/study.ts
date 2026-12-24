/**
 * Test çözme, akıllı tekrar ve oyun sonuçlarının Firestore yazımları.
 * Web'deki FirestoreService, SeenQuestionsService, LearningService,
 * GameProgressService, ClassroomService.recordProgress/recordLeague ve
 * WeeklyLeagueService.recordXp ile aynı yollara aynı alanları yazar; kurallar
 * (firestore.rules) ikisini de aynı şekilde denetler.
 */
import {
  addDoc,
  collection,
  doc,
  documentId,
  getCountFromServer,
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
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { allCategories, approvedQuestions } from '@/lib/read-cache';
import { applyStudy, FREE_MAX_FREEZES, PREMIUM_MAX_FREEZES, type DailyResult } from '@/shared/core/daily-goal';
import { isUnlimited } from '@/shared/core/entitlements';
import { nextCard, outcomeDeltas } from '@/shared/core/learning';
import { isoWeekKey } from '@/shared/core/live-scoring';
import {
  pickRotating,
  seenUpdates,
  type RotationPick,
  type SeenAnswer,
  type SeenMap,
} from '@/shared/core/question-rotation';
import { entryFromOutcome } from '@/shared/core/tracking';

type ProgressEntry = ReturnType<typeof entryFromOutcome>;
import { isoWeekId, tierForTotalXp, type WeeklyLeagueEntry } from '@/shared/core/weekly-league';
import type { GameOutcome, GameResultDoc, GameReward } from '@/shared/games/game-models';
import { levelForXp, levelProgress, newBadges, xpForOutcome } from '@/shared/games/scoring';
import type {
  AnsweredPoolQuestion,
  OutcomeStat,
  OutcomeStatsDoc,
  RadarStatus,
  ReviewCard,
  WrongReason,
  WrongSource,
} from '@/shared/models/learning';
import type { Question } from '@/shared/models/question';
import type { TestAttempt } from '@/shared/models/test-attempt';
import type { TestCategory } from '@/shared/models/test-category';
import type { AppUser } from '@/shared/models/user';

export const QUESTIONS_PER_TEST = 10;
const MAX_SAVED_MISTAKES = 20;

// ---------------------------------------------------------------- kategoriler

/** Kategoriler tek belgelik katalogdan, 12 saat önbellekli (bkz. read-cache.ts). */
export async function categoriesByLevel(level: string): Promise<TestCategory[]> {
  return (await allCategories()).filter((c) => c.level === level).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function categoryById(id: string): Promise<TestCategory | null> {
  return (await allCategories()).find((c) => c.id === id) ?? null;
}

// ---------------------------------------------------------------- sorular

export function shuffle<T>(list: T[]): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Konudan rastgele `count` soru; havuz 6 saat telefonda tutulur. */
export async function questionsForCategory(categoryId: string, count = Number.MAX_SAFE_INTEGER): Promise<Question[]> {
  return shuffle(await approvedQuestions(categoryId)).slice(0, count);
}

export async function questionsByIds(ids: string[]): Promise<Question[]> {
  const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, `questions/${id}`)).catch(() => null)));
  return snaps.filter((s) => !!s && s.exists()).map((s) => ({ ...(s!.data() as Question), id: s!.id }));
}

// ---------------------------------------------------------------- soru rotasyonu

export async function loadSeen(uid: string, categoryId: string): Promise<SeenMap> {
  if (!uid) return {}; // misafir: çözülenler kaydedilmez
  try {
    const snap = await getDoc(doc(db, `users/${uid}/seenQuestions/${categoryId}`));
    return (snap.data()?.['q'] as SeenMap | undefined) ?? {};
  } catch {
    return {};
  }
}

/** Önce çözülmemiş sorular; havuz bittiyse yanlışlar ve en eski görülenler. */
export async function pickQuestions(
  uid: string,
  categoryId: string,
  count = QUESTIONS_PER_TEST
): Promise<RotationPick<Question>> {
  const [pool, seen] = await Promise.all([questionsForCategory(categoryId), loadSeen(uid, categoryId)]);
  return pickRotating(pool, seen, count);
}

export async function recordSeen(uid: string, answers: SeenAnswer[]): Promise<void> {
  const now = Date.now();
  const updates = seenUpdates(answers, now);
  await Promise.all(
    [...updates].map(([cat, q]) =>
      setDoc(doc(db, `users/${uid}/seenQuestions/${cat}`), { q, updatedAt: now }, { merge: true }).catch(
        () => undefined
      )
    )
  );
}

// ---------------------------------------------------------------- test denemeleri

export async function attemptsCountSince(userId: string, since: number): Promise<number> {
  const snap = await getCountFromServer(
    query(
      collection(db, 'testAttempts'),
      where('userId', '==', userId),
      where('startedAt', '>=', since),
      orderBy('startedAt', 'desc')
    )
  );
  return snap.data().count;
}

export async function saveAttempt(attempt: Omit<TestAttempt, 'id'>): Promise<void> {
  await addDoc(collection(db, 'testAttempts'), attempt);
}

export async function recentAttempts(userId: string, max = 20): Promise<TestAttempt[]> {
  const snap = await getDocs(
    query(collection(db, 'testAttempts'), where('userId', '==', userId), orderBy('startedAt', 'desc'), limit(max))
  );
  return snap.docs.map((d) => ({ ...(d.data() as TestAttempt), id: d.id }));
}

// ---------------------------------------------------------------- XP, seri, ligler

export function maxFreezesFor(user: AppUser | null | undefined): number {
  return isUnlimited(user) ? PREMIUM_MAX_FREEZES : FREE_MAX_FREEZES;
}

/** Konu testi XP'si: doğru başına 3 (kuralların yazım sınırı içinde). */
export function xpForTest(correct: number): number {
  return Math.max(2, Math.min(150, correct * 3));
}

export async function recordProgress(user: AppUser, entry: ProgressEntry, streakDays: number): Promise<void> {
  const classIds = user.classIds ?? [];
  if (classIds.length === 0 || !(entry.total > 0)) return;
  const now = Date.now();
  const data = {
    uid: user.uid,
    displayName: user.displayName,
    lastActiveAt: now,
    streakDays,
    activities: increment(1),
    answered: increment(entry.total),
    correct: increment(entry.correct),
    topics: {
      [entry.key]: {
        label: entry.label.slice(0, 120),
        subject: entry.subject.slice(0, 60),
        correct: increment(entry.correct),
        total: increment(entry.total),
        lastAt: now,
      },
    },
  };
  await Promise.all(
    classIds.map((classId) =>
      setDoc(doc(db, `classes/${classId}/progress/${user.uid}`), data, { merge: true }).catch(() => undefined)
    )
  );
}

async function recordLeague(user: AppUser, xpGained: number): Promise<void> {
  const classIds = user.classIds ?? [];
  if (classIds.length === 0 || xpGained <= 0) return;
  const week = isoWeekKey(Date.now());
  const gain = Math.min(600, Math.round(xpGained));
  await Promise.all(
    classIds.map(async (classId) => {
      const ref = doc(db, `classes/${classId}/league/${user.uid}`);
      try {
        const snap = await getDoc(ref);
        const prev = snap.exists() ? (snap.data() as { week: string; xp: number }) : null;
        await setDoc(ref, {
          uid: user.uid,
          displayName: (user.displayName || 'Öğrenci').slice(0, 80),
          week,
          xp: prev?.week === week ? prev.xp + gain : gain,
        });
      } catch {
        /* lig yazılamadı: bir sonraki etkinlikte tekrar denenir */
      }
    })
  );
}

async function recordWeeklyXp(user: AppUser, deltaXp: number, newTotalXp: number): Promise<void> {
  if (!user?.uid || deltaXp <= 0) return;
  const ref = doc(db, `weeklyLeagues/${isoWeekId()}/entries/${user.uid}`);
  const snap = await getDoc(ref);
  const prev = snap.exists() ? (snap.data() as Partial<WeeklyLeagueEntry>) : null;
  const entry: WeeklyLeagueEntry = {
    uid: user.uid,
    name: (user.displayName || 'Öğrenci').slice(0, 40),
    grade: user.grade ?? null,
    tier: tierForTotalXp(newTotalXp),
    weeklyXp: Math.min(50_000, (prev?.weeklyXp ?? 0) + Math.min(600, Math.round(deltaXp))),
    totalXp: Math.max(0, Math.round(newTotalXp)),
    updatedAt: Date.now(),
  };
  await setDoc(ref, entry);
}

/** Bitmiş konu testi: XP, seri ve günlük hedef. */
export async function recordStudy(
  user: AppUser,
  answered: number,
  correct: number
): Promise<{ daily: DailyResult; xpGained: number } | null> {
  const daily = applyStudy(user, answered, new Date(), maxFreezesFor(user));
  const xpGained = xpForTest(correct);
  try {
    const nextXp = (user.xp ?? 0) + xpGained;
    await updateDoc(doc(db, `users/${user.uid}`), { xp: nextXp, ...daily.update });
    void recordLeague(user, xpGained).catch(() => undefined);
    void recordWeeklyXp(user, xpGained, nextXp).catch(() => undefined);
    return { daily, xpGained };
  } catch (err) {
    console.warn('[study] recordStudy', err);
    return null;
  }
}

/** Bitmiş oyun/tekrar turu: sonucu yazar, XP + seri + rozet verir. */
export async function completeGame(user: AppUser, outcome: GameOutcome): Promise<GameReward> {
  const xpGained = xpForOutcome(outcome);
  const now = new Date();
  const xpTotal = (user.xp ?? 0) + xpGained;
  const daily = applyStudy(user, outcome.total, now, maxFreezesFor(user));
  const streakDays = daily.update.streakDays;
  const owned = user.badges ?? [];
  const earned = newBadges({ outcome, xpTotal, streakDays }, owned);
  const reward: GameReward = {
    xpGained,
    xpTotal,
    level: levelForXp(xpTotal),
    levelProgress: levelProgress(xpTotal),
    streakDays,
    newBadges: earned,
    saved: false,
    daily,
  };
  const { meta: _meta, ...rest } = outcome;
  const result: GameResultDoc = {
    ...rest,
    mistakes: outcome.mistakes.slice(0, MAX_SAVED_MISTAKES),
    userId: user.uid,
    createdAt: now.getTime(),
  };
  if (result.categoryId === undefined) delete result.categoryId;
  try {
    await addDoc(collection(db, 'gameResults'), result);
    await updateDoc(doc(db, `users/${user.uid}`), {
      xp: xpTotal,
      ...daily.update,
      badges: [...owned, ...earned.map((b) => b.id)],
    });
    reward.saved = true;
  } catch (err) {
    console.warn('[study] completeGame', err);
  }
  await Promise.all([
    recordProgress(user, entryFromOutcome(outcome), streakDays),
    reward.saved ? recordLeague(user, xpGained) : Promise.resolve(),
    reward.saved ? recordWeeklyXp(user, xpGained, xpTotal).catch(() => undefined) : Promise.resolve(),
  ]);
  return reward;
}

// ---------------------------------------------------------------- akıllı tekrar

export function watchReviewCards(uid: string, next: (cards: ReviewCard[]) => void): () => void {
  return onSnapshot(
    collection(db, `users/${uid}/reviewCards`),
    (snap) => next(snap.docs.map((d) => d.data() as ReviewCard)),
    () => next([])
  );
}

export function watchOutcomeStats(uid: string, next: (stats: OutcomeStat[]) => void): () => void {
  return onSnapshot(
    doc(db, `users/${uid}/learning/outcomes`),
    (snap) => next(Object.values((snap.data() as OutcomeStatsDoc | undefined)?.outcomes ?? {})),
    () => next([])
  );
}

export function answeredPool(q: Question, correct: boolean, chosen?: string | null): AnsweredPoolQuestion {
  return {
    ...(chosen !== undefined ? { chosen } : {}),
    questionId: q.id,
    categoryId: q.categoryId,
    subject: q.subject ?? '',
    outcomeCode: q.outcomeCode?.trim() || null,
    correct,
  };
}

/** Test/tekrar sonrası: tekrar kartları, kazanım toplamları, öğretmen kazanım sütunları. Hata fırlatmaz. */
export async function recordLearning(
  user: AppUser,
  answers: AnsweredPoolQuestion[],
  source?: WrongSource
): Promise<void> {
  if (answers.length === 0) return;
  void recordSeen(
    user.uid,
    answers.filter((a) => !a.noCard)
  );
  try {
    const now = Date.now();
    // Yalnızca cevaplanan soruların kartları okunur (tüm deste değil: her testte yüzlerce okuma).
    const ids = [...new Set(answers.filter((a) => !a.noCard).map((a) => a.questionId))];
    const byId = new Map<string, ReviewCard>();
    for (let i = 0; i < ids.length; i += 30) {
      const part = ids.slice(i, i + 30);
      const snap = await getDocs(
        query(collection(db, `users/${user.uid}/reviewCards`), where(documentId(), 'in', part))
      );
      for (const d of snap.docs) byId.set(d.id, d.data() as ReviewCard);
    }
    const batch = writeBatch(db);
    let writes = 0;
    for (const a of answers) {
      if (a.noCard) continue;
      const ref = doc(db, `users/${user.uid}/reviewCards/${a.questionId}`);
      const change = nextCard(byId.get(a.questionId) ?? null, a, now, source);
      if (change.kind === 'save') {
        batch.set(ref, change.card);
        writes++;
      } else if (change.kind === 'retire') {
        batch.delete(ref);
        writes++;
      }
    }
    const deltas = outcomeDeltas(answers);
    if (deltas.size) {
      const outcomes: Record<string, unknown> = {};
      const classOutcomes: Record<string, unknown> = {};
      for (const [key, d] of deltas) {
        outcomes[key] = {
          code: d.code,
          categoryId: d.categoryId,
          correct: increment(d.correct),
          total: increment(d.total),
          lastAt: now,
        };
        classOutcomes[key] = { code: d.code, correct: increment(d.correct), total: increment(d.total) };
      }
      batch.set(doc(db, `users/${user.uid}/learning/outcomes`), { outcomes, updatedAt: now }, { merge: true });
      await batch.commit();
      await Promise.all(
        (user.classIds ?? []).map((classId) =>
          setDoc(
            doc(db, `classes/${classId}/progress/${user.uid}`),
            { outcomes: classOutcomes, lastActiveAt: now },
            { merge: true }
          ).catch(() => undefined)
        )
      );
      return;
    }
    if (writes) await batch.commit();
  } catch (err) {
    console.warn('[study] review cards not saved', err);
  }
}

/** Yanlış Tespit Radarı: öğrencinin karttaki kararı, nedeni ya da ters iz sürme kökü. */
export async function markCard(
  uid: string,
  questionId: string,
  patch: { status?: RadarStatus; reason?: WrongReason; root?: string | null; rootText?: string | null }
): Promise<void> {
  const clean: Record<string, unknown> = { updatedAt: Date.now() };
  for (const [k, v] of Object.entries(patch))
    if (v !== undefined) clean[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  await setDoc(doc(db, `users/${uid}/reviewCards/${questionId}`), clean, { merge: true });
}

/** Bir kazanım kodunun (yoksa konunun) havuzundan `n` soru; şıklar karışık. */
export async function poolFor(
  categoryId: string,
  code: string | null,
  exclude: string[],
  n: number
): Promise<Question[]> {
  const pool = await questionsForCategory(categoryId, 300);
  const fresh = pool.filter((q) => !exclude.includes(q.id));
  const exact = code ? fresh.filter((q) => q.outcomeCode?.trim() === code) : fresh;
  return exact.slice(0, n).map((q) => ({ ...q, options: shuffle(q.options) }));
}
