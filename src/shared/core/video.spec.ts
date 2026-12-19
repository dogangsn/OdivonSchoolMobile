// OTOMATIK KOPYA: OdivonSchool/src/app/core/video.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { cleanQuizItem, clockText, dueStop, embedUrl, parseClock, parseTime, parseYouTube, validateVideoQuiz, videoPlan } from './video';

describe('video', () => {
  it('parses YouTube links', () => {
    expect(parseYouTube('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s')).toEqual({ id: 'dQw4w9WgXcQ', start: 90 });
    expect(parseYouTube('https://youtu.be/dQw4w9WgXcQ?t=42')).toEqual({ id: 'dQw4w9WgXcQ', start: 42 });
    expect(parseYouTube('youtube.com/shorts/dQw4w9WgXcQ')?.id).toBe('dQw4w9WgXcQ');
    expect(parseYouTube('https://m.youtube.com/embed/dQw4w9WgXcQ')?.id).toBe('dQw4w9WgXcQ');
    expect(parseYouTube('dQw4w9WgXcQ')?.id).toBe('dQw4w9WgXcQ');
    expect(parseYouTube('https://vimeo.com/123')).toBeNull();
    expect(parseYouTube('https://youtube.com/watch?v=bad"id')).toBeNull();
    expect(parseTime('1h2m3s')).toBe(3723);
  });
  it('builds a nocookie embed url', () => {
    expect(embedUrl({ id: 'dQw4w9WgXcQ', start: 90 })).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&start=90');
    expect(embedUrl({ id: '<script>', start: 0 })).toBe('');
  });
  it('validates and cleans questions', () => {
    const q = { prompt: 'Videoda ne anlatıldı?', options: ['A', '', 'C'], correctIndex: 2, explanation: '' };
    expect(validateVideoQuiz({ id: 'dQw4w9WgXcQ', start: 0 }, [q])).toEqual([]);
    expect(validateVideoQuiz(null, []).length).toBe(2);
    expect(cleanQuizItem(q)).toEqual({ prompt: 'Videoda ne anlatıldı?', options: ['A', 'C'], correctIndex: 1, explanation: '' });
  });
});

describe('videoda duran sorular', () => {
  it('reads and writes clock times', () => {
    expect(parseClock('1:30')).toBe(90);
    expect(parseClock('1:02:03')).toBe(3723);
    expect(parseClock('75')).toBe(75);
    expect(parseClock('1:75')).toBeNull();
    expect(parseClock('')).toBeNull();
    expect(clockText(90)).toBe('1:30');
    expect(clockText(3723)).toBe('1:02:03');
  });

  it('splits stops from after-video questions and finds the due one', () => {
    const plan = videoPlan(4, [120, 0, 30, 5], 10);
    expect(plan.stops).toEqual([{ at: 30, index: 2 }, { at: 120, index: 0 }]);
    expect(plan.after).toEqual([1, 3]);
    expect(dueStop(plan, 20, new Set())).toBeNull();
    expect(dueStop(plan, 31, new Set())).toEqual({ at: 30, index: 2 });
    // jumping ahead still stops at the first unanswered question
    expect(dueStop(plan, 200, new Set())).toEqual({ at: 30, index: 2 });
    expect(dueStop(plan, 200, new Set([2]))).toEqual({ at: 120, index: 0 });
    expect(dueStop(plan, 200, new Set([0, 2]))).toBeNull();
  });
});
