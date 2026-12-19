// OTOMATIK KOPYA: OdivonSchool/src/app/core/study-plan.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { localDay } from '../games/scoring';
import { outcomeKey, outcomeMastery } from './learning';
import type { OutcomeStat } from '../models/learning';
import type { TestCategory } from '../models/test-category';

/**
 * Kişisel çalışma programı: öğrencinin verisinden 7 günlük plan.
 * Her gün: (1) bekleyen tekrar varsa günün tekrarı, (2) en zayıf kazanımdan
 * alıştırma ya da o kazanımın konusundan test, (3) hiç çalışılmamış bir
 * konunun notu + testi. Hafta sonu bir deneme önerilir.
 */

export type PlanTaskType = 'review' | 'weak' | 'new' | 'note' | 'mock' | 'reading';

export interface PlanTask {
  id: string;
  type: PlanTaskType;
  title: string;
  detail: string;
  link: string;
  query?: Record<string, string>;
  /** Category the task is about: a finished test in it marks the task done. */
  categoryId?: string;
  minutes: number;
}

export interface PlanDay {
  date: string; // YYYY-MM-DD
  tasks: PlanTask[];
}

export interface StudyPlan {
  week: string;
  createdAt: number;
  days: PlanDay[];
}

export interface PlanInput {
  grade: number;
  categories: TestCategory[]; // the student's grade
  stats: OutcomeStat[];
  dueReview: number;
  /** Categories the student already took a test in. */
  attempted: Set<string>;
  /** Defter Notları slug per categoryId, when a note exists. */
  noteSlugs: Map<string, string>;
  start: Date;
  days?: number;
}

function rate(s: OutcomeStat): number {
  return s.total ? s.correct / s.total : 0;
}

export function buildStudyPlan(input: PlanInput, week: string): StudyPlan {
  const days = input.days ?? 7;
  const catById = new Map(input.categories.map((c) => [c.id, c]));

  // Weak and "learning" kazanımlar of this grade, weakest first.
  const weak = input.stats
    .filter((s) => catById.has(s.categoryId) && ['weak', 'learning'].includes(outcomeMastery(s)))
    .sort((a, b) => rate(a) - rate(b) || b.total - a.total);

  // Konular never tested, in program order, alternating subjects.
  const fresh = input.categories.filter((c) => !input.attempted.has(c.id));
  const bySubject = new Map<string, TestCategory[]>();
  for (const c of fresh) bySubject.set(c.subject, [...(bySubject.get(c.subject) ?? []), c]);
  for (const list of bySubject.values()) list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const freshQueue: TestCategory[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of bySubject.values()) {
      const next = list.shift();
      if (next) {
        freshQueue.push(next);
        added = true;
      }
    }
  }
  // Already-tested konular to revisit when nothing is weak or new.
  const revisit = input.categories.filter((c) => input.attempted.has(c.id));

  const out: PlanDay[] = [];
  let wi = 0;
  let fi = 0;
  let ri = 0;
  for (let d = 0; d < days; d++) {
    const date = new Date(input.start);
    date.setDate(date.getDate() + d);
    const key = localDay(date);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const tasks: PlanTask[] = [];

    if (input.dueReview > 0 || d > 0) {
      tasks.push({ id: `${key}-review`, type: 'review', title: 'Günün tekrarı', detail: 'Unutmadan önce hatırla: akıllı tekrardaki soruların.', link: '/tekrar', minutes: 10 });
    }

    const w = weak[wi];
    if (w) {
      wi++;
      const cat = catById.get(w.categoryId)!;
      const text = cat.outcomes?.find((o) => outcomeKey(o.code) === outcomeKey(w.code))?.text ?? w.code;
      tasks.push({
        id: `${key}-weak-${w.categoryId}`,
        type: 'weak',
        title: `Eksik kapat: ${cat.topic}`,
        detail: `%${Math.round(rate(w) * 100)} başarı · ${text}`,
        link: `/test/${cat.id}`,
        categoryId: cat.id,
        minutes: 15,
      });
    }

    if (weekend && (input.grade >= 5) && !out.some((x) => x.tasks.some((t) => t.type === 'mock'))) {
      tasks.push({ id: `${key}-mock`, type: 'mock', title: 'Haftalık deneme', detail: 'Netini ve sıralamanı gör.', link: '/deneme/haftalik', minutes: 60 });
    } else {
      const c = freshQueue[fi] ?? (weak.length ? undefined : revisit[ri % Math.max(1, revisit.length)]);
      if (freshQueue[fi]) fi++;
      else if (c) ri++;
      if (c) {
        const slug = input.noteSlugs.get(c.id);
        if (slug && !input.attempted.has(c.id)) {
          tasks.push({ id: `${key}-note-${c.id}`, type: 'note', title: `Mini ders: ${c.topic}`, detail: `${c.subject} · adım adım kısa ders`, link: `/ders/${slug}`, minutes: 10 });
        }
        tasks.push({
          id: `${key}-new-${c.id}`,
          type: 'new',
          title: `${input.attempted.has(c.id) ? 'Tekrar testi' : 'Yeni konu testi'}: ${c.topic}`,
          detail: c.subject,
          link: `/test/${c.id}`,
          categoryId: c.id,
          minutes: 15,
        });
      }
    }

    if (input.grade <= 4 && d % 2 === 0) {
      tasks.push({ id: `${key}-reading`, type: 'reading', title: 'Günün okuması', detail: 'Göz ısınması, sessiz okuma ve 3 soru.', link: '/okuma/gunun-okumasi', minutes: 10 });
    }
    out.push({ date: key, tasks });
  }
  return { week, createdAt: Date.now(), days: out };
}

export function planMinutes(day: PlanDay): number {
  return day.tasks.reduce((n, t) => n + t.minutes, 0);
}
