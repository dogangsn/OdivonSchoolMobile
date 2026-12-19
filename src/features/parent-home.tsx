import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { redeemParentCode, watchChildren } from '@/lib/parent';
import type { ChildLink } from '@/shared/models/parent';
import { colors, font, radius, space } from '@/theme';
import { Button, Card, Field, Muted } from '@/ui';

export function ParentHome() {
  const { profile, firebaseUser } = useAuth();
  const [children, setChildren] = useState<ChildLink[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!uid) return;
    return watchChildren(uid, setChildren, (err) => {
      console.warn('[parent] children', err);
      setError('Çocuk listesi yüklenemedi.');
    });
  }, [uid]);

  async function link() {
    if (!uid) return;
    setBusy(true);
    setLinkMsg(null);
    try {
      const name = await redeemParentCode({ uid, displayName: profile?.displayName ?? 'Veli' }, code);
      setLinkMsg({ ok: true, text: `${name} hesabınıza bağlandı.` });
      setCode('');
    } catch (err) {
      setLinkMsg({ ok: false, text: err instanceof Error ? err.message : 'Bağlanamadı, tekrar deneyin.' });
    } finally {
      setBusy(false);
    }
  }

  const name = profile?.displayName?.split(' ')[0] ?? '';

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={{ gap: space.xs }}>
        <Text style={styles.hello}>Merhaba {name}</Text>
        <Muted>Çocuğunuzun çalışmasını haftalık olarak buradan izleyin.</Muted>
      </View>

      {children === null && !error ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {(children ?? []).map((c) => (
        <Pressable
          key={c.childUid}
          accessibilityRole="button"
          accessibilityLabel={`${c.name} gelişim özeti`}
          onPress={() => router.push({ pathname: '/cocuk/[uid]', params: { uid: c.childUid, name: c.name } })}
          style={({ pressed }) => [styles.child, pressed && { opacity: 0.85 }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{c.name.slice(0, 1).toLocaleUpperCase('tr')}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.childName}>{c.name}</Text>
            <Muted>{c.grade ? `${c.grade}. sınıf` : 'Öğrenci'} · gelişim özeti</Muted>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ))}

      <Card style={{ gap: space.md }}>
        <Text style={styles.cardTitle}>{children?.length ? 'Başka bir çocuk ekle' : 'Çocuğunuzu bağlayın'}</Text>
        <Muted>
          Çocuğunuz kendi hesabında Profil &gt; Veli bağlantısı bölümünden 6 haneli bir kod oluşturur. O kodu buraya yazın;
          kod 24 saat geçerlidir.
        </Muted>
        <Field
          label="Veli kodu"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          placeholder="ABC123"
          onSubmitEditing={link}
        />
        {linkMsg ? (
          <Text style={{ color: linkMsg.ok ? colors.success : colors.danger, fontWeight: '600' }} accessibilityLiveRegion="polite">
            {linkMsg.text}
          </Text>
        ) : null}
        <Button label="Bağla" onPress={link} busy={busy} disabled={code.trim().length < 6} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md },
  hello: { fontSize: font.title, fontWeight: '800', color: colors.text },
  cardTitle: { fontSize: font.h2, fontWeight: '700', color: colors.text },
  error: { color: colors.danger, fontWeight: '600' },
  child: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: '800', fontSize: font.h2 },
  childName: { fontSize: font.body, fontWeight: '700', color: colors.text },
});
