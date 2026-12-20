import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { db } from '@/lib/firebase';
import { announcementForUser, type Announcement } from '@/shared/models/announcement';
import type { ClassMessage } from '@/shared/models/duel';
import type { PoolUpdate } from '@/shared/models/pool-update';
import { isStudent, type AppUser } from '@/shared/models/user';

/** Web zilinin (core/services/notifications.ts) uygulamadaki karşılığı. */
export type NotifKind = 'announcement' | 'message' | 'pool';
export interface NotifItem {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  /** Uygulamada açılacak web yolu (openItem ile native ekrana çevrilir). */
  link: string | null;
  linkLabel?: string | null;
  createdAt: number;
}

const ANNOUNCEMENT_LIMIT = 10;
const FEED_LIMIT = 30;

export function poolToItem(u: PoolUpdate): NotifItem {
  return {
    id: `p-${u.id}`,
    kind: 'pool',
    title: `${u.count} yeni soru · ${u.subject}`,
    body: u.topic,
    link: `/oyun/yarisma/${u.categoryId}`,
    linkLabel: 'Hemen çöz',
    createdAt: u.createdAt,
  };
}

export function mergeFeed(parts: NotifItem[][]): NotifItem[] {
  const byId = new Map<string, NotifItem>();
  for (const list of parts) for (const it of list) byId.set(it.id, it);
  return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function unreadCount(items: NotifItem[], seen: number | undefined): number {
  return items.filter((i) => i.createdAt > (seen ?? 0)).length;
}

/** Kullanıcının zil akışı: duyurular + (öğrenciyse) öğretmen mesajları ve yeni sorular. */
export function watchFeed(user: AppUser, cb: (items: NotifItem[]) => void): Unsubscribe {
  const parts = new Map<string, NotifItem[]>();
  const emit = () => cb(mergeFeed([...parts.values()]));
  const subs: Unsubscribe[] = [];
  const listen = (key: string, q: ReturnType<typeof query>, map: (id: string, data: unknown) => NotifItem | null) => {
    subs.push(
      onSnapshot(
        q,
        (snap) => {
          parts.set(
            key,
            snap.docs.map((d) => map(d.id, d.data())).filter((x): x is NotifItem => !!x)
          );
          emit();
        },
        () => {
          parts.set(key, []);
          emit();
        }
      )
    );
  };

  listen(
    'ann',
    query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(ANNOUNCEMENT_LIMIT)),
    (id, data) => {
      const a = { ...(data as Announcement), id };
      if (!announcementForUser(a, user)) return null;
      return {
        id: `a-${id}`,
        kind: 'announcement',
        title: a.title,
        body: a.body,
        link: a.link ?? null,
        createdAt: a.createdAt,
      };
    }
  );

  if (isStudent(user)) {
    if (user.gradeLevel) {
      listen(
        'pool',
        query(
          collection(db, 'poolUpdates'),
          where('level', '==', user.gradeLevel),
          orderBy('createdAt', 'desc'),
          limit(FEED_LIMIT)
        ),
        (id, data) => {
          const u = { ...(data as PoolUpdate), id };
          if (user.grade && u.grades?.length && !u.grades.includes(user.grade)) return null;
          return poolToItem(u);
        }
      );
    }
    for (const classId of user.classIds ?? []) {
      for (const who of ['all', user.uid]) {
        listen(
          `m-${classId}-${who}`,
          query(collection(db, `classes/${classId}/messages`), where('audience', 'array-contains', who)),
          (id, data) => {
            const m = data as ClassMessage;
            return {
              id: `m-${classId}-${id}`,
              kind: 'message',
              title: m.teacherName,
              body: m.text,
              link: m.link,
              linkLabel: m.linkLabel,
              createdAt: m.createdAt,
            };
          }
        );
      }
    }
  }
  if (!subs.length) cb([]);
  return () => subs.forEach((u) => u());
}

export async function markAllSeen(uid: string): Promise<void> {
  await updateDoc(doc(db, `users/${uid}`), { lastNotifSeenAt: Date.now() });
}

