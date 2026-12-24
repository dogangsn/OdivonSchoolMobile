import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { watchActiveSessions } from '@/lib/live';
import type { LiveSession } from '@/shared/models/live';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { PressableScale } from '@/ui';

/** Öğrenci ana sayfası: sınıfında açık canlı yarışma varsa "Canlı yarışmaya katıl" (web panel ile aynı). */
export function LiveJoinBanner({ classIds }: { classIds: string[] }) {
  const s = useStyles();
  const [byClass, setByClass] = useState<Record<string, LiveSession[]>>({});
  const key = classIds.join(',');
  useEffect(() => {
    const ids = key ? key.split(',') : [];
    const offs = ids.map((cid) => watchActiveSessions(cid, (l) => setByClass((m) => ({ ...m, [cid]: l }))));
    return () => offs.forEach((o) => o());
  }, [key]);
  const list = Object.values(byClass).flat();
  if (!list.length) return null;
  return (
    <View style={{ gap: space.sm }}>
      {list.map((x) => (
        <PressableScale
          key={x.id}
          onPress={() =>
            router.push({ pathname: '/canli/[classId]/[sessionId]', params: { classId: x.classId, sessionId: x.id } })
          }
          style={s.card}>
          <View style={s.dot} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>⚡ Canlı yarışmaya katıl</Text>
            <Text style={s.sub} numberOfLines={1}>
              {x.title} · {x.questionCount} soru
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
        </PressableScale>
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: '#e11d48',
  },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#fff' },
  title: { color: '#fff', fontWeight: '900', fontSize: font.body },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: font.small },
}));
