// OTOMATIK KOPYA: OdivonSchool/src/app/core/behavior.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { BehaviorEvent, FamilyThread } from '../models/family';

export interface BehaviorSkill {
  id: string;
  label: string;
  emoji: string;
  points: number;
}

/** ClassDojo tarzı hazır davranışlar. Olumlular önce; olumsuzlar "geliştirilecek". */
export const BEHAVIOR_SKILLS: BehaviorSkill[] = [
  { id: 'katilim', label: 'Derse katılım', emoji: '🙋', points: 1 },
  { id: 'yardim', label: 'Yardımlaşma', emoji: '🤝', points: 1 },
  { id: 'odev', label: 'Ödevini yaptı', emoji: '📚', points: 1 },
  { id: 'ozen', label: 'Özenli çalışma', emoji: '✨', points: 1 },
  { id: 'nezaket', label: 'Nezaket', emoji: '💐', points: 1 },
  { id: 'takim', label: 'Takım çalışması', emoji: '🧩', points: 1 },
  { id: 'azim', label: 'Azim', emoji: '💪', points: 1 },
  { id: 'odev-eksik', label: 'Ödev eksik', emoji: '📝', points: -1 },
  { id: 'boldu', label: 'Dersi böldü', emoji: '🔇', points: -1 },
  { id: 'gec', label: 'Geç kaldı', emoji: '⏰', points: -1 },
  { id: 'hazirliksiz', label: 'Hazırlıksız geldi', emoji: '🎒', points: -1 },
];

export const BEHAVIOR_NOTE_MAX = 200;
export const FAMILY_MESSAGE_MAX = 1000;

export interface BehaviorTotals {
  plus: number;
  minus: number;
  net: number;
  /** Share of positive points, 0-100; null when there are none. */
  positivePct: number | null;
}

export function behaviorTotals(events: Pick<BehaviorEvent, 'points'>[]): BehaviorTotals {
  let plus = 0;
  let minus = 0;
  for (const e of events) {
    if (e.points > 0) plus += e.points;
    else minus += -e.points;
  }
  const all = plus + minus;
  return { plus, minus, net: plus - minus, positivePct: all ? Math.round((plus / all) * 100) : null };
}

/** Totals per student, counting only events at or after `since`. */
export function totalsByStudent(events: BehaviorEvent[], since = 0): Record<string, BehaviorTotals> {
  const groups: Record<string, BehaviorEvent[]> = {};
  for (const e of events) {
    if (e.createdAt < since) continue;
    (groups[e.studentUid] ??= []).push(e);
  }
  const out: Record<string, BehaviorTotals> = {};
  for (const [uid, list] of Object.entries(groups)) out[uid] = behaviorTotals(list);
  return out;
}

/** Most frequent behaviours, for the parent's "bu hafta en çok" line. */
export function topSkills(events: BehaviorEvent[], n = 3): { label: string; emoji: string; count: number; positive: boolean }[] {
  const m = new Map<string, { label: string; emoji: string; count: number; positive: boolean }>();
  for (const e of events) {
    const cur = m.get(e.skillId) ?? { label: e.label, emoji: e.emoji, count: 0, positive: e.points > 0 };
    cur.count++;
    m.set(e.skillId, cur);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || Number(b.positive) - Number(a.positive)).slice(0, n);
}

/** Monday 00:00 of the current week (local time). */
export function startOfWeek(now = new Date()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

/** Whether the other side wrote after I last looked. */
export function isUnread(t: FamilyThread | null | undefined, me: 'teacher' | 'parent'): boolean {
  if (!t || t.lastFrom === me) return false;
  return t.lastAt > (me === 'teacher' ? t.teacherSeenAt : t.parentSeenAt);
}
