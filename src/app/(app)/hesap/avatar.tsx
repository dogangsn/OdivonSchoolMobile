import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveAvatar } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import {
  ANIMALS,
  AvatarChoice,
  AvatarItem,
  BACKGROUNDS,
  FRAMES,
  isUnlocked,
  resolveAvatar,
} from '@/shared/core/avatar';
import { levelForXp } from '@/shared/games/scoring';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, PressableScale } from '@/ui';
import { UserAvatar } from '@/ui/user-avatar';

type Slot = 'a' | 'bg' | 'f';
const hexes = (css: string) => css.match(/#[0-9a-fA-F]{3,6}/g) ?? [];

/** Avatarım: hayvan, arka plan, çerçeve; kilitliler neyle açıldığını gösterir. */
export default function AvatarScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const current = useMemo<AvatarChoice>(() => {
    const r = resolveAvatar(profile?.avatar ?? null, profile);
    return { a: r.animal.id, bg: r.bg.id, f: r.frame.id };
  }, [profile]);
  const [draft, setDraft] = useState<AvatarChoice>(current);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setDraft(current), [current]);
  const dirty = draft.a !== current.a || draft.bg !== current.bg || draft.f !== current.f;

  const groups: { slot: Slot; title: string; items: AvatarItem[] }[] = [
    { slot: 'a', title: 'Karakter', items: ANIMALS },
    { slot: 'bg', title: 'Arka plan', items: BACKGROUNDS },
    { slot: 'f', title: 'Çerçeve', items: FRAMES },
  ];

  const swatch = (slot: Slot, it: AvatarItem) => {
    if (slot === 'a') return <Text style={{ fontSize: 30 }}>{(it as AvatarItem & { emoji: string }).emoji}</Text>;
    const css = (it as AvatarItem & { css: string }).css;
    const c = hexes(css);
    if (slot === 'bg')
      return (
        <LinearGradient
          colors={(c.length >= 2 ? c : [c[0] ?? '#ccc', c[0] ?? '#ccc']) as [string, string, ...string[]]}
          style={{ width: 32, height: 32, borderRadius: 16 }}
        />
      );
    return (
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: t.c.track,
          borderWidth: c[0] ? 3 : 0,
          borderColor: c[0],
        }}
      />
    );
  };

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    setError('');
    try {
      await saveAvatar(profile.uid, draft);
      setSaved(true);
    } catch {
      setError('Kaydedilemedi, tekrar dene.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <UserAvatar user={profile} choice={draft} size={96} />
        <Muted>
          Seviye atladıkça yeni hayvanlar, renkler ve çerçeveler açılır. Şu an Seviye {levelForXp(profile?.xp ?? 0)}.
        </Muted>
      </View>
      {groups.map((g) => (
        <View key={g.slot} style={{ gap: space.sm }}>
          <Text style={s.h3}>{g.title}</Text>
          <View style={s.grid}>
            {g.items.map((it) => {
              const open = isUnlocked(it, profile);
              const on = draft[g.slot] === it.id;
              return (
                <View key={it.id} style={{ width: 84 }}>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={it.label}
                    accessibilityState={{ selected: on, disabled: !open }}
                    disabled={!open}
                    onPress={() => {
                      setSaved(false);
                      setDraft((d) => ({ ...d, [g.slot]: it.id }));
                    }}
                    style={[
                      s.opt,
                      on && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft },
                      !open && { opacity: 0.45 },
                    ]}>
                    {swatch(g.slot, it)}
                    <Text style={s.optLabel} numberOfLines={2}>
                      {open ? it.label : it.premium ? '🔒 Pro' : `🔒 Seviye ${it.level}`}
                    </Text>
                  </PressableScale>
                </View>
              );
            })}
          </View>
        </View>
      ))}
      {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
      <Button
        label={saving ? 'Kaydediliyor…' : saved && !dirty ? 'Kaydedildi ✓' : 'Avatarı kaydet'}
        icon="save-outline"
        busy={saving}
        disabled={!dirty}
        onPress={() => void save()}
      />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  opt: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: space.sm,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    minHeight: 84,
  },
  optLabel: { fontSize: font.tiny, color: t.c.text, textAlign: 'center' },
}));
