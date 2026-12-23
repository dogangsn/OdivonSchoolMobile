import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createParentInvite, removeParent, watchParents } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import type { ParentLink } from '@/shared/models/parent';
import { font, radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

/** Veli bağlantısı: öğrenci kod üretir, bağlı velileri görür ve kaldırabilir. */
export default function ParentLinkScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [parents, setParents] = useState<ParentLink[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => (profile ? watchParents(profile.uid, setParents) : undefined), [profile]);

  const make = async () => {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      setCode(await createParentInvite(profile));
    } catch {
      setError('Kod oluşturulamadı. Biraz sonra tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  const remove = (p: ParentLink) =>
    showDialog('Emin misin?', `${p.parentName} artık çalışmalarını göremeyecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: async () => {
          if (profile) await removeParent(profile.uid, p.parentUid);
        },
      },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
      <Muted>
        Velin kendi veli hesabında bu kodu yazınca çalışmalarını (testler, seri, zorlandığın konular) görebilir. Veli
        hiçbir şeyi değiştiremez, sadece görür.
      </Muted>
      {code ? (
        <Card style={{ alignItems: 'center', gap: space.sm, backgroundColor: t.c.primarySoft }}>
          <Text selectable style={{ fontSize: 40, fontWeight: '900', letterSpacing: 8, color: t.c.primary }}>
            {code}
          </Text>
          <Muted>
            24 saat geçerli. Velin uygulamada ya da sitede "Ben veliyim" ile kayıt olup Çocuklarım bölümüne bu kodu
            yazar.
          </Muted>
        </Card>
      ) : (
        <Button label="Veli kodu oluştur" icon="key-outline" busy={busy} onPress={() => void make()} />
      )}
      {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
      {parents.length ? (
        <Card style={{ gap: space.sm }}>
          <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Bağlı veliler</Text>
          {parents.map((p) => (
            <View
              key={p.parentUid}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                padding: space.sm,
                borderRadius: radius.md,
                backgroundColor: t.c.background,
              }}>
              <Text style={{ flex: 1, color: t.c.text, fontWeight: '700' }}>{p.parentName}</Text>
              <Button label="Kaldır" variant="ghost" onPress={() => remove(p)} />
            </View>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}
