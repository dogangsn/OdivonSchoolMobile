import { auth } from './firebase';
import { API_URL, WEB_URL } from './config';

/**
 * Uygulama içi WebView'da açılan web sayfaları tekrar giriş istemesin diye
 * oturum aktarılır: Worker /api/mobilOturum kısa ömürlü bir custom token verir,
 * web'deki /mobil-giris sayfası onunla oturum açıp istenen sayfaya geçer.
 * WebView oturumu kalıcı tuttuğu için bu, uygulama açıkken kullanıcı başına bir
 * kez yapılır. Uç ulaşılamazsa sayfa doğrudan açılır (web giriş ister).
 */
let transferredFor: string | null = null;

export function markTransferred(uid: string | null) {
  transferredFor = uid;
}

export function webUrl(path: string): string {
  return `${WEB_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function mobileLoginUrl(path: string, token: string): string {
  return `${WEB_URL}/mobil-giris?donus=${encodeURIComponent(path)}#t=${encodeURIComponent(token)}`;
}

export async function sessionUrl(path: string): Promise<string> {
  const user = auth.currentUser;
  if (!user || transferredFor === user.uid) return webUrl(path);
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_URL}/mobilOturum`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ data: null }),
    });
    const json = (await res.json().catch(() => null)) as { result?: { token?: string } } | null;
    const token = json?.result?.token;
    if (!res.ok || !token) throw new Error(`mobilOturum ${res.status}`);
    return mobileLoginUrl(path, token);
  } catch (err) {
    console.warn('[web-session] transfer failed, opening page directly', err);
    return webUrl(path);
  }
}
