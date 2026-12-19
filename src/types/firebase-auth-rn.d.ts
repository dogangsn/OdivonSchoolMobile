// @firebase/auth'un React Native girişi getReactNativePersistence'ı dışa açar,
// ama paketin "types" koşulu önce geldiği için TypeScript web tiplerini görür.
// Metro çalışma anında react-native koşulunu seçer (dist/rn/index.js).
import type { Persistence } from '@firebase/auth';

declare module '@firebase/auth' {
  interface ReactNativeAsyncStorage {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
