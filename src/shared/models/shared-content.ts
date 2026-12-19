// OTOMATIK KOPYA: OdivonSchool/src/app/models/shared-content.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import type { MatchPair, QuizItem } from './classroom';
import type { Slide } from './presentation';

export type SharedKind = 'quiz' | 'match' | 'deck';

/** sharedContent/{id}: a copy a teacher shared with every teacher. */
export interface SharedContent {
  id: string;
  ownerId: string;
  ownerName: string;
  school: string;
  kind: SharedKind;
  /** The teacher's own doc it came from (teacherContent or presentations). */
  sourceId: string;
  title: string;
  subject: string;
  grade: number;
  description: string;
  quizItems?: QuizItem[];
  pairs?: MatchPair[];
  slides?: Slide[];
  itemCount: number;
  copies: number;
  createdAt: number;
  updatedAt: number;
}
