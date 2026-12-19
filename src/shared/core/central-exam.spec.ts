// OTOMATIK KOPYA: OdivonSchool/src/app/core/central-exam.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  EXAMS,
  ORIGINAL_PAPERS,
  allTests,
  keyOfPaper,
  lgsScore,
  netOf,
  parseExamKey,
  prepareTest,
  questionCount,
  scoreExam,
  tytScore,
  yksRank,
  yksScores,
} from './central-exam';
import { ODIVON_LGS_1 } from './exams/odivon-lgs-1';
import { ODIVON_TYT_1 } from './exams/odivon-tyt-1';

describe('central-exam', () => {
  it('sınav biçimleri gerçek soru sayılarıyla', () => {
    expect(questionCount(EXAMS.lgs)).toBe(90);
    expect(questionCount(EXAMS.tyt)).toBe(120);
    expect(questionCount(EXAMS.ayt)).toBe(160);
    expect(questionCount(EXAMS.ydt)).toBe(80);
    for (const def of Object.values(EXAMS)) {
      for (const t of allTests(def)) {
        if (t.parts) expect(t.parts.reduce((n, p) => n + p.count, 0)).withContext(t.id).toBe(t.count);
      }
    }
  });

  it('net: LGS 3, YKS 4 yanlış bir doğruyu götürür', () => {
    expect(netOf(12, 3, 3)).toBe(11);
    expect(netOf(30, 8, 4)).toBe(28);
  });

  it('anahtarı A-E harfleriyle okur', () => {
    expect(parseExamKey('a b c d e', 5, 'ABCDE')).toBe('ABCDE');
    expect(parseExamKey('ABCDE', 5, 'ABCD')).toBeNull();
    expect(parseExamKey('1-A 2-B 3-C', 3, 'ABCD')).toBe('ABC');
  });

  it('TYT sosyal alt derslerini ayrı puanlar', () => {
    const key = { sosyal: 'ABCDEABCDEABCDEABCDE' };
    const marks = [...'ABCDE'].concat(['B', 'B', 'B', 'B', 'B'], Array(10).fill(''));
    const [r] = scoreExam(EXAMS.tyt, key, { sosyal: marks });
    expect(r.parts.map((p) => p.name)).toEqual(['Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü ve Ahlak Bilgisi']);
    expect([r.parts[0].correct, r.parts[1].correct, r.parts[1].wrong]).toEqual([5, 1, 4]);
    expect(r.net).toBe(5);
  });

  it('puan tahminleri sınırlar içinde', () => {
    expect(lgsScore({ turkce: 20, matematik: 20, fen: 20, inkilap: 10, din: 10, ingilizce: 10 })).toBeCloseTo(500, 0);
    expect(lgsScore({})).toBeCloseTo(194.75, 1);
    expect(tytScore({ turkce: 40, sosyal: 20, matematik: 40, fen: 20 })).toBe(500);
    const full = { matematik: 40, fizik: 14, kimya: 13, biyoloji: 13, edebiyat: 24, tarih1: 10, cografya1: 6, tarih2: 11, cografya2: 11, felsefe: 12, din: 6 };
    const s = yksScores({ turkce: 40, sosyal: 20, matematik: 40, fen: 20 }, full, 80);
    for (const v of Object.values(s)) expect(v).toBeGreaterThan(495);
    expect(yksScores({ turkce: 5 }, full, null).SAY).toBeUndefined();
    expect(yksRank('TYT', 500)).toBe(1);
    expect(yksRank('SAY', 300)).toBeGreaterThan(yksRank('SAY', 400));
  });

  for (const paper of [ODIVON_LGS_1, ODIVON_TYT_1]) {
    describe(paper.title, () => {
      const def = EXAMS[paper.exam];

      it('her testte doğru sayıda, düzgün soru var', () => {
        for (const t of allTests(def)) {
          const qs = paper.tests[t.id] ?? [];
          expect(qs.length).withContext(t.id).toBe(t.count);
          qs.forEach((x, i) => {
            const where = `${t.id} ${i + 1}`;
            expect(x.o.length).withContext(where).toBe(def.letters.length);
            expect(new Set(x.o).size).withContext(where).toBe(x.o.length);
            expect(x.q.trim().length).withContext(where).toBeGreaterThan(5);
            expect(x.ex?.trim().length ?? 0).withContext(where).toBeGreaterThan(5);
            if (x.a !== undefined) expect(x.a >= 0 && x.a < x.o.length).withContext(where).toBeTrue();
          });
        }
      });

      it('doğru şık gösterimde yerinde ve harfler dengeli', () => {
        for (const t of allTests(def)) {
          const raw = paper.tests[t.id];
          const shown = prepareTest(paper.id, t.id, def.letters, raw);
          shown.forEach((s, i) => {
            const correct = raw[i].a !== undefined ? raw[i].o[raw[i].a!] : raw[i].o[0];
            expect(s.options[def.letters.indexOf(s.answer)]).toBe(correct);
            expect([...s.options].sort()).toEqual([...raw[i].o].sort());
          });
          const counts = [...def.letters].map((l) => shown.filter((s) => s.answer === l).length);
          expect(Math.max(...counts) - Math.min(...counts)).withContext(t.id).toBeLessThanOrEqual(Math.ceil(t.count / def.letters.length));
        }
      });

      it('kendi anahtarıyla tam puan alır', () => {
        const key = keyOfPaper(paper);
        const answers = Object.fromEntries(Object.entries(key).map(([k, v]) => [k, [...v]]));
        const r = scoreExam(def, key, answers);
        expect(r.length).toBe(allTests(def).length);
        expect(r.every((x) => x.wrong === 0 && x.blank === 0)).toBeTrue();
      });
    });
  }

  it('listelenen denemelerin hepsi yüklenebilir', () => {
    expect(ORIGINAL_PAPERS.map((p) => `${p.exam}/${p.id}`)).toEqual(['lgs/odivon-1', 'tyt/odivon-1']);
  });
});
