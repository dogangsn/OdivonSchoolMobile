import { collection, doc, getDocs, onSnapshot, orderBy, query, where } from 'firebase/firestore';

import { buildTracking, type ClassTracking } from '@/shared/core/tracking';
import type { ClassMember, ClassProgress, Classroom } from '@/shared/models/classroom';

import { db } from './firebase';

/** Öğretmenin sınıfları, canlı (web: ClassroomService.myClasses). */
export function watchMyClasses(teacherId: string, cb: (list: Classroom[]) => void, onError: (e: unknown) => void) {
  const q = query(collection(db, 'classes'), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Classroom), id: d.id }))),
    onError
  );
}

export function watchClass(classId: string, cb: (c: Classroom | null) => void) {
  return onSnapshot(doc(db, `classes/${classId}`), (s) => cb(s.exists() ? { ...(s.data() as Classroom), id: s.id } : null));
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
