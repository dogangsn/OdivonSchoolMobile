/// <reference types="jest" />
/**
 * Web'den kopyalanan spec dosyaları Jasmine yazımında (Karma). Jest'te aynı
 * dosyalar değişmeden çalışsın diye eksik eşleyiciler burada tanımlanır.
 */
expect.extend({
  toBeTrue(received: unknown) {
    return { pass: received === true, message: () => `expected ${String(received)} to be true` };
  },
  toBeFalse(received: unknown) {
    return { pass: received === false, message: () => `expected ${String(received)} to be false` };
  },
});

(globalThis as any).jasmine = {
  objectContaining: expect.objectContaining,
  arrayContaining: expect.arrayContaining,
  any: expect.any,
};
(globalThis as any).fail = (msg?: string) => {
  throw new Error(msg ?? 'fail() çağrıldı');
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace jest {
    interface Matchers<R> {
      toBeTrue(): R;
      toBeFalse(): R;
      withContext(ctx: string): this;
    }
  }
}
export {};

// Jasmine'in expect(x).withContext('...') yazımı: Jest'te bağlam mesajı yok sayılır.
const jestExpect = (globalThis as any).expect;
(globalThis as any).expect = Object.assign((actual: unknown) => {
  const m = jestExpect(actual);
  m.withContext = () => m;
  return m;
}, jestExpect);

// Uygulamada expo-sqlite/localStorage/install aynı API'yi sağlar; testte bellek içi.
if (!(globalThis as any).localStorage) {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
}

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
