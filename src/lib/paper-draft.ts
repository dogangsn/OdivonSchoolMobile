import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AnalysisInput } from '@/shared/core/item-analysis';
import type { PaperItem } from '@/shared/core/paper-exam';

export interface PaperDraft {
  title: string;
  subject: string;
  grade: number | null;
  items: PaperItem[];
  /** B grubunun sırasını sabitler; optik form anahtarı yeniden kurar. */
  seed?: string;
}

const KEY = 'odivon.paperExam.v1';
let current: PaperDraft | null = null;

/** Sınav oluşturucunun sorularını yazılı kağıdı ve optik form ekranına taşır (web PaperExamStore). */
export async function setPaperDraft(d: PaperDraft): Promise<PaperDraft> {
  current = { ...d, seed: d.seed ?? String(Date.now()) };
  await AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
  return current;
}

export async function getPaperDraft(): Promise<PaperDraft | null> {
  if (current) return current;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? (JSON.parse(raw) as PaperDraft) : null;
  } catch {
    current = null;
  }
  return current;
}

// Optik form → sınav analizi aktarımı (web sessionStorage ANALYSIS_KEY).
const ANALYSIS = 'odivon.analysis.v1';

export async function setAnalysisInput(input: AnalysisInput): Promise<void> {
  await AsyncStorage.setItem(ANALYSIS, JSON.stringify(input)).catch(() => undefined);
}

export async function getAnalysisInput(): Promise<AnalysisInput | null> {
  try {
    const raw = await AsyncStorage.getItem(ANALYSIS);
    return raw ? (JSON.parse(raw) as AnalysisInput) : null;
  } catch {
    return null;
  }
}
