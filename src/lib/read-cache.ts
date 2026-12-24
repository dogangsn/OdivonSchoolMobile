/**
 * Firestore okuma kotası (Spark: günde 50k) için önbellek. Web'deki
 * read-cache.ts + FirestoreService ile aynı kurallar: kategori kataloğu tek
 * belgeden (catalog/categories) okunur ve 12 saat saklanır, bir konunun onaylı
 * soruları 6 saat telefonda tutulur, deneme gibi konu başına az soru isteyen
 * yerler konunun tamamı yerine rastgele bir pencere okur.
 *
 * RN'deki Firestore JS SDK'sı kalıcı önbellek tutmaz; bu yüzden bellek +
 * AsyncStorage kullanılır.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Question } from '@/shared/models/question';
import type { TestCategory } from '@/shared/models/test-category';

export const HOUR = 60 * 60 * 1000;
export const CATEGORY_TTL = 12 * HOUR;
export const QUESTION_TTL = 6 * HOUR;
const PREFIX = 'odivon.fsq.v1:';
const CATALOG_KEY = `${PREFIX}catalog`;
const INDEX_KEY = `${PREFIX}index`;
/** Telefonda en çok bu kadar konunun soruları tutulur (AsyncStorage ~6 MB). */
export const MAX_CACHED_TOPICS = 40;

type Entry<T> = { at: number; value: T };
const mem = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

/** Aynı anahtar için eş zamanlı istekleri birleştirir, sonucu ttl boyunca bellekte tutar. */
export function memo<T>(key: string, ttl: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = mem.get(key);
  if (hit && now - hit.at < ttl) return Promise.resolve(hit.value as T);
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const p = load()
    .then((value) => {
      mem.set(key, { at: Date.now(), value });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

async function readStored<T>(key: string, ttl: number): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const e = JSON.parse(raw) as Entry<T>;
    return Date.now() - e.at < ttl ? e.value : null;
  } catch {
    return null;
  }
}

async function writeStored(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    /* depolama dolu */
  }
}

/** En eski konuları silerek soru önbelleğini sınırda tutar. */
export async function touchTopic(key: string, max = MAX_CACHED_TOPICS): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    const list = ((raw ? JSON.parse(raw) : []) as string[]).filter((k) => k !== key);
    list.push(key);
    const drop = list.splice(0, Math.max(0, list.length - max));
    if (drop.length) await AsyncStorage.multiRemove(drop);
    await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(list));
  } catch {
    /* */
  }
}

// ---------------------------------------------------------------- kategoriler

/** Tüm kategoriler: önce telefon, sonra tek belgelik katalog, en son koleksiyon. */
export function allCategories(): Promise<TestCategory[]> {
  return memo('categories', CATEGORY_TTL, async () => {
    const stored = await readStored<TestCategory[]>(CATALOG_KEY, CATEGORY_TTL);
    if (stored?.length) return stored;
    let list: TestCategory[] | null = null;
    try {
      const snap = await getDoc(doc(db, 'catalog/categories'));
      const json = snap.exists() ? (snap.data()['json'] as string | undefined) : undefined;
      if (json) list = JSON.parse(json) as TestCategory[];
    } catch {
      /* katalog yok → koleksiyon */
    }
    if (!list) {
      const snap = await getDocs(collection(db, 'categories'));
      list = snap.docs.map((d) => ({ ...(d.data() as TestCategory), id: d.id }));
    }
    void writeStored(CATALOG_KEY, list);
    return list;
  });
}

// ---------------------------------------------------------------- sorular

const approvedQuery = (categoryId: string) =>
  query(collection(db, 'questions'), where('categoryId', '==', categoryId), where('reviewStatus', '==', 'approved'));

const fullKey = (categoryId: string) => `${PREFIX}q:${categoryId}`;

/** Konunun tüm onaylı soruları; son 6 saatte okunduysa telefondan. */
export function approvedQuestions(categoryId: string): Promise<Question[]> {
  const key = fullKey(categoryId);
  return memo(key, QUESTION_TTL, async () => {
    const stored = await readStored<Question[]>(key, QUESTION_TTL);
    if (stored) return stored;
    const snap = await getDocs(approvedQuery(categoryId));
    const list = snap.docs.map((d) => ({ ...(d.data() as Question), id: d.id }));
    void writeStored(key, list).then(() => touchTopic(key));
    return list;
  });
}

/** Konunun tam havuzu bellekte ya da telefonda taze mi? */
async function hasFresh(categoryId: string): Promise<boolean> {
  const key = fullKey(categoryId);
  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < QUESTION_TTL) return true;
  return (await readStored<Question[]>(key, QUESTION_TTL)) !== null;
}

/** Bankadaki soru kimlikleri `<categoryId>_ob_<sha1>`: rastgele başlangıç = rastgele örnek. */
export function randomCursor(categoryId: string, rand: () => number = Math.random): string {
  const hex = Array.from({ length: 10 }, () => Math.floor(rand() * 16).toString(16)).join('');
  return rand() < 0.85 ? `${categoryId}_ob_${hex}` : hex;
}

/**
 * Konudan yaklaşık `count` soru (deneme gibi konu başına az soru isteyenler için):
 * tam havuz tazeyse o, yoksa `count` belgelik rastgele pencere. Konunun tamamı
 * yerine `count` okuma harcar.
 */
export async function sampleQuestions(categoryId: string, count: number): Promise<Question[]> {
  if (await hasFresh(categoryId)) return approvedQuestions(categoryId);
  return memo(`${PREFIX}s:${categoryId}:${count}`, QUESTION_TTL, async () => {
    const base = approvedQuery(categoryId);
    const rows = (docs: { id: string; data: () => unknown }[]) =>
      docs.map((d) => ({ ...(d.data() as Question), id: d.id }));
    const first = rows(
      (await getDocs(query(base, orderBy(documentId()), startAfter(randomCursor(categoryId)), limit(count)))).docs
    );
    if (first.length >= count) return first;
    // Pencere sona taştı: baştan devam et.
    const rest = rows((await getDocs(query(base, orderBy(documentId()), limit(count - first.length)))).docs);
    const seen = new Set(first.map((q) => q.id));
    const all = [...first, ...rest.filter((q) => !seen.has(q.id))];
    // Konunun tamamı geldiyse tam havuz olarak sakla.
    if (all.length < count) {
      const key = fullKey(categoryId);
      mem.set(key, { at: Date.now(), value: all });
      void writeStored(key, all).then(() => touchTopic(key));
    }
    return all;
  });
}

/** Testler için: bellek önbelleğini boşaltır. */
export function resetReadCache(): void {
  mem.clear();
  inflight.clear();
}
