/**
 * Öğretmenin sınıf sayfası (web /ogretmen/sinif/:id): ödevler ve sonuçlar,
 * öğrenci listesi, öğretmenin açtığı hesaplar, sınıf mesajları ve sınıf
 * ayarları. Yazımlar web ClassroomService / StudentAccountService /
 * ClassMessageService / FamilyService ile birebir aynı.
 */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  inMemoryPersistence,
  initializeAuth,
  signOut,
  updateProfile,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { firebaseConfig } from '@/lib/config';
import { callApi } from '@/lib/duel';
import { auth, db } from '@/lib/firebase';
import { schoolYearOf } from '@/shared/core/grade-promotion';
import {
  MAX_ACCOUNTS_PER_BATCH,
  cleanDetails,
  makePassword,
  makeUsername,
  usernameToEmail,
  type StudentDetails,
  type StudentInput,
} from '@/shared/core/student-accounts';
import type { Assignment, Classroom, ClassMember, Submission } from '@/shared/models/classroom';
import { AUDIENCE_ALL, type ClassMessage } from '@/shared/models/duel';
import { levelForGrade } from '@/shared/models/test-category';
import type { AppUser } from '@/shared/models/user';

export const MESSAGE_MAX_LENGTH = 1000;

const clean = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

type Off = () => void;

// ---------------------------------------------------------------- sınıf

export function watchMembers(classId: string, cb: (m: ClassMember[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/members`), orderBy('displayName')),
    (s) => cb(s.docs.map((d) => d.data() as ClassMember)),
    () => cb([])
  );
}

export async function removeMember(classId: string, uid: string) {
  await deleteDoc(doc(db, `classes/${classId}/members/${uid}`));
}

export async function renameClass(c: Classroom, name: string, grade: number) {
  const extra = c.preschool && grade >= 1 ? { preschool: false } : {};
  await updateDoc(doc(db, `classes/${c.id}`), { name: name.trim(), grade, ...extra });
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const joinCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * 31)]).join('');

/** Yeni katılım kodu; eski kod çalışmaz (üyeler yerinde kalır). */
export async function regenerateCode(c: Classroom): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = joinCode();
    const batch = writeBatch(db);
    batch.update(doc(db, `classes/${c.id}`), { joinCode: code });
    batch.delete(doc(db, `classCodes/${c.joinCode}`));
    batch.set(doc(db, `classCodes/${code}`), { classId: c.id, teacherId: c.teacherId });
    try {
      await batch.commit();
      return code;
    } catch (err) {
      if ((err as { code?: string })?.code !== 'permission-denied' || attempt === 4) throw err;
    }
  }
  throw new Error('Yeni kod oluşturulamadı.');
}

export const setFriendsClassOnly = (c: Classroom, on: boolean) =>
  updateDoc(doc(db, `classes/${c.id}`), { friendsClassOnly: on });

export const archiveClass = (c: Classroom, archived: boolean) => updateDoc(doc(db, `classes/${c.id}`), { archived });

/** Velinin okuyabildiği sınıf kartı (ad, öğretmen) güncel kalsın. */
const infoDone = new Set<string>();
export async function ensureClassInfo(c: Classroom) {
  const key = `${c.id}_${c.name}_${c.teacherName}_${c.grade}`;
  if (infoDone.has(key)) return;
  try {
    await setDoc(doc(db, `classes/${c.id}/public/info`), {
      name: c.name,
      teacherName: c.teacherName ?? '',
      grade: c.grade,
    });
    infoDone.add(key);
  } catch {
    // Kritik değil.
  }
}

// ---------------------------------------------------------------- ödevler

export function watchAssignments(classId: string, cb: (a: Assignment[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/assignments`), orderBy('createdAt', 'desc')),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as Assignment), id: d.id }))),
    () => cb([])
  );
}

export async function createAssignment(
  classId: string,
  data: Omit<Assignment, 'id' | 'classId' | 'teacherId' | 'createdAt'>
): Promise<string> {
  const me = auth.currentUser;
  if (!me) throw new Error('Önce giriş yapmalısın.');
  const ref = doc(collection(db, `classes/${classId}/assignments`));
  await setDoc(ref, clean({ ...data, classId, teacherId: me.uid, createdAt: Date.now() }));
  return ref.id;
}

export const deleteAssignment = (classId: string, id: string) =>
  deleteDoc(doc(db, `classes/${classId}/assignments/${id}`));

