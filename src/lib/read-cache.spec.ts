jest.mock('@/lib/firebase', () => ({ db: {} }));
const mockGetDoc = jest.fn();
const mockGetDocs = jest.fn();
jest.mock('firebase/firestore', () => ({
  collection: (_db: unknown, p: string) => ({ p }),
  doc: (_db: unknown, p: string) => ({ p }),
  documentId: () => '__id__',
  getDoc: (...a: unknown[]) => mockGetDoc(...a),
  getDocs: (...a: unknown[]) => mockGetDocs(...a),
  limit: (n: number) => ({ limit: n }),
  orderBy: () => ({}),
  query: (...a: unknown[]) => ({ q: a }),
  startAfter: (c: string) => ({ startAfter: c }),
  where: (...a: unknown[]) => ({ where: a }),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

import { allCategories, approvedQuestions, memo, randomCursor, resetReadCache, touchTopic } from './read-cache';

const docs = (n: number, pre = 'q') =>
  Array.from({ length: n }, (_, i) => ({ id: `${pre}${i}`, data: () => ({ prompt: `p${i}` }) }));

beforeEach(async () => {
  resetReadCache();
  await AsyncStorage.clear();
  mockGetDoc.mockReset();
  mockGetDocs.mockReset();
});

describe('read-cache', () => {
  it('katalog tek belgeden okunur, ikinci çağrı okuma yapmaz', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ json: JSON.stringify([{ id: 'a', level: 'ilkokul' }]) }),
    });
    expect((await allCategories()).map((c) => c.id)).toEqual(['a']);
    await allCategories();
    expect(mockGetDoc).toHaveBeenCalledTimes(1);
    expect(mockGetDocs).not.toHaveBeenCalled();
    // Bellek silinse de telefondaki kopya kullanılır.
    resetReadCache();
    await new Promise((r) => setTimeout(r, 0));
    await allCategories();
    expect(mockGetDoc).toHaveBeenCalledTimes(1);
  });

  it('katalog yoksa koleksiyona düşer', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });
    mockGetDocs.mockResolvedValue({ docs: docs(3, 'c') });
    expect((await allCategories()).length).toBe(3);
  });

  it('konu soruları önbellekten gelir, eş zamanlı istekler birleşir', async () => {
    mockGetDocs.mockResolvedValue({ docs: docs(5) });
    const [a, b] = await Promise.all([approvedQuestions('k1'), approvedQuestions('k1')]);
    expect(a).toHaveLength(5);
    expect(b).toBe(a);
    await approvedQuestions('k1');
    expect(mockGetDocs).toHaveBeenCalledTimes(1);
  });

  it('memo süresi dolunca yeniden yükler', async () => {
    const load = jest.fn().mockResolvedValue(1);
    await memo('x', 1000, load, 0);
    await memo('x', 1000, load, Date.now() + 5000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('soru önbelleği en eski konuyu silerek sınırda kalır', async () => {
    for (const k of ['a', 'b', 'c']) {
      await AsyncStorage.setItem(k, '1');
      await touchTopic(k, 2);
    }
    expect(await AsyncStorage.getItem('a')).toBeNull();
    expect(await AsyncStorage.getItem('c')).toBe('1');
  });

  it('rastgele imleç banka kimliği biçiminde', () => {
    expect(randomCursor('mat4', () => 0.1)).toMatch(/^mat4_ob_[0-9a-f]{10}$/);
  });
});
