import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { auth } from '@/lib/firebase';
import { WEB_URL } from '@/lib/config';
import { nativeRouteFor } from '@/lib/menu';
import { markTransferred, sessionUrl } from '@/lib/web-session';
import { font, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button } from '@/ui';

/**
 * Henüz native ekranı yazılmamış bölümler: school.odivon.com sayfası uygulama
 * içinde açılır. Kullanıcı aracısına "OdivonApp" eklenir; site bunu görünce
 * web ödemesini ve "ana ekrana ekle" bandını gizler (core/native-shell.ts).
 *
 * Oturum lib/web-session.ts ile aktarılır: sitede tekrar giriş istenmez.
 */
export default function WebSectionScreen() {
  const { path = '/', title = '' } = useLocalSearchParams<{ path?: string; title?: string }>();
  const t = useTheme();
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    sessionUrl(path).then((u) => live && setUri(u));
    return () => {
      live = false;
    };
  }, [path, key]);

  // Sayfa içindeki çerçeveler (giriş iframe'i, YouTube gömmesi) olduğu gibi yüklenir.
  // Uygulamada kendi ekranı olan Odivon sayfaları (düello, deneme...) o ekrana gider;
  // yalnız Odivon dışına giden bağlantılar (MEB, resmi sınav sayfaları) tarayıcıda açılır.
  function allow(req: WebViewNavigation & { isTopFrame?: boolean }): boolean {
    if (req.isTopFrame === false) return true;
    if (req.url.startsWith('about:') || req.url.startsWith('blob:') || req.url.startsWith('data:')) return true;
    if (req.url.startsWith(WEB_URL)) {
      const native = nativeRouteFor(req.url.slice(WEB_URL.length));
      if (native && !req.url.includes('/mobil-giris')) {
        router.push(native as Href);
        return false;
      }
      return true;
    }
    WebBrowser.openBrowserAsync(req.url);
    return false;
  }

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title }} />
      {!uri ? (
        <View style={styles.center}>
          <ActivityIndicator color={t.c.primary} />
        </View>
      ) : failed ? (
        <View style={styles.center}>
          <Text style={styles.msg}>Sayfa açılamadı. İnternet bağlantınızı kontrol edin.</Text>
          <Button
            label="Tekrar dene"
            onPress={() => {
              setFailed(false);
              setKey((k) => k + 1);
            }}
          />
        </View>
      ) : (
        <WebView
          key={key}
          source={{ uri }}
          applicationNameForUserAgent="OdivonApp OdivonMobile"
          startInLoadingState
          renderLoading={() => (
            <View style={styles.center}>
              <ActivityIndicator color={t.c.primary} />
            </View>
          )}
          onShouldStartLoadWithRequest={allow}
          onError={() => setFailed(true)}
          onLoadEnd={(e) => {
            // /mobil-giris'ten sonra WebView oturumu kendi saklar; tekrar token istemeye gerek yok.
            if (!e.nativeEvent.url.includes('/mobil-giris')) markTransferred(auth.currentUser?.uid ?? null);
          }}
          allowsBackForwardNavigationGestures
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback
          sharedCookiesEnabled
          pullToRefreshEnabled
          style={styles.flex}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1, backgroundColor: t.c.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  msg: { fontSize: font.body, color: t.c.text, textAlign: 'center' },
}));
