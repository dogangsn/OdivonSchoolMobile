import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { callApi } from '@/lib/duel';
import { auth, db } from '@/lib/firebase';
import { schoolYearOf } from '@/shared/core/grade-promotion';
import { PARENT_INVITE_TTL_MS, makeParentCode } from '@/shared/core/parent-summary';
import { normalizeInviteCode } from '@/shared/core/referral';
import { isStudentAccountEmail } from '@/shared/core/student-accounts';
import type { AvatarChoice } from '@/shared/core/avatar';
import type { Classroom, ClassMember } from '@/shared/models/classroom';
import type { ParentInvite, ParentLink } from '@/shared/models/parent';
import type { EducationLevel } from '@/shared/models/test-category';
import type { AppUser, SignupProfile } from '@/shared/models/user';

/**
 * Hesap işlemleri (web AuthService / Profile / ParentService / ClassroomService ile aynı yazımlar):
 * üye olma, e-posta doğrulama, şifre sıfırlama, profil, avatar, veli kodu, sınıfa katılma / sınıf açma.
 */

/** Bu andan sonra açılan hesaplar e-postasını doğrulamalı (web EMAIL_VERIFICATION_CUTOFF). */
export const EMAIL_VERIFICATION_CUTOFF = Date.parse('2026-10-25T01:00:00Z');

export function needsEmailVerification(
  user: User | null | undefined,
  profile?: Pick<AppUser, 'emailConfirmed'> | null
) {
  if (!user || user.emailVerified) return false;
  if (profile?.emailConfirmed === true) return false;
  if (isStudentAccountEmail(user.email)) return false;
  const created = Date.parse(user.metadata?.creationTime ?? '');
  if (Number.isFinite(created) && created < EMAIL_VERIFICATION_CUTOFF) return false;
  return true;
}

function newUserDoc(uid: string, email: string, displayName: string, profile: SignupProfile): AppUser {
  const user: AppUser = {
    uid,
    email,
    displayName,
    role: profile.role,
    gradeLevel: profile.gradeLevel,
    createdAt: Date.now(),
    subscriptionStatus: 'none',
    lastNotifSeenAt: Date.now(),
    xp: 0,
    streakDays: 0,
    badges: [],
  };
  if (profile.grade) {
    user.grade = profile.grade;
    user.gradeYear = schoolYearOf(Date.now());
  }
  if (profile.gradeLevel === 'okuloncesi' && profile.preschoolAge) {
    user.preschoolAge = profile.preschoolAge;
    user.gradeYear = schoolYearOf(Date.now());
  }
  if (profile.role === 'teacher') {
    if (profile.school?.trim()) user.school = profile.school.trim();
    if (profile.branch?.trim()) user.branch = profile.branch.trim();
  }
  return user;
}

export async function register(
  email: string,
  password: string,
  displayName: string,
  profile: SignupProfile,
  inviteCode?: string
): Promise<void> {
  const cleanEmail = email.trim();
  const cleanName = displayName.trim();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (cleanName) await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
  const fallback = profile.role === 'teacher' ? 'Öğretmen' : profile.role === 'parent' ? 'Veli' : 'Öğrenci';
  const user = newUserDoc(cred.user.uid, cleanEmail, cleanName || fallback, profile);
  const invite = normalizeInviteCode(inviteCode);
  if (invite) user.pendingInvite = invite;
  await setDoc(doc(db, `users/${cred.user.uid}`), user);
  await sendVerificationEmail().catch(() => undefined);
}

/** Önce Odivon'un Türkçe doğrulama e-postası (Worker), olmazsa Firebase'in kendi e-postası. */
export async function sendVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Önce giriş yapmalısın.');
  try {
    const res = await callApi<{ sent: boolean; alreadyVerified?: boolean }>('dogrulamaMaili', null);
    if (res?.sent || res?.alreadyVerified) return;
  } catch (err) {
    if (/çok fazla|too many|resource/i.test(String((err as Error)?.message))) throw err;
  }
  auth.languageCode = 'tr';
  await sendEmailVerification(user);
}

/** Doğrulama bağlantısına başka yerde tıklandıysa görmek için kullanıcıyı yeniler. */
export async function refreshVerification(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
  return user.emailVerified;
}

export async function resetPassword(email: string): Promise<void> {
  auth.languageCode = 'tr';
  await sendPasswordResetEmail(auth, email.trim());
}

/** Davetle gelen kişi doğrulayınca ödülü bir kez ister (web ReferralService.autoClaim). */
const claimed = new Set<string>();
export async function claimInviteIfReady(u: AppUser | null, fb: User | null) {
  if (!u || !fb || u.referredBy || u.role === 'admin') return;
  const code = normalizeInviteCode(u.pendingInvite);
  if (!code || (!fb.emailVerified && u.emailConfirmed !== true)) return;
  const key = `${u.uid}:${code}`;
  if (claimed.has(key)) return;
  claimed.add(key);
  try {
    if (fb.emailVerified) await fb.getIdToken(true);
    await callApi('davetKullan', {});
  } catch {
    /* sunucu ödülü vermediyse (süre doldu, kendi kodu vb.) sessiz geç */
  }
}

export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı ya da şifreni sıfırlamayı dene.';
    case 'auth/invalid-email':
      return 'E-posta adresi geçerli görünmüyor.';
    case 'auth/weak-password':
      return 'Şifre en az 6 karakter olmalı.';
    case 'auth/missing-password':
      return 'Bir şifre yaz.';
    case 'auth/user-not-found':
      return 'Bu e-posta ile kayıtlı bir hesap bulunamadı.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı yok gibi görünüyor.';
    default:
      return (err as Error)?.message || 'Bir sorun oldu, tekrar dene.';
  }
}