/** Zil akışı + okunmamış sayısı (ana sayfa rozetleri ve Bildirimler ekranı). */
export function useNotifications(user: AppUser | null) {
  const [items, setItems] = useState<NotifItem[] | null>(null);
  const key = user
    ? `${user.uid}|${user.role}|${user.gradeLevel}|${user.grade}|${(user.classIds ?? []).join(',')}`
    : '';
  useEffect(() => {
    if (!user) return;
    return watchFeed(user, setItems);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const unread = useMemo(() => unreadCount(items ?? [], user?.lastNotifSeenAt), [items, user?.lastNotifSeenAt]);
  return { items, unread };
}

// ---------------------------------------------------------------------------
// Telefon bildirimleri (FCM). Worker (cloudflare/src/push.ts) users/{uid}/fcmTokens
// belgelerine gönderir; userAgent "OdivonMobile ..." olanlara Android bildirim bloğu ekler.

const TOKEN_KEY = 'odivon.pushToken.';
const ASKED_KEY = 'odivon.pushAsked';
const OFF_KEY = 'odivon.pushOff.';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type PushState = 'on' | 'off' | 'denied' | 'unavailable';

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Duyurular ve bildirimler',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#4F46E5',
    });
  }
}

async function tokenDocId(token: string): Promise<string> {
  const hex = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, token);
  return hex.slice(0, 40);
}

/** İzin ister, cihazın FCM anahtarını alır ve kaydeder. */
export async function enablePush(user: AppUser): Promise<PushState> {
  if (Platform.OS === 'web') return 'unavailable';
  await ensureChannel();
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  let token: string;
  try {
    token = (await Notifications.getDevicePushTokenAsync()).data as string;
  } catch (err) {
    // google-services.json eklenmemiş derlemede Firebase yoktur.
    console.warn('[push] token', err);
    return 'unavailable';
  }
  if (!token) return 'unavailable';
  const id = await tokenDocId(token);
  await setDoc(doc(db, `users/${user.uid}/fcmTokens/${id}`), {
    token,
    createdAt: Date.now(),
    userAgent: `OdivonMobile ${Platform.OS}`,
    role: user.role ?? 'student',
    gradeLevel: user.gradeLevel ?? null,
    grade: user.grade ?? null,
  });
  const prev = await AsyncStorage.getItem(TOKEN_KEY + user.uid);
  if (prev && prev !== id) await deleteDoc(doc(db, `users/${user.uid}/fcmTokens/${prev}`)).catch(() => undefined);
  await AsyncStorage.setItem(TOKEN_KEY + user.uid, id);
  await AsyncStorage.removeItem(OFF_KEY + user.uid);
  return 'on';
}

/** Bu cihazın anahtarını siler. byUser: kullanıcı kapattı, girişte yeniden açma (çıkışta false). */
export async function disablePush(uid: string, byUser = false): Promise<void> {
  if (byUser) await AsyncStorage.setItem(OFF_KEY + uid, '1');
  const id = await AsyncStorage.getItem(TOKEN_KEY + uid);
  if (!id) return;
  await deleteDoc(doc(db, `users/${uid}/fcmTokens/${id}`)).catch(() => undefined);
  await AsyncStorage.removeItem(TOKEN_KEY + uid);
}

export async function pushState(uid: string): Promise<PushState> {
  if (Platform.OS === 'web') return 'unavailable';
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return perm.canAskAgain ? 'off' : 'denied';
  return (await AsyncStorage.getItem(TOKEN_KEY + uid)) ? 'on' : 'off';
}

/**
 * Girişten sonra: daha önce sorulmadıysa bir kez izin ister; izin varsa
 * anahtarı tazeler (FCM anahtarı zamanla değişebilir, rol/sınıf da değişebilir).
 */
export async function syncPush(user: AppUser): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (await AsyncStorage.getItem(OFF_KEY + user.uid)) return;
    const asked = await AsyncStorage.getItem(ASKED_KEY);
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && asked) return;
    await AsyncStorage.setItem(ASKED_KEY, '1');
    await enablePush(user);
  } catch (err) {
    console.warn('[push] sync', err);
  }
}

/** Bildirime dokunulunca bağlantısını aç (uygulama kapalıyken açıldıysa da). */
export function useNotificationTaps(open: (link: string) => void) {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const handle = (r: Notifications.NotificationResponse | null) => {
      const link = (r?.notification.request.content.data as { link?: unknown } | undefined)?.link;
      if (typeof link === 'string' && link) open(link);
    };
    void Notifications.getLastNotificationResponseAsync().then((r) => {
      handle(r);
      if (r) void Notifications.clearLastNotificationResponseAsync();
    });
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
