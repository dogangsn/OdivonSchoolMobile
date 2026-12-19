import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { WEB_URL } from '@/lib/config';
import { colors, font, space } from '@/theme';
import { Button } from '@/ui';

/**
 * Henüz native ekranı yazılmamış bölümler: school.odivon.com sayfası uygulama
 * içinde açılır. Kullanıcı aracısına "OdivonApp" eklenir; site bunu görünce
 * web ödemesini ve "ana ekrana ekle" bandını gizler (core/native-shell.ts).
 *
 * Bilinen eksik: web oturumu uygulamanın oturumundan ayrı; ilk açılışta sitede
 * bir kez giriş istenir. Çözüm (plan Faz 1): Worker'dan kısa ömürlü custom
 * token alıp /mobil-giris sayfasında signInWithCustomToken.
 */
export default function WebSectionScreen() {
  const { path = '/', title = '' } = useLocalSearchParams<{ path?: string; title?: string }>();
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  const uri = useMemo(() => `${WEB_URL}${path.startsWith('/') ? path : `/${path}`}`, [path]);

  // Odivon dışındaki bağlantılar (YouTube, MEB, resmi sınav sayfaları) tarayıcıda açılır.
  function allow(req: WebViewNavigation): boolean {
    if (req.url.startsWith(WEB_URL) || req.url.startsWith('about:') || req.url.startsWith('blob:')) return true;
    WebBrowser.openBrowserAsync(req.url);
    return false;
  }

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title }} />
      {failed ? (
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
          applicationNameForUserAgent="OdivonApp"
          startInLoadingState
          renderLoading={() => (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} />
            </View>
          )}
          onShouldStartLoadWithRequest={allow}
          onError={() => setFailed(true)}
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

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  msg: { fontSize: font.body, color: colors.text, textAlign: 'center' },
});