export function watchSubmissions(classId: string, assignmentId: string, cb: (s: Submission[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/assignments/${assignmentId}/submissions`),
    (s) => cb(s.docs.map((d) => d.data() as Submission)),
    () => cb([])
  );
}

export async function submissionCount(classId: string, assignmentId: string): Promise<number> {
  const snap = await getCountFromServer(collection(db, `classes/${classId}/assignments/${assignmentId}/submissions`));
  return snap.data().count;
}

// ---------------------------------------------------------------- öğrenci hesapları

export interface StudentAccount {
  uid: string;
  name: string;
  username: string;
  createdAt: number;
  details?: StudentDetails;
}

export interface AccountResult {
  name: string;
  account?: StudentAccount;
  password?: string;
  error?: string;
}

export function watchAccounts(classId: string, cb: (a: StudentAccount[]) => void): Off {
  return onSnapshot(
    query(collection(db, `classes/${classId}/accounts`), orderBy('createdAt', 'asc')),
    (s) => cb(s.docs.map((d) => d.data() as StudentAccount)),
    () => cb([])
  );
}

/** Öğretmen kolay bir yeni şifre verir (Worker /api/ogrenciSifre); bir kez gösterilir. */
export const resetStudentPassword = (classId: string, studentUid: string) =>
  callApi<{ password: string; username: string }>('ogrenciSifre', { classId, studentUid });

export interface ParentSendResult {
  mailed: boolean;
  parentAccount: 'created' | 'linked' | 'other-role' | 'skipped';
}

/** Giriş bilgisi veliye e-postayla (info@odivon.com); istenirse veli hesabı açılıp bağlanır. */
export const sendToParent = (req: {
  classId: string;
  studentUid: string;
  parentEmail: string;
  parentName?: string;
  password?: string;
  createAccount?: boolean;
}) => callApi<ParentSendResult>('veliBilgi', req);

function accountError(err: unknown): string {
  const e = err as { code?: string; message?: string };
  switch (e?.code) {
    case 'auth/too-many-requests':
      return 'Çok fazla hesap art arda açıldı. Birkaç dakika sonra kalanlar için tekrar deneyin.';
    case 'auth/operation-not-allowed':
      return 'E-posta/şifre ile giriş Firebase ayarlarında kapalı.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kesildi.';
    case 'permission-denied':
      return 'Hesap açıldı ama sınıfa eklenemedi (izin hatası).';
    default:
      return e?.message ?? 'Bilinmeyen hata';
  }
}

/**
 * E-postası olmayan öğrencilere hesap: her hesap ayrı, bellekte tutulan bir
 * Firebase örneğinde açılır (öğrenci kendi belgelerini yazar, kurallar aynı),
 * öğretmenin oturumuna dokunulmaz. Şifre yalnız sonuç ekranında görünür.
 */
export async function createAccounts(
  classroom: Classroom,
  names: StudentInput[],
  onProgress?: (done: number, total: number) => void
): Promise<AccountResult[]> {
  const list = names.slice(0, MAX_ACCOUNTS_PER_BATCH);
  const app = initializeApp(firebaseConfig, `student-accounts-${Date.now()}`);
  const results: AccountResult[] = [];
  try {
    const sAuth = initializeAuth(app, { persistence: inMemoryPersistence });
    for (const [i, input] of list.entries()) {
      results.push(await createOne(app, sAuth, classroom, input));
      onProgress?.(i + 1, list.length);
    }
  } finally {
    await deleteApp(app).catch(() => undefined);
  }
  return results;
}

async function createOne(app: FirebaseApp, sAuth: Auth, c: Classroom, input: StudentInput): Promise<AccountResult> {
  const name = input.name;
  const details = cleanDetails(input.details);
  const sDb = getFirestore(app);
  for (let attempt = 0; attempt < 3; attempt++) {
    const username = makeUsername(name);
    const password = makePassword();
    try {
      const cred = await createUserWithEmailAndPassword(sAuth, usernameToEmail(username), password);
      const uid = cred.user.uid;
      await updateProfile(cred.user, { displayName: name });
      const grade = c.grade || 0;
      const user: AppUser = {
        uid,
        email: usernameToEmail(username),
        displayName: name,
        role: 'student',
        gradeLevel: levelForGrade(c.grade || 4),
        createdAt: Date.now(),
        subscriptionStatus: 'none',
        lastNotifSeenAt: Date.now(),
        xp: 0,
        streakDays: 0,
        badges: [],
        ...(grade ? { grade, gradeYear: schoolYearOf(Date.now()) } : { grade: 0 }),
      };
      await setDoc(doc(sDb, `users/${uid}`), {
        ...user,
        classIds: [c.id],
        createdByTeacher: c.teacherId,
        username,
        notifyEmail: false,
      });
      const member: ClassMember = {
        uid,
        displayName: name,
        grade: c.grade || null,
        joinCode: c.joinCode,
        joinedAt: Date.now(),
      };
      await setDoc(doc(sDb, `classes/${c.id}/members/${uid}`), member);
      await signOut(sAuth);
      const account: StudentAccount = { uid, name, username, createdAt: Date.now(), ...(details ? { details } : {}) };
      await setDoc(doc(db, `classes/${c.id}/accounts/${uid}`), account);
      return { name, account, password };
    } catch (err) {
      await signOut(sAuth).catch(() => undefined);
      if ((err as { code?: string })?.code === 'auth/email-already-in-use') continue;
      return { name, error: accountError(err) };
    }
  }
  return { name, error: 'Kullanıcı adı üretilemedi, tekrar deneyin.' };
}

// ---------------------------------------------------------------- mesajlar

export function watchSentMessages(classId: string, cb: (m: ClassMessage[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/messages`),
    (s) =>
      cb(s.docs.map((d) => ({ ...(d.data() as ClassMessage), id: d.id })).sort((a, b) => b.createdAt - a.createdAt)),
    () => cb([])
  );
}

export async function sendClassMessage(
  classId: string,
  teacher: AppUser,
  text: string,
  audience: string[],
  link: { path: string; label: string } | null = null
): Promise<string> {
  const ref = doc(collection(db, `classes/${classId}/messages`));
  const message: Omit<ClassMessage, 'id'> = {
    classId,
    teacherId: teacher.uid,
    teacherName: (teacher.displayName || 'Öğretmen').slice(0, 80),
    text: text.trim().slice(0, MESSAGE_MAX_LENGTH),
    audience: audience.length ? audience : [AUDIENCE_ALL],
    link: link?.path ?? null,
    linkLabel: link?.label.slice(0, 60) ?? null,
    createdAt: Date.now(),
  };
  await setDoc(ref, message);
  return ref.id;
}

export const removeClassMessage = (classId: string, id: string) =>
  deleteDoc(doc(db, `classes/${classId}/messages/${id}`));
