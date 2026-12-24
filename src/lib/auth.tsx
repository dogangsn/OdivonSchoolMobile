import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { AppState } from 'react-native';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { loginIdToEmail } from '@/shared/core/student-accounts';
import type { AppUser } from '@/shared/models/user';

import { auth, db } from './firebase';

interface AuthState {
  /** true until Firebase has restored (or ruled out) the saved session. */
  loading: boolean;
  firebaseUser: User | null;
  /** users/{uid} belgesi; canlı dinlenir. */
  profile: AppUser | null;
  /** E-posta ya da öğretmenin verdiği kullanıcı adı ile giriş. */
  login(id: string, password: string): Promise<void>;
  logout(): Promise<void>;
  /** Kullanıcı yenilendi (ör. e-posta doğrulandı): ekranlar yeniden değerlendirilsin. */
  refresh(): void;
  /** refresh() her çağrıldığında artar. */
  version: number;
}

const AuthContext = createContext<AuthState | null>(null);

/** Web AuthService.stampLastSeen ile aynı: yönetim panelindeki "son görülme" için en fazla 6 saatte bir. */
const LAST_SEEN_EVERY_MS = 6 * 60 * 60 * 1000;
let lastSeenStamped: { uid: string; at: number } | null = null;
function stampLastSeen(u: AppUser) {
  const now = Date.now();
  if (lastSeenStamped?.uid === u.uid && now - lastSeenStamped.at < LAST_SEEN_EVERY_MS) return;
  if (u.lastSeenAt && now - u.lastSeenAt < LAST_SEEN_EVERY_MS) return;
  lastSeenStamped = { uid: u.uid, at: now };
  updateDoc(doc(db, `users/${u.uid}`), { lastSeenAt: now }).catch(() => {
    // Yalnız ölçüm için; kullanıcıyı rahatsız etme.
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setFirebaseUser(u);
        if (!u) {
          setProfile(null);
          setLoading(false);
        }
      }),
    []
  );

  useEffect(() => {
    if (!firebaseUser) return;
    return onSnapshot(
      doc(db, `users/${firebaseUser.uid}`),
      (snap) => {
        const u = snap.exists() ? ({ ...(snap.data() as AppUser), uid: snap.id } as AppUser) : null;
        if (u) stampLastSeen(u);
        setProfile(u);
        setLoading(false);
      },
      (err) => {
        console.warn('[auth] users doc', err);
        setLoading(false);
      }
    );
  }, [firebaseUser]);

  // Uygulama arka plandan dönünce de (açık kalan oturumlarda) son görülme tazelenir.
  useEffect(() => {
    if (!profile) return;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') stampLastSeen(profile);
    });
    return () => sub.remove();
  }, [profile]);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      firebaseUser,
      profile,
      async login(id, password) {
        await signInWithEmailAndPassword(auth, loginIdToEmail(id), password);
      },
      async logout() {
        // Bu telefona çıkış yapan kullanıcının bildirimleri gelmesin.
        if (firebaseUser) {
          const { disablePush } = await import('./notifications');
          await disablePush(firebaseUser.uid).catch(() => undefined);
        }
        await signOut(auth);
      },
      refresh: () => setVersion((v) => v + 1),
      version,
    }),
    [loading, firebaseUser, profile, version]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Firebase hata kodlarını öğrencinin anlayacağı Türkçe cümleye çevirir. */
export function loginErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Kullanıcı adı / e-posta ya da şifre hatalı.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı yok gibi görünüyor.';
    case 'auth/user-disabled':
      return 'Bu hesap kapatılmış. Öğretmeninize ya da destek ekibine yazın.';
    default:
      return 'Giriş yapılamadı. Lütfen tekrar deneyin.';
  }
}
