/**
 * Ana sayfanın vitrini: Düello Arenası kartı. Gelen davet varsa doğrudan
 * "Katıl" düğmesi, yoksa oda kur / kodla katıl; misafire üyelik çağrısı.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { duelStats, watchInvites } from '@/lib/duel';
import type { DuelInvite, DuelStats } from '@/shared/models/duel-live';
import { useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { ArenaBackdrop } from './arena';

export function DuelHomeCard({ uid, guest = false }: { uid?: string | null; guest?: boolean }) {
  const { mode } = useTheme();
  const [invites, setInvites] = useState<DuelInvite[]>([]);
  const [stats, setStats] = useState<DuelStats | null>(null);
  useEffect(() => {
    if (!uid) return;
    const off = watchInvites(uid, setInvites);
    duelStats([uid])
      .then((l) => setStats(l[0] ?? null))
      .catch(() => undefined);
    return off;
  }, [uid]);
  const invite = invites.find((i) => i.expiresAt > Date.now()) ?? null;

  const swing = useSharedValue(0);
  useEffect(() => {
    swing.value = withRepeat(withSequence(withTiming(1, { duration: 650 }), withTiming(0, { duration: 650 })), -1);
  }, [swing]);
  const swords = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-10 + swing.value * 20}deg` }, { scale: 1 + swing.value * 0.08 }],
  }));

  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={st.wrap}>
      <ArenaBackdrop dark={mode === 'dark'} fill={false} style={st.card}>
        <View style={st.top}>
          <Animated.Text style={[st.swords, swords]}>⚔️</Animated.Text>
          <View style={{ flex: 1 }}>
            <Text style={st.kicker}>DÜELLO ARENASI</Text>
            <Text style={st.title}>Arkadaşına meydan oku!</Text>
            <Text style={st.sub}>
              {guest
                ? 'Canlı yarış: aynı soru, aynı an. İlk doğru bilen puanı kapar.'
                : stats && stats.played
                  ? `${stats.wins} galibiyet · ${stats.played} düello${stats.streak > 1 ? ` · 🔥 ${stats.streak} seri` : ''}`
                  : 'Aynı soru, aynı an. İlk doğru bilen puanı kapar.'}
            </Text>
          </View>
          {invites.length ? (
            <View style={st.badge}>
              <Text style={st.badgeText}>{invites.length}</Text>
            </View>
          ) : null}
        </View>

        {invite ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${invite.fromName} davetine katıl`}
            onPress={() => router.push({ pathname: '/duello/[code]', params: { code: invite.code } })}
            style={st.invite}>
            <Text style={st.inviteText} numberOfLines={2}>
              ⚡ {invite.fromName} seni düelloya çağırıyor!
            </Text>
            <View style={st.goldBtn}>
              <Text style={st.goldText}>Katıl</Text>
            </View>
          </PressableScale>
        ) : null}

        {guest ? (
          <View style={st.row}>
            <ArenaAction label="Üye ol, oyna" icon="person-add" gold onPress={() => router.push('/kayit')} />
          </View>
        ) : (
          <View style={st.row}>
            <ArenaAction label="Oda kur" icon="flash" gold onPress={() => router.push('/duello')} />
            <ArenaAction
              label="Kodla katıl"
              icon="keypad"
              onPress={() => router.push({ pathname: '/duello', params: { katil: '1' } })}
            />
          </View>
        )}
      </ArenaBackdrop>
    </Animated.View>
  );
}

function ArenaAction({
  label,
  icon,
  gold,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  gold?: boolean;
  onPress: () => void;
}) {
  // PressableScale stili içteki görünüme uygular: genişliği dış sarmalayıcı verir.
  return (
    <View style={{ flex: 1 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={[st.action, gold ? st.actionGold : st.actionGlass]}>
        <Ionicons name={icon} size={18} color={gold ? '#1f2937' : '#fff'} />
        <Text numberOfLines={1} style={[st.actionText, { color: gold ? '#1f2937' : '#fff' }]}>
          {label}
        </Text>
      </PressableScale>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#7c3aed',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  card: { padding: 18, gap: 14, borderRadius: 26 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  swords: { fontSize: 46 },
  kicker: { color: '#fde047', fontWeight: '900', fontSize: 12, letterSpacing: 1.5 },
  title: { color: '#fff', fontWeight: '900', fontSize: 21, marginTop: 2 },
  sub: { color: 'rgba(255,255,255,0.88)', fontWeight: '600', fontSize: 13, marginTop: 3 },
  badge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#f43f5e',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderWidth: 1.5,
    borderColor: '#fde047',
  },
  inviteText: { flex: 1, color: '#fff', fontWeight: '800' },
  goldBtn: { backgroundColor: '#fde047', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  goldText: { fontWeight: '900', color: '#1f2937' },
  row: { flexDirection: 'row', gap: 10 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    borderBottomWidth: 4,
  },
  actionGold: { backgroundColor: '#fde047', borderBottomColor: '#ca8a04' },
  actionGlass: { backgroundColor: 'rgba(255,255,255,0.16)', borderBottomColor: 'rgba(255,255,255,0.08)' },
  actionText: { fontWeight: '900', fontSize: 15 },
});
