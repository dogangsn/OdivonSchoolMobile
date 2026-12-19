// OTOMATIK KOPYA: OdivonSchool/src/app/core/minik.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  ANIMAL_SOUNDS,
  MINIK_ACTIVITIES,
  MinikActivityId,
  ROUNDS_PER_GAME,
  TRACE_PATHS,
  WORDS,
  addTime,
  buildRounds,
  checkpoints,
  emptyProgress,
  firstSound,
  parentGate,
  recordGame,
  remainingSeconds,
  starsFor,
  traceDone,
  traceScore,
  weeklySummary,
} from './minik';

/** Deterministic rng for repeatable tests. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const QUIZ_IDS = MINIK_ACTIVITIES.map((a) => a.id).filter((id) => id !== 'cizgi') as MinikActivityId[];

describe('minik', () => {
  it('her etkinlikte veliye ev önerisi ve kazanım var', () => {
    MINIK_ACTIVITIES.forEach((a) => {
      expect(a.goal.length).toBeGreaterThan(10);
      expect(a.home.length).toBeGreaterThan(20);
    });
  });

  it('sözcükler benzersiz', () => {
    expect(new Set(WORDS.map((w) => w.w)).size).toBe(WORDS.length);
    expect(firstSound('inek')).toBe('İ');
    expect(firstSound('çilek')).toBe('Ç');
  });

  for (const age of [4, 5] as const) {
    it(`${age} yaş: her etkinlik geçerli turlar üretir`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        for (const id of QUIZ_IDS) {
          const rounds = buildRounds(id, age, seeded(seed * 31 + id.length));
          expect(rounds.length).withContext(id).toBe(ROUNDS_PER_GAME);
          for (const r of rounds) {
            expect(r.options.length).withContext(`${id} ${r.prompt}`).toBeGreaterThanOrEqual(2);
            expect(r.correct).toBeGreaterThanOrEqual(0);
            expect(r.correct).toBeLessThan(r.options.length);
            expect(r.speech.length).toBeGreaterThan(5);
          }
        }
      }
    });
  }

  it('saymaca: doğru seçenek görseldeki sayı; 4-5 yaşta en fazla 5', () => {
    for (let seed = 1; seed < 60; seed++) {
      const [r] = buildRounds('sayma', 4, seeded(seed), 1);
      const n = r.visual?.kind === 'items' ? r.visual.items.length : -1;
      const opt = r.options[r.correct];
      expect(opt.kind === 'number' && opt.value).toBe(n);
      expect(n).toBeLessThanOrEqual(5);
      const values = r.options.map((o) => (o.kind === 'number' ? o.value : 0));
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it('örüntü: cevap örüntünün devamı', () => {
    for (let seed = 1; seed < 60; seed++) {
      const [r] = buildRounds('oruntu', 5, seeded(seed), 1);
      expect(r.visual?.kind).toBe('pattern');
      const opts = r.options.map((o) => (o.kind === 'emoji' ? o.value : ''));
      expect(new Set(opts).size).toBe(opts.length);
    }
  });

  it('ilk ses: seçeneklerin ilk sesleri farklı, doğru olan istenen sesle başlıyor', () => {
    for (let seed = 1; seed < 60; seed++) {
      const [r] = buildRounds('sesler', 5, seeded(seed), 1);
      const labels = r.options.map((o) => (o.kind === 'emoji' ? o.label ?? '' : ''));
      expect(new Set(labels.map(firstSound)).size).toBe(3);
      const s = r.prompt.match(/“(.+)”/)?.[1];
      expect(firstSound(labels[r.correct])).toBe(s!);
    }
  });

  it('çok-az: doğru grup gerçekten çok/az', () => {
    for (let seed = 1; seed < 60; seed++) {
      const [r] = buildRounds('karsilastir', 5, seeded(seed), 1);
      const sizes = r.options.map((o) => (o.kind === 'group' ? o.items.length : 0));
      const more = r.prompt.includes('çok');
      const other = sizes[1 - r.correct];
      if (more) expect(sizes[r.correct]).toBeGreaterThan(other);
      else expect(sizes[r.correct]).toBeLessThan(other);
    }
  });

  it('yıldızlar', () => {
    expect(starsFor(5, 5)).toBe(3);
    expect(starsFor(3, 5)).toBe(2);
    expect(starsFor(1, 5)).toBe(1);
  });

  it('çizgi takibi: yolu izleyen çizgi geçer, rastgele çizgi geçmez', () => {
    const path = TRACE_PATHS.find((p) => p.id === 'zikzak')!.points;
    const good = checkpoints(path, 1).map((p) => ({ x: p.x + 2, y: p.y - 2 }));
    expect(traceDone(traceScore(path, good))).toBeTrue();
    const half = good.slice(0, Math.floor(good.length / 2));
    expect(traceDone(traceScore(path, half))).toBeFalse();
    const off = good.map((p) => ({ x: p.x, y: 100 - p.y }));
    expect(traceDone(traceScore(path, off))).toBeFalse();
  });

  it('günlük süre ve veli kilidi', () => {
    expect(remainingSeconds(15, 600)).toBe(300);
    expect(remainingSeconds(15, 2000)).toBe(0);
    const g = parentGate(seeded(3));
    const [x, y] = g.q.split(' × ').map((s) => parseInt(s, 10));
    expect(x * y).toBe(g.a);
  });

  it('ilerleme ve haftalık özet', () => {
    let p = emptyProgress();
    p = recordGame(p, 'sayma', 3, 1000);
    p = recordGame(p, 'sayma', 2, 2000);
    expect(p.acts.sayma).toEqual({ played: 2, stars: 5, best: 3, lastAt: 2000 });
    expect(p.stars).toBe(5);
    p = addTime(p, '2026-12-01', 300);
    p = addTime(p, '2026-12-01', 120);
    p = addTime(p, '2026-11-01', 600);
    const s = weeklySummary(p, '2026-12-03');
    expect(s.minutes).toBe(7);
    expect(s.activeDays).toBe(1);
    expect(s.suggest.id).not.toBe('sayma');
    let q = emptyProgress();
    for (let d = 1; d <= 70; d++) q = addTime(q, `2026-0${1 + Math.floor((d - 1) / 28)}-${String(((d - 1) % 28) + 1).padStart(2, '0')}`, 60);
    expect(Object.keys(q.days).length).toBe(60);
  });
});

describe('minik 3B oyunlar', () => {
  it('Hayvan Treni: doğru vagon, sesi sorulan hayvan', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const age of [4, 5] as const) {
        for (const r of buildRounds('tren', age, seeded(seed))) {
          const o = r.options[r.correct];
          const a = ANIMAL_SOUNDS.find((x) => o.kind === 'emoji' && x.e === o.value)!;
          expect(r.prompt).toContain(a.sound);
          expect(r.options.length).toBe(age === 4 ? 3 : 4);
        }
      }
    }
    expect(new Set(ANIMAL_SOUNDS.map((a) => a.sound)).size).toBe(ANIMAL_SOUNDS.length);
  });

  it('Balon Çiftliği: doğru sayı balon sayısı', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const r of buildRounds('balon', 5, seeded(seed))) {
        const o = r.options[r.correct];
        expect(r.visual?.kind === 'items' && o.kind === 'number' && r.visual.items.length === o.value).toBeTrue();
      }
    }
  });

  it('3B etkinlikler işaretli', () => {
    expect(MINIK_ACTIVITIES.filter((a) => a.three).map((a) => a.id)).toEqual(['balon', 'bahce', 'tren']);
  });
});
