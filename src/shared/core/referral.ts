// OTOMATIK KOPYA: OdivonSchool/src/app/core/referral.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Arkadaşını davet et: ödül tablosu ve davet kodunun tarayıcıda saklanması.
 * Ödülleri sunucu yazar (cloudflare/src/referral.ts); buradaki sayılar
 * yalnızca ekranda gösterilir, ikisini aynı tutun.
 */
export const INVITEE_XP = 100;
export const INVITEE_PRO_DAYS = 7;
export const INVITER_XP = 250;
export const MAX_REWARDED_INVITES = 50;
export const CLAIM_WINDOW_DAYS = 14;

export interface ReferralMilestone {
  count: number;
  proDays: number;
  badge?: string;
}
export const REFERRAL_MILESTONES: ReferralMilestone[] = [
  { count: 1, proDays: 0, badge: 'davetci' },
  { count: 3, proDays: 7 },
  { count: 5, proDays: 14, badge: 'elci' },
  { count: 10, proDays: 30, badge: 'buyukelci' },
];

export const INVITE_CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
const STORAGE_KEY = 'odivon.davet';
/** Linke tıklandıktan sonra kod bu kadar süre hatırlanır. */
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

export function normalizeInviteCode(v: unknown): string {
  return typeof v === 'string' ? v.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : '';
}

/** https://school.odivon.com/kayit?davet=KOD */
export function inviteLink(code: string, origin = globalThis.location?.origin ?? 'https://school.odivon.com'): string {
  return `${origin}/kayit?davet=${encodeURIComponent(code)}`;
}

/** Davet edenin bir sonraki basamağı (hepsi geçildiyse null). */
export function nextMilestone(count: number): ReferralMilestone | null {
  return REFERRAL_MILESTONES.find((m) => m.count > count) ?? null;
}

/** Adres çubuğundaki ?davet=KOD'u hatırlar (kayıt başka sayfada olsa da). */
export function captureInviteFromUrl(search: string, storage: Storage | undefined = globalThis.localStorage, now = Date.now()): string | null {
  const code = normalizeInviteCode(new URLSearchParams(search).get('davet'));
  if (!INVITE_CODE_RE.test(code)) return null;
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ code, at: now }));
  } catch {
    /* gizli sekme vb. */
  }
  return code;
}

export function storedInvite(storage: Storage | undefined = globalThis.localStorage, now = Date.now()): string | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    if (!code || !INVITE_CODE_RE.test(code) || !at || now - at > KEEP_MS) return null;
    return code;
  } catch {
    return null;
  }
}

export function clearStoredInvite(storage: Storage | undefined = globalThis.localStorage) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* yok say */
  }
}
