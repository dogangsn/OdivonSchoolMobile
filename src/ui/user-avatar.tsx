import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { AvatarChoice, resolveAvatar } from '@/shared/core/avatar';
import type { AppUser } from '@/shared/models/user';

const hexes = (css: string) => css.match(/#[0-9a-fA-F]{3,6}/g) ?? [];

/** Web'deki avatarın aynısı: hayvan emojisi, renk geçişli arka plan, çerçeve. */
export function UserAvatar({
  user,
  choice,
  size = 56,
}: {
  user: AppUser | null;
  choice?: Partial<AvatarChoice> | null;
  size?: number;
}) {
  const r = resolveAvatar(choice ?? user?.avatar ?? null, user);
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
