// OTOMATIK KOPYA: OdivonSchool/src/app/core/presentation.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { DeckResponse, PublicSlide, Slide, SlideType } from '../models/presentation';

export const DECK_MAX_SLIDES = 40;
export const OPEN_ANSWER_MAX = 200;

export const SLIDE_TYPES: { type: SlideType; icon: string; label: string; hint: string }[] = [
  { type: 'text', icon: '📄', label: 'Anlatım', hint: 'Başlık, metin ve görsel' },
  { type: 'quiz', icon: '✅', label: 'Soru', hint: 'Doğru cevabı olan çoktan seçmeli' },
  { type: 'poll', icon: '📊', label: 'Anket', hint: 'Doğrusu yok, sınıfın görüşü' },
  { type: 'open', icon: '💬', label: 'Açık cevap', hint: 'Kısa yazılı cevaplar duvarı' },
  { type: 'draw', icon: '🎨', label: 'Çizim', hint: 'Öğrenciler kendi ekranında çizer, çizimler tahtada galeri olur' },
];

export function blankSlide(type: SlideType): Slide {
  const withOptions = type === 'quiz' || type === 'poll';
  return {
    type,
    title: '',
    body: '',
    imageUrl: '',
    options: withOptions ? ['', ''] : [],
    correctIndex: type === 'quiz' ? 0 : -1,
  };
}

export function publicSlide(s: Slide): PublicSlide {
  return { type: s.type, title: s.title, body: s.body, imageUrl: s.imageUrl, options: s.type === 'quiz' || s.type === 'poll' ? s.options : [] };
}

/** Only https images, so a deck can't point students at odd links. */
export function safeImageUrl(url: string): string {
  const t = url.trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(t) ? t : '';
}

export function validateDeck(title: string, slides: Slide[]): string[] {
  const errors: string[] = [];
  if (!title.trim()) errors.push('Sunuma bir ad verin.');
  if (!slides.length) errors.push('En az bir slayt ekleyin.');
  if (slides.length > DECK_MAX_SLIDES) errors.push(`En fazla ${DECK_MAX_SLIDES} slayt olabilir.`);
  slides.forEach((s, i) => {
    const n = i + 1;
    if (!s.title.trim() && !s.body.trim()) errors.push(`${n}. slayt boş.`);
    if (s.imageUrl.trim() && !safeImageUrl(s.imageUrl)) errors.push(`${n}. slayttaki görsel bağlantısı https:// ile başlamalı.`);
    if (s.type === 'quiz' || s.type === 'poll') {
      const filled = s.options.filter((o) => o.trim());
      if (filled.length < 2) errors.push(`${n}. slaytta en az iki seçenek olmalı.`);
      if (s.options.length > 6) errors.push(`${n}. slaytta en fazla 6 seçenek olabilir.`);
      if (s.type === 'quiz' && !s.options[s.correctIndex]?.trim()) errors.push(`${n}. slaytta doğru cevabı işaretleyin.`);
    }
  });
  return errors;
}

/** Drops empty options and keeps correctIndex pointing at the same option. */
export function cleanSlide(s: Slide): Slide {
  const keep = s.options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
  const correctIndex = s.type === 'quiz' ? Math.max(0, keep.findIndex((x) => x.i === s.correctIndex)) : -1;
  return {
    type: s.type,
    title: s.title.trim().slice(0, 120),
    body: s.body.trim().slice(0, 1500),
    imageUrl: safeImageUrl(s.imageUrl),
    options: s.type === 'quiz' || s.type === 'poll' ? keep.map((x) => x.o.slice(0, 120)) : [],
    correctIndex,
  };
}

export interface SlideTally {
  answered: number;
  counts: number[];
  texts: { name: string; text: string }[];
  drawings: { uid: string; name: string; drawing: string }[];
}

export function tallySlide(slide: PublicSlide | Slide, responses: DeckResponse[], index: number): SlideTally {
  const mine = responses.filter((r) => r.slide === index);
  const counts = slide.options.map(() => 0);
  const texts: { name: string; text: string }[] = [];
  const drawings: { uid: string; name: string; drawing: string }[] = [];
  for (const r of mine) {
    if (r.drawing) drawings.push({ uid: r.uid, name: r.name, drawing: r.drawing });
    if (r.choice !== null && r.choice >= 0 && r.choice < counts.length) counts[r.choice]++;
    if (r.text) texts.push({ name: r.name, text: r.text });
  }
  return { answered: mine.length, counts, texts, drawings };
}

export const responseId = (slide: number, uid: string) => `${slide}_${uid}`;
