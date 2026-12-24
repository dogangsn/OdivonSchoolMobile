/**
 * Sınıf kayıtları: not defteri, yoklama ve oturma planı, takvim ve duyuru, davranış puanı ve veli mesajları.
 * Web GradebookService, AttendanceService, CalendarService ve FamilyService ile aynı Firestore yazımları.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { db } from '@/lib/firebase';
import type { CardAnswer } from '@/shared/core/answer-cards';
import type { AttendanceDay, Mark, SeatingPlan } from '@/shared/core/attendance';
import { BEHAVIOR_NOTE_MAX, FAMILY_MESSAGE_MAX, type BehaviorSkill } from '@/shared/core/behavior';
import { ANNOUNCE_MAX, type ClassEvent } from '@/shared/core/calendar';
import { COMMENT_MAX } from '@/shared/core/report-comment';
import type { ManualColumn, ManualKind } from '@/shared/core/gradebook';
import type { Rubric, SavedRubric } from '@/shared/core/rubric';
import { WRITTEN_FEEDBACK_MAX, clampMarks, gradedSubmission } from '@/shared/core/written';
import type { Assignment, ClassMember, Classroom, Submission, WrittenAnswer } from '@/shared/models/classroom';
import type { ExamAnswerSheet, ExamKey } from '@/shared/models/teacher-question';
import type { BehaviorEvent, FamilyMessage, FamilyThread } from '@/shared/models/family';
import type { AppUser } from '@/shared/models/user';

type Off = () => void;

/** classes/{id}/announcements: öğretmenin toplu duyuru kaydı (web CalendarService). */
export interface Announcement {
  id: string;
  text: string;
  toParents: boolean;
  toStudents: boolean;
  count: number;
  createdAt: number;
}
const quiet = () => {};

// --- Not defteri ---

export function watchGradeColumns(classId: string, cb: (c: ManualColumn[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/grades`),
    (s) => cb(s.docs.map((d) => d.data() as ManualColumn).sort((a, b) => a.createdAt - b.createdAt)),
    () => cb([])
  );
}

export async function addColumn(classId: string, title: string, kind: ManualKind, rubric?: Rubric | null) {
  const ref = doc(collection(db, `classes/${classId}/grades`));
  const col: ManualColumn = { id: ref.id, title: title.trim().slice(0, 60), kind, scores: {}, createdAt: Date.now() };
  if (rubric) {
    col.rubric = rubric;
    col.rubricMarks = {};
  }
  await setDoc(ref, col);
  return ref.id;
}

export const renameColumn = (classId: string, id: string, title: string) =>
  updateDoc(doc(db, `classes/${classId}/grades/${id}`), { title: title.trim().slice(0, 60) });
export const saveScores = (classId: string, id: string, scores: Record<string, number>) =>
  updateDoc(doc(db, `classes/${classId}/grades/${id}`), { scores });
export const saveRubricMarks = (
  classId: string,
  id: string,
  rubricMarks: Record<string, number[]>,
  scores: Record<string, number>
) => updateDoc(doc(db, `classes/${classId}/grades/${id}`), { rubricMarks, scores });
export const deleteColumn = (classId: string, id: string) => deleteDoc(doc(db, `classes/${classId}/grades/${id}`));

/** Tüm ödevlerin teslimleri, ödev kimliğine göre (web ClassroomService.allSubmissions). */
export function watchAllSubmissions(
  classId: string,
  list: Assignment[],
  cb: (m: Record<string, Submission[]>) => void
): Off {
  const out: Record<string, Submission[]> = {};
  if (!list.length) {
    cb({});
    return quiet;
  }
  const offs = list.map((a) =>
    onSnapshot(
      collection(db, `classes/${classId}/assignments/${a.id}/submissions`),
      (s) => {
        out[a.id] = s.docs.map((d) => d.data() as Submission);
        cb({ ...out });
      },
      () => {
        out[a.id] = [];
        cb({ ...out });
      }
    )
  );
  return () => offs.forEach((o) => o());
}

export async function myRubrics(uid: string): Promise<SavedRubric[]> {
  try {
    const s = await getDocs(query(collection(db, 'teacherRubrics'), where('ownerId', '==', uid)));
    return s.docs.map((d) => ({ ...(d.data() as SavedRubric), id: d.id }));
  } catch {
    return [];
  }
}

/** CSV'yi dosya olarak paylaş (Excel, Drive, WhatsApp...). */
export async function shareCsv(name: string, csv: string) {
  const f = new File(Paths.cache, name);
  f.create({ overwrite: true });
  f.write(csv.startsWith('\ufeff') ? csv : '\ufeff' + csv);
  await Sharing.shareAsync(f.uri, {
    mimeType: 'text/csv',
    dialogTitle: name,
    UTI: 'public.comma-separated-values-text',
  });
}

export const fileSafe = (s: string, fallback: string) =>
  s.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || fallback;

// --- Yoklama ve oturma planı ---

export function watchAttendance(classId: string, cb: (d: AttendanceDay[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/attendance`),
    (s) => cb(s.docs.map((d) => d.data() as AttendanceDay).sort((a, b) => b.date.localeCompare(a.date))),
    () => cb([])
  );
}

