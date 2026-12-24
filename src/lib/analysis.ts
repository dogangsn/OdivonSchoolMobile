/** Bireysel Analiz Formu: şablonlar, kayıtlar ve raporlar (web AnalysisService ile aynı Firestore yazımları). */
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import {
  sortRecords,
  type AnalysisKind,
  type AnalysisRecord,
  type AnalysisReport,
  type AnalysisTemplate,
} from '@/shared/core/analysis-report';

type Off = () => void;

export const SECTION_TITLE: Record<AnalysisKind, string> = {
  dy: 'Sınıf İçi Haftalık Kazanım Değerlendirmeleri',
  deneme: 'Okul Geneli Denemeler',
  puan: 'Hikâye Kitabı Setleri',
};
const clean = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export function watchTemplates(uid: string, cb: (t: AnalysisTemplate[]) => void): Off {
  if (!uid) {
    cb([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'teacherAnalysisTemplates'), where('ownerId', '==', uid)),
    (s) => cb(s.docs.map((d) => d.data() as AnalysisTemplate).sort((a, b) => a.createdAt - b.createdAt)),
    () => cb([])
  );
}
export const newTemplateId = () => doc(collection(db, 'teacherAnalysisTemplates')).id;
export const saveTemplate = (t: AnalysisTemplate) =>
  setDoc(doc(db, `teacherAnalysisTemplates/${t.id}`), clean({ ...t, updatedAt: Date.now() }));
export const deleteTemplate = (id: string) => deleteDoc(doc(db, `teacherAnalysisTemplates/${id}`));

export function watchRecords(classId: string, cb: (r: AnalysisRecord[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/analysisRecords`),
    (s) => cb(sortRecords(s.docs.map((d) => d.data() as AnalysisRecord))),
    () => cb([])
  );
}
export function watchRecord(classId: string, id: string, cb: (r: AnalysisRecord | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/analysisRecords/${id}`),
    (s) => cb(s.exists() ? (s.data() as AnalysisRecord) : null),
    () => cb(null)
  );
}
export const newRecordId = (classId: string) => doc(collection(db, `classes/${classId}/analysisRecords`)).id;
export const saveRecord = (classId: string, r: AnalysisRecord) =>
  setDoc(doc(db, `classes/${classId}/analysisRecords/${r.id}`), clean({ ...r, updatedAt: Date.now() }));
export const deleteRecord = (classId: string, id: string) =>
  deleteDoc(doc(db, `classes/${classId}/analysisRecords/${id}`));

export function watchReports(classId: string, cb: (r: AnalysisReport[]) => void): Off {
  return onSnapshot(
    collection(db, `classes/${classId}/analysisReports`),
    (s) => cb(s.docs.map((d) => d.data() as AnalysisReport).sort((a, b) => b.updatedAt - a.updatedAt)),
    () => cb([])
  );
}
export function watchReport(classId: string, id: string, cb: (r: AnalysisReport | null) => void): Off {
  return onSnapshot(
    doc(db, `classes/${classId}/analysisReports/${id}`),
    (s) => cb(s.exists() ? (s.data() as AnalysisReport) : null),
    () => cb(null)
  );
}
export const newReportId = (classId: string) => doc(collection(db, `classes/${classId}/analysisReports`)).id;
export const saveReport = (classId: string, r: AnalysisReport) =>
  setDoc(doc(db, `classes/${classId}/analysisReports/${r.id}`), clean({ ...r, updatedAt: Date.now() }));
export const deleteReport = (classId: string, id: string) =>
  deleteDoc(doc(db, `classes/${classId}/analysisReports/${id}`));
