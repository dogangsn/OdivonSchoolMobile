import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import {
  disablePush,
  enablePush,
  markAllSeen,
  pushState,
  useNotifications,
  type NotifItem,
  type PushState,
} from '@/lib/notifications';
import { font, radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, IconBadge, Muted, PressableScale } from '@/ui';
import { openItem } from '@/ui/section-list';

const KIND: Record<NotifItem['kind'], { icon: 'megaphone' | 'mail' | 'sparkles'; label: string }> = {
  announcement: { icon: 'megaphone', label: 'Duyuru' },
  message: { icon: 'mail', label: 'Öğretmenin' },
  pool: { icon: 'sparkles', label: 'Yeni soru' },
};

function when(ts: number): string {
  const d = new Date(ts);
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'şimdi';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} dk önce`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} sa önce`;
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

/** Bildirimler: duyurular, öğretmen mesajları, yeni sorular + telefon bildirimi ayarı. */
export default function NotificationsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { items } = useNotifications(profile);
  // Ekran açıldığı andaki "görüldü" zamanı: yeni olanlar bu ziyarette vurgulu kalsın.
  const seenAtOpen = useRef(profile?.lastNotifSeenAt ?? 0);
  const [push, setPush] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) void pushState(profile.uid).then(setPush);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  useEffect(() => {
    if (profile && items && items.some((i) => i.createdAt > (profile.lastNotifSeenAt ?? 0))) {
      markAllSeen(profile.uid).catch(() => undefined);
    }
  }, [items, profile]);

  const toggle = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      if (push === 'on') {
        await disablePush(profile.uid, true);
        setPush('off');
      } else {
        setPush(await enablePush(profile));
      }
    } finally {
      setBusy(false);
    }
  };

  const pushText: Record<PushState, string> = {
    on: 'Açık. Duyurular ve yeni sorular uygulama kapalıyken de telefonuna gelir.',
    off: 'Kapalı. Açarsan duyurular uygulama kapalıyken de telefonuna gelir.',
    denied: 'Telefon ayarlarında bu uygulamanın bildirimleri kapalı. Ayarlardan açabilirsin.',
    unavailable:
      Platform.OS === 'web'
        ? 'Telefon bildirimleri yalnız uygulamada çalışır.'
        : 'Bu sürümde telefon bildirimleri henüz etkin değil. Bildirimler bu listede görünür.',
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{
        padding: space.lg,
        gap: space.md,
        paddingBottom: insets.bottom + space.xxl,
        width: '100%',
        maxWidth: 720,
        alignSelf: 'center',
      }}>
      <Card index={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconBadge
            name={push === 'on' ? 'notifications' : 'notifications-off-outline'}
            fg={push === 'on' ? t.c.success : t.c.textMuted}
            bg={push === 'on' ? t.c.successSoft : t.c.border}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Telefon bildirimleri</Text>
            {push ? <Muted>{pushText[push]}</Muted> : null}
          </View>
        </View>
        {push === 'on' || push === 'off' ? (
          <Button
            variant={push === 'on' ? 'ghost' : 'primary'}
            icon={push === 'on' ? 'notifications-off-outline' : 'notifications-outline'}
            label={push === 'on' ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
            onPress={toggle}
            busy={busy}
          />
        ) : push === 'denied' ? (
          <Button
            variant="ghost"
            icon="settings-outline"
            label="Telefon ayarlarını aç"
            onPress={() => Linking.openSettings()}
          />
        ) : null}
      </Card>

      {items === null ? <ActivityIndicator color={t.c.primary} style={{ marginTop: space.xl }} /> : null}
      {items && items.length === 0 ? (
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xxl }}>
          <Text style={{ fontSize: 48 }}>🔔</Text>
          <Text style={{ fontSize: font.h3, fontWeight: '800', color: t.c.text }}>Henüz bildirim yok</Text>
          <Muted>
            Duyurular{profile?.role === 'student' ? ', öğretmen mesajları ve sınıfına eklenen yeni sorular' : ''} burada
            görünür.
          </Muted>
        </View>
      ) : null}
      {(items ?? []).map((it, i) => {
        const k = KIND[it.kind];
        const fresh = it.createdAt > seenAtOpen.current;
        const tone =
          it.kind === 'announcement'
            ? { fg: t.c.primary, bg: t.c.primarySoft }
            : it.kind === 'message'
              ? { fg: t.c.info, bg: t.c.infoSoft }
              : { fg: t.c.accent, bg: t.c.accentSoft };
        return (
          <PressableScale
            key={it.id}
            disabled={!it.link}
            onPress={() => it.link && openItem({ path: it.link, label: it.title })}
            accessibilityRole={it.link ? 'button' : undefined}>
            <Card index={i + 1} style={fresh ? { borderWidth: 1.5, borderColor: t.c.primary } : undefined}>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <IconBadge name={k.icon} fg={tone.fg} bg={tone.bg} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={{ fontSize: font.tiny, fontWeight: '800', color: tone.fg, textTransform: 'uppercase' }}>
                      {k.label}
                    </Text>
                    <Text style={{ fontSize: font.tiny, color: t.c.textFaint }}>· {when(it.createdAt)}</Text>
                    {fresh ? (
                      <View
                        style={{
                          marginLeft: 'auto',
                          backgroundColor: t.c.danger,
                          borderRadius: radius.pill,
                          paddingHorizontal: 6,
                          paddingVertical: 1,
                        }}>
                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>YENİ</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ fontSize: font.body, fontWeight: '800', color: t.c.text }}>{it.title}</Text>
                  {it.body ? (
                    <Text style={{ fontSize: font.small, color: t.c.textMuted, lineHeight: 19 }}>{it.body}</Text>
                  ) : null}
                  {it.link ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Text style={{ fontSize: font.small, fontWeight: '800', color: t.c.primary }}>
                        {it.linkLabel || 'Aç'}
                      </Text>
                      <Ionicons name="arrow-forward" size={14} color={t.c.primary} />
                    </View>
                  ) : null}
                </View>
              </View>
            </Card>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
