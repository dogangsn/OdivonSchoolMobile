// OTOMATIK KOPYA: OdivonSchool/src/app/core/timetable.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Öğretmen ders programı: zil saatleri, haftalık çizelge, "şu an hangi ders" ve günlük plan notları. */

export interface Bell {
  start: string; // "08:30"
  end: string; // "09:10"
}

export interface Lesson {
  classId: string; // '' = not one of my classes
  label: string; // shown name, e.g. "7-A"
  subject: string;
}

/** teacherTimetable/{uid} */
export interface Timetable {
  bells: Bell[];
  /** "1".."5" (Mon-Fri; "6","7" allowed) → slot index → lesson */
  week: Record<string, Record<string, Lesson>>;
  /** "yyyy-mm-dd_slot" → plan note */
  plans: Record<string, string>;
  updatedAt: number;
}

export const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const MAX_SLOTS = 12;

const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Bells from a start time, lesson and break length, with an optional lunch after `lunchAfter` lessons. */
export function makeBells(count: number, start = '08:30', lesson = 40, rest = 10, lunchAfter = 0, lunch = 40): Bell[] {
  const out: Bell[] = [];
  let t = toMin(start);
  if (!Number.isFinite(t)) t = 510;
  for (let i = 0; i < Math.min(MAX_SLOTS, Math.max(1, count)); i++) {
    out.push({ start: toTime(t), end: toTime(t + lesson) });
    t += lesson + (lunchAfter && i + 1 === lunchAfter ? lunch : rest);
  }
  return out;
}

export function emptyTimetable(): Timetable {
  return { bells: makeBells(8), week: {}, plans: {}, updatedAt: 0 };
}

export function validBells(bells: Bell[]): string[] {
  const errors: string[] = [];
  let prev = -1;
  bells.forEach((b, i) => {
    const s = toMin(b.start), e = toMin(b.end);
    if (!Number.isFinite(s) || !Number.isFinite(e)) errors.push(`${i + 1}. ders saati geçersiz.`);
    else if (e <= s) errors.push(`${i + 1}. dersin bitişi başlangıçtan sonra olmalı.`);
    else if (s < prev) errors.push(`${i + 1}. ders bir önceki bitmeden başlıyor.`);
    if (Number.isFinite(e)) prev = e;
  });
  return errors;
}

/** Monday = 1 … Sunday = 7 */
export const isoDay = (d: Date) => ((d.getDay() + 6) % 7) + 1;

export interface NowInfo {
  state: 'once' | 'ders' | 'teneffus' | 'bitti' | 'tatil';
  slot: number | null; // current lesson (ders) or the next one (teneffüs / önce)
  lesson: Lesson | null;
  next: { slot: number; lesson: Lesson | null } | null;
  minutesLeft: number | null; // to the next bell
}

export function nowInfo(t: Pick<Timetable, 'bells' | 'week'>, at = new Date()): NowInfo {
  const day = t.week[String(isoDay(at))] ?? {};
  const hasLessons = Object.keys(day).length > 0;
  const m = at.getHours() * 60 + at.getMinutes();
  const lessonAt = (i: number) => day[String(i)] ?? null;
  const nextFrom = (i: number) => {
    for (let k = i; k < t.bells.length; k++) if (lessonAt(k) || !hasLessons) return { slot: k, lesson: lessonAt(k) };
    return null;
  };
  if (!hasLessons && isoDay(at) > 5) return { state: 'tatil', slot: null, lesson: null, next: null, minutesLeft: null };
  for (let i = 0; i < t.bells.length; i++) {
    const s = toMin(t.bells[i].start), e = toMin(t.bells[i].end);
    if (m < s) {
      return { state: i === 0 ? 'once' : 'teneffus', slot: i, lesson: lessonAt(i), next: nextFrom(i), minutesLeft: s - m };
    }
    if (m < e) return { state: 'ders', slot: i, lesson: lessonAt(i), next: nextFrom(i + 1), minutesLeft: e - m };
  }
  return { state: 'bitti', slot: null, lesson: null, next: null, minutesLeft: null };
}

export const planKey = (date: string, slot: number) => `${date}_${slot}`;

/** Weekly lesson count per class label (for the summary row). */
export function weeklyCounts(t: Pick<Timetable, 'week'>): { label: string; count: number }[] {
  const c = new Map<string, number>();
  for (const day of Object.values(t.week)) for (const l of Object.values(day)) if (l?.label) c.set(l.label, (c.get(l.label) ?? 0) + 1);
  return [...c.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

/** Drops plan notes older than `days` so the doc stays small. */
export function prunePlans(plans: Record<string, string>, today: string, days = 60): Record<string, string> {
  const limit = new Date(today);
  limit.setDate(limit.getDate() - days);
  const min = limit.toISOString().slice(0, 10);
  return Object.fromEntries(Object.entries(plans).filter(([k, v]) => v.trim() && k.slice(0, 10) >= min));
}
