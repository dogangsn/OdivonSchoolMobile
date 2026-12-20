/**
 * Akıllı Kütüphane (web core/services/library.ts): MEB ders kitapları,
 * sayfaları kitap sitemizde resim olarak (libraryPagesUrl). İlerleme, sayfa
 * notları ve özetler users/{uid}/library|bookNotes|bookSummaries (web ile aynı).
 */
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';

import { WEB_URL } from '@/lib/config';
import { db } from '@/lib/firebase';
import type { EducationLevel } from '@/shared/models/test-category';

export const LIBRARY_PAGES_URL = 'https://odivon-kitap.web.app';
export const SUMMARY_MAX = 2000;

export interface LibraryBook {
  id: number;
  title: string;
  level: EducationLevel;
  grade: number;
  subject: string;
  volume: number | null;
  pageUrl: string;
  pdfUrl: string | null;
  interactiveUrl: string | null;
}

export interface BookProgress {
  bookId: number;
  page: number;
  pageCount: number;
  updatedAt: number;
}

export interface BookPages {
  pages: number;
  width: number;
  height: number;
  ext: string;
}

export interface BookNote {
  id: string;
  page: number;
  x: number;
  y: number;
  text: string;
  updatedAt: number;
}

export interface PageSummary {
  text: string;
  ai: boolean;
  updatedAt: number;
}

export const COVERS: Record<string, [string, string]> = {
  Türkçe: ['#ef4444', '#b91c1c'],
  'Türk Dili ve Edebiyatı': ['#e11d48', '#9f1239'],
  Matematik: ['#3b82f6', '#1d4ed8'],
  'Hayat Bilgisi': ['#f59e0b', '#c2410c'],
  'Fen Bilimleri': ['#10b981', '#047857'],
  Fizik: ['#0ea5e9', '#0369a1'],
  Kimya: ['#14b8a6', '#0f766e'],
  Biyoloji: ['#22c55e', '#15803d'],
  'Sosyal Bilgiler': ['#f97316', '#c2410c'],
  'T.C. İnkılap Tarihi ve Atatürkçülük': ['#dc2626', '#7f1d1d'],
  Tarih: ['#a16207', '#713f12'],
  Coğrafya: ['#84cc16', '#4d7c0f'],
  İngilizce: ['#8b5cf6', '#6d28d9'],
};

let catalogPromise: Promise<LibraryBook[]> | null = null;
let pagesPromise: Promise<Record<string, BookPages>> | null = null;

function catalog(): Promise<LibraryBook[]> {
  catalogPromise ??= fetch(`${WEB_URL}/kutuphane/kitaplar.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`kitaplar.json: ${res.status}`);
      return res.json() as Promise<LibraryBook[]>;
    })
    .catch((err) => {
      catalogPromise = null;
      throw err;
    });
  return catalogPromise;
}

function pageIndex(): Promise<Record<string, BookPages>> {
  pagesPromise ??= fetch(`${LIBRARY_PAGES_URL}/index.json`)
    .then((res) => (res.ok ? (res.json() as Promise<Record<string, BookPages>>) : {}))
    .catch(() => {
      pagesPromise = null;
      return {};
    });
  return pagesPromise;
}

/** Sayfaları sunucumuzda hazır olan kitaplar (uygulamada okunabilenler). */
export async function readyCatalog(): Promise<LibraryBook[]> {
  const [books, ready] = await Promise.all([catalog(), pageIndex()]);
  return books.filter((b) => ready[String(b.id)]?.pages);
}

export async function bookById(id: number): Promise<LibraryBook | null> {
  return (await catalog()).find((b) => b.id === id) ?? null;
}

export async function bookPages(bookId: number): Promise<{ info: BookPages; url: (page: number) => string } | null> {
  const info = (await pageIndex())[String(bookId)];
  if (!info?.pages) return null;
  return { info, url: (page) => `${LIBRARY_PAGES_URL}/${bookId}/${page}.${info.ext}` };
}

export async function bookProgress(uid: string, bookId: number): Promise<BookProgress | null> {
  try {
    const snap = await getDoc(doc(db, `users/${uid}/library/${bookId}`));
    return snap.exists() ? (snap.data() as BookProgress) : null;
  } catch {
    return null;
  }
}

export async function recentBooks(uid: string, max = 6): Promise<BookProgress[]> {
  try {
    const q = query(collection(db, `users/${uid}/library`), orderBy('updatedAt', 'desc'), limit(max));
    return (await getDocs(q)).docs.map((d) => d.data() as BookProgress);
  } catch {
    return [];
  }
}

export async function saveProgress(uid: string, progress: BookProgress): Promise<void> {
  await setDoc(doc(db, `users/${uid}/library/${progress.bookId}`), progress).catch(() => undefined);
}

export async function bookNotes(uid: string, bookId: number): Promise<BookNote[]> {
  try {
    const snap = await getDoc(doc(db, `users/${uid}/bookNotes/${bookId}`));
    return snap.exists() ? ((snap.data() as { notes: BookNote[] }).notes ?? []) : [];
  } catch {
    return [];
  }
}

export async function saveBookNotes(uid: string, bookId: number, notes: BookNote[]): Promise<void> {
  await setDoc(doc(db, `users/${uid}/bookNotes/${bookId}`), {
    bookId,
    notes: notes.filter((n) => n.text.trim()).slice(0, 300),
    updatedAt: Date.now(),
  });
}

export async function pageSummaries(uid: string, bookId: number): Promise<Record<string, PageSummary>> {
  try {
    const snap = await getDoc(doc(db, `users/${uid}/bookSummaries/${bookId}`));
    return snap.exists() ? ((snap.data() as { pages: Record<string, PageSummary> }).pages ?? {}) : {};
  } catch {
    return {};
  }
}

export async function savePageSummaries(
  uid: string,
  bookId: number,
  pages: Record<string, PageSummary>
): Promise<void> {
  const clean: Record<string, PageSummary> = {};
  for (const [page, s] of Object.entries(pages)) {
    const text = s.text.trim().slice(0, SUMMARY_MAX);
    if (text) clean[page] = { text, ai: !!s.ai, updatedAt: s.updatedAt };
  }
  await setDoc(doc(db, `users/${uid}/bookSummaries/${bookId}`), { bookId, pages: clean, updatedAt: Date.now() });
}
