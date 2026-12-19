// OTOMATIK KOPYA: OdivonSchool/src/app/core/presentation.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { blankSlide, cleanSlide, publicSlide, safeImageUrl, tallySlide, validateDeck } from './presentation';

describe('presentation', () => {
  it('validates decks', () => {
    const q = { ...blankSlide('quiz'), title: 'Soru', options: ['3', '', '4'], correctIndex: 2 };
    expect(validateDeck('Kesirler', [q])).toEqual([]);
    expect(validateDeck('', [])).toEqual(['Sunuma bir ad verin.', 'En az bir slayt ekleyin.']);
    expect(validateDeck('x', [{ ...q, correctIndex: 1 }])[0]).toContain('doğru cevabı');
    expect(validateDeck('x', [{ ...blankSlide('text'), title: 'a', imageUrl: 'http://x.com/a.png' }])[0]).toContain('https');
  });

  it('cleans empty options and keeps the right answer', () => {
    const c = cleanSlide({ ...blankSlide('quiz'), title: ' Soru ', options: ['3', '', '4'], correctIndex: 2 });
    expect(c.options).toEqual(['3', '4']);
    expect(c.correctIndex).toBe(1);
    expect(c.title).toBe('Soru');
    expect(cleanSlide({ ...blankSlide('open'), title: 'x' }).correctIndex).toBe(-1);
  });

  it('hides the answer and checks images', () => {
    const p = publicSlide({ ...blankSlide('quiz'), title: 'a', options: ['x', 'y'], correctIndex: 1 });
    expect((p as any).correctIndex).toBeUndefined();
    expect(safeImageUrl('https://a.com/x.png')).toBe('https://a.com/x.png');
    expect(safeImageUrl('javascript:alert(1)')).toBe('');
  });

  it('tallies answers of one slide', () => {
    const slide = { ...blankSlide('poll'), options: ['a', 'b', 'c'] };
    const t = tallySlide(slide, [
      { uid: '1', name: 'A', slide: 0, choice: 1, text: null, at: 1 },
      { uid: '2', name: 'B', slide: 0, choice: 1, text: null, at: 1 },
      { uid: '3', name: 'C', slide: 1, choice: 0, text: null, at: 1 },
      { uid: '4', name: 'D', slide: 0, choice: null, text: 'merhaba', at: 1 },
    ], 0);
    expect(t.answered).toBe(3);
    expect(t.counts).toEqual([0, 2, 0]);
    expect(t.texts).toEqual([{ name: 'D', text: 'merhaba' }]);
  });
});
