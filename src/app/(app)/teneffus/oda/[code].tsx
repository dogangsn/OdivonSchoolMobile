import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Share, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti } from '@/features/duel/arena';
import { TeneffusBoard } from '@/features/teneffus/board';
import { Chip } from '@/features/teneffus/kit';
import { secondsLeft, teneffusShareUrl, useTeneffusRoom } from '@/lib/teneffus';
import { getTeneffusGame } from '@/shared/models/teneffus/catalog';
import { normalizeTeneffusCode, TENEFFUS_REACTIONS } from '@/shared/models/teneffus/protocol';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, PressableScale } from '@/ui';

/** Teneffüs odası (web /teneffus/oda/:code): bekleme salonu, oyun, sonuç. Hakem sunucudur. */
export default function TeneffusRoomScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const raw = normalizeTeneffusCode(String(params.code ?? ''));
  const code = raw.length === 6 ? raw : '';
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { conn, state, serverNow } = useTeneffusRoom(code);
  const { room, uid: myUid, isHost, isBoard, status, error, lastEvent, reactions } = state;
  const meta = room ? getTeneffusGame(room.gameId) : null;
  const [copied, setCopied] = useState(false);

  // Önemli olaylarda kısa titreşim (isabet, kazanma).
  const lastEventId = useRef<number | null>(null);
  useEffect(() => {
    if (!lastEvent || lastEvent.id === lastEventId.current) return;
    lastEventId.current = lastEvent.id;
    if (lastEvent.kind === 'win' || lastEvent.kind === 'sink')
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else if (lastEvent.kind === 'hit' || lastEvent.kind === 'score')
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, [lastEvent]);

  const header = (
    <Stack.Screen
      options={{
        title: meta ? `${meta.emoji} ${meta.title}` : `Teneffüs ${code}`,
        headerStyle: { backgroundColor: meta?.accent ?? t.c.primary },
        headerTintColor: '#fff',
        headerTitleStyle: { color: '#fff' },
        headerShadowVisible: false,
      }}
    />
  );

  if (!code || !room) {
    const failed = !code || !!error || status === 'closed';
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        {header}
        {failed ? (
          <>
            <Text style={{ fontSize: 54 }}>😕</Text>
            <Text style={s.centerText}>
              {!code ? 'Oda kodu geçersiz.' : (error?.message ?? 'Odaya bağlanılamadı. Oda kapanmış olabilir.')}
            </Text>
            <Button label="Teneffüs'e dön" icon="arrow-back" onPress={() => router.replace('/teneffus')} />
          </>
        ) : (
          <>
            <Animated.Text entering={ZoomIn} style={{ fontSize: 60 }}>
              🎈
            </Animated.Text>
            <ActivityIndicator size="large" color={t.c.primary} />
            <Text style={s.centerText}>
              {status === 'reconnecting' ? 'Yeniden bağlanıyor…' : `${code} odasına giriliyor…`}
            </Text>
          </>
        )}
      </View>
    );
  }

  const shareUrl = teneffusShareUrl(room.code);
  const active = room.players.filter((p) => !p.left);
  const me = active.find((p) => p.uid === myUid) ?? null;
  const left = secondsLeft(room.deadlineAt, serverNow);
  const playing = room.phase === 'playing' || room.phase === 'paused';
  const playerName = (uid: string) => (uid === myUid ? 'Sen' : (room.players.find((p) => p.uid === uid)?.name ?? ''));
  // Çizerken sayfa kaymasın.
  const drawing =
    room.gameId === 'draw_guess' &&
    playing &&
    (room.gameView as { drawerUid?: string; phase?: string } | null)?.drawerUid === myUid &&
    (room.gameView as { phase?: string } | null)?.phase === 'drawing';

  async function copy() {
    await Clipboard.setStringAsync(shareUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  function share() {
    void Share.share({
      message: `🎈 ${meta?.title ?? 'Teneffüs'} oynuyoruz! Odivon'da Teneffüs > Kodla katıl: ${room!.code}\n${shareUrl}`,
    });
  }
  function leave() {
    conn?.leave();
    router.back();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      {header}
      <ScrollView
        scrollEnabled={!drawing}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + (playing ? 90 : 32) }]}>
        {/* Durum şeridi */}
        <View style={s.statusRow}>
          <PressableScale accessibilityRole="button" accessibilityLabel="Oda kodunu kopyala" onPress={copy} style={s.codePill}>
            <Text style={s.codePillText}>
              🔑 {room.code} {copied ? '✅' : ''}
            </Text>
          </PressableScale>
          {room.config.classroomMode ? <Chip label="🏫 Sınıf modu" tone="warn" /> : null}
          {isBoard ? <Chip label="🖥️ Hakem" /> : null}
          <View style={{ flex: 1 }} />
          {left !== null && playing ? (
            <Chip label={`⏱ ${left} sn`} tone={left <= 5 ? 'bad' : 'muted'} />
          ) : null}
          <View
            accessibilityLabel={status === 'open' ? 'Bağlı' : 'Bağlantı koptu'}
            style={[s.dot, { backgroundColor: status === 'open' ? t.c.success : t.c.warning }]}
          />
        </View>

        {status !== 'open' ? (
          <Animated.View entering={FadeInDown} style={s.banner}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={s.bannerText}>Bağlantı koptu, yeniden bağlanıyor… Kaldığın yerden devam edeceksin.</Text>
          </Animated.View>
        ) : null}
        {error ? (
          <Animated.View entering={FadeIn} style={s.errorBox}>
            <Ionicons name="alert-circle" size={18} color="#fff" />
            <Text style={s.errorText}>{error.message}</Text>
          </Animated.View>
        ) : null}
        {lastEvent && playing ? (
          <Animated.View key={lastEvent.id} entering={FadeInDown.springify()} style={s.event}>
            <Text style={s.eventText}>{lastEvent.text}</Text>
          </Animated.View>
        ) : null}

        {/* Oda yönetimi */}
        {isHost && playing ? (
          <View style={s.hostBar}>
            <Text style={s.hostLabel}>🎓 Oda yönetimi</Text>
            <SmallBtn
              label={room.phase === 'paused' ? '▶️ Devam' : '⏸️ Duraklat'}
              onPress={() => conn?.send({ type: 'host_pause', paused: room.phase !== 'paused' })}
            />
            <SmallBtn label="⏭️ Sırayı geç" onPress={() => conn?.send({ type: 'host_skip' })} />
          </View>
        ) : null}

        {/* 1. Bekleme salonu */}
        {room.phase === 'lobby' ? (
          <>
            <Appear style={s.card}>
              <Text style={s.kicker}>ODA KODU</Text>
              <View style={s.codeRow}>
                {room.code.split('').map((ch, i) => (
                  <Animated.View key={i} entering={ZoomIn.delay(50 * i).springify()} style={s.codeCell}>
                    <Text style={s.codeChar}>{ch}</Text>
                  </Animated.View>
                ))}
              </View>
              {room.config.classroomMode ? (
                <Image
                  source={`https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(shareUrl)}`}
                  style={s.qr}
                  accessibilityLabel="Oda QR kodu"
                />
              ) : null}
              <Text style={s.muted}>
                Arkadaşların Teneffüs'te bu kodu girerek{room.config.classroomMode ? ' ya da QR okutarak' : ''} katılabilir.
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Button label="Paylaş" icon="share-social" onPress={share} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button label={copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'} icon="link" variant="ghost" onPress={copy} />
                </View>
              </View>
            </Appear>

            <Appear index={1} style={s.card}>
              <View style={s.rowBetween}>
                <Text style={s.kicker}>
                  OYUNCULAR {active.length}/{room.config.maxPlayers}
                </Text>
                {isHost && room.gameId === 'tabu' ? (
                  <SmallBtn label="🔀 Takımları dengele" onPress={() => conn?.send({ type: 'auto_teams' })} />
                ) : null}
              </View>
              {active.length ? (
                active.map((p) => (
                  <Animated.View key={p.uid} entering={FadeInDown.springify()} style={s.playerRow}>
                    <View style={[s.dot, { backgroundColor: p.connected ? t.c.success : t.c.textFaint }]} />
                    <Text style={s.playerName} numberOfLines={1}>
                      {p.uid === myUid ? 'Sen' : p.name}
                      {p.uid === room.hostUid ? ' 👑' : ''}
                      {p.isBot ? ' 🤖' : ''}
                    </Text>
                    {room.gameId === 'tabu' ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`${p.name} takımını değiştir`}
                        disabled={!isHost}
                        onPress={() => conn?.send({ type: 'set_team', uid: p.uid, team: p.team === 'A' ? 'B' : 'A' })}
                        style={[s.team, { backgroundColor: p.team === 'B' ? '#ffedd5' : '#ede9fe' }]}>
                        <Text style={{ fontWeight: '800', color: p.team === 'B' ? '#c2410c' : '#6d28d9', fontSize: 12 }}>
                          Takım {p.team ?? 'A'}
                        </Text>
                      </PressableScale>
                    ) : null}
                    <Text style={s.readyText}>{p.ready ? '✅ Hazır' : '⏳'}</Text>
                    {isHost && p.uid !== room.hostUid && !p.isBot ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`${p.name} odadan çıkar`}
                        onPress={() => conn?.send({ type: 'host_kick', uid: p.uid })}
                        style={{ padding: 4 }}>
                        <Ionicons name="close-circle" size={20} color={t.c.textFaint} />
                      </PressableScale>
                    ) : null}
                  </Animated.View>
                ))
              ) : (
                <Text style={s.muted}>Henüz oyuncu yok. Kodu paylaş!</Text>
              )}
            </Appear>

            {!isBoard && me ? (
              <Button
                label={me.ready ? 'Hazır değilim' : '✅ Hazırım'}
                variant={me.ready ? 'ghost' : 'primary'}
                onPress={() => conn?.send({ type: 'ready', ready: !me.ready })}
              />
            ) : null}
            {isHost ? (
              <Button label="🚀 Oyunu başlat" onPress={() => conn?.send({ type: 'start' })} />
            ) : (
              <Text style={s.muted}>
                {meta && active.length < meta.minPlayers
                  ? 'Rakip bekleniyor…'
                  : 'Herkes hazır olunca oyun başlar ya da kurucu başlatır.'}
              </Text>
            )}
            <Button label="Odadan çık" icon="exit-outline" variant="ghost" onPress={leave} />
          </>
        ) : null}

        {/* 2. Oyun */}
        {playing && room.gameView ? (
          <View style={[s.stage, room.phase === 'paused' && { opacity: 0.55 }]}>
            {room.phase === 'paused' ? (
              <Text style={s.pause}>⏸️ Oyun oda yöneticisi tarafından duraklatıldı.</Text>
            ) : null}
            <TeneffusBoard
              gameId={room.gameId}
              view={room.gameView}
              myUid={myUid}
              players={room.players}
              isHost={isHost}
              isBoard={isBoard}
              act={(payload) => conn?.action(payload)}
            />
          </View>
        ) : null}

        {/* 3. Sonuç */}
        {room.phase === 'finished' && room.result ? (
          <>
            <Animated.View entering={ZoomIn.springify().damping(10)} style={s.resultHead}>
              <Text style={{ fontSize: 70 }}>
                {room.result.winnerUids.includes(myUid ?? '') ? '🏆' : room.result.winnerTeam === 'draw' ? '🤝' : '🏁'}
              </Text>
              <Text style={s.headline}>{room.result.summary}</Text>
            </Animated.View>
            <View style={s.card}>
              {room.result.rankings.map((r) => (
                <View key={r.uid} style={s.playerRow}>
                  <Text style={s.place}>#{r.place}</Text>
                  <Text style={s.playerName} numberOfLines={1}>
                    {r.uid === myUid ? 'Sen' : r.name}
                    {r.isBot ? ' 🤖' : ''}
                  </Text>
                  {r.team ? <Chip label={`Takım ${r.team}`} /> : null}
                  <Text style={s.score}>{r.score} puan</Text>
                </View>
              ))}
            </View>
            <Button label={`🔄 Rövanş (${room.rematchVotes.length} oy)`} onPress={() => conn?.send({ type: 'rematch' })} />
            {isHost && room.config.classroomMode && meta?.classroomMode === 'king_of_hill' ? (
              <Button
                label="⚔️ Sıradaki meydan okuyan"
                variant="ghost"
                onPress={() => conn?.send({ type: 'host_next_challenger' })}
              />
            ) : null}
            <Button label="🎮 Başka oyun seç" variant="ghost" onPress={leave} />
          </>
        ) : null}
      </ScrollView>

      {playing ? (
        <View style={[s.reactBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          {TENEFFUS_REACTIONS.map((r, i) => (
            <PressableScale
              key={r.emoji}
              accessibilityRole="button"
              accessibilityLabel={r.label}
              onPress={() => conn?.send({ type: 'react', idx: i })}
              style={s.reactBtn}>
              <Text style={{ fontSize: 24 }}>{r.emoji}</Text>
            </PressableScale>
          ))}
        </View>
      ) : null}
      {reactions.length ? (
        <View pointerEvents="none" style={[s.floating, { bottom: 76 + insets.bottom }]}>
          {reactions.map((r) => (
            <Appear key={r.id}>
              <Text style={s.floatText}>
                {TENEFFUS_REACTIONS[r.idx]?.emoji ?? ''} <Text style={s.floatName}>{playerName(r.uid)}</Text>
              </Text>
            </Appear>
          ))}
        </View>
      ) : null}
      {room.phase === 'finished' && room.result?.winnerUids.includes(myUid ?? '') ? <Confetti /> : null}
    </KeyboardAvoidingView>
  );
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.smallBtn}>
      <Text style={s.smallText}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  centerText: { color: t.c.text, fontWeight: '700', fontSize: font.body, textAlign: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  codePill: { backgroundColor: t.c.primarySoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  codePillText: { color: t.c.primary, fontWeight: '900', letterSpacing: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: t.c.warning,
  },
  bannerText: { flex: 1, color: '#fff', fontWeight: '800', fontSize: font.small },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.danger,
  },
  errorText: { flex: 1, color: '#fff', fontWeight: '800' },
  event: { backgroundColor: t.c.infoSoft, borderRadius: radius.md, padding: space.sm },
  eventText: { color: t.c.text, fontWeight: '800', textAlign: 'center' },
  hostBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: t.c.warningSoft,
    borderRadius: radius.md,
    padding: space.sm,
  },
  hostLabel: { color: t.c.text, fontWeight: '900', fontSize: font.small },
  smallBtn: {
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  smallText: { color: t.c.text, fontWeight: '800', fontSize: font.small },
  card: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.lg,
    gap: space.md,
  },
  kicker: { color: t.c.textMuted, fontWeight: '900', fontSize: 12, letterSpacing: 1.5 },
  codeRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  codeCell: {
    width: 44,
    height: 54,
    borderRadius: 12,
    backgroundColor: t.c.primarySoft,
    borderBottomWidth: 4,
    borderBottomColor: t.c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: { fontSize: 28, fontWeight: '900', color: t.c.primary },
  qr: { width: 180, height: 180, alignSelf: 'center', borderRadius: 12, backgroundColor: '#fff' },
  muted: { color: t.c.textMuted, fontWeight: '600', fontSize: font.small, textAlign: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  playerName: { flex: 1, color: t.c.text, fontWeight: '800', fontSize: font.body },
  readyText: { color: t.c.textMuted, fontWeight: '700', fontSize: font.small },
  team: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  stage: {
    backgroundColor: t.c.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
    gap: space.md,
  },
  pause: { color: t.c.warning, fontWeight: '900', textAlign: 'center' },
  resultHead: { alignItems: 'center', gap: 6, paddingTop: space.md },
  headline: { fontSize: font.title, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  place: { width: 34, color: t.c.textMuted, fontWeight: '900' },
  score: { color: t.c.primary, fontWeight: '900', fontSize: font.body },
  reactBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    backgroundColor: t.c.surface,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  reactBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.track },
  floating: { position: 'absolute', right: space.lg, gap: 6, alignItems: 'flex-end' },
  floatText: {
    fontSize: 22,
    backgroundColor: t.c.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  floatName: { fontSize: font.small, fontWeight: '800', color: t.c.text },
}));