// ------------------------------------------------------------------ profil
export async function saveProfile(
  uid: string,
  data: { displayName: string; gradeLevel?: EducationLevel; grade?: number | null; preschoolAge?: 4 | 5 | null }
) {
  const patch: Record<string, unknown> = { displayName: data.displayName.trim() };
  if (data.gradeLevel) {
    patch.gradeLevel = data.gradeLevel;
    patch.grade = data.gradeLevel === 'okuloncesi' ? null : (data.grade ?? null);
    patch.preschoolAge = data.gradeLevel === 'okuloncesi' ? (data.preschoolAge ?? 5) : null;
    patch.gradeYear = schoolYearOf(Date.now());
  }
  await updateDoc(doc(db, `users/${uid}`), patch);
  if (auth.currentUser)
    await updateProfile(auth.currentUser, { displayName: data.displayName.trim() }).catch(() => undefined);
}

export const saveTeacherInfo = (uid: string, school: string, branch: string) =>
  updateDoc(doc(db, `users/${uid}`), { school: school.trim().slice(0, 120), branch: branch.trim().slice(0, 80) });

export const saveAvatar = (uid: string, choice: AvatarChoice) =>
  updateDoc(doc(db, `users/${uid}`), { avatar: { ...choice } });

export const setNotifyEmail = (uid: string, on: boolean) => updateDoc(doc(db, `users/${uid}`), { notifyEmail: on });

// ------------------------------------------------------------------ veli bağlantısı
export async function createParentInvite(student: AppUser): Promise<string> {
  const now = Date.now();
  const invite: ParentInvite = {
    studentUid: student.uid,
    studentName: (student.displayName || 'Öğrenci').slice(0, 80),
    grade: student.grade ?? null,
    createdAt: now,
    expiresAt: now + PARENT_INVITE_TTL_MS,
  };
  for (let i = 0; i < 4; i++) {
    const code = makeParentCode();
    try {
      await setDoc(doc(db, `parentInvites/${code}`), invite);
      return code;
    } catch (err) {
      if (i === 3) throw err;
    }
  }
  throw new Error('Kod oluşturulamadı.');
}

export function watchParents(studentUid: string, cb: (list: ParentLink[]) => void) {
  return onSnapshot(
    collection(db, `users/${studentUid}/parents`),
    (snap) => cb(snap.docs.map((d) => d.data() as ParentLink)),
    () => cb([])
  );
}

export const removeParent = (studentUid: string, parentUid: string) =>
  deleteDoc(doc(db, `users/${studentUid}/parents/${parentUid}`));

// ------------------------------------------------------------------ sınıflar
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MAX_CODE_TRIES = 5;
const joinCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * 31)]).join('');
export const normalizeJoinCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Öğrenci: koddaki sınıfa katılır, sınıfın adını döner. */
export async function joinClass(me: AppUser, rawCode: string): Promise<string> {
  const code = normalizeJoinCode(rawCode);
  if (code.length !== 6) throw new Error('Sınıf kodu 6 karakter olmalı.');
  const codeSnap = await getDoc(doc(db, `classCodes/${code}`));
  if (!codeSnap.exists()) throw new Error('Bu kodla bir sınıf bulunamadı. Kodu öğretmenine sorabilirsin.');
  const classId = (codeSnap.data() as { classId: string }).classId;
  const member: ClassMember = {
    uid: me.uid,
    displayName: me.displayName,
    grade: me.grade ?? null,
    joinCode: code,
    joinedAt: Date.now(),
  };
  const memberRef = doc(db, `classes/${classId}/members/${me.uid}`);
  const existing = await getDoc(memberRef).catch(() => null);
  if (!existing?.exists()) await setDoc(memberRef, member);
  await updateDoc(doc(db, `users/${me.uid}`), { classIds: arrayUnion(classId) });
  const cls = await getDoc(doc(db, `classes/${classId}`)).catch(() => null);
  return cls?.exists() ? (cls.data() as Classroom).name : 'Sınıf';
}

export async function leaveClass(uid: string, classId: string) {
  await deleteDoc(doc(db, `classes/${classId}/members/${uid}`)).catch(() => undefined);
  await updateDoc(doc(db, `users/${uid}`), { classIds: arrayRemove(classId) });
}

export async function classesById(ids: string[]): Promise<Classroom[]> {
  const list = await Promise.all(
    ids.map((id) =>
      getDoc(doc(db, `classes/${id}`))
        .then((s) => (s.exists() ? ({ ...(s.data() as Classroom), id: s.id } as Classroom) : null))
        .catch(() => null)
    )
  );
  return list.filter((c): c is Classroom => !!c && !c.archived);
}

/** Öğretmen: yeni sınıf açar (grade < 0 = okul öncesi), sınıf id'sini döner. */
export async function createClass(me: AppUser, name: string, grade: number): Promise<string> {
  const ref = doc(collection(db, 'classes'));
  const preschool = grade < 0;
  for (let attempt = 0; attempt < MAX_CODE_TRIES; attempt++) {
    const code = joinCode();
    const batch = writeBatch(db);
    batch.set(ref, {
      teacherId: me.uid,
      teacherName: me.displayName,
      name: name.trim(),
      grade: Math.max(0, grade),
      joinCode: code,
      createdAt: Date.now(),
      ...(preschool ? { preschool: true } : {}),
    });
    batch.set(doc(db, `classCodes/${code}`), { classId: ref.id, teacherId: me.uid });
    try {
      await batch.commit();
      return ref.id;
    } catch (err) {
      if ((err as { code?: string })?.code !== 'permission-denied' || attempt === MAX_CODE_TRIES - 1) throw err;
    }
  }
  throw new Error('Sınıf kodu oluşturulamadı.');
}
