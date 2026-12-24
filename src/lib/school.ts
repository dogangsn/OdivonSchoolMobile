/** Okul lisansı (web core/services/school.ts ile aynı Firestore yolları). */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import type { School, SchoolBilling, SchoolInvoice, SchoolSeat, SchoolStaff } from '@/shared/models/school';
import type { AppUser } from '@/shared/models/user';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
export type SeatRow = SchoolSeat & { uid: string };

export interface SchoolApplication {
  name: string;
  city: string;
  district: string;
  studentCount: number;
  contactName: string;
  contactPhone: string;
  billing: SchoolBilling;
}

export const emptyApplication = (): SchoolApplication => ({
  name: '',
  city: '',
  district: '',
  studentCount: 0,
  contactName: '',
  contactPhone: '',
  billing: { title: '', taxOffice: '', taxNo: '', address: '', email: '' },
});

export function makeSchoolCode(rng: () => number = Math.random): string {
  let c = '';
  for (let i = 0; i < 8; i++) c += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return c;
}

export const normalizeJoinCode = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function watchSchool(id: string, next: (s: School | null) => void): () => void {
  return onSnapshot(
    doc(db, `schools/${id}`),
    (s) => next(s.exists() ? { ...(s.data() as School), id: s.id } : null),
    () => next(null)
  );
}

export function watchStaff(id: string, next: (l: SchoolStaff[]) => void): () => void {
  return onSnapshot(
    collection(db, `schools/${id}/staff`),
    (s) => next(s.docs.map((d) => d.data() as SchoolStaff)),
    () => next([])
  );
}

export function watchSeats(id: string, next: (l: SeatRow[]) => void): () => void {
  return onSnapshot(
    query(collection(db, 'schoolSeats'), where('schoolId', '==', id), orderBy('createdAt', 'desc')),
    (s) => next(s.docs.map((d) => ({ ...(d.data() as SchoolSeat), uid: d.id }))),
    () => next([])
  );
}

export function watchInvoices(id: string, next: (l: SchoolInvoice[]) => void): () => void {
  return onSnapshot(
    query(collection(db, `schools/${id}/invoices`), orderBy('issuedAt', 'desc')),
    (s) => next(s.docs.map((d) => ({ ...(d.data() as SchoolInvoice), id: d.id }))),
    () => next([])
  );
}

function cleanBilling(b: SchoolBilling): SchoolBilling {
  return {
    title: (b.title || '').trim().slice(0, 200),
    taxOffice: (b.taxOffice || '').trim().slice(0, 80),
    taxNo: (b.taxNo || '').replace(/\D/g, '').slice(0, 11),
    address: (b.address || '').trim().slice(0, 400),
    email: (b.email || '').trim().slice(0, 120),
  };
}

function profileFields(a: SchoolApplication) {
  return {
    name: a.name.trim().slice(0, 120),
    city: a.city.trim().slice(0, 40),
    district: a.district.trim().slice(0, 60),
    studentCount: Math.max(0, Math.min(20000, Math.round(a.studentCount || 0))),
    contactName: a.contactName.trim().slice(0, 80),
    contactPhone: a.contactPhone.trim().slice(0, 30),
    billing: cleanBilling(a.billing),
  };
}

export async function applySchool(me: AppUser, a: SchoolApplication): Promise<string> {
  const ref = doc(collection(db, 'schools'));
  const now = Date.now();
  const school: Omit<School, 'id'> = {
    ...profileFields(a),
    adminUids: [me.uid],
    status: 'pending',
    seats: 0,
    expiresAt: 0,
    unitPrice: 0,
    createdAt: now,
    updatedAt: now,
  };
  const batch = writeBatch(db);
  batch.set(ref, school);
  batch.update(doc(db, `users/${me.uid}`), { schoolId: ref.id });
  await batch.commit();
  return ref.id;
}

export async function updateSchoolProfile(id: string, a: SchoolApplication) {
  await updateDoc(doc(db, `schools/${id}`), { ...profileFields(a), updatedAt: Date.now() });
}

export async function createTeacherCode(schoolId: string, me: AppUser): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const code = makeSchoolCode();
    try {
      await setDoc(doc(db, `schoolCodes/${code}`), { schoolId, createdBy: me.uid, createdAt: Date.now() });
      return code;
    } catch (e) {
      if ((e as { code?: string })?.code !== 'permission-denied' || i === 4) throw e;
    }
  }
  throw new Error('Kod üretilemedi.');
}

/** Öğretmen 8 karakterlik kodla okula katılır; okulun adını döner. */
export async function joinSchool(me: AppUser, raw: string): Promise<string> {
  const code = normalizeJoinCode(raw);
  const snap = await getDoc(doc(db, `schoolCodes/${code}`));
  if (!snap.exists()) throw new Error('Kod bulunamadı. Okul yöneticinizden kodu tekrar isteyin.');
  const schoolId = (snap.data() as { schoolId: string }).schoolId;
  const staff: SchoolStaff = {
    uid: me.uid,
    name: (me.displayName || 'Öğretmen').slice(0, 80),
    email: (me.email || '').slice(0, 120),
    role: 'teacher',
    code,
    joinedAt: Date.now(),
  };
  const batch = writeBatch(db);
  batch.set(doc(db, `schools/${schoolId}/staff/${me.uid}`), staff);
  batch.update(doc(db, `users/${me.uid}`), { schoolId });
  await batch.commit();
  const school = await getDoc(doc(db, `schools/${schoolId}`)).catch(() => null);
  return (school?.data() as School | undefined)?.name ?? 'Okul';
}

export async function leaveSchool(me: AppUser, schoolId: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, `schools/${schoolId}/staff/${me.uid}`));
  batch.update(doc(db, `users/${me.uid}`), { schoolId: '' });
  await batch.commit();
}

export const removeStaff = (schoolId: string, uid: string) => deleteDoc(doc(db, `schools/${schoolId}/staff/${uid}`));
export const removeSeat = (uid: string) => deleteDoc(doc(db, `schoolSeats/${uid}`));

/** Sınıfımdaki lisanssız öğrencilere koltuk verir; kaç kişiye verildiğini döner. */
export async function seatClass(
  school: School,
  classroom: Classroom,
  members: Pick<ClassMember, 'uid'>[],
  grantedBy: string,
  already: Set<string>,
  freeSeats: number
): Promise<number> {
  const todo = members.filter((m) => !already.has(m.uid)).slice(0, Math.max(0, freeSeats));
  const now = Date.now();
  for (let i = 0; i < todo.length; i += 15) {
    const batch = writeBatch(db);
    for (const m of todo.slice(i, i + 15)) {
      const seat: SchoolSeat = {
        schoolId: school.id,
        schoolName: school.name,
        classId: classroom.id,
        expiresAt: school.expiresAt,
        grantedBy,
        createdAt: now,
      };
      batch.set(doc(db, `schoolSeats/${m.uid}`), seat);
    }
    await batch.commit();
  }
  return todo.length;
}
