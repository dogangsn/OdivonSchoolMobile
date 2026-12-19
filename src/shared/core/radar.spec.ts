// OTOMATIK KOPYA: OdivonSchool/src/app/core/radar.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { ReviewCard } from '../models/learning';
import { TestCategory } from '../models/test-category';
import { nextCard } from './learning';
import {
  filterCards,
  parseOutcomeCode,
  prerequisiteSteps,
  radarCounts,
  radarPoints,
  subjectLoads,
  traceRoot,
} from './radar';

const card = (id: string, extra: Partial<ReviewCard> = {}): ReviewCard => ({
  questionId: id,
  categoryId: 'c',
  subject: 'Matematik',
  outcomeCode: null,
  box: 1,
  dueAt: 0,
  wrongCount: 1,
  updatedAt: 0,
  ...extra,
});

const cat = (id: string, extra: Partial<TestCategory>): TestCategory =>
  ({ id, level: 'ortaokul', subject: 'Matematik', topic: id, order: 0, ...extra }) as TestCategory;

describe('radar', () => {
  it('counts verdicts and reasons', () => {
    const c = radarCounts([
      card('a'),
      card('b', { status: 'notYet', reason: 'bilgi' }),
      card('c', { status: 'notYet', reason: 'bilgi' }),
      card('d', { status: 'understood', reason: 'dikkat' }),
    ]);
    expect(c).toEqual(jasmine.objectContaining({ total: 4, open: 1, notYet: 2, understood: 1 }));
    expect(c.byReason.bilgi).toBe(2);
    expect(c.byReason.dikkat).toBe(1);
  });

  it('lists "hâlâ anlamadım" first, understood last', () => {
    const list = filterCards([card('u', { status: 'understood' }), card('o'), card('n', { status: 'notYet' })], 'all');
    expect(list.map((c) => c.questionId)).toEqual(['n', 'o', 'u']);
    expect(filterCards(list, 'open').map((c) => c.questionId)).toEqual(['o']);
  });

  it('measures load per ders, ignoring understood cards', () => {
    const loads = subjectLoads([
      card('a', { subject: 'Türkçe - Paragraf' }),
      card('b', { subject: 'Matematik' }),
      card('c', { subject: 'Matematik' }),
      card('d', { subject: 'Matematik', status: 'understood' }),
    ]);
    expect(loads[0]).toEqual({ subject: 'Matematik', open: 2, total: 3, load: 1 });
    expect(loads[1]).toEqual({ subject: 'Türkçe', open: 1, total: 1, load: 0.5 });
  });

  it('draws radar points from 12 o\'clock', () => {
    const p = radarPoints([1, 0, 0, 0], 100, 100, 50);
    expect(p[0]).toEqual({ x: 100, y: 50 });
    expect(p[2]).toEqual({ x: 100, y: 100 });
  });

  it('parses kazanım codes', () => {
    expect(parseOutcomeCode('MAT.5.1.3')).toEqual({ prefix: 'MAT', grade: 5, theme: 1, n: 3 });
    expect(parseOutcomeCode('Kesirler')).toBeNull();
  });

  it('walks back to earlier kazanımlar and the lower sınıf', () => {
    const cats = [
      cat('k6', {
        grades: [6],
        outcomes: [
          { code: 'MAT.6.2.1', text: 'Kesirleri karşılaştırır.' },
          { code: 'MAT.6.2.2', text: 'Kesirlerle toplama işlemi yapar.' },
          { code: 'MAT.6.2.3', text: 'Kesirlerle çarpma işlemi yapar.' },
        ],
      }),
      cat('k5', {
        grades: [5],
        outcomes: [
          { code: 'MAT.5.1.1', text: 'Doğal sayıları okur.' },
          { code: 'MAT.5.3.2', text: 'Kesirlerle toplama ve çıkarma işlemlerini yapar.' },
        ],
      }),
    ];
    const steps = prerequisiteSteps({ outcomeCode: 'MAT.6.2.3', categoryId: 'k6' }, cats);
    expect(steps.map((s) => [s.code, s.kind])).toEqual([
      ['MAT.6.2.2', 'onceki'],
      ['MAT.6.2.1', 'onceki'],
      ['MAT.5.3.2', 'alt-sinif'],
    ]);
  });

  it('falls back to earlier konular without kazanım codes (KPSS)', () => {
    const cats = [
      cat('a', { level: 'kpss', order: 1 }),
      cat('b', { level: 'kpss', order: 2 }),
      cat('c', { level: 'kpss', order: 3 }),
      cat('t', { level: 'kpss', order: 0, subject: 'Tarih' }),
    ];
    const steps = prerequisiteSteps({ outcomeCode: null, categoryId: 'c' }, cats);
    expect(steps.map((s) => s.categoryId)).toEqual(['b', 'a']);
    expect(steps[0].kind).toBe('onceki-konu');
  });

  it('finds the root: the last missed step before a solid one', () => {
    const s = (code: string) => ({ code, text: code, categoryId: 'c', kind: 'onceki' as const });
    expect(traceRoot([{ step: s('A'), correct: 2, total: 2 }]).root).toBeNull();
    const r = traceRoot([
      { step: s('A'), correct: 0, total: 2 },
      { step: s('B'), correct: 1, total: 2 },
      { step: s('C'), correct: 2, total: 2 },
    ]);
    expect(r.root?.code).toBe('B');
    expect(r.stopAt).toBe(2);
    expect(traceRoot([{ step: s('A'), correct: 0, total: 0 }, { step: s('B'), correct: 0, total: 1 }]).root?.code).toBe('B');
  });

  it('a new wrong answer reopens the card with the chosen option and source', () => {
    const prev = card('q', { status: 'understood', reason: 'dikkat', root: 'MAT.5.1.1', box: 3 });
    const ch = nextCard(prev, { questionId: 'q', categoryId: 'c', subject: 'Matematik', outcomeCode: null, correct: false, chosen: 'b' }, 1000, 'deneme');
    expect(ch.kind).toBe('save');
    if (ch.kind !== 'save') return;
    expect(ch.card.status).toBeUndefined();
    expect(ch.card.root).toBeUndefined();
    expect(ch.card.chosen).toBe('b');
    expect(ch.card.source).toBe('deneme');
    expect(ch.card.wrongCount).toBe(2);
  });
});