export const saveAttendanceDay = (classId: string, date: string, marks: Record<string, Mark>) =>
  setDoc(doc(db, `classes/${classId}/attendance/${date}`), { date, marks, updatedAt: Date.now() } as AttendanceDay);

export function watchSeating(classId: string, cb: (p: SeatingPlan | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/seating/plan`),
    (s) => cb((s.data() as SeatingPlan | undefined) ?? null),
    () => cb(null)
  );
}

export const saveSeating = (classId: string, plan: Omit<SeatingPlan, 'updatedAt'>) =>
  setDoc(doc(db, `classes/${classId}/seating/plan`), { ...plan, updatedAt: Date.now() });

// --- Takvim ve duyuru ---

export function watchEvents(classId: string, cb: (e: ClassEvent[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/events`),
    (s) =>
      cb(s.docs.map((d) => d.data() as ClassEvent).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))),
    () => cb([])
  );
}

export async function saveEvent(classId: string, e: Omit<ClassEvent, 'id' | 'createdAt'>, id?: string) {
  const ref = id ? doc(db, `classes/${classId}/events/${id}`) : doc(collection(db, `classes/${classId}/events`));
  const ev: ClassEvent = {
    id: ref.id,
    title: e.title.trim().slice(0, 100),
    date: e.date,
    time: e.time || '',
    kind: e.kind,
    note: e.note.trim().slice(0, 500),
    createdAt: Date.now(),
  };
  await setDoc(ref, ev);
  return ref.id;
}

export const removeEvent = (classId: string, id: string) => deleteDoc(doc(db, `classes/${classId}/events/${id}`));

export function watchAnnouncements(classId: string, cb: (a: Announcement[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/announcements`),
    (s) => cb(s.docs.map((d) => d.data() as Announcement).sort((a, b) => b.createdAt - a.createdAt)),
    () => cb([])
  );
}

async function threadsOnce(classId: string): Promise<FamilyThread[]> {
  try {
    return (await getDocs(collection(db, `classes/${classId}/families`))).docs.map((d) => d.data() as FamilyThread);
  } catch {
    return [];
  }
}

/** Tüm ailelere duyuru (veli yazışmasına düşer) ve/veya öğrencilerin sınıf panosuna. */
export async function announce(
  classId: string,
  teacher: AppUser,
  members: ClassMember[],
  text: string,
  toParents: boolean,
  toStudents: boolean
) {
  const body0 = text.trim().slice(0, ANNOUNCE_MAX);
  if (!body0 || (!toParents && !toStudents)) return 0;
  const now = Date.now();
  const sender = (teacher.displayName || 'Öğretmen').slice(0, 80);
  let count = 0;
  if (toParents && members.length) {
    const threads = new Map((await threadsOnce(classId)).map((t) => [t.studentUid, t]));
    const body = `📢 Duyuru: ${body0}`.slice(0, 1000);
    for (let i = 0; i < members.length; i += 200) {
      const batch = writeBatch(db);
      for (const m of members.slice(i, i + 200)) {
        const prev = threads.get(m.uid);
        batch.set(doc(collection(db, `classes/${classId}/families/${m.uid}/messages`)), {
          from: 'teacher',
          senderUid: teacher.uid,
          senderName: sender,
          text: body,
          createdAt: now,
        });
        const t: FamilyThread = {
          studentUid: m.uid,
          studentName: (prev?.studentName || m.displayName || 'Öğrenci').slice(0, 80),
          lastAt: now,
          lastText: body.slice(0, 120),
          lastFrom: 'teacher',
          teacherSeenAt: now,
          parentSeenAt: prev?.parentSeenAt ?? 0,
        };
        batch.set(doc(db, `classes/${classId}/families/${m.uid}`), t);
        count++;
      }
      await batch.commit();
    }
  }
  if (toStudents) {
    await setDoc(doc(collection(db, `classes/${classId}/messages`)), {
      classId,
      teacherId: teacher.uid,
      teacherName: sender,
      text: `📢 ${body0}`.slice(0, 1000),
      audience: ['all'],
      link: null,
      linkLabel: null,
      createdAt: now,
    });
  }
  const ref = doc(collection(db, `classes/${classId}/announcements`));
  const log: Announcement = { id: ref.id, text: body0, toParents, toStudents, count, createdAt: now };
  await setDoc(ref, log);
  return count;
}

// --- Davranış puanı ve veli yazışması ---

export function watchBehavior(classId: string, cb: (e: BehaviorEvent[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/behavior`), orderBy('createdAt', 'desc'), limit(500)),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as BehaviorEvent), id: d.id }))),
    () => cb([])
  );
}

