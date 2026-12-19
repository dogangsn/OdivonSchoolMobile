// OTOMATIK KOPYA: OdivonSchool/src/app/games/class-race.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { HeroId } from './adventure3d';

/**
 * Sınıf Kulesi and the 3B race (düello, canlı sınıf koşusu): plain logic
 * behind the 3D views, kept here so it can be tested without WebGL.
 */

/** Free heroes; classmates get one each from their uid so everyone looks different. */
const RACE_HEROES: HeroId[] = ['odi', 'fistik', 'pamuk', 'kurbi'];

export function heroForUid(uid: string): HeroId {
  // FNV-1a with a final mix, so similar uids still spread over the heroes.
  let h = 0x811c9dc5;
  for (let i = 0; i < uid.length; i++) h = Math.imul(h ^ uid.charCodeAt(i), 0x01000193) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  return RACE_HEROES[(h >>> 0) % RACE_HEROES.length];
}

export interface Racer {
  id: string;
  name: string;
  /** 0..1 along the track. */
  progress: number;
  done?: boolean;
}

/** At most `max` lanes: the leaders, plus `meId` if it would be left out. */
export function raceLanes(racers: Racer[], max = 8, meId: string | null = null): Racer[] {
  const sorted = [...racers].sort((a, b) => b.progress - a.progress || a.name.localeCompare(b.name, 'tr'));
  const top = sorted.slice(0, max);
  if (meId && !top.some((r) => r.id === meId)) {
    const me = sorted.find((r) => r.id === meId);
    if (me) top[top.length - 1] = me;
  }
  // Keep a stable lane order (by id) so heroes don't swap lanes as ranks change.
  return top.sort((a, b) => a.id.localeCompare(b.id));
}

export const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

// ------------------------------------------------------------------ Sınıf Kulesi

/** XP for one floor of the class tower. */
export const XP_PER_FLOOR = 100;

export interface TowerState {
  xp: number;
  floors: number;
  goal: number;
  pct: number;
  reached: boolean;
  /** Top helpers this week. */
  top: { name: string; xp: number }[];
}

/** Weekly goal: 3 floors per student, at least 10, at most 120. */
export function towerGoal(memberCount: number): number {
  return Math.max(10, Math.min(120, Math.round(memberCount * 3)));
}

export function classTower(entries: { displayName: string; xp: number }[], memberCount: number): TowerState {
  const xp = entries.reduce((n, e) => n + Math.max(0, e.xp || 0), 0);
  const floors = Math.floor(xp / XP_PER_FLOOR);
  const goal = towerGoal(memberCount);
  return {
    xp,
    floors,
    goal,
    pct: Math.min(100, Math.round((floors / goal) * 100)),
    reached: floors >= goal,
    top: [...entries]
      .filter((e) => e.xp > 0)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 3)
      .map((e) => ({ name: e.displayName, xp: e.xp })),
  };
}
