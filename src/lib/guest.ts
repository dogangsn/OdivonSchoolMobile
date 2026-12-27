import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { API_URL } from '@/lib/config';
import { MAX_GUEST_TESTS } from '@/shared/core/guest-limit';

/**
 * Misafir modu (web'deki gibi): giriş yapmadan konu testleri, ders notları,
 * kütüphane, okuma ve araçlar açık; günde MAX_GUEST_TESTS test. Sayaç hem
 * telefonda hem Worker'da (/api/misafirHak, IP başına günlük) tutulur;
 * kullanılan hak = ikisinin büyüğü (web core/services/guest-quota.ts ile aynı).
 */
export { MAX_GUEST_TESTS };

const KEY = 'odivon.guestTests';

/** İstanbul günü (sunucudaki istanbulDay ile aynı gün sınırı). */
export function istanbulDay(ms: number): string {
  return new Date(ms + 3 * 3600_000).toISOString().slice(0, 10);
}

export interface GuestQuota {
  used: number;
  remaining: number;
  limit: number;
}

export function quotaOf(used: number): GuestQuota {
  return { used, remaining: Math.max(0, MAX_GUEST_TESTS - used), limit: MAX_GUEST_TESTS };
}

async function localUsed(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as { day: string; used: number }) : null;
    return v && v.day === istanbulDay(Date.now()) ? v.used : 0;
  } catch {
    return 0;
  }
}

async function serverUsed(consume: boolean): Promise<number | null> {
  try {
    const res = await fetch(`${API_URL}/misafirHak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: consume ? { kullan: true } : {} }),
    });
    if (!res.ok) return null;
    const used = Number(((await res.json()) as { result?: { used?: number } }).result?.used);
    return Number.isFinite(used) ? used : null;
  } catch {
    return null;
  }
}

/** Kalan misafir hakkı. Sunucuya ulaşılamazsa telefondaki sayı geçerli. */
export async function guestQuota(): Promise<GuestQuota> {
  const [local, server] = await Promise.all([localUsed(), serverUsed(false)]);
  return quotaOf(Math.max(local, server ?? 0));
}

/** Bir test bitti: bir hak düşer. */
export async function useGuestTest(): Promise<GuestQuota> {
  const [local, server] = await Promise.all([localUsed(), serverUsed(true)]);
  const used = Math.max(local + 1, server ?? 0);
  await AsyncStorage.setItem(KEY, JSON.stringify({ day: istanbulDay(Date.now()), used })).catch(() => undefined);
  return quotaOf(used);
}

export function useGuestQuota(enabled = true) {
  const [quota, setQuota] = useState<GuestQuota | null>(null);
  const refresh = useCallback(() => {
    if (enabled) void guestQuota().then(setQuota);
  }, [enabled]);
  useEffect(refresh, [refresh]);
  return { quota, refresh };
}

/**
 * Üyelik isteyen ekranlar (Expo Router rota adları, baştaki "/" olmadan).
 * Web'de giriş isteyen sayfalar + sahibin isteğiyle oyunlar ve düello.
 */
const MEMBER_ONLY = [
  'oyunlar',
  'oyun/',
  'konu/',
  'duello',
  'teneffus',
  'canli',
  'arkadaslar',
  'deneme',
  'yazili',
  'program',
  'radar',
  'tekrar',
  'lig',
  'gecmis',
  'favorilerim',
  'sinav/',
  'davet',
  'soru-coz',
  'defter/notlarim',
  'hesap',
  'bildirimler',
  'ogretmen',
  'sinif/',
  'cocuk/',
  'minik',
];

/** Rota adı ya da yol ("oyunlar/index", "/duello/AB12") misafire kapalı mı? */
export function isMemberOnly(route: string): boolean {
  const r = route.replace(/^\//, '').replace(/\/index$/, '');
  return MEMBER_ONLY.some((p) => (p.endsWith('/') ? r.startsWith(p) : r === p || r.startsWith(`${p}/`)));
}
