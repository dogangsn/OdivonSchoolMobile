// OTOMATIK KOPYA: OdivonSchool/src/app/core/topic-videos.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { VideoRef, parseYouTube } from './video';

/**
 * Konulara seçilmiş videolar: topicVideos/{noteSlug} holds the hand-picked
 * YouTube videos for a Defter Notu tema (yönetici seçer, öğretmen önerir).
 */
export interface TopicVideo extends VideoRef {
  title: string;
  channel?: string;
}

export interface TopicVideoDoc {
  videos: TopicVideo[];
  updatedAt: number;
}

export interface TopicVideoSuggestion {
  id: string;
  slug: string;
  video: TopicVideo;
  note: string;
  uid: string;
  name: string;
  createdAt: number;
}

export const TOPIC_VIDEOS_MAX = 5;

/** YouTube search used while a tema has no chosen video yet. */
export function youtubeSearchUrl(grade: number, subject: string, title: string): string {
  const q = `${grade}. sınıf ${subject} ${title} konu anlatımı`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

/** Builds a TopicVideo from a pasted link; returns an error message instead when it is not usable. */
export function toTopicVideo(link: string, title: string, channel = ''): TopicVideo | string {
  const ref = parseYouTube(link);
  if (!ref) return 'Geçerli bir YouTube bağlantısı yapıştırın.';
  const t = title.trim();
  if (t.length < 3) return 'Videonun başlığını yazın.';
  if (t.length > 120) return 'Başlık en fazla 120 karakter olabilir.';
  const v: TopicVideo = { id: ref.id, start: ref.start, title: t };
  const c = channel.trim().slice(0, 60);
  if (c) v.channel = c;
  return v;
}

/** Adds without duplicates (same video id) and keeps the list short. */
export function addVideo(list: TopicVideo[], v: TopicVideo): TopicVideo[] {
  if (list.some((x) => x.id === v.id)) return list;
  return [...list, v].slice(0, TOPIC_VIDEOS_MAX);
}

export function moveVideo(list: TopicVideo[], index: number, dir: -1 | 1): TopicVideo[] {
  const j = index + dir;
  if (j < 0 || j >= list.length) return list;
  const out = list.slice();
  [out[index], out[j]] = [out[j], out[index]];
  return out;
}