export function watchStudentBehavior(classId: string, uid: string, cb: (e: BehaviorEvent[]) => void): Off {
  return onSnapshot(
    query(
      collection(db, `classes/${classId}/behavior`),
      where('studentUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    ),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as BehaviorEvent), id: d.id }))),
    () => cb([])
  );
}

export async function giveBehavior(
  c: Classroom,
  teacher: AppUser,
  students: Pick<ClassMember, 'uid' | 'displayName'>[],
  skill: BehaviorSkill,
  note = ''
) {
  const batch = writeBatch(db);
  const now = Date.now();
  for (const st of students.slice(0, 60)) {
    const e: Omit<BehaviorEvent, 'id'> = {
      classId: c.id,
      studentUid: st.uid,
      studentName: (st.displayName || 'Öğrenci').slice(0, 80),
      skillId: skill.id,
      label: skill.label,
      emoji: skill.emoji,
      points: skill.points,
      note: note.trim().slice(0, BEHAVIOR_NOTE_MAX),
      teacherId: teacher.uid,
      createdAt: now,
    };
    batch.set(doc(collection(db, `classes/${c.id}/behavior`)), e);
  }
  await batch.commit();
}

export const removeBehavior = (classId: string, id: string) => deleteDoc(doc(db, `classes/${classId}/behavior/${id}`));

export function watchThreads(classId: string, cb: (t: FamilyThread[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/families`),
    (s) => cb(s.docs.map((d) => d.data() as FamilyThread)),
    () => cb([])
  );
}

export function watchThread(classId: string, uid: string, cb: (t: FamilyThread | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/families/${uid}`),
    (s) => cb((s.data() as FamilyThread | undefined) ?? null),
    () => cb(null)
  );
}

export function watchFamilyMessages(classId: string, uid: string, cb: (m: FamilyMessage[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/families/${uid}/messages`), orderBy('createdAt', 'asc'), limit(200)),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as FamilyMessage), id: d.id }))),
    () => cb([])
  );
}

export async function sendFamilyMessage(
  classId: string,
  student: { uid: string; name: string },
  sender: AppUser,
  from: 'teacher' | 'parent',
  text: string,
  prev: FamilyThread | null
) {
  const body = text.trim().slice(0, FAMILY_MESSAGE_MAX);
  if (!body) return;
  const now = Date.now();
  const batch = writeBatch(db);
  batch.set(doc(collection(db, `classes/${classId}/families/${student.uid}/messages`)), {
    from,
    senderUid: sender.uid,
    senderName: (sender.displayName || (from === 'teacher' ? 'Öğretmen' : 'Veli')).slice(0, 80),
    text: body,
    createdAt: now,
  });
  const t: FamilyThread = {
    studentUid: student.uid,
    studentName: (prev?.studentName || student.name || 'Öğrenci').slice(0, 80),
    lastAt: now,
    lastText: body.slice(0, 120),
    lastFrom: from,
    teacherSeenAt: from === 'teacher' ? now : (prev?.teacherSeenAt ?? 0),
    parentSeenAt: from === 'parent' ? now : (prev?.parentSeenAt ?? 0),
  };
  batch.set(doc(db, `classes/${classId}/families/${student.uid}`), t);
  await batch.commit();
}

export async function markThreadSeen(classId: string, t: FamilyThread, me: 'teacher' | 'parent') {
  const field = me === 'teacher' ? 'teacherSeenAt' : 'parentSeenAt';
  if (t[field] >= t.lastAt) return;
  try {
    await setDoc(doc(db, `classes/${classId}/families/${t.studentUid}`), { ...t, [field]: Date.now() });
  } catch {
    /* önemli değil */
  }
}

export const deleteFamilyMessage = (classId: string, uid: string, id: string) =>
  deleteDoc(doc(db, `classes/${classId}/families/${uid}/messages/${id}`));

// --- Tek ödev, yazılı cevaplar ---

export function watchAssignment(classId: string, id: string, cb: (a: Assignment | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/assignments/${id}`),
    (s) => cb(s.exists() ? { ...(s.data() as Assignment), id: s.id } : null),
    () => cb(null)
  );
}

export function watchWrittenAnswers(classId: string, assignmentId: string, cb: (a: WrittenAnswer[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/assignments/${assignmentId}/written`),
    (s) => cb(s.docs.map((d) => d.data() as WrittenAnswer)),
    () => cb([])
  );
}

/** Puanları kaydeder ve sınıf teslimini aynı anda yazar (web WrittenService.grade). */
export async function gradeWritten(
  classId: string,
  assignment: Assignment,
  answer: WrittenAnswer,
  scores: number[],
  feedback: string
) {
  const prompts = assignment.writtenPrompts ?? [];
  const marks = clampMarks(prompts, scores);
  const subRef = doc(db, `classes/${classId}/assignments/${assignment.id}/submissions/${answer.uid}`);
  const prevSnap = await getDoc(subRef).catch(() => null);
  const prev = prevSnap?.exists() ? (prevSnap.data() as Submission) : null;
  const now = Date.now();
  const batch = writeBatch(db);
  batch.update(doc(db, `classes/${classId}/assignments/${assignment.id}/written/${answer.uid}`), {
    scores: marks,
    feedback: feedback.trim().slice(0, WRITTEN_FEEDBACK_MAX),
    gradedAt: now,
    status: 'graded',
  });
  batch.set(subRef, gradedSubmission(prompts, answer, marks, prev, now));
  await batch.commit();
}

export const sendBackWritten = (classId: string, assignmentId: string, uid: string, feedback: string) =>
  updateDoc(doc(db, `classes/${classId}/assignments/${assignmentId}/written/${uid}`), {
    status: 'returned',
    feedback: feedback.trim().slice(0, WRITTEN_FEEDBACK_MAX),
  });

// --- Sınav raporu ---

export async function examKey(classId: string, assignmentId: string): Promise<ExamKey | null> {
  const snap = await getDoc(doc(db, `classes/${classId}/assignments/${assignmentId}/examKey/key`));
  return snap.exists() ? (snap.data() as ExamKey) : null;
}

export function watchAnswerSheets(classId: string, assignmentId: string, cb: (s: ExamAnswerSheet[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/assignments/${assignmentId}/examAnswers`),
    (s) => cb(s.docs.map((d) => d.data() as ExamAnswerSheet)),
    () => cb([])
  );
}

// --- Karne görüşü ---

export function watchReportComments(classId: string, term: string, cb: (c: Record<string, string>) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/reportComments/${term}`),
    (s) => cb((s.data() as { comments?: Record<string, string> } | undefined)?.comments ?? {}),
    () => cb({})
  );
}

export async function saveReportComments(classId: string, term: string, comments: Record<string, string>) {
  const clean = Object.fromEntries(
    Object.entries(comments)
      .map(([k, v]) => [k, v.trim().slice(0, COMMENT_MAX)])
      .filter(([, v]) => v)
  );
  await setDoc(doc(db, `classes/${classId}/reportComments/${term}`), { term, comments: clean, updatedAt: Date.now() });
}

// --- Kartla cevap ---

export interface CardRound {
  id: string;
  question: string;
  correct: CardAnswer | '';
  answers: Record<string, CardAnswer>;
  createdAt: number;
}

export function watchCardMap(classId: string, cb: (m: Record<string, number> | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/cards/map`),
    (s) => cb((s.data() as { assign?: Record<string, number> } | undefined)?.assign ?? {}),
    () => cb({})
  );
}

export const saveCardMap = (classId: string, assign: Record<string, number>) =>
  setDoc(doc(db, `classes/${classId}/cards/map`), { assign, updatedAt: Date.now() });

export function watchCardRounds(classId: string, cb: (r: CardRound[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/cardRounds`),
    (s) => cb(s.docs.map((d) => d.data() as CardRound).sort((a, b) => b.createdAt - a.createdAt)),
    () => cb([])
  );
}

export async function saveCardRound(classId: string, r: Omit<CardRound, 'id' | 'createdAt'>) {
  const id = doc(collection(db, `classes/${classId}/cardRounds`)).id;
  await setDoc(doc(db, `classes/${classId}/cardRounds/${id}`), {
    ...r,
    id,
    question: r.question.slice(0, 300),
    createdAt: Date.now(),
  });
}
