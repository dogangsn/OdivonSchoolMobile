// OTOMATIK KOPYA: OdivonSchool/src/app/core/topic-videos.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { addVideo, moveVideo, toTopicVideo, youtubeSearchUrl, TOPIC_VIDEOS_MAX } from './topic-videos';

describe('topic-videos', () => {
  it('YouTube bağlantısından video oluşturur', () => {
    const v = toTopicVideo('https://youtu.be/abcdefghijk?t=90', ' Kesirler ', 'Kanal');
    expect(v).toEqual({ id: 'abcdefghijk', start: 90, title: 'Kesirler', channel: 'Kanal' });
    expect(typeof toTopicVideo('https://example.com', 'Kesirler')).toBe('string');
    expect(typeof toTopicVideo('abcdefghijk', 'K')).toBe('string');
  });

  it('aynı videoyu iki kez eklemez, en fazla 5 tutar', () => {
    let list = addVideo([], { id: 'aaaaaaaaaaa', start: 0, title: 'A' });
    list = addVideo(list, { id: 'aaaaaaaaaaa', start: 0, title: 'A2' });
    expect(list.length).toBe(1);
    for (let i = 0; i < 10; i++) list = addVideo(list, { id: `bbbbbbbbbb${i}`, start: 0, title: 'B' });
    expect(list.length).toBe(TOPIC_VIDEOS_MAX);
  });

  it('sırayı değiştirir', () => {
    const l = [
      { id: 'aaaaaaaaaaa', start: 0, title: 'A' },
      { id: 'bbbbbbbbbbb', start: 0, title: 'B' },
    ];
    expect(moveVideo(l, 1, -1).map((x) => x.title)).toEqual(['B', 'A']);
    expect(moveVideo(l, 0, -1)).toBe(l);
  });

  it('arama bağlantısı sınıf ve konuyu içerir', () => {
    expect(decodeURIComponent(youtubeSearchUrl(5, 'Matematik', 'Kesirler'))).toContain('5. sınıf Matematik Kesirler konu anlatımı');
  });
});
