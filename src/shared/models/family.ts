// OTOMATIK KOPYA: OdivonSchool/src/app/models/family.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** classes/{classId}/public/info — class name for parents (no join code). */
export interface ClassInfo {
  name: string;
  teacherName: string;
  grade: number;
}

/** classes/{classId}/behavior/{id} — a teacher's davranış puanı for one student. */
export interface BehaviorEvent {
  id: string;
  classId: string;
  studentUid: string;
  studentName: string;
  skillId: string;
  label: string;
  emoji: string;
  points: number; // -1 or +1 (bonus up to ±3)
  note: string;
  teacherId: string;
  createdAt: number;
}

/** classes/{classId}/families/{studentUid} — teacher ↔ parent thread about one student. */
export interface FamilyThread {
  studentUid: string;
  studentName: string;
  lastAt: number;
  lastText: string;
  lastFrom: 'teacher' | 'parent';
  teacherSeenAt: number;
  parentSeenAt: number;
}

/** classes/{classId}/families/{studentUid}/messages/{id} */
export interface FamilyMessage {
  id: string;
  from: 'teacher' | 'parent';
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: number;
}
