// OTOMATIK KOPYA: OdivonSchool/src/app/games/review-garden.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { ReviewCard } from '../models/learning';
import { GARDEN_COLS, gardenState, subjectColor } from './review-garden';

const NOW = 1_000_000;

function card(id: string, box: number, dueAt: number, updatedAt = 0, subject = 'Matematik'): ReviewCard {
  return { questionId: id, categoryId: 'c', subject, outcomeCode: null, box, dueAt, wrongCount: 1, updatedAt };
}

describe('review-garden', () => {
  it('turns boxes into growth stages and due cards into thirsty plants', () => {
    const s = gardenState([card('a', 1, NOW + 10), card('b', 5, NOW - 1), card('c', 9, NOW + 5)], NOW);
    expect(s.total).toBe(3);
    expect(s.thirsty).toBe(1);
    expect(s.blooming).toBe(2);
    expect(s.plants[0].id).toBe('b');
    expect(s.plants[0].thirsty).toBeTrue();
    expect(s.plants.find((p) => p.id === 'c')!.stage).toBe(5);
    expect(s.plants.find((p) => p.id === 'a')!.stage).toBe(1);
  });

  it('caps the garden and keeps thirsty plants in it', () => {
    const cards = Array.from({ length: 40 }, (_, i) => card('q' + i, 2, i < 30 ? NOW + 100 : NOW - 100, i));
    const s = gardenState(cards, NOW, 12);
    expect(s.plants.length).toBe(12);
    expect(s.plants.slice(0, 10).every((p) => p.thirsty)).toBeTrue();
    expect(s.thirsty).toBe(10);
  });

  it('lays plants out in centred rows without overlap', () => {
    const s = gardenState(Array.from({ length: GARDEN_COLS + 2 }, (_, i) => card('q' + i, 3, NOW + 1)), NOW);
    const spots = new Set(s.plants.map((p) => `${p.x},${p.z}`));
    expect(spots.size).toBe(s.plants.length);
    const lastRow = s.plants.slice(GARDEN_COLS);
    expect(lastRow[0].x + lastRow[1].x).toBeCloseTo(0);
  });

  it('gives a subject the same flower colour every time', () => {
    expect(subjectColor('Fen Bilimleri')).toBe(subjectColor('Fen Bilimleri'));
  });
});
