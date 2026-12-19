// OTOMATIK KOPYA: OdivonSchool/src/app/core/hero-lessons.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { roundsFor } from '../games/adventure3d';
import { PROVINCE_POINTS, provinceRegion } from '../games/explore-games';
import { REGIONS } from '../games/bookworm';
import { PLANETS } from '../games/explore-games';
import { HERO_LESSONS, LESSON_PHASES, LessonScene, gradedCount, heroLessonBySlug, heroLessonsForGrade, lessonText, sceneAt } from './hero-lessons';

describe('hero-lessons', () => {
  it('every lesson walks through the six phases in order', () => {
    const order = LESSON_PHASES.map((p) => p.id);
    for (const l of HERO_LESSONS) {
      const seen: string[] = [];
      for (const b of l.beats) if (seen.at(-1) !== b.phase) seen.push(b.phase);
      expect(seen).withContext(l.slug).toEqual(order);
    }
  });

  it('questions are well formed', () => {
    for (const l of HERO_LESSONS) {
      for (const b of l.beats) {
        if (b.kind !== 'ask') continue;
        expect(b.options.length).toBeGreaterThanOrEqual(2);
        expect(b.correct).toBeGreaterThanOrEqual(0);
        expect(b.correct).toBeLessThan(b.options.length);
        expect(new Set(b.options).size).toBe(b.options.length);
        expect(b.hint.length).toBeGreaterThan(10);
        expect(b.explain.length).toBeGreaterThan(10);
        if (b.pickScene) {
          const s = sceneAt(l, l.beats.indexOf(b));
          expect(s.kind).withContext('tap targets need a compare scene').toBe('compare');
          expect(b.options.length).toBe(2);
        }
      }
    }
  });

  it('every lesson has exactly one deliberate hero mistake to correct', () => {
    for (const l of HERO_LESSONS) {
      expect(l.beats.filter((b) => b.kind === 'ask' && b.heroMistake).length).withContext(l.slug).toBe(1);
    }
  });

  it('cake scenes are whole cakes', () => {
    for (const l of HERO_LESSONS) {
      l.beats.forEach((_, i) => {
        const s = sceneAt(l, i);
        const cakes = s.kind === 'cake' ? [s.shares] : s.kind === 'compare' ? [s.left.shares, s.right.shares] : [];
        for (const sh of cakes) expect(sh.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
      });
    }
  });

  it('practice beats have enough rounds', () => {
    for (const l of HERO_LESSONS) {
      for (const b of l.beats) {
        if (b.kind !== 'practice') continue;
        const rounds = b.rounds ?? (b.adventure && b.setId ? roundsFor(b.adventure, b.setId) : []);
        expect(rounds.length).withContext(l.slug).toBeGreaterThanOrEqual(b.count);
        for (const r of b.rounds ?? []) {
          expect(r.correct).toBeLessThan(r.options.length);
          expect(new Set(r.options).size).toBe(r.options.length);
        }
      }
    }
  });

  it('scenes and actions belong to the lesson’s world', () => {
    const sceneKinds: Record<string, string[]> = {
      pasta: ['cake', 'compare'],
      saat: ['clock'],
      harita: ['map'],
      gezegen: ['planets'],
      hucre: ['cell'],
    };
    const actionKind: Record<string, string> = { pasta: 'cut', saat: 'turn', harita: 'regions', gezegen: 'orbit', hucre: 'open-cell' };
    for (const l of HERO_LESSONS) {
      const scenes: LessonScene[] = [];
      for (const b of l.beats) {
        if ((b.kind === 'say' || b.kind === 'ask') && b.scene) scenes.push(b.scene);
        if (b.kind === 'practice') for (const r of b.rounds ?? []) if (r.scene) scenes.push(r.scene);
        if (b.kind === 'do') expect(b.action.kind).withContext(l.slug).toBe(actionKind[l.world]);
      }
      for (const sc of scenes) expect(sceneKinds[l.world]).withContext(`${l.slug} ${sc.kind}`).toContain(sc.kind);
      for (const sc of scenes) {
        if (sc.kind === 'map' && sc.province) expect(PROVINCE_POINTS[sc.province]).withContext(sc.province).toBeTruthy();
        if (sc.kind === 'planets' && sc.focus && sc.focus !== 'gunes') expect(PLANETS.some((p) => p.id === sc.focus)).withContext(sc.focus).toBeTrue();
        if (sc.kind === 'clock') {
          expect(sc.hour).toBeGreaterThanOrEqual(1);
          expect(sc.hour).toBeLessThanOrEqual(12);
        }
      }
    }
  });

  it('every region has map points for its label', () => {
    for (const r of REGIONS) {
      expect(Object.keys(PROVINCE_POINTS).some((n) => provinceRegion(n) === r.id)).withContext(r.id).toBeTrue();
    }
  });

  it('finds lessons and fills in the hero name', () => {
    const l = heroLessonBySlug('kesir-yarim-ceyrek')!;
    expect(l).toBeTruthy();
    expect(heroLessonsForGrade(3)).toContain(l);
    expect(heroLessonsForGrade(7)).not.toContain(l);
    expect(new Set(HERO_LESSONS.map((x) => x.slug)).size).toBe(HERO_LESSONS.length);
    expect(gradedCount(l)).toBe(6);
    expect(lessonText('Ben {ad}, {ad} gibi', 'Odi')).toBe('Ben Odi, Odi gibi');
  });
});
