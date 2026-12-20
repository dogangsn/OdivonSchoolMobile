/**
 * LGS / YKS / KPSS sınav simülasyonu verisi (web core/services/central-exam.ts):
 * çıkmış sınav cevap anahtarları Firestore'da; deneme durumu ve geçmiş yalnız bu cihazda.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { ExamAnswers, ExamId, ExamKey } from '@/shared/core/central-exam';

export interface AttemptState {
  answers: ExamAnswers;
  /** "test:index" → sonra bak işareti. */
  flags: Record<string, true>;
  /** "test:index" → elenen şık harfleri. */
  struck: Record<string, string>;
  /** Oturum id → başlama zamanı (ms). */
  startedAt: Record<string, number>;
  /** Oturum id → bitiş zamanı (ms). */
  endedAt: Record<string, number>;
  breakStartedAt?: number;
  finished?: number;
}

export interface HistoryEntry {
  exam: ExamId;
  paper: string;
  title: string;
  at: number;
  totalNet: number;
  score?: number;
  scoreLabel?: string;
  nets?: Record<string, number>;
}

const STATE = (exam: ExamId, paper: string) => `odivon.sinav.${exam}.${paper}`;
const HISTORY = 'odivon.sinav.gecmis';
const OBP_KEY = 'odivon.sinav.diploma';

export function emptyAttempt(): AttemptState {
  return { answers: {}, flags: {}, struck: {}, startedAt: {}, endedAt: {} };
}

export async function examKey(exam: ExamId, year: number): Promise<ExamKey | null> {
  // LGS anahtarları önceden lgsKeys/{year} altında giriliyordu.
  const path = exam === 'lgs' ? `lgsKeys/${year}` : `examKeys/${exam}_${year}`;
  const snap = await getDoc(doc(db, path));
  if (!snap.exists()) return null;
  const { updatedAt: _a, updatedBy: _b, ...rest } = snap.data() as Record<string, unknown>;
  return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === 'string')) as ExamKey;
}

export async function loadAttempt(exam: ExamId, paper: string): Promise<AttemptState> {
  try {
    const raw = await AsyncStorage.getItem(STATE(exam, paper));
    return raw ? { ...emptyAttempt(), ...(JSON.parse(raw) as AttemptState) } : emptyAttempt();
  } catch {
    return emptyAttempt();
  }
}

export function saveAttempt(exam: ExamId, paper: string, state: AttemptState): void {
  void AsyncStorage.setItem(STATE(exam, paper), JSON.stringify(state)).catch(() => undefined);
}

export async function clearAttempt(exam: ExamId, paper: string): Promise<void> {
  await AsyncStorage.removeItem(STATE(exam, paper)).catch(() => undefined);
}

export async function examHistory(filter?: (h: HistoryEntry) => boolean): Promise<HistoryEntry[]> {
  try {
    const all = JSON.parse((await AsyncStorage.getItem(HISTORY)) ?? '[]') as HistoryEntry[];
    return (filter ? all.filter(filter) : all).sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}

export async function addHistory(entry: HistoryEntry): Promise<void> {
  const all = (await examHistory()).filter(
    (h) => !(h.exam === entry.exam && h.paper === entry.paper && h.at === entry.at)
  );
  all.unshift(entry);
  await AsyncStorage.setItem(HISTORY, JSON.stringify(all.slice(0, 50))).catch(() => undefined);
}

export async function loadDiploma(): Promise<number | null> {
  const n = Number(await AsyncStorage.getItem(OBP_KEY).catch(() => null));
  return n >= 50 && n <= 100 ? n : null;
}

export function saveDiploma(d: number | null): void {
  void (d ? AsyncStorage.setItem(OBP_KEY, String(d)) : AsyncStorage.removeItem(OBP_KEY)).catch(() => undefined);
}
