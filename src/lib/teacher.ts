import { collection, doc, getDocs, onSnapshot, orderBy, query, setDoc, where } from 'firebase/firestore';

import type { AttendanceDay } from '@/shared/core/attendance';
import type { ManualColumn } from '@/shared/core/gradebook';
import { buildTracking, type ClassTracking } from '@/shared/core/tracking';
import type { ClassMember, ClassProgress, Classroom } from '@/shared/models/classroom';

import { db } from './firebase';

/** Öğretmenin sınıfları, canlı (web: ClassroomService.myClasses). */
export function watchMyClasses(teacherId: string, cb: (list: Classroom[]) => void, onError: (e: unknown) => void) {
  const q = query(collection(db, 'classes'), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Classroom), id: d.id }))), onError);
}

export function watchClass(classId: string, cb: (c: Classroom | null) => void) {
  return onSnapshot(doc(db, `classes/${classId}`), (s) =>
    cb(s.exists() ? { ...(s.data() as Classroom), id: s.id } : null)
  );
}

/**
 * Sınıfın takip tablosu: üyeler + öğrenci ilerleme belgeleri, web'deki
 * buildTracking ile aynı hesap. Ödev teslimleri (okuma maliyeti yüksek)
 * bu sürümde yüklenmez; ödev sütunları web'deki Takip sekmesinde.
 */
export async function loadTracking(classId: string, now = Date.now()): Promise<ClassTracking> {
  const [members, progress] = await Promise.all([
    getDocs(query(collection(db, `classes/${classId}/members`), orderBy('displayName'))).then((s) =>
      s.docs.map((d) => d.data() as ClassMember)
    ),
    getDocs(collection(db, `classes/${classId}/progress`)).then((s) => s.docs.map((d) => d.data() as ClassProgress)),
  ]);
  return buildTracking({ members, progress, assignments: [], submissions: {}, now, maxColumns: 8 });
}

export const FLAG_LABELS: Record<string, string> = {
  never: 'Hiç çalışmadı',
  inactive: '7+ gün yok',
  low: 'Başarı düşük',
  overdue: 'Ödev gecikti',
};

/** Sınıf üyeleri, ada göre (web ClassroomService.members). */
export async function classMembers(classId: string): Promise<ClassMember[]> {
  const s = await getDocs(query(collection(db, `classes/${classId}/members`), orderBy('displayName')));
  return s.docs.map((d) => d.data() as ClassMember);
}

/** Not defterine sütun + puanlar (web GradebookService.addColumn + saveScores). */
export async function addGradeColumn(
  classId: string,
  title: string,
  kind: 'yazili',
  scores: Record<string, number>
): Promise<string> {
  const ref = doc(collection(db, `classes/${classId}/grades`));
  await setDoc(ref, { id: ref.id, title: title.trim().slice(0, 60), kind, scores, createdAt: Date.now() });
  return ref.id;
}

/** Not defteri sütunları (web GradebookService.columns). */
export async function gradeColumns(classId: string): Promise<ManualColumn[]> {
  const s = await getDocs(collection(db, `classes/${classId}/grades`));
  return s.docs.map((d) => d.data() as ManualColumn).sort((a, b) => a.createdAt - b.createdAt);
}

/** Yoklama günleri (web AttendanceService.days). */
export async function attendanceDays(classId: string): Promise<AttendanceDay[]> {
  const s = await getDocs(collection(db, `classes/${classId}/attendance`));
  return s.docs.map((d) => d.data() as AttendanceDay).sort((a, b) => b.date.localeCompare(a.date));
}
