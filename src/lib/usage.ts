import { doc, updateDoc } from 'firebase/firestore';
import { AppState, Platform } from 'react-native';
import { useEffect } from 'react';

import type { AppUser } from '@/shared/models/user';

import { db } from './firebase';
import { pushState } from './notifications';
import { nextUsage, type MobileUsage } from './usage-record';
import { appVersion } from './version';

/** Bu oturumda yazılan son kayıt (profil eski gelse de yeniden yazma). */
let last: { uid: string; usage: MobileUsage } | null = null;

/**
 * Yönetim panelindeki mobil analiz için uygulama açılışını kaydeder:
 * users/{uid}.mobile ve lastSeenAt tek yazmada. Hata kullanıcıya yansımaz.
 */
export async function stampUsage(user: AppUser): Promise<void> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  try {
    const stored = last?.uid === user.uid ? last.usage : (user as AppUser & { mobile?: MobileUsage }).mobile;
    const { version, build } = appVersion();
    const usage = nextUsage(
      stored,
      { platform: Platform.OS, version, build: Number(build) || 0, push: (await pushState(user.uid)) === 'on' },
      Date.now()
    );
    if (!usage) return;
    last = { uid: user.uid, usage };
    await updateDoc(doc(db, `users/${user.uid}`), { mobile: usage, lastSeenAt: usage.lastAt });
  } catch (err) {
    console.warn('[usage]', err);
  }
}

/** Arka plandan dönüş de açılış sayılır (uygulama günlerce kapanmayabilir). */
export function useUsageOnResume(user: AppUser | null) {
  useEffect(() => {
    if (!user) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void stampUsage(user);
    });
    return () => sub.remove();
  }, [user]);
}
