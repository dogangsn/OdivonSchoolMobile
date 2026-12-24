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

import { categoryById } from '@/lib/study';
import { denemeSummaries, type DenemeDoc, type DenemeSummaryRow } from '@/shared/core/deneme';
import { dueCards, outcomeKey, weakestOutcomes } from '@/shared/core/learning';
import {
  MINIK_ACTIVITIES,
  emptyProgress,
  weeklySummary as minikWeekly,
  type MinikActivity,
  type MinikProgress,
} from '@/shared/core/minik';
import type { MockResult } from '@/shared/core/mock-exam';
import { localDay } from '@/shared/games/scoring';
import type { ClassInfo } from '@/shared/models/family';
import { hasPremium } from '@/shared/models/subscription';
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

// ---------------------------------------------------------------------------
// Ayrıntılı rapor (web /veli parent-home): son testler, denemeler, kazanım metinleri, Minik.

export interface ChildDetails {
  lastTests: TestAttempt[];
  denemeler: DenemeSummaryRow[];
  weekly: MockResult[];
  weak: { code: string; text: string; topic: string; pct: number }[];
  premium: boolean;
  minik: {
    minutes: number;
    activeDays: number;
    stars: number;
    suggest: MinikActivity;
    acts: { a: MinikActivity; played: number; best: number }[];
  } | null;
}

export async function loadChildDetails(
  childUid: string,
  user: AppUser | null,
  weak: OutcomeStat[]
): Promise<ChildDetails> {
  const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p;
    } catch (err) {
      console.warn('[parent] details read failed', err);
      return fallback;
    }
  };
  const seat = await safe(
    getDoc(doc(db, `schoolSeats/${childUid}`)).then((s) =>
      s.exists() ? (s.data() as { schoolId: string; schoolName: string; expiresAt: number }) : null
    ),
    null
  );
  const premium = hasPremium(
    user && seat
      ? { ...user, schoolLicense: { schoolId: seat.schoolId, schoolName: seat.schoolName, expiresAt: seat.expiresAt } }
      : user
  );
  if (user?.gradeLevel === 'okuloncesi') {
    const p =
      (await safe(
        getDoc(doc(db, `users/${childUid}/minik/progress`)).then((s) =>
          s.exists() ? (s.data() as MinikProgress) : null
        ),
        null
      )) ?? emptyProgress();
    const w = minikWeekly(p, localDay(new Date()));
    return {
      lastTests: [],
      denemeler: [],
      weekly: [],
      weak: [],
      premium,
      minik: {
        ...w,
        stars: p.stars,
        acts: MINIK_ACTIVITIES.map((a) => ({ a, played: p.acts[a.id]?.played ?? 0, best: p.acts[a.id]?.best ?? 0 })),
      },
    };
  }
  const [tests, denemeler, weekly] = await Promise.all([
    safe(
      getDocs(
        query(collection(db, 'testAttempts'), where('userId', '==', childUid), orderBy('startedAt', 'desc'), limit(5))
      ).then((s) => s.docs.map((d) => ({ ...(d.data() as TestAttempt), id: d.id }))),
      [] as TestAttempt[]
    ),
    safe(
      getDocs(query(collection(db, `users/${childUid}/denemeler`), orderBy('createdAt', 'desc'), limit(20))).then((s) =>
        s.docs.map((d) => ({ ...(d.data() as DenemeDoc), id: d.id }))
      ),
      [] as (DenemeDoc & { id: string })[]
    ),
    safe(
      getDocs(
        query(collection(db, 'mockResults'), where('uid', '==', childUid), orderBy('createdAt', 'desc'), limit(5))
      ).then((s) => s.docs.map((d) => d.data() as MockResult)),
      [] as MockResult[]
    ),
  ]);
  const cats = new Map<string, Awaited<ReturnType<typeof categoryById>>>();
  for (const w of weak)
    if (!cats.has(w.categoryId)) cats.set(w.categoryId, await safe(categoryById(w.categoryId), null));
  return {
    lastTests: tests,
    denemeler: denemeSummaries(denemeler, Date.now()),
    weekly,
    premium,
    minik: null,
    weak: weak.map((w) => {
      const cat = cats.get(w.categoryId);
      const o = cat?.outcomes?.find((x) => outcomeKey(x.code) === outcomeKey(w.code));
      return {
        code: w.code,
        text: o?.text ?? w.code,
        topic: cat ? `${cat.subject} · ${cat.topic}` : '',
        pct: Math.round((w.correct / Math.max(1, w.total)) * 100),
      };
    }),
  };
}

/** classes/{id}/public/info: velinin okuyabildiği sınıf adı ve öğretmeni (web FamilyService.classInfo). */
export function watchClassInfo(classId: string, cb: (i: ClassInfo | null) => void) {
  return onSnapshot(
    doc(db, `classes/${classId}/public/info`),
    (s) => cb(s.exists() ? (s.data() as ClassInfo) : null),
    () => cb(null)
  );
}
