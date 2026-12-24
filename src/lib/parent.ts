import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';

import { dueCards, weakestOutcomes } from '@/shared/core/learning';
import {
  normalizeParentCode,
  parentTips,
  weekSummary,
  type GameLite,
  type WeekSummary,
} from '@/shared/core/parent-summary';
import type { OutcomeStat, OutcomeStatsDoc, ReviewCard } from '@/shared/models/learning';
import type { ChildLink, ParentInvite, ParentLink } from '@/shared/models/parent';
import type { TestAttempt } from '@/shared/models/test-attempt';
import type { AppUser } from '@/shared/models/user';

import { db } from './firebase';

const DAY = 24 * 60 * 60 * 1000;

export function watchChildren(parentUid: string, cb: (list: ChildLink[]) => void, onError: (e: unknown) => void) {
  return onSnapshot(
    collection(db, `users/${parentUid}/children`),
    (s) => cb(s.docs.map((d) => d.data() as ChildLink).sort((a, b) => a.name.localeCompare(b.name, 'tr'))),
    onError
  );
}

/** Çocuğun ekranındaki 6 haneli kodla bağlantı (web: ParentService.redeem ile aynı yazımlar). */
export async function redeemParentCode(parent: Pick<AppUser, 'uid' | 'displayName'>, rawCode: string): Promise<string> {
  const code = normalizeParentCode(rawCode);
  if (code.length !== 6) throw new Error('Kod 6 karakter olmalı.');
  const snap = await getDoc(doc(db, `parentInvites/${code}`));
  if (!snap.exists()) throw new Error('Bu kod bulunamadı. Çocuğunuzun ekranındaki kodu kontrol edin.');
  const invite = snap.data() as ParentInvite;
  if (invite.expiresAt < Date.now()) throw new Error('Bu kodun süresi dolmuş. Çocuğunuz yeni bir kod oluşturabilir.');
  if (invite.studentUid === parent.uid) throw new Error('Kendi hesabınızı bağlayamazsınız.');

  const batch = writeBatch(db);
  const now = Date.now();
  batch.set(doc(db, `users/${invite.studentUid}/parents/${parent.uid}`), {
    parentUid: parent.uid,
    parentName: (parent.displayName || 'Veli').slice(0, 80),
    code,
    createdAt: now,
  } satisfies ParentLink);
  batch.set(doc(db, `users/${parent.uid}/children/${invite.studentUid}`), {
    childUid: invite.studentUid,
    name: invite.studentName,
    grade: invite.grade ?? null,
    linkedAt: now,
  } satisfies ChildLink);
  await batch.commit();
  return invite.studentName;
}

export interface ChildOverview {
  user: AppUser | null;
  week: WeekSummary;
  due: number;
  weak: OutcomeStat[];
  tips: string[];
}

/** Veli paneli için son 14 günün özeti (web: ParentService.childData + parent-home). */
export async function loadChildOverview(childUid: string, now = Date.now()): Promise<ChildOverview> {
  const since = now - 14 * DAY;
  const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p;
    } catch (err) {
      console.warn('[parent] read failed', err);
      return fallback;
    }
  };
  const [user, attempts, games, outcomes, cards] = await Promise.all([
    safe(
      getDoc(doc(db, `users/${childUid}`)).then((s) =>
        s.exists() ? { ...(s.data() as AppUser), uid: childUid } : null
      ),
      null
    ),
    safe(
      getDocs(
        query(
          collection(db, 'testAttempts'),
          where('userId', '==', childUid),
          where('startedAt', '>=', since),
          orderBy('startedAt', 'desc'),
          limit(200)
        )
      ).then((s) => s.docs.map((d) => ({ ...(d.data() as TestAttempt), id: d.id }))),
      [] as TestAttempt[]
    ),
    safe(
      getDocs(
        query(
          collection(db, 'gameResults'),
          where('userId', '==', childUid),
          where('createdAt', '>=', since),
          orderBy('createdAt', 'desc'),
          limit(200)
        )
      ).then((s) => s.docs.map((d) => d.data() as GameLite)),
      [] as GameLite[]
    ),
    safe(
      getDoc(doc(db, `users/${childUid}/learning/outcomes`)).then((s) =>
        s.exists() ? (s.data() as OutcomeStatsDoc) : null
      ),
      null
    ),
    safe(
      getDocs(collection(db, `users/${childUid}/reviewCards`)).then((s) => s.docs.map((d) => d.data() as ReviewCard)),
      [] as ReviewCard[]
    ),
  ]);
  const week = weekSummary(attempts, games, now);
  const weak = weakestOutcomes(Object.values(outcomes?.outcomes ?? {}), 5);
  const due = dueCards(cards, now, 999).length;
  return { user, week, due, weak, tips: parentTips(week, weak, due, radarSummary(cards)) };
}

/** Radar özeti (web: features/parent/parent-home.ts radarForParent ile aynı kural). */
export function radarSummary(cards: ReviewCard[]): { notYet: number; root: string | null } {
  const roots = new Map<string, number>();
  let notYet = 0;
  for (const c of cards) {
    if (c.status === 'understood') continue;
    if (c.status === 'notYet') notYet++;
    const r = c.rootText || c.root;
    if (r) roots.set(r, (roots.get(r) ?? 0) + 1);
  }
  const root = [...roots.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { notYet, root };
}
