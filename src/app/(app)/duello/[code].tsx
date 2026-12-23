import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Share, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ArenaBackdrop,
  Confetti,
  Countdown,
  OptionTile,
  PlayerAvatar,
  Podium,
  RevealBadge,
  TimerRing,
  VsStage,
  type OptionState,
} from '@/features/duel/arena';

import { useAuth } from '@/lib/auth';
import {
  classmates as loadClassmates,
  duelErrorText,
  duelShareUrl,
  inviteToDuel,
  useDuelRoom,
  watchFriends,
  type Classmate,
} from '@/lib/duel';
import { completeGame, recordLearning } from '@/lib/study';
import { badgeById, quizStars } from '@/shared/games/scoring';
import type { GameMistake, GameReward } from '@/shared/games/game-models';
import type { AnsweredPoolQuestion } from '@/shared/models/learning';
import {
  DUEL_REACTIONS,
  normalizeRoomCode,
  type RevealView,
  type RoomPlayerView,
  type FriendEntry,
} from '@/shared/models/duel-live';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Avatar, Button, PressableScale } from '@/ui';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toLocaleUpperCase('tr-TR'))
    .join('') || '?';

/** Canlı düello odası (web /duello/:code): lobi, soru, açıklama, sonuç. Hakem sunucudur. */
export default function DuelRoomScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = normalizeRoomCode(params.code) ?? '';
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const dark = t.mode === 'dark';
  const { conn, state, serverNow } = useDuelRoom(code);
  const { room, mine, uid: myUid, status, error } = state;

  const isHost = !!room && room.hostUid === myUid;
  const me = room?.players.find((p) => p.uid === myUid) ?? null;
  const amPlayer = !!me;
  const players = useMemo(() => [...(room?.players ?? [])].sort((a, b) => b.score - a.score), [room]);

  const phase = room?.phase;
  const countdown = room && phase === 'question' ? Math.max(0, Math.ceil((room.showAt - serverNow) / 1000)) : 0;
  const showing = !!room && phase === 'question' && serverNow >= room.showAt;
  const timeLeft =
    room && phase === 'question' ? Math.max(0, Math.ceil((room.endsAt - Math.max(serverNow, room.showAt)) / 1000)) : 0;
  const pending = state.pending && room && state.pending.q === room.qIndex ? state.pending : null;
  const canAnswer = showing && amPlayer && !mine && !pending && !me?.left && timeLeft > 0;
  const reveal: RevealView | null = room?.reveal ?? null;
  const myReveal = reveal?.answers.find((a) => a.uid === myUid) ?? null;
  const winner = reveal?.winnerUid ? (room?.players.find((p) => p.uid === reveal.winnerUid) ?? null) : null;

  // ---- davet hedefleri
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [mates, setMates] = useState<Classmate[]>([]);
  const [invited, setInvited] = useState<Record<string, 'sending' | 'sent' | 'error'>>({});
  const [localError, setLocalError] = useState<string | null>(null);
  useEffect(() => {
    if (!user?.uid) return;
    const off = watchFriends(user.uid, setFriends);
    loadClassmates().then(setMates);
    return off;
  }, [user?.uid]);
  const targets = useMemo(() => {
    const inRoom = new Set(room?.players.map((p) => p.uid) ?? []);
    const seen = new Set<string>();
    const out: { uid: string; name: string; note: string }[] = [];
    for (const f of friends)
      if (!inRoom.has(f.uid) && !seen.has(f.uid))
        seen.add(f.uid) && out.push({ uid: f.uid, name: f.name, note: 'Arkadaş' });
    for (const c of mates)
      if (!inRoom.has(c.uid) && !seen.has(c.uid))
        seen.add(c.uid) && out.push({ uid: c.uid, name: c.name, note: c.className });
    return out;
  }, [friends, mates, room?.players]);

  async function invite(to: string) {
    setInvited((m) => ({ ...m, [to]: 'sending' }));
    try {
      await inviteToDuel(code, to);
      setInvited((m) => ({ ...m, [to]: 'sent' }));
    } catch (err) {
      setInvited((m) => ({ ...m, [to]: 'error' }));
      setLocalError(duelErrorText(err));
    }
  }

  function share() {
    const url = duelShareUrl(code);
    void Share.share({
      message: `⚔️ Seni düelloya çağırıyorum: "${room?.config.title ?? ''}". Odivon uygulamasında Düello > Kodla katıl: ${code}\n${url}`,
    });
  }

  // ---- bitişte öğrenme kaydı + XP
  const recorded = useRef(new Set<string>());
  const learned = useRef<AnsweredPoolQuestion[]>([]);
  const mistakes = useRef<GameMistake[]>([]);
  const savedMatch = useRef<string | null>(null);
  const [reward, setReward] = useState<GameReward | null>(null);

  useEffect(() => {
    if (!room || !myUid || !amPlayer) return;
    if (room.phase === 'reveal' && reveal) {
      const key = `${room.matchId}:${reveal.index}`;
      if (recorded.current.has(key)) return;
      recorded.current.add(key);
      const mineAns = reveal.answers.find((a) => a.uid === myUid);
      const right = !!mineAns?.correct;
      if (reveal.winnerUid === myUid || right)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      else if (mineAns) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const opts = room.question?.options ?? [];
      if (!right)
        mistakes.current.push({
          prompt: room.question?.prompt ?? '',
          correctAnswer: opts[reveal.correctIndex] ?? '',
          given: mineAns ? (opts[mineAns.choice] ?? null) : null,
        });
      if (reveal.questionId && reveal.categoryId) {
        learned.current.push({
          questionId: reveal.questionId,
          categoryId: reveal.categoryId,
          subject: room.config.subject,
          outcomeCode: reveal.outcomeCode,
          correct: right,
          chosen: mineAns && reveal.optionIds ? (reveal.optionIds[mineAns.choice] ?? null) : null,
        });
      }
    }
    if (room.phase === 'finished' && user && savedMatch.current !== room.matchId) {
      const rank = room.ranking?.find((r) => r.uid === myUid);
      if (!rank) return;
      savedMatch.current = room.matchId;
      if (learned.current.length) void recordLearning(user, learned.current, 'duello').catch(() => undefined);
      // Sunucunun verdiği rozetler profile yazılsın diye kısa bekleme (web de bekler).
      const wait = room.badges?.[user.uid]?.length ? 2500 : 0;
      const total = room.total + (room.qIndex >= room.total ? 1 : 0);
      setTimeout(() => {
        completeGame(
          {
            ...user,
            badges: [...new Set([...(user.badges ?? []), ...(room.badges?.[user.uid] ?? [])])],
          },
          {
            gameType: 'quiz',
            gameKey: `duello-${room.matchId}`,
            title: `Düello · ${room.config.title}`,
            subject: room.config.subject,
            grade: room.config.grade,
            score: rank.score,
            stars: quizStars(rank.correct, Math.max(1, total)),
            correct: rank.correct,
            total: Math.max(rank.correct, total),
            durationMs: rank.answeredMs,
            mistakes: mistakes.current,
          }
        )
          .then(setReward)
          .catch(() => undefined);
      }, wait);
    }
    if (room.phase === 'lobby' && savedMatch.current && savedMatch.current !== room.matchId) {
      learned.current = [];
      mistakes.current = [];
      setReward(null);
    }
  }, [room, reveal, myUid, amPlayer, user]);

  function choose(i: number) {
    if (!room || !canAnswer) return;
    if (conn?.answer(room.qIndex, i)) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }

  function leave() {
    conn?.send({ t: 'leave' });
    router.back();
  }

  const playerState = (p: RoomPlayerView) => {
    if (p.left) return 'ayrıldı';
    if (!p.connected) return 'bağlantı koptu…';
    if (phase === 'question' && showing) return p.locked ? '🔒 kilitlendi' : p.answered ? '✓ cevapladı' : 'düşünüyor…';
    if (phase === 'reveal') {
      const pts = reveal?.answers.find((a) => a.uid === p.uid)?.points ?? 0;
      return pts ? `+${pts}` : '';
    }
    return '';
  };

  // ---------------------------------------------------------------- görünüm
  const header = (
    <Stack.Screen
      options={{
        title: room ? room.config.title : `Düello ${code}`,
        headerStyle: { backgroundColor: dark ? '#1e1b4b' : '#4f46e5' },
        headerTintColor: '#fff',
        headerTitleStyle: { color: '#fff' },
        headerShadowVisible: false,
      }}
    />
  );

  if (!code || !room) {
    const failed = !code || !!error || status === 'closed';
    return (
      <ArenaBackdrop dark={dark}>
        {header}
        <View style={s.center}>
          {failed ? (
            <>
              <Text style={{ fontSize: 54 }}>😕</Text>
              <Text style={s.msg}>
                {!code ? 'Oda kodu geçersiz.' : (error?.message ?? 'Odaya bağlanılamadı. Oda kapanmış olabilir.')}
              </Text>
              <ArenaButton label="Düello merkezine dön" icon="arrow-back" onPress={() => router.back()} />
            </>
          ) : (
            <>
              <Animated.Text entering={ZoomIn} style={{ fontSize: 64 }}>
                ⚔️
              </Animated.Text>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={s.msg}>
                {status === 'reconnecting' ? 'Yeniden bağlanıyor…' : `${code} arenasına giriliyor…`}
              </Text>
            </>
          )}
        </View>
      </ArenaBackdrop>
    );
  }

  const linkBanner =
    status !== 'open' ? (
      <Animated.View entering={FadeInDown} style={s.banner}>
        <ActivityIndicator size="small" color="#fff" />
        <Text style={s.bannerText}>Bağlantı koptu, yeniden bağlanıyor… Kaldığın yerden devam edeceksin.</Text>
      </Animated.View>
    ) : null;
  const errorText = error?.message ?? localError;
  const errorBox = errorText ? (
    <Animated.View entering={FadeIn} style={s.errorBox}>
      <Ionicons name="alert-circle" size={18} color="#fff" />
      <Text style={s.errorText}>{errorText}</Text>
    </Animated.View>
  ) : null;

  // ---- lobi
  if (phase === 'lobby') {
    const connected = room.players.filter((p) => p.connected).length;
    const duo = room.config.maxPlayers <= 2;
    const host = room.players.find((p) => p.uid === room.hostUid) ?? null;
    const left = duo ? (me ?? host ?? room.players[0] ?? null) : null;
    const right = duo ? (room.players.find((p) => p.uid !== left?.uid) ?? null) : null;
    const lobbyState = (p: RoomPlayerView) =>
      p.left ? 'ayrıldı' : p.connected ? (p.limitReached ? 'günlük hakkı bitti' : 'hazır ✓') : 'bağlanıyor…';
    return (
      <ArenaBackdrop dark={dark}>
        {header}
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 32 }]}>
          {linkBanner}
          <Animated.View entering={FadeInDown.springify()} style={s.glass}>
            <Text style={s.kicker}>ODA KODU</Text>
            <View style={s.codeRow}>
              {code.split('').map((ch, i) => (
                <Animated.View key={i} entering={ZoomIn.delay(60 * i).springify()} style={s.codeCell}>
                  <Text style={s.codeChar} selectable>
                    {ch}
                  </Text>
                </Animated.View>
              ))}
            </View>
            <Text style={s.meta}>
              {room.config.levelLabel ? `${room.config.levelLabel} · ` : ''}
              {room.config.mode === 'kapis' ? '⚡ Kapış' : '🙋 Herkes cevaplar'} · {room.total} soru ·{' '}
              {room.config.secPerQ} sn
            </Text>
            <ArenaButton label="Kodu paylaş" icon="share-social" tone="light" onPress={share} />
          </Animated.View>

          {duo ? (
            <View style={[s.glass, { paddingVertical: 22 }]}>
              <VsStage
                left={left}
                right={right}
                leftLabel={left ? lobbyState(left) : undefined}
                rightLabel={right ? lobbyState(right) : undefined}
              />
              {isHost && right && right.uid !== myUid ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={`${right.name} odadan çıkar`}
                  onPress={() => conn?.send({ t: 'kick', uid: right.uid })}
                  style={{ alignSelf: 'flex-end', padding: 4 }}>
                  <Text style={s.kickText}>Odadan çıkar</Text>
                </PressableScale>
              ) : null}
            </View>
          ) : (
            <View style={s.glass}>
              <Text style={s.kicker}>
                OYUNCULAR {connected}/{room.config.maxPlayers}
              </Text>
              <View style={s.grid}>
                {room.players.map((p) => (
                  <Animated.View key={p.uid} entering={ZoomIn.springify()} style={s.gridCell}>
                    <PlayerAvatar player={p} size={48} />
                    <Text style={s.gridName} numberOfLines={1}>
                      {p.uid === myUid ? 'Sen' : p.name}
                      {p.uid === room.hostUid ? ' 👑' : ''}
                    </Text>
                    {isHost && p.uid !== myUid ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`${p.name} odadan çıkar`}
                        onPress={() => conn?.send({ t: 'kick', uid: p.uid })}>
                        <Text style={s.kickText}>çıkar</Text>
                      </PressableScale>
                    ) : null}
                  </Animated.View>
                ))}
              </View>
            </View>
          )}

          {errorBox}
          {isHost ? (
            <ArenaButton
              label={room.players.length < (room.config.hostPlays ? 2 : 1) ? 'Rakip bekleniyor…' : 'Düelloyu başlat!'}
              icon="flash"
              big
              onPress={() => conn?.send({ t: 'start' })}
              disabled={room.players.length < (room.config.hostPlays ? 2 : 1)}
            />
          ) : (
            <Text style={s.waitText}>Oda sahibi başlatınca ilk soru gelecek. Hazır ol! ⚡</Text>
          )}

          {targets.length ? (
            <View style={s.glass}>
              <Text style={s.kicker}>MEYDAN OKU</Text>
              {targets.slice(0, 30).map((x) => {
                const st = invited[x.uid];
                return (
                  <View key={x.uid} style={s.inviteRow}>
                    <Avatar text={initials(x.name)} fg="#fff" bg="rgba(255,255,255,0.22)" size={36} round />
                    <View style={{ flex: 1 }}>
                      <Text style={s.inviteName} numberOfLines={1}>
                        {x.name}
                      </Text>
                      <Text style={s.inviteNote}>{x.note}</Text>
                    </View>
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel={`${x.name} davet et`}
                      disabled={st === 'sending' || st === 'sent'}
                      onPress={() => invite(x.uid)}
                      style={[s.inviteBtn, st === 'sent' && { backgroundColor: '#22c55e' }]}>
                      <Text style={s.inviteBtnText}>
                        {st === 'sending'
                          ? '…'
                          : st === 'sent'
                            ? 'Gönderildi ✓'
                            : st === 'error'
                              ? 'Tekrar'
                              : '⚔️ Davet et'}
                      </Text>
                    </PressableScale>
                  </View>
                );
              })}
            </View>
          ) : null}
          <ArenaButton label="Odadan çık" icon="exit-outline" tone="ghost" onPress={leave} />
        </ScrollView>
      </ArenaBackdrop>
    );
  }

  // ---- sonuç
  if (phase === 'finished' || phase === 'closed') {
    const ranking = room.ranking ?? [];
    const myRank = ranking.find((r) => r.uid === myUid) ?? null;
    const badges = (room.badges?.[myUid ?? ''] ?? []).map((id) => badgeById(id)).filter((b) => !!b);
    const draw = !!myRank && myRank.place === 1 && ranking.filter((r) => r.place === 1).length > 1;
    const won = !!myRank && myRank.place === 1 && !draw;
    const headline = !myRank ? 'Düello bitti' : won ? 'Kazandın!' : draw ? 'Berabere!' : `${myRank.place}. oldun`;
    const emoji = !myRank ? '🏁' : won ? '🏆' : draw ? '🤝' : '💪';
    return (
      <ArenaBackdrop dark={dark}>
        {header}
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 32 }]}>
          <Animated.View entering={ZoomIn.springify().damping(9)} style={s.finishHead}>
            <Text style={{ fontSize: 76 }}>{emoji}</Text>
            <Text style={s.headline}>{headline}</Text>
            {room.forfeit ? <Text style={s.meta}>Rakip ayrıldığı için düello hükmen bitti.</Text> : null}
            {room.message ? <Text style={s.meta}>{room.message}</Text> : null}
            {myRank ? (
              <Text style={s.meta}>
                {myRank.correct} doğru · {myRank.score} puan
              </Text>
            ) : null}
            {reward ? (
              <Animated.View entering={ZoomIn.springify()} style={s.xpPill}>
                <Text style={s.xpText}>+{reward.xpGained} XP</Text>
              </Animated.View>
            ) : null}
          </Animated.View>
          <View style={s.glass}>
            <Podium rows={ranking.slice(0, 3)} myUid={myUid} players={room.players} />
          </View>
          {ranking.length > 3 ? (
            <View style={s.glass}>
              {ranking.slice(3).map((r) => (
                <View key={r.uid} style={s.inviteRow}>
                  <Text style={s.rankNo}>{r.place}.</Text>
                  <Text style={[s.inviteName, { flex: 1 }]}>
                    {r.name}
                    {r.uid === myUid ? ' (sen)' : ''}
                  </Text>
                  <Text style={s.rankScore}>{r.score}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {badges.length ? (
            <Animated.View entering={FadeInDown.delay(700)} style={s.glass}>
              <Text style={s.kicker}>YENİ ROZET</Text>
              {badges.map((b) => (
                <Text key={b!.id} style={s.msg}>
                  {b!.emoji} {b!.title}
                </Text>
              ))}
            </Animated.View>
          ) : null}
          {phase === 'finished' && isHost ? (
            <ArenaButton label="Rövanş!" icon="refresh" big onPress={() => conn?.send({ t: 'rematch' })} />
          ) : phase === 'finished' ? (
            <Text style={s.waitText}>Rövanş için oda sahibini bekle ya da ona meydan oku! 🔁</Text>
          ) : null}
          <ArenaButton label="Düello merkezine dön" icon="arrow-back" tone="ghost" onPress={leave} />
        </ScrollView>
        {won ? <Confetti /> : null}
      </ArenaBackdrop>
    );
  }

  // ---- soru ve açıklama
  const q = room.question;
  const optState = (i: number): OptionState => {
    const picked = (mine?.choice ?? myReveal?.choice ?? pending?.choice) === i;
    if (reveal) {
      if (i === reveal.correctIndex) return 'right';
      if (picked) return 'wrong';
      return 'dim';
    }
    if (pending && pending.choice === i) return 'pending';
    if (picked) return 'picked';
    if (mine || pending || !canAnswer) return mine || pending ? 'dim' : 'idle';
    return 'idle';
  };
  const lead = players[0];
  const revealBadge = (() => {
    if (phase !== 'reveal' || !reveal) return null;
    if (room.config.mode === 'kapis') {
      if (!winner) return <RevealBadge emoji="🤷" title="Kimse alamadı" tone="info" />;
      const sec = `${((reveal.winnerMs ?? 0) / 1000).toFixed(1).replace('.', ',')} saniyede`;
      return winner.uid === myUid ? (
        <RevealBadge
          emoji="⚡"
          title={`Soruyu sen aldın! +${myReveal?.points ?? 0}`}
          sub={`${sec} bildin`}
          tone="win"
        />
      ) : (
        <RevealBadge emoji="💨" title={`${winner.name} aldı`} sub={`${sec} bildi`} tone={amPlayer ? 'lose' : 'info'} />
      );
    }
    if (myReveal?.correct) return <RevealBadge emoji="✅" title={`Doğru! +${myReveal.points}`} tone="win" />;
    if (myReveal) return <RevealBadge emoji="❌" title="Yanlış" tone="lose" />;
    return <RevealBadge emoji="⏰" title="Süre doldu" tone="info" />;
  })();

  return (
    <ArenaBackdrop dark={dark}>
      {header}
      <ScrollView contentContainerStyle={s.content}>
        {linkBanner}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {players.map((p) => {
            const tag = playerState(p);
            return (
              <View
                key={p.uid}
                style={[
                  s.pChip,
                  p.uid === myUid && { borderColor: '#fde047' },
                  (p.left || !p.connected) && { opacity: 0.5 },
                ]}>
                <PlayerAvatar player={p} size={30} />
                <View>
                  <Text style={s.pName} numberOfLines={1}>
                    {p.uid === myUid ? 'Sen' : p.name}
                    {lead && lead.uid === p.uid && lead.score > 0 ? ' 👑' : ''}
                  </Text>
                  <Animated.Text key={p.score} entering={ZoomIn.springify()} style={s.pScore}>
                    {p.score} p{tag ? ` · ${tag}` : ''}
                  </Animated.Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View style={s.qHead}>
          <View style={[s.qPill, q?.golden && { backgroundColor: '#f59e0b' }]}>
            <Text style={s.qPillText}>{q?.golden ? '⭐ ALTIN SORU' : `SORU ${room.qIndex + 1}/${room.total}`}</Text>
          </View>
          {phase === 'question' && showing ? <TimerRing left={timeLeft} total={room.config.secPerQ} /> : null}
        </View>

        {phase === 'question' && !showing ? (
          <Countdown n={countdown} />
        ) : q ? (
          <>
            <Animated.View key={`q${room.qIndex}`} entering={ZoomIn.springify().damping(14)} style={s.promptCard}>
              <Text style={s.prompt}>{q.prompt}</Text>
            </Animated.View>
            <View key={`o${room.qIndex}`} style={{ gap: 10 }}>
              {q.options.map((o, i) => (
                <OptionTile
                  key={i}
                  index={i}
                  text={o}
                  state={optState(i)}
                  disabled={!canAnswer}
                  onPress={() => choose(i)}
                />
              ))}
            </View>
          </>
        ) : null}

        {phase === 'question' && pending ? <Text style={s.waitText}>Gönderiliyor…</Text> : null}
        {phase === 'question' && mine ? (
          <Animated.Text entering={FadeIn} style={s.waitText}>
            {room.config.mode === 'kapis' && !mine.correct
              ? '🔒 Yanlış! Bu soruda kilitlendin.'
              : 'Cevabın alındı ✓ Diğerleri bekleniyor…'}
          </Animated.Text>
        ) : null}
        {phase === 'question' && showing && !amPlayer ? <Text style={s.waitText}>Oyuncular cevaplıyor…</Text> : null}

        {revealBadge}
        {phase === 'reveal' && reveal?.explanation ? (
          <Animated.View entering={FadeInDown.delay(250)} style={s.glass}>
            <Text style={s.kicker}>AÇIKLAMA</Text>
            <Text style={s.explain}>{reveal.explanation}</Text>
          </Animated.View>
        ) : null}
        {errorBox}
      </ScrollView>

      <View style={[s.reactBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {DUEL_REACTIONS.map((e, i) => (
          <PressableScale
            key={e}
            accessibilityRole="button"
            accessibilityLabel={`Tepki ${e}`}
            onPress={() => conn?.send({ t: 'react', e: i })}
            style={s.reactBtn}>
            <Text style={{ fontSize: 24 }}>{e}</Text>
          </PressableScale>
        ))}
        {isHost ? null : (
          <PressableScale accessibilityRole="button" accessibilityLabel="Odadan çık" onPress={leave} style={s.reactBtn}>
            <Ionicons name="exit-outline" size={22} color="#fff" />
          </PressableScale>
        )}
      </View>
      {state.reactions.length ? (
        <View pointerEvents="none" style={[s.floating, { bottom: 70 + insets.bottom }]}>
          {state.reactions.map((r) => (
            <Appear key={r.id}>
              <Text style={s.floatText}>
                {DUEL_REACTIONS[r.e] ?? ''}{' '}
                <Text style={s.floatName}>
                  {r.uid === myUid ? 'sen' : (room.players.find((p) => p.uid === r.uid)?.name ?? '')}
                </Text>
              </Text>
            </Appear>
          ))}
        </View>
      ) : null}
    </ArenaBackdrop>
  );
}

/** Arenaya özgü 3B düğme: sarı (ana), beyaz (ikincil), saydam (vazgeç). */
function ArenaButton({
  label,
  icon,
  onPress,
  tone = 'gold',
  big,
  disabled,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  tone?: 'gold' | 'light' | 'ghost';
  big?: boolean;
  disabled?: boolean;
}) {
  const s = useStyles();
  const look =
    tone === 'gold'
      ? { bg: '#fde047', edge: '#ca8a04', fg: '#1f2937' }
      : tone === 'light'
        ? { bg: '#ffffff', edge: '#c7d2fe', fg: '#4338ca' }
        : { bg: 'rgba(255,255,255,0.14)', edge: 'rgba(255,255,255,0.08)', fg: '#fff' };
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        s.aBtn,
        { backgroundColor: look.bg, borderBottomColor: look.edge },
        big && { paddingVertical: 18 },
        disabled && { opacity: 0.55 },
      ]}>
      <Ionicons name={icon} size={big ? 24 : 20} color={look.fg} />
      <Text style={[s.aBtnText, { color: look.fg }, big && { fontSize: 20 }]}>{label}</Text>
    </PressableScale>
  );
}

const GLASS = 'rgba(255,255,255,0.13)';
const useStyles = makeStyles(() => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  msg: { fontSize: font.body, color: '#fff', textAlign: 'center', fontWeight: '700' },
  glass: {
    backgroundColor: GLASS,
    borderRadius: 24,
    padding: space.lg,
    gap: space.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  kicker: { color: 'rgba(255,255,255,0.75)', fontWeight: '900', fontSize: 12, letterSpacing: 1.5 },
  meta: { color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontSize: font.small, textAlign: 'center' },
  codeRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  codeCell: {
    width: 44,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 4,
    borderBottomColor: '#c7d2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: { fontSize: 28, fontWeight: '900', color: '#4338ca' },
  kickText: { color: 'rgba(255,255,255,0.75)', fontWeight: '800', fontSize: 12, textDecorationLine: 'underline' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCell: { width: 76, alignItems: 'center', gap: 4 },
  gridName: { color: '#fff', fontWeight: '800', fontSize: 12 },
  waitText: { color: '#fff', fontWeight: '800', fontSize: font.body, textAlign: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: 14,
    backgroundColor: 'rgba(245,158,11,0.9)',
  },
  bannerText: { flex: 1, color: '#fff', fontWeight: '800', fontSize: font.small },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: space.md,
    borderRadius: 14,
    backgroundColor: 'rgba(225,29,72,0.9)',
  },
  errorText: { flex: 1, color: '#fff', fontWeight: '800' },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  inviteName: { color: '#fff', fontWeight: '800', fontSize: font.body },
  inviteNote: { color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: 12 },
  inviteBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#fde047' },
  inviteBtnText: { fontWeight: '900', fontSize: font.small, color: '#1f2937' },
  finishHead: { alignItems: 'center', gap: 6, paddingTop: space.md },
  headline: { fontSize: 34, fontWeight: '900', color: '#fff' },
  xpPill: { backgroundColor: '#fde047', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, marginTop: 4 },
  xpText: { fontWeight: '900', color: '#1f2937', fontSize: 16 },
  rankNo: { color: '#fff', fontWeight: '900', width: 28 },
  rankScore: { color: '#fde047', fontWeight: '900', fontSize: font.h3 },
  pChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: GLASS,
    maxWidth: 230,
  },
  pName: { fontSize: 12, fontWeight: '900', color: '#fff' },
  pScore: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },
  qHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 58 },
  qPill: { backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  qPillText: { color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 1 },
  promptCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: space.lg,
    borderBottomWidth: 5,
    borderBottomColor: 'rgba(0,0,0,0.15)',
  },
  prompt: { fontSize: font.h3, fontWeight: '800', color: '#111827', lineHeight: 26 },
  explain: { color: '#fff', fontWeight: '600', fontSize: font.body, lineHeight: 22 },
  reactBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  reactBtn: { padding: 6 },
  floating: { position: 'absolute', right: space.lg, gap: 4, alignItems: 'flex-end' },
  floatText: { fontSize: 30 },
  floatName: { fontSize: 12, color: '#fff', fontWeight: '800' },
  aBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderBottomWidth: 5,
  },
  aBtnText: { fontWeight: '900', fontSize: font.body },
}));
