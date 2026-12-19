// OTOMATIK KOPYA: OdivonSchool/src/app/core/calendar.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Sınıf takvimi: sınavlar, etkinlikler, toplantılar ve ödev teslim günleri. */

export type EventKind = 'sinav' | 'etkinlik' | 'toplanti' | 'gezi' | 'tatil' | 'diger';

export const EVENT_KINDS: { id: EventKind; label: string; emoji: string }[] = [
  { id: 'sinav', label: 'Sınav', emoji: '📝' },
  { id: 'etkinlik', label: 'Etkinlik', emoji: '🎉' },
  { id: 'toplanti', label: 'Veli toplantısı', emoji: '👨‍👩‍👧' },
  { id: 'gezi', label: 'Gezi', emoji: '🚌' },
  { id: 'tatil', label: 'Tatil', emoji: '🏖️' },
  { id: 'diger', label: 'Diğer', emoji: '📌' },
];
export const KIND_EMOJI: Record<string, string> = { ...Object.fromEntries(EVENT_KINDS.map((k) => [k.id, k.emoji])), odev: '📚' };

/** classes/{c}/events/{id} */
export interface ClassEvent {
  id: string;
  title: string;
  date: string; // yyyy-mm-dd
  time: string; // '' or HH:mm
  kind: EventKind;
  note: string;
  createdAt: number;
}

/** What a calendar cell shows (class events plus assignment due days). */
export interface CalItem {
  id: string;
  date: string;
  time: string;
  title: string;
  kind: EventKind | 'odev';
  note: string;
  link?: string[];
}

export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Weeks (Mon-Sun) covering a month; days outside the month are included to fill the rows. */
export function monthGrid(year: number, month: number): { date: string; day: number; inMonth: boolean }[][] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  const weeks: { date: string; day: number; inMonth: boolean }[][] = [];
  const d = new Date(start);
  do {
    const w = [];
    for (let i = 0; i < 7; i++) {
      w.push({ date: localDay(d), day: d.getDate(), inMonth: d.getMonth() === month });
      d.setDate(d.getDate() + 1);
    }
    weeks.push(w);
  } while (d.getMonth() === month);
  return weeks;
}

export function calItems(
  events: ClassEvent[],
  assignments: { id: string; title: string; dueAt?: number | null }[],
  classId: string
): CalItem[] {
  const out: CalItem[] = events.map((e) => ({ id: e.id, date: e.date, time: e.time, title: e.title, kind: e.kind, note: e.note }));
  for (const a of assignments) {
    if (!a.dueAt) continue;
    out.push({ id: `odev-${a.id}`, date: localDay(new Date(a.dueAt)), time: '', title: `Ödev teslimi: ${a.title}`, kind: 'odev', note: '', link: ['/ogretmen/sinif', classId] });
  }
  return out.sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
}

export function byDay(items: CalItem[]): Record<string, CalItem[]> {
  const m: Record<string, CalItem[]> = {};
  for (const i of items) (m[i.date] ??= []).push(i);
  return m;
}

export function upcoming(items: CalItem[], today: string, days = 30): CalItem[] {
  const end = new Date(today + 'T12:00:00');
  end.setDate(end.getDate() + days);
  const last = localDay(end);
  return items.filter((i) => i.date >= today && i.date <= last);
}

export function validEvent(e: Pick<ClassEvent, 'title' | 'date' | 'time'>): string | null {
  if (!e.title.trim()) return 'Etkinliğe bir ad verin.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return 'Bir tarih seçin.';
  if (e.time && !/^\d{2}:\d{2}$/.test(e.time)) return 'Saat geçersiz.';
  return null;
}

const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** iCalendar file so the teacher (or parents) can add the class calendar to their phone. */
export function toIcs(items: CalItem[], calName: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OdivonSchool//Sinif Takvimi//TR', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsText(calName)}`];
  for (const i of items) {
    const d = i.date.replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${i.id}@odivonschool`, `DTSTAMP:${stamp}`);
    if (i.time) {
      const t = i.time.replace(':', '') + '00';
      const endH = String(Math.min(23, Number(i.time.slice(0, 2)) + 1)).padStart(2, '0');
      lines.push(`DTSTART;TZID=Europe/Istanbul:${d}T${t}`, `DTEND;TZID=Europe/Istanbul:${d}T${endH}${i.time.slice(3)}00`);
    } else {
      const next = new Date(i.date + 'T12:00:00');
      next.setDate(next.getDate() + 1);
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${localDay(next).replace(/-/g, '')}`);
    }
    lines.push(`SUMMARY:${icsText(`${KIND_EMOJI[i.kind] ?? ''} ${i.title}`.trim())}`);
    if (i.note) lines.push(`DESCRIPTION:${icsText(i.note)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export const ANNOUNCE_MAX = 1000;
