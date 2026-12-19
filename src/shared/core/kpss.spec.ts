// OTOMATIK KOPYA: OdivonSchool/src/app/core/kpss.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { EXAMS, kpssScores, pastPapers, questionCount } from './central-exam';
import { PoolCategory, assemble, fullTemplate, scoreDeneme, templatesFor } from './deneme';
import { KPSS_AREAS, kpssAreaOf } from './kpss';

function cat(id: string, subject: string, n: number, order = 0): PoolCategory {
  return { id, subject, topic: id, order, questions: Array.from({ length: n }, (_, i) => ({ id: `${id}_${i}` })) };
}

describe('kpss', () => {
  it('follows the ÖSYM GY-GK layout', () => {
    expect(questionCount(EXAMS.kpss)).toBe(120);
    expect(EXAMS.kpss.sessions[0].minutes).toBe(130);
    const total = Object.values(KPSS_AREAS).reduce((n, a) => n + a.count, 0);
    expect(total).toBe(120);
    expect(kpssAreaOf('kpss-genel-kultur-temel-haklar')).toBe('vatandaslik');
    expect(kpssAreaOf('mat-5')).toBeNull();
    expect(pastPapers('kpss').length).toBeGreaterThan(0);
  });

  it('estimates P3, P93 and P94 in 40-100, rising with net', () => {
    const low = kpssScores(10, 10);
    const high = kpssScores(45, 40);
    expect(high.P3).toBeGreaterThan(low.P3);
    expect(high.P93).toBeGreaterThan(high.P3);
    expect(high.P94).toBeGreaterThan(high.P93);
    const max = kpssScores(60, 60);
    expect(max.P3).toBeLessThanOrEqual(100);
    expect(kpssScores(-5, -5).P3).toBeGreaterThanOrEqual(40);
  });

  it('fills the deneme by konu area, not by the shared ders name', () => {
    const pool: PoolCategory[] = [];
    let order = 0;
    for (const a of Object.values(KPSS_AREAS)) {
      for (const id of a.categoryIds) pool.push(cat(id, id.includes('yetenek') ? 'Genel Yetenek' : 'Genel Kültür', 40, order++));
    }
    const t = fullTemplate(0);
    expect(t.scoreKind).toBe('kpss');
    const a = assemble(t.sessions, pool);
    expect(a.total).toBe(120);
    const gk = a.sessions[0].sections.find((s) => s.id === 'gk')!;
    const tarih = gk.questionIds.filter((q) => KPSS_AREAS.tarih.categoryIds.some((c) => q.startsWith(c + '_')));
    expect(tarih.length).toBe(27);
    const guncel = gk.questionIds.filter((q) => q.startsWith('kpss-genel-kultur-guncel-olaylar_'));
    expect(guncel.length).toBe(6);

    const questions = new Map<string, { correctOptionId: string; categoryId: string }>();
    for (const c of pool) for (const q of c.questions) questions.set(q.id, { correctOptionId: 'a', categoryId: c.id });
    const answers = Object.fromEntries([...questions.keys()].map((id) => [id, 'a']));
    const r = scoreDeneme({ sessions: a.sessions, wrongPerCorrect: 4, scoreKind: 'kpss', topicNames: a.topicNames, usedSec: [] }, answers, questions);
    expect(r.net).toBe(120);
    expect(r.score).toBe(kpssScores(60, 60).P3);
  });

  it('keeps half and mini KPSS denemeleri', () => {
    const ids = templatesFor(0).map((t) => t.id);
    expect(ids).toContain('kpss-yarim');
    expect(ids).toContain('mini');
  });
});
