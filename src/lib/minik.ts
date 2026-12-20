import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';

import { db } from '@/lib/firebase';
import { localDay } from '@/shared/games/scoring';
import {
  DEFAULT_DAILY_MINUTES,
  MinikActivityId,
  MinikAge,
  MinikProgress,
  addTime,
  emptyProgress,
  recordGame,
  remainingSeconds,
} from '@/shared/core/minik';
import type { AppUser } from '@/shared/models/user';

/**
 * Minik (okul öncesi): web MinikService ile aynı. Ayarlar cihazda; ilerleme giriş yapmış çocukta
 * users/{uid}/minik/progress, misafirde cihazda.
 */
const SETTINGS_KEY = 'odivon.minik.settings';
const PROGRESS_KEY = 'odivon.minik.progress';

export interface MinikSettings {
  age: MinikAge | null;
  dailyMinutes: number; // 0 = sınırsız
  sound: boolean;
  bonusDay?: string;
  bonusMinutes?: number;
}

const DEFAULT_SETTINGS: MinikSettings = { age: null, dailyMinutes: DEFAULT_DAILY_MINUTES, sound: true };

let settings: MinikSettings = DEFAULT_SETTINGS;
let progress: MinikProgress = emptyProgress();
let uid: string | null = null;
let loadedFor: string | null | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
const writeJson = (key: string, value: unknown) =>
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);

const childUid = (u: AppUser | null) => (u && (u.role === 'student' || u.role === 'user') ? u.uid : null);

export async function loadMinik(user: AppUser | null): Promise<void> {
  const id = childUid(user);
  if (loadedFor !== undefined && loadedFor === id) return;
  settings = await readJson(SETTINGS_KEY, DEFAULT_SETTINGS);
  uid = id;
  let p = await readJson<MinikProgress>(PROGRESS_KEY, emptyProgress());
  if (id) {
    try {
      const snap = await getDoc(doc(db, `users/${id}/minik/progress`));
      p = snap.exists() ? (snap.data() as MinikProgress) : emptyProgress();
    } catch {
      /* çevrimdışı: cihazdaki kopya */
    }
  }
  progress = p;
  loadedFor = id;
  emit();
}

export function minikAge(user: AppUser | null): MinikAge | null {
  if (user?.gradeLevel === 'okuloncesi' && user.preschoolAge) return user.preschoolAge;
  return settings.age;
}

export function saveMinikSettings(patch: Partial<MinikSettings>) {
  settings = { ...settings, ...patch };
  void writeJson(SETTINGS_KEY, settings);
  emit();
}

export function minikRemaining(): number {
  const today = localDay(new Date());
  const bonus = settings.bonusDay === today ? (settings.bonusMinutes ?? 0) : 0;
  if (!settings.dailyMinutes) return Infinity;
  return remainingSeconds(settings.dailyMinutes + bonus, progress.days[today] ?? 0);
}

export function grantMinikBonus(minutes: number) {
  const today = localDay(new Date());
  const prev = settings.bonusDay === today ? (settings.bonusMinutes ?? 0) : 0;
  saveMinikSettings({ bonusDay: today, bonusMinutes: prev + minutes });
}

export function minikTick(seconds: number) {
  progress = addTime(progress, localDay(new Date()), seconds);
  if (!uid) void writeJson(PROGRESS_KEY, progress);
  emit();
}

export async function minikFinishGame(id: MinikActivityId, stars: number) {
  progress = recordGame(progress, id, stars, Date.now());
  emit();
  await minikFlush();
}

export async function minikFlush() {
  if (!uid) {
    await writeJson(PROGRESS_KEY, progress);
    return;
  }
  try {
    await setDoc(doc(db, `users/${uid}/minik/progress`), { ...progress, updatedAt: Date.now() });
  } catch (err) {
    console.warn('[Minik] kaydedilemedi:', err);
  }
}

export function minikSpeak(text: string) {
  if (!settings.sound) return;
  void Speech.stop();
  Speech.speak(text, { language: 'tr-TR', rate: 0.88, pitch: 1.1 });
}

export const minikStopSpeaking = () => {
  void Speech.stop();
};

/** Ekranlar için anlık durum. */
export function useMinik(user: AppUser | null) {
  const [, setN] = useState(0);
  const [loading, setLoading] = useState(loadedFor === undefined || loadedFor !== childUid(user));
  useEffect(() => {
    const l = () => setN((n) => n + 1);
    listeners.add(l);
    loadMinik(user).finally(() => setLoading(false));
    return () => {
      listeners.delete(l);
    };
  }, [user]);
  const refresh = useCallback(() => setN((n) => n + 1), []);
  return { loading, settings, progress, remaining: minikRemaining(), refresh };
}
