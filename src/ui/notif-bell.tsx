import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useAuth } from '@/lib/auth';
import { useNotifications } from '@/lib/notifications';

/** Ana sayfa başlığındaki zil: okunmamış sayısı rozetiyle; yeni bildirim gelince sallanır. */
export function NotifBell() {
  const { profile } = useAuth();
  const { unread } = useNotifications(profile);
  const swing = useSharedValue(0);
  useEffect(() => {
    if (unread > 0) {
      swing.value = withSequence(...[18, -16, 12, -8, 4, 0].map((v) => withTiming(v, { duration: 90 })));
    }
  }, [unread, swing]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  return (
    <Pressable
      onPress={() => router.push('/bildirimler')}
      accessibilityRole="button"
      accessibilityLabel={unread ? `Bildirimler, ${unread} okunmamış` : 'Bildirimler'}
      hitSlop={8}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Animated.View style={st}>
        <Ionicons name={unread ? 'notifications' : 'notifications-outline'} size={22} color="#fff" />
      </Animated.View>
      {unread ? (
        <View
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            paddingHorizontal: 4,
            backgroundColor: '#ef4444',
            borderWidth: 2,
            borderColor: '#fff',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
