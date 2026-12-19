// OTOMATIK KOPYA: OdivonSchool/src/app/models/presentation.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Etkileşimli ders sunumu (Nearpod tarzı): öğretmen slaytları yansıtır, öğrenciler kendi ekranında cevaplar. */
export type SlideType = 'text' | 'quiz' | 'poll' | 'open' | 'draw';

export interface Slide {
  type: SlideType;
  title: string;
  body: string;
  /** Optional https image (e.g. from the web or the library). */
  imageUrl: string;
  /** quiz / poll */
  options: string[];
  /** quiz only; -1 for other types */
  correctIndex: number;
}

/** presentations/{id}: the teacher's deck (owner only). */
export interface Presentation {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  grade: number;
  slides: Slide[];
  createdAt: number;
  updatedAt: number;
}

/** What students see of the current slide (no answer). */
export interface PublicSlide {
  type: SlideType;
  title: string;
  body: string;
  imageUrl: string;
  options: string[];
}

/** classes/{classId}/decks/{sessionId}: a deck being presented right now. */
export interface DeckSession {
  id: string;
  classId: string;
  teacherId: string;
  deckId: string;
  title: string;
  status: 'live' | 'ended';
  slideIndex: number;
  slideCount: number;
  slide: PublicSlide;
  /** Set when the teacher reveals a quiz answer on the current slide. */
  revealIndex: number | null;
  /** Students may not answer once the teacher locks the slide. */
  locked: boolean;
  createdAt: number;
  endedAt: number | null;
}

/** classes/{classId}/decks/{sessionId}/responses/{slideIndex}_{uid}: one answer per slide. */
export interface DeckResponse {
  uid: string;
  name: string;
  slide: number;
  choice: number | null;
  text: string | null;
  /** 'draw' slides: the drawing as a vector string (core/sketch.ts). */
  drawing?: string | null;
  at: number;
}
