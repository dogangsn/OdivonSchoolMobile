/**
 * Canlı yarışma (web LiveService): öğretmenin telefonu hakemdir; soruları açar,
 * cevapları sunucu saatine göre puanlar. Öğrenci yalnız açık soruyu görür.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { toMillis, type ScoredAnswer } from '@/shared/core/live-scoring';
import type { LeaderEntry, LiveAnswer, LivePlayer, LivePrivate, LiveQuestion, LiveSession } from '@/shared/models/live';
import type { AppUser } from '@/shared/models/user';

type Off = () => void;
const ACTIVE_FOR_MS = 3 * 60 * 60 * 1000;
const base = (classId: string, sessionId: string) => `classes/${classId}/live/${sessionId}`;

export interface NewLiveSession {
  title: string;
  subject: string;
  categoryId: string | null;
  durationSec: number;
  questions: LiveQuestion[];
}

export function watchSession(classId: string, sessionId: string, cb: (s: LiveSession | null) => void): Off {
  return onSnapshot(
    doc(db, base(classId, sessionId)),
    (s) => cb(s.exists() ? { ...(s.data() as LiveSession), id: s.id } : null),
    () => cb(null)
  );
}

/** Öğrencinin katılabileceği açık yarışmalar. */
export function watchActiveSessions(classId: string, cb: (s: LiveSession[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/live`), where('status', 'in', ['lobby', 'question', 'reveal'])),
    (s) =>
      cb(
        s.docs
          .map((d) => ({ ...(d.data() as LiveSession), id: d.id }))
          .filter((x) => Date.now() - x.createdAt < ACTIVE_FOR_MS)
      ),
    () => cb([])
  );
}

export async function createLive(classId: string, teacherId: string, data: NewLiveSession): Promise<string> {
  const ref = doc(collection(db, `classes/${classId}/live`));
  const session: Omit<LiveSession, 'id'> = {
    classId,
    teacherId,
    title: data.title,
    subject: data.subject,
    categoryId: data.categoryId,
    status: 'lobby',
    questionIndex: -1,
    questionCount: data.questions.length,
    durationSec: data.durationSec,
    question: null,
    reveal: null,
    leaderboard: [],
    players: 0,
    createdAt: Date.now(),
    endedAt: null,
  };
  const batch = writeBatch(db);
  batch.set(ref, session);
  batch.set(doc(db, `${ref.path}/private/questions`), { questions: data.questions } satisfies LivePrivate);
  await batch.commit();
  return ref.id;
}

export async function liveQuestions(classId: string, sessionId: string): Promise<LiveQuestion[]> {
  const snap = await getDoc(doc(db, `${base(classId, sessionId)}/private/questions`));
  return snap.exists() ? (snap.data() as LivePrivate).questions : [];
}

export function watchPlayers(classId: string, sessionId: string, cb: (p: LivePlayer[]) => void): Off {
  return onSnapshot(
    collection(db, `${base(classId, sessionId)}/players`),
    (s) => cb(s.docs.map((d) => d.data() as LivePlayer)),
    () => cb([])
  );
}

export function watchAnswerCount(classId: string, sessionId: string, q: number, cb: (n: number) => void): Off {
  return onSnapshot(
    query(collection(db, `${base(classId, sessionId)}/answers`), where('q', '==', q)),
    (s) => cb(s.size),
    () => cb(0)
  );
}

export const openQuestion = (
  classId: string,
  sessionId: string,
  index: number,
  q: LiveQuestion,
  durationSec: number,
  players: number
) =>
  updateDoc(doc(db, base(classId, sessionId)), {
    status: 'question',
    questionIndex: index,
    question: { prompt: q.prompt, options: q.options, startedAt: serverTimestamp(), durationSec },
    reveal: null,
    players,
  });

export async function questionStartedAt(classId: string, sessionId: string): Promise<number | null> {
  const snap = await getDoc(doc(db, base(classId, sessionId)));
  return toMillis((snap.data() as LiveSession | undefined)?.question?.startedAt);
}

export async function liveAnswers(classId: string, sessionId: string, q: number): Promise<ScoredAnswer[]> {
  const snap = await getDocs(query(collection(db, `${base(classId, sessionId)}/answers`), where('q', '==', q)));
  return snap.docs
    .map((d) => d.data() as LiveAnswer)
    .map((a) => ({ uid: a.uid, choice: a.choice, answeredAtMs: toMillis(a.answeredAt) ?? Infinity }));
}

export async function revealLive(
  classId: string,
  sessionId: string,
  reveal: { correctIndex: number; counts: number[]; explanation: string },
  leaderboard: LeaderEntry[],
  players: LivePlayer[]
) {
  const batch = writeBatch(db);
  batch.update(doc(db, base(classId, sessionId)), { status: 'reveal', reveal, leaderboard });
  for (const p of players)
    batch.update(doc(db, `${base(classId, sessionId)}/players/${p.uid}`), {
      score: p.score,
      correct: p.correct,
      lastGained: p.lastGained,
      lastCorrect: p.lastCorrect,
      rank: p.rank,
    });
  await batch.commit();
}

export const finishLive = (classId: string, sessionId: string, leaderboard?: LeaderEntry[]) =>
  updateDoc(doc(db, base(classId, sessionId)), {
    status: 'finished',
    endedAt: Date.now(),
    question: null,
    ...(leaderboard ? { leaderboard } : {}),
  });

// --- öğrenci ---

export async function joinLive(classId: string, sessionId: string, user: AppUser) {
  const ref = doc(db, `${base(classId, sessionId)}/players/${user.uid}`);
  if ((await getDoc(ref)).exists()) return;
  const p: LivePlayer = {
    uid: user.uid,
    displayName: (user.displayName || 'Öğrenci').slice(0, 80),
    joinedAt: Date.now(),
    score: 0,
    correct: 0,
    lastGained: 0,
    lastCorrect: null,
    rank: 0,
  };
  await setDoc(ref, p);
}

export function watchMe(classId: string, sessionId: string, uid: string, cb: (p: LivePlayer | null) => void): Off {
  return onSnapshot(
    doc(db, `${base(classId, sessionId)}/players/${uid}`),
    (s) => cb((s.data() as LivePlayer | undefined) ?? null),
    () => cb(null)
  );
}

export const answerLive = (classId: string, sessionId: string, q: number, choice: number, uid: string) =>
  setDoc(doc(db, `${base(classId, sessionId)}/answers/${q}_${uid}`), { uid, q, choice, answeredAt: serverTimestamp() });
