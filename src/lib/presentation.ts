/** Canlı sunumlar (web core/services/presentation.ts + shared-library deck paylaşımı ile aynı yollar). */
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { cleanSlide, publicSlide } from '@/shared/core/presentation';
import { sharedId } from '@/shared/core/shared-library';
import type { DeckResponse, DeckSession, Presentation, Slide } from '@/shared/models/presentation';
import type { SharedContent } from '@/shared/models/shared-content';
import type { AppUser } from '@/shared/models/user';

export function watchMyDecks(uid: string, next: (l: Presentation[]) => void): () => void {
  return onSnapshot(
    query(collection(db, 'presentations'), where('ownerId', '==', uid)),
    (s) => next(s.docs.map((d) => d.data() as Presentation).sort((a, b) => b.updatedAt - a.updatedAt)),
    () => next([])
  );
}

export async function deckById(id: string): Promise<Presentation | null> {
  const snap = await getDoc(doc(db, `presentations/${id}`));
  return snap.exists() ? (snap.data() as Presentation) : null;
}

export async function saveDeck(
  ownerId: string,
  data: { title: string; subject: string; grade: number; slides: Slide[] },
  id?: string
): Promise<string> {
  const ref = id ? doc(db, `presentations/${id}`) : doc(collection(db, 'presentations'));
  const now = Date.now();
  const prev = id ? await deckById(id) : null;
  const deck: Presentation = {
    id: ref.id,
    ownerId,
    title: data.title.trim().slice(0, 120),
    subject: data.subject,
    grade: data.grade,
    slides: data.slides.map(cleanSlide),
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  await setDoc(ref, deck);
  return ref.id;
}

export const deleteDeck = (id: string) => deleteDoc(doc(db, `presentations/${id}`));

export async function shareDeck(user: AppUser, d: Presentation, description: string) {
  const now = Date.now();
  let data: SharedContent = {
    ownerId: user.uid,
    ownerName: (user.displayName || 'Öğretmen').slice(0, 80),
    school: (user.school || '').slice(0, 120),
    description: description.trim().slice(0, 500),
    updatedAt: now,
    id: sharedId('deck', d.id),
    kind: 'deck',
    sourceId: d.id,
    title: d.title,
    subject: d.subject,
    grade: d.grade,
    slides: d.slides,
    itemCount: d.slides.length,
    copies: 0,
    createdAt: now,
  };
  const ref = doc(db, `sharedContent/${data.id}`);
  const prev = await getDoc(ref).catch(() => null);
  if (prev?.exists()) {
    const p = prev.data() as SharedContent;
    data = { ...data, copies: p.copies, createdAt: p.createdAt };
  }
  await setDoc(ref, data);
}

// ---------------------------------------------------------------- canlı oturum
const base = (classId: string, sessionId: string) => `classes/${classId}/decks/${sessionId}`;

export async function startSession(classId: string, teacherId: string, deck: Presentation): Promise<string> {
  const ref = doc(collection(db, `classes/${classId}/decks`));
  const s: DeckSession = {
    id: ref.id,
    classId,
    teacherId,
    deckId: deck.id,
    title: deck.title,
    status: 'live',
    slideIndex: 0,
    slideCount: deck.slides.length,
    slide: publicSlide(deck.slides[0]),
    revealIndex: null,
    locked: false,
    createdAt: Date.now(),
    endedAt: null,
  };
  await setDoc(ref, s);
  return ref.id;
}

export function watchSession(classId: string, sessionId: string, next: (s: DeckSession | null) => void) {
  return onSnapshot(
    doc(db, base(classId, sessionId)),
    (s) => next(s.exists() ? (s.data() as DeckSession) : null),
    () => next(null)
  );
}

export function watchResponses(classId: string, sessionId: string, next: (l: DeckResponse[]) => void) {
  return onSnapshot(
    collection(db, `${base(classId, sessionId)}/responses`),
    (s) => next(s.docs.map((d) => d.data() as DeckResponse)),
    () => next([])
  );
}

export const goToSlide = (classId: string, sessionId: string, index: number, slide: Slide) =>
  updateDoc(doc(db, base(classId, sessionId)), {
    slideIndex: index,
    slide: publicSlide(slide),
    revealIndex: null,
    locked: false,
  });

export const revealAnswer = (classId: string, sessionId: string, correctIndex: number | null) =>
  updateDoc(doc(db, base(classId, sessionId)), { revealIndex: correctIndex, locked: correctIndex !== null });

export const setLocked = (classId: string, sessionId: string, locked: boolean) =>
  updateDoc(doc(db, base(classId, sessionId)), { locked });

export const endSession = (classId: string, sessionId: string) =>
  updateDoc(doc(db, base(classId, sessionId)), { status: 'ended', endedAt: Date.now() });
