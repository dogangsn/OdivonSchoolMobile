/** users/{uid}.mobile (firestore.rules validMobile ile aynı alanlar). */
export interface MobileUsage {
  platform: 'android' | 'ios';
  version: string;
  build: number;
  firstAt: number;
  lastAt: number;
  push: boolean;
}

export const USAGE_EVERY_MS = 6 * 3600_000;

/** Yazılacak kayıt; yazmaya gerek yoksa null (6 saat dolmadı ve cihaz bilgisi aynı). */
export function nextUsage(
  prev: MobileUsage | undefined,
  now: Pick<MobileUsage, 'platform' | 'version' | 'build' | 'push'>,
  at: number
): MobileUsage | null {
  const same =
    !!prev &&
    prev.platform === now.platform &&
    prev.version === now.version &&
    prev.build === now.build &&
    prev.push === now.push;
  if (same && at - prev.lastAt < USAGE_EVERY_MS) return null;
  return { ...now, firstAt: prev?.firstAt ?? at, lastAt: at };
}
