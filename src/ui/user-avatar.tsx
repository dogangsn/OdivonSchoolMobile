import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { ANIMALS, AvatarChoice, BACKGROUNDS, DEFAULT_AVATAR, FRAMES, resolveAvatar } from '@/shared/core/avatar';
import type { AppUser } from '@/shared/models/user';

const hexes = (css: string) => css.match(/#[0-9a-fA-F]{3,6}/g) ?? [];

/** Web'deki avatarın aynısı: hayvan emojisi, renk geçişli arka plan, çerçeve. */
export function UserAvatar({
  user,
  choice,
  size = 56,
  trusted = false,
}: {
  user: AppUser | null;
  choice?: Partial<AvatarChoice> | null;
  size?: number;
  /** Başkasının avatarı (sunucu doğruladı): kilit kontrolü yapılmaz. */
  trusted?: boolean;
}) {
  const r = trusted ? resolveTrusted(choice ?? null) : resolveAvatar(choice ?? user?.avatar ?? null, user);
  const colors = hexes(r.bg.css);
  const ring = hexes(r.frame.css)[0];
  const grad = (colors.length >= 2 ? colors : [colors[0] ?? '#6366f1', colors[0] ?? '#8b5cf6']) as [
    string,
    string,
    ...string[],
  ];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        padding: ring ? 3 : 0,
        backgroundColor: ring ?? 'transparent',
      }}>
      <LinearGradient
        colors={grad}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: size * 0.5 }}>{r.animal.emoji}</Text>
      </LinearGradient>
    </View>
  );
}

function resolveTrusted(c: Partial<AvatarChoice> | null) {
  const pick = <T extends { id: string }>(list: T[], id: string | undefined, def: string): T =>
    list.find((x) => x.id === id) ?? list.find((x) => x.id === def)!;
  return {
    animal: pick(ANIMALS, c?.a, DEFAULT_AVATAR.a),
    bg: pick(BACKGROUNDS, c?.bg, DEFAULT_AVATAR.bg),
    frame: pick(FRAMES, c?.f, DEFAULT_AVATAR.f),
  };
}
