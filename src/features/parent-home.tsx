import { router } from 'expo-router';
import { NotifBell } from '@/ui/notif-bell';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useAuth } from '@/lib/auth';
import { redeemParentCode, watchChildren } from '@/lib/parent';
import type { ChildLink } from '@/shared/models/parent';
import { font, space, tint } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Avatar, Button, Card, Field, Hero, IconBadge, ListRow, Muted, Overlap } from '@/ui';

export function ParentHome() {
  const { profile, firebaseUser } = useAuth();
  const t = useTheme();
  const s = useStyles();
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
  const list = children ?? [];

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ paddingBottom: space.xxl }}
      keyboardShouldPersistTaps="handled">
      <Hero
        title={`Merhaba ${name}`.trim()}
        subtitle="Çocuğunuzun çalışmasını haftalık olarak buradan izleyin."
        right={<NotifBell />}
      />
      <Overlap>
        {children === null && !error ? (
          <Card>
            <ActivityIndicator color={t.c.primary} />
          </Card>
        ) : null}
        {error ? <Text style={s.error}>{error}</Text> : null}

        {list.map((c, i) => {
          const tn = tint(t, i + 1);
          return (
            <ListRow
              key={c.childUid}
              index={i}
              title={c.name}
              subtitle={`${c.grade ? `${c.grade}. sınıf` : 'Öğrenci'} · gelişim özeti`}
              accessibilityLabel={`${c.name} gelişim özeti`}
              leading={<Avatar round text={c.name.slice(0, 1).toLocaleUpperCase('tr')} fg={tn.fg} bg={tn.bg} />}
              onPress={() => router.push({ pathname: '/cocuk/[uid]', params: { uid: c.childUid, name: c.name } })}
            />
          );
        })}

        <Card index={list.length + 1} style={{ gap: space.md }}>
          <View style={s.head}>
            <IconBadge name="link" fg={t.c.accent} bg={t.c.accentSoft} />
            <Text style={[s.cardTitle, { flex: 1 }]}>
              {list.length ? 'Başka bir çocuk ekle' : 'Çocuğunuzu bağlayın'}
            </Text>
          </View>
          <Muted>
            Çocuğunuz kendi hesabında Profil &gt; Veli bağlantısı bölümünden 6 haneli bir kod oluşturur. O kodu buraya
            yazın; kod 24 saat geçerlidir.
          </Muted>
          <Field
            label="Veli kodu"
            value={code}
            onChangeText={(v) => setCode(v.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            placeholder="ABC123"
            onSubmitEditing={link}
          />
          {linkMsg ? (
            <Animated.Text
              entering={FadeIn}
              style={{ color: linkMsg.ok ? t.c.success : t.c.danger, fontWeight: '700' }}
              accessibilityLiveRegion="polite">
              {linkMsg.text}
            </Animated.Text>
          ) : null}
          <Button label="Bağla" icon="link" onPress={link} busy={busy} disabled={code.trim().length < 6} />
        </Card>
      </Overlap>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  error: { color: t.c.danger, fontWeight: '700' },
}));
