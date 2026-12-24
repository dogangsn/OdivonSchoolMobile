import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { duelStats, watchFriends, watchHistory } from '@/lib/duel';
import type { DuelHistoryEntry, DuelStats, FriendEntry } from '@/shared/models/duel-live';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Card, Muted } from '@/ui';

const OUTCOME = { win: 'Kazandı', loss: 'Kaybetti', draw: 'Berabere' } as const;

/** Veli paneli → çocuğun arkadaşları ve son düelloları (web ChildFriends, yalnız görüntüleme). */
export function ChildFriends({ childUid, childName }: { childUid: string; childName: string }) {
  const s = useStyles();
  const t = useTheme();
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [history, setHistory] = useState<DuelHistoryEntry[]>([]);
  const [stats, setStats] = useState<DuelStats | null>(null);

  useEffect(() => watchFriends(childUid, setFriends), [childUid]);
  useEffect(() => watchHistory(childUid, 5, setHistory), [childUid]);
  useEffect(() => {
    let live = true;
    duelStats([childUid])
      .then((l) => live && setStats(l[0] ?? null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [childUid]);

  if (!friends.length && !history.length) return null;
  return (
    <Card>
      <Text style={s.title}>⚔️ Arkadaşlar ve düellolar</Text>
      {stats ? (
        <Muted>
          {stats.played} düello · {stats.wins} galibiyet · {stats.losses} mağlubiyet
          {stats.answered ? ` · %${Math.round((stats.correct / stats.answered) * 100)} doğru` : ''}
        </Muted>
      ) : null}
      {friends.length ? (
        <View style={s.wrap}>
          {friends.map((f) => (
            <Text key={f.uid} style={s.chip}>
              {f.name}
              {f.wins || f.losses || f.draws ? `  ${f.wins}-${f.losses}` : ''}
            </Text>
          ))}
        </View>
      ) : (
        <Muted>{childName} henüz arkadaş eklemedi.</Muted>
      )}
      {history.map((h) => {
        const others = h.players.filter((p) => p.uid !== childUid).map((p) => p.name);
        const color = h.outcome === 'win' ? t.c.success : h.outcome === 'loss' ? t.c.danger : t.c.textMuted;
        return (
          <View key={h.matchId} style={s.duel}>
            <Text style={[s.res, { color }]}>{OUTCOME[h.outcome]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>
                {h.title}
              </Text>
              <Text style={s.small}>
                {h.myCorrect}/{h.total} doğru
                {others.length
                  ? ` · ${others.length === 1 ? `rakip: ${others[0]}` : `${others.length} rakip`}`
                  : ''} ·{' '}
                {new Date(h.at).toLocaleString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        );
      })}
      <Text style={s.small}>
        Arkadaşlık yalnız arkadaş koduyla ve iki tarafın onayıyla kurulur; düellolarda mesajlaşma yoktur.
      </Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  name: { fontSize: font.body, fontWeight: '700', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    fontSize: font.small,
    fontWeight: '700',
    color: t.c.text,
    backgroundColor: t.c.track,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  duel: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 4 },
  res: { width: 72, fontWeight: '900', fontSize: font.small },
}));
