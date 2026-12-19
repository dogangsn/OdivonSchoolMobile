import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReactNativePersistence, initializeAuth, type Auth } from '@firebase/auth';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

import { firebaseConfig } from './config';

/**
 * Firebase JS SDK (Expo Go'da da çalışır, yerel derleme gerektirmez).
 * Push ve çevrimdışı önbellek gerektiğinde @react-native-firebase'e geçilecek
 * (plan: Faz 1). iOS/Android'de oturum AsyncStorage'da saklanır; web
 * önizlemesinde tarayıcının kendi kalıcılığı kullanılır.
 */
const first = getApps().length === 0;
export const app = first ? initializeApp(firebaseConfig) : getApp();

export const auth: Auth =
  first && Platform.OS !== 'web'
    ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
    : getAuth(app);

export const db: Firestore = first
  ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true })
  : getFirestore(app);
