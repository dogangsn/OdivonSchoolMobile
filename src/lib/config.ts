/**
 * Web ile aynı Firebase projesi (odivonschool) ve aynı Worker API'si.
 * Firebase web anahtarı gizli değildir; erişimi firestore.rules korur.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyBroZstYgFlpmg08UHQvnPCWLKAbPkv4qM',
  authDomain: 'odivonschool.firebaseapp.com',
  projectId: 'odivonschool',
  storageBucket: 'odivonschool.firebasestorage.app',
  messagingSenderId: '85105551551',
  appId: '1:85105551551:web:c2903923873dc75862be0a',
};

/** Web sitesi: WebView'da açılan bölümler ve paylaşılan bağlantılar için. */
export const WEB_URL = 'https://school.odivon.com';

/** Cloudflare Worker API'si (cloudflare/src, OdivonSchool reposu). */
export const API_URL = `${WEB_URL}/api`;
