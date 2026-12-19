// OTOMATIK KOPYA: OdivonSchool/src/app/core/avatar.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { levelForXp } from '../games/scoring';
import { isUnlimited } from './entitlements';
import type { AppUser } from '../models/user';
import { heroUnlocksAt } from '../games/adventure3d';

/** Avatar: hayvan + arka plan + çerçeve. Seviye atladıkça yenileri açılır; bazıları Pro'ya özel. */
export interface AvatarChoice {
  a: string; // animal id
  bg: string; // background id
  f: string; // frame id
}

export interface AvatarItem {
  id: string;
  label: string;
  level: number;
  premium?: boolean;
}

export const ANIMALS: (AvatarItem & { emoji: string })[] = [
  { id: 'baykus', label: 'Baykuş', emoji: '🦉', level: 1 },
  { id: 'kedi', label: 'Kedi', emoji: '🐱', level: 1 },
  { id: 'kopek', label: 'Köpek', emoji: '🐶', level: 1 },
  { id: 'tavsan', label: 'Tavşan', emoji: '🐰', level: 2 },
  { id: 'panda', label: 'Panda', emoji: '🐼', level: 3 },
  { id: 'tilki', label: 'Tilki', emoji: '🦊', level: 4 },
  { id: 'kaplan', label: 'Kaplan', emoji: '🐯', level: 5 },
  { id: 'penguen', label: 'Penguen', emoji: '🐧', level: 6 },
  { id: 'kurbaga', label: 'Kurbağa', emoji: '🐸', level: 7 },
  { id: 'aslan', label: 'Aslan', emoji: '🦁', level: 8 },
  { id: 'ahtapot', label: 'Ahtapot', emoji: '🐙', level: 10 },
  { id: 'kartal', label: 'Kartal', emoji: '🦅', level: 12 },
  { id: 'unicorn', label: 'Tek boynuzlu at', emoji: '🦄', level: 1, premium: true },
  { id: 'ejderha', label: 'Ejderha', emoji: '🐲', level: 5, premium: true },
  { id: 'robot', label: 'Robot', emoji: '🤖', level: 3, premium: true },
];

export const BACKGROUNDS: (AvatarItem & { css: string })[] = [
  { id: 'mor', label: 'Mor', css: 'linear-gradient(135deg,#6366f1,#8b5cf6)', level: 1 },
  { id: 'mavi', label: 'Mavi', css: 'linear-gradient(135deg,#0ea5e9,#2563eb)', level: 1 },
  { id: 'yesil', label: 'Yeşil', css: 'linear-gradient(135deg,#22c55e,#15803d)', level: 2 },
  { id: 'turuncu', label: 'Turuncu', css: 'linear-gradient(135deg,#f97316,#ea580c)', level: 3 },
  { id: 'pembe', label: 'Pembe', css: 'linear-gradient(135deg,#ec4899,#db2777)', level: 4 },
  { id: 'gece', label: 'Gece', css: 'linear-gradient(135deg,#0f172a,#334155)', level: 6 },
  { id: 'gunbatimi', label: 'Gün batımı', css: 'linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)', level: 9 },
  { id: 'altin', label: 'Altın', css: 'linear-gradient(135deg,#fde047,#f59e0b,#b45309)', level: 1, premium: true },
  { id: 'galaksi', label: 'Galaksi', css: 'radial-gradient(circle at 30% 30%,#a78bfa,#1e1b4b 70%)', level: 1, premium: true },
];

export const FRAMES: (AvatarItem & { css: string })[] = [
  { id: 'yok', label: 'Yok', css: 'none', level: 1 },
  { id: 'beyaz', label: 'Beyaz', css: '0 0 0 3px #fff, 0 0 0 5px #cbd5e1', level: 2 },
  { id: 'bronz', label: 'Bronz', css: '0 0 0 3px #b45309', level: 4 },
  { id: 'gumus', label: 'Gümüş', css: '0 0 0 3px #94a3b8, 0 0 10px #cbd5e1', level: 7 },
  { id: 'altin', label: 'Altın', css: '0 0 0 3px #f59e0b, 0 0 14px #fde047', level: 11 },
  { id: 'gokkusagi', label: 'Gökkuşağı', css: '0 0 0 3px #ec4899, 0 0 0 6px #8b5cf6, 0 0 16px #22d3ee', level: 1, premium: true },
];

export const DEFAULT_AVATAR: AvatarChoice = { a: 'baykus', bg: 'mor', f: 'yok' };

type U = Pick<AppUser, 'xp' | 'role' | 'subscriptionStatus' | 'subscriptionExpiresAt' | 'subscriptionPlan' | 'subscriptionPeriod'>;

export function isUnlocked(item: AvatarItem, user: U | null | undefined): boolean {
  const level = levelForXp(user?.xp ?? 0);
  if (item.premium) return isUnlimited(user);
  return level >= item.level;
}

/** Stored choice, falling back item by item to the default when unknown or locked. */
export function resolveAvatar(choice: Partial<AvatarChoice> | null | undefined, user: U | null | undefined) {
  const pick = <T extends AvatarItem>(list: T[], id: string | undefined, def: string): T => {
    const found = list.find((x) => x.id === id);
    return found && isUnlocked(found, user) ? found : list.find((x) => x.id === def)!;
  };
  return {
    animal: pick(ANIMALS, choice?.a, DEFAULT_AVATAR.a),
    bg: pick(BACKGROUNDS, choice?.bg, DEFAULT_AVATAR.bg),
    frame: pick(FRAMES, choice?.f, DEFAULT_AVATAR.f),
  };
}

/** Items that unlock exactly at `level` (for the level-up message). */
export function unlocksAt(level: number): string[] {
  return [
    ...[...ANIMALS, ...BACKGROUNDS, ...FRAMES].filter((x) => !x.premium && x.level === level).map((x) => x.label),
    ...heroUnlocksAt(level),
  ];
}
