// OTOMATIK KOPYA: OdivonSchool/src/app/core/haptics.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Mobil ve WebView için güvenli dokunsal geri bildirim (haptic feedback).
 * Capacitor Haptics eklentisi varsa onu, yoksa navigator.vibrate() kullanır.
 */

interface CapacitorHaptics {
  impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  notification?: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void>;
}

function capHaptics(): CapacitorHaptics | null {
  const w = globalThis as any;
  return w?.Capacitor?.Plugins?.Haptics ?? null;
}

function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Sessizce atla (desteklenmeyen tarayıcı veya kullanıcı etkileşimi öncesi).
  }
}

export function hapticTap(): void {
  const cap = capHaptics();
  if (cap?.impact) {
    void cap.impact({ style: 'LIGHT' }).catch(() => undefined);
    return;
  }
  vibrate(10);
}

export function hapticSuccess(): void {
  const cap = capHaptics();
  if (cap?.notification) {
    void cap.notification({ type: 'SUCCESS' }).catch(() => undefined);
    return;
  }
  vibrate([15, 30, 20]);
}

export function hapticError(): void {
  const cap = capHaptics();
  if (cap?.notification) {
    void cap.notification({ type: 'ERROR' }).catch(() => undefined);
    return;
  }
  vibrate([40, 25, 40]);
}
