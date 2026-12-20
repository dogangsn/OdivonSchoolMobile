import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { LEGAL } from '@/shared/core/legal';
import { font, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card } from '@/ui';

const SUPPORT_EMAIL = LEGAL.email.trim() || 'info@odivon.com';

/** Hesap ve veri silme: web /hesap-silme metninin uygulama içi hâli. */
export default function DeleteAccountScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuth();
  const who = profile?.username || firebaseUser?.email || '';
  const h = { fontSize: font.h3, fontWeight: '800' as const, color: t.c.text };
  const p = { fontSize: font.body, color: t.c.textMuted, lineHeight: 22 };

  const mail = () =>
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Hesap silme talebi')}&body=${encodeURIComponent(
        `Merhaba,\n\nOdivonSchool hesabımın ve verilerimin silinmesini istiyorum.\nKullanıcı adı / e-posta: ${who}\n`
      )}`
    );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: insets.bottom + space.xxl }}>
      <Card index={0}>
        <Text style={h}>Hesabını ve verilerini sildirebilirsin</Text>
        <Text style={p}>
          Hesabında kayıtlı e-posta adresinden {SUPPORT_EMAIL} adresine “Hesap silme talebi” konulu bir e-posta gönder.
          Aşağıdaki düğme e-postayı senin için hazırlar. Öğrenci hesabıysa talebi veli de gönderebilir; öğretmenin
          açtığı hesaplar için öğretmenine de başvurabilirsin.
        </Text>
        <Button variant="danger" icon="mail-outline" label="Silme talebi gönder" onPress={mail} />
      </Card>
      <Card index={1}>
        <Text style={h}>Neler silinir?</Text>
        <Text style={p}>
          • Profil (ad, e-posta, sınıf, avatar), test ve oyun sonuçları, tekrar kartları, notların, okuma kayıtları,
          veli bağlantıları.{'\n'}• Sınıf ödev teslimlerin ve ilerleme kayıtların (öğretmen panelinden de kalkar).
        </Text>
      </Card>
      <Card index={2}>
        <Text style={h}>Neler saklanır?</Text>
        <Text style={p}>
          • Ödeme ve fatura kayıtları: vergi mevzuatı gereği 10 yıl.{'\n'}• Anonim istatistikler (kimseyle
          ilişkilendirilemez).{'\n'}• Öğretmen olarak kütüphanede paylaştığın içerikler, istemezsen adın kaldırılarak
          kalabilir.
        </Text>
        <View style={{ height: 1, backgroundColor: t.c.border }} />
        <Text style={p}>Talepler en geç 30 gün içinde tamamlanır ve sana e-postayla bildirilir.</Text>
      </Card>
    </ScrollView>
  );
}
