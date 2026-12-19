// OTOMATIK KOPYA: OdivonSchool/src/app/models/parent.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** parentInvites/{code}: a student's one-time code for a parent (24 hours). */
export interface ParentInvite {
  studentUid: string;
  studentName: string;
  grade: number | null;
  createdAt: number;
  expiresAt: number;
}

/** users/{student}/parents/{parent} */
export interface ParentLink {
  parentUid: string;
  parentName: string;
  code: string;
  createdAt: number;
}

/** users/{parent}/children/{child} */
export interface ChildLink {
  childUid: string;
  name: string;
  grade: number | null;
  linkedAt: number;
}
