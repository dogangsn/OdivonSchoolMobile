// OTOMATIK KOPYA: OdivonSchool/src/app/core/deneme.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  PoolCategory,
  addTasksToPlan,
  denemePlanTasks,
  denemeSummaries,
  rankPlaceOf,
  rankScopes,
  telafiTemplate,
  assemble,
  denemeNet,
  fullTemplate,
  questionTotal,
  remainingSec,
  scaleSessions,
  scoreDeneme,
  templatesFor,
} from './deneme';

function cat(id: string, subject: string, n: number, order = 0, seen: Record<string, { t: number; c: boolean }> = {}): PoolCategory {
  return { id, subject, topic: `Konu ${id}`, order, questions: Array.from({ length: n }, (_, i) => ({ id: `${id}_${i}` })), seen };
}

describe('deneme', () => {
  it('uses the real LGS and TYT layouts', () => {
    const lgs = fullTemplate(8);
    expect(questionTotal(lgs.sessions)).toBe(90);
    expect(lgs.sessions.map((s) => s.minutes)).toEqual([75, 80]);
    expect(lgs.wrongPerCorrect).toBe(3);
    const tyt = fullTemplate(11);
    expect(questionTotal(tyt.sessions)).toBe(120);
    expect(tyt.sessions[0].minutes).toBe(165);
    expect(tyt.wrongPerCorrect).toBe(4);
    expect(fullTemplate(3).wrongPerCorrect).toBe(0);
    expect(questionTotal(fullTemplate(0).sessions)).toBe(120);
  });

  it('offers mini, half and branş denemeleri', () => {
    const ids = templatesFor(8).map((t) => t.id);
    expect(ids).toContain('lgs-sozel');
    expect(ids).toContain('mini');
    expect(ids).toContain('brans-matematik');
    const mini = templatesFor(10).find((t) => t.id === 'mini')!;
    expect(questionTotal(mini.sessions)).toBe(20);
    expect(mini.sessions.length).toBe(1);
    expect(questionTotal(templatesFor(12).find((t) => t.id === 'tyt-yarim')!.sessions)).toBe(60);
  });

  it('scales a template keeping the ders dağılımı', () => {
    const s = scaleSessions(fullTemplate(8).sessions, 45);
    expect(questionTotal(s)).toBe(45);
    const tr = s[0].sections.find((x) => x.id === 'turkce')!.parts[0].count;
    const din = s[0].sections.find((x) => x.id === 'din')!.parts[0].count;
    expect(tr).toBe(10);
    expect(din).toBe(5);
    expect(questionTotal(scaleSessions(fullTemplate(8).sessions, 200))).toBe(90);
  });

  it('spreads questions over konular, unseen first, and fills shortages from the same test', () => {
    const t = fullTemplate(4);
    const pool = [
      cat('tr1', 'Türkçe', 10, 1, { tr1_0: { t: 1, c: true }, tr1_1: { t: 2, c: true } }),
      cat('tr2', 'Türkçe', 10, 2),
      cat('m1', 'Matematik', 3, 1),
      cat('f1', 'Fen Bilimleri', 20, 1),
    ];
    const a = assemble(t.sessions, pool, () => 0.5);
    const tr = a.sessions[0].sections.find((x) => x.id === 'turkce')!;
    expect(tr.questionIds.length).toBe(10);
    expect(tr.questionIds.filter((id) => id.startsWith('tr1')).length).toBe(5);
    expect(tr.questionIds).not.toContain('tr1_0');
    // Konu order inside the test.
    expect(tr.questionIds.slice(0, 5).every((id) => id.startsWith('tr1'))).toBeTrue();
    const mat = a.sessions[0].sections.find((x) => x.id === 'matematik')!;
    expect(mat.questionIds.length).toBe(3);
    expect(mat.expected).toBe(10);
    // Sosyal has no questions: the section is dropped.
    expect(a.sessions[0].sections.some((x) => x.id === 'sosyal')).toBeFalse();
    expect(a.total).toBe(23);
    expect(a.expected).toBe(40);
    expect(new Set(a.sessions.flatMap((s) => s.sections.flatMap((x) => x.questionIds))).size).toBe(23);
  });

  it('borrows from other dersler inside a test (TYT Sosyal)', () => {
    const t = fullTemplate(10);
    const a = assemble(t.sessions, [cat('t', 'Tarih', 30), cat('c', 'Coğrafya', 30)], () => 0.3);
    const sos = a.sessions[0].sections.find((x) => x.id === 'sosyal')!;
    expect(sos.questionIds.length).toBe(20);
  });

  it('scores nets, konular, kazanımlar and the LGS estimate', () => {
    const sessions = fullTemplate(8).sessions;
    const pool = [
      cat('tr', 'Türkçe', 20),
      cat('ink', 'T.C. İnkılap Tarihi ve Atatürkçülük', 10),
      cat('din', 'Din Kültürü ve Ahlak Bilgisi', 10),
      cat('en', 'İngilizce', 10),
      cat('mat', 'Matematik', 20),
      cat('fen', 'Fen Bilimleri', 20),
    ];
    const a = assemble(sessions, pool);
    const questions = new Map(pool.flatMap((c) => c.questions.map((q) => [q.id, { correctOptionId: 'a', categoryId: c.id, outcomeCode: `${c.id}.1` }] as const)));
    const answers: Record<string, string> = {};
    for (const id of a.sessions.flatMap((s) => s.sections.flatMap((x) => x.questionIds))) answers[id] = 'a';
    const perfect = scoreDeneme({ sessions: a.sessions, wrongPerCorrect: 3, scoreKind: 'lgs', topicNames: a.topicNames, usedSec: [100, 200] }, answers, questions);
    expect(perfect.net).toBe(90);
    expect(perfect.score!).toBeGreaterThan(499);
    expect(perfect.durationSec).toBe(300);
    // 3 wrong in Türkçe.
    const tr = a.sessions[0].sections[0].questionIds;
    answers[tr[0]] = 'b';
    answers[tr[1]] = 'b';
    answers[tr[2]] = 'b';
    delete answers[tr[3]];
    const r = scoreDeneme({ sessions: a.sessions, wrongPerCorrect: 3, scoreKind: 'lgs', topicNames: a.topicNames, usedSec: [] }, answers, questions);
    expect(r.sections[0].net).toBe(15);
    expect(r.sections[0].empty).toBe(1);
    expect(r.topics[0].categoryId).toBe('tr');
    expect(r.outcomes[0].code).toBe('tr.1');
    expect(r.score!).toBeLessThan(500);
    expect(r.percentile).not.toBeNull();
  });

  it('nets and the running clock', () => {
    expect(denemeNet(10, 3, 3)).toBe(9);
    expect(denemeNet(10, 3, 0)).toBe(10);
    expect(denemeNet(10, 1, 4)).toBe(9.75);
    const d = { sessions: [{ id: 's', name: 'S', minutes: 10, sections: [] }], current: 0, startedAt: 1_000 };
    expect(remainingSec(d, 1_000 + 60_000)).toBe(540);
    expect(remainingSec(d, 1_000 + 999_000)).toBe(0);
    expect(remainingSec({ ...d, startedAt: null }, 0)).toBe(600);
  });

  it('measures time per question: slowest, rushed and stuck', () => {
    const sessions = [{ id: 's', name: 'S', minutes: 10, sections: [{ id: 'x', name: 'Mat', questionIds: ['a', 'b', 'c', 'd'], expected: 4 }] }];
    const qs = new Map(['a', 'b', 'c', 'd'].map((id) => [id, { correctOptionId: 'a', categoryId: 'k' }] as const));
    // pace = 600 / 4 = 150 sn
    const r = scoreDeneme(
      { sessions, wrongPerCorrect: 0, scoreKind: null, topicNames: {}, usedSec: [] },
      { a: 'a', b: 'b', c: 'b' },
      qs,
      { a: 60, b: 10, c: 400, d: 5 }
    );
    expect(r.timing!.measured).toBeTrue();
    expect(r.timing!.slowest[0].id).toBe('c');
    expect(r.timing!.rushed.map((t) => t.id)).toEqual(['b']);
    expect(r.timing!.stuck.map((t) => t.id)).toEqual(['c']);
    expect(r.sections[0].avgSec).toBe(119);
    expect(r.sections[0].paceSec).toBe(150);
    const none = scoreDeneme({ sessions, wrongPerCorrect: 0, scoreKind: null, topicNames: {}, usedSec: [] }, {}, qs);
    expect(none.timing!.measured).toBeFalse();
  });

  it('builds a telafi deneme and plan tasks from the weak konular', () => {
    const topics = [
      { categoryId: 'k1', topic: 'Kesirler', section: 'Matematik', correct: 0, wrong: 2, empty: 0, total: 2, net: 0 },
      { categoryId: 'k2', topic: 'Paragraf', section: 'Türkçe', correct: 1, wrong: 1, empty: 0, total: 2, net: 1 },
      { categoryId: 'k3', topic: 'Tam', section: 'Türkçe', correct: 2, wrong: 0, empty: 0, total: 2, net: 2 },
    ];
    const t = telafiTemplate({ title: 'LGS', grade: 8, wrongPerCorrect: 3 }, { topics })!;
    expect(t.kind).toBe('telafi');
    expect(questionTotal(t.sessions)).toBe(10);
    expect(t.sessions[0].sections.flatMap((x) => x.parts.flatMap((p) => p.categoryIds))).toEqual(['k1', 'k2']);
    const a = assemble(t.sessions, [cat('k1', 'Matematik', 8), cat('k2', 'Türkçe', 8), cat('k3', 'Türkçe', 8)]);
    expect(a.total).toBe(10);
    expect(a.sessions[0].sections.flatMap((x) => x.questionIds).some((id) => id.startsWith('k3'))).toBeFalse();
    expect(telafiTemplate({ title: 'x', grade: 8, wrongPerCorrect: 3 }, { topics: [topics[2]] })).toBeNull();

    const tasks = denemePlanTasks('d1', { title: 'LGS' }, { topics });
    expect(tasks.length).toBe(2);
    const days = [
      { date: '2026-12-12', tasks: [] as { id: string }[] },
      { date: '2026-12-13', tasks: [] as { id: string }[] },
      { date: '2026-12-14', tasks: [{ id: tasks[1].id }] },
    ];
    expect(addTasksToPlan(days, tasks, '2026-12-13')).toBe(1);
    expect(days[0].tasks.length).toBe(0);
    expect(days[1].tasks[0].id).toBe(tasks[0].id);
    expect(addTasksToPlan(days, tasks, '2026-12-13')).toBe(0);
  });

  it('ranks in class, school, district, city and Odivon', () => {
    const p = rankPlaceOf({ city: 'Ankara', district: 'Çankaya', schoolLicense: { schoolId: 's1' }, classIds: ['c1', 'c2'] });
    expect(p).toEqual({ city: 'Ankara', district: 'Ankara/Çankaya', schoolId: 's1', classId: 'c1' });
    expect(rankScopes(p).map((s) => s.id)).toEqual(['class', 'school', 'district', 'city', 'all']);
    expect(rankScopes(p)[2].label).toBe('Çankaya ilçesinde');
    expect(rankScopes(rankPlaceOf({})).map((s) => s.id)).toEqual(['all']);
    expect(rankPlaceOf({ district: 'Çankaya' }).district).toBeNull();
  });

  it('summarises denemeler for the parent with the net change', () => {
    const mk = (id: string, templateId: string, net: number, at: number): any => ({
      id, templateId, grade: 8, title: id, icon: '🎯', status: 'done', createdAt: at, finishedAt: at, scoreKind: 'lgs',
      result: { net, total: 90, correct: 0, wrong: 0, empty: 0, score: 300, topics: [], timing: { rushed: [1, 2, 3] } },
    });
    const now = 10 * 86400000;
    const rows = denemeSummaries([mk('old', 'lgs', 40, now - 9 * 86400000), mk('mini', 'mini', 10, now - 5 * 86400000), mk('new', 'lgs', 52.5, now - 86400000)], now);
    expect(rows.map((r) => r.id)).toEqual(['new', 'mini', 'old']);
    expect(rows[0].delta).toBe(12.5);
    expect(rows[0].isNew).toBeTrue();
    expect(rows[1].delta).toBeNull();
    expect(rows[0].rushed).toBe(3);
  });
});
