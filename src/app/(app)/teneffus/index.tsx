import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bob, Floaters, RadarRings, shade } from '@/features/teneffus/fx';
import { GameButton } from '@/features/teneffus/kit';
import { useAuth } from '@/lib/auth';
import { panelFor } from '@/lib/roles';
import {
  createTeneffusRoom,
  fetchTeneffusStats,
  gradeBandFor,
  TeneffusLobbyConnection,
  type LobbyState,
} from '@/lib/teneffus';
import {
  TENEFFUS_GAMES,
  type GradeBand,
  type TeneffusCategory,
  type TeneffusGameMeta,
} from '@/shared/models/teneffus/catalog';
import { normalizeTeneffusCode, type LobbyStats } from '@/shared/models/teneffus/protocol';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, PressableScale } from '@/ui';
import { cellWidth, useLayout } from '@/ui/layout';

type Filter = 'all' | TeneffusCategory | 'classroom';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: `Tümü (${TENEFFUS_GAMES.length})` },
  { id: 'strateji', label: '♟️ Strateji' },
  { id: 'kelime', label: '📝 Kelime' },
  { id: 'parti', label: '🎉 Parti & Çizim' },
  { id: 'hiz', label: '⚡ Hızlı' },
  { id: 'classroom', label: '🏫 Sınıfça' },
];
const BANDS: { id: GradeBand; label: string }[] = [
  { id: 'genel', label: 'Herkes' },
  { id: 'ilkokul', label: 'İlkokul' },
  { id: 'ortaokul', label: 'Ortaokul' },
  { id: 'lise', label: 'Lise' },
];

/** Teneffüs Oyunları (web /teneffus): 11 canlı çok oyunculu mola oyunu. */
export default function TeneffusHubScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const teacher = panelFor(profile) === 'teacher';
  const { cols } = useLayout();

  const [filter, setFilter] = useState<Filter>('all');
  const [band, setBand] = useState<GradeBand>(() => gradeBandFor(profile?.grade));
  const [joinCode, setJoinCode] = useState('');
  const [stats, setStats] = useState<LobbyStats | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hızlı eşleşme
  const [matching, setMatching] = useState<TeneffusGameMeta | null>(null);
  const [lobby, setLobby] = useState<LobbyState | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const lobbyRef = useRef<TeneffusLobbyConnection | null>(null);

  useEffect(() => {
    fetchTeneffusStats().then(setStats);
    return () => lobbyRef.current?.close();
  }, []);

  useEffect(() => {
    if (!matching) return;
    const timer = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, [matching]);

  // Eşleşme bulununca odaya geç.
  useEffect(() => {
    const m = lobby?.match;
    if (!m) return;
    setMatching(null);
    lobbyRef.current?.close();
    lobbyRef.current = null;
    setLobby(null);
    router.push({ pathname: '/teneffus/oda/[code]', params: { code: m.code } });
  }, [lobby?.match]);

  useEffect(() => {
    if (lobby?.error && matching) {
      setMatching(null);
      setError(lobby.error);
    }
  }, [lobby?.error, matching]);

  const games = useMemo(() => {
    if (filter === 'all') return TENEFFUS_GAMES;
    if (filter === 'classroom') return TENEFFUS_GAMES.filter((g) => g.classroomMode === 'full');
    return TENEFFUS_GAMES.filter((g) => g.category === filter);
  }, [filter]);

  const liveStats = lobby?.stats ?? stats;
  const waitingFor = (g: TeneffusGameMeta) => liveStats?.byGame[g.id]?.waiting ?? 0;

  function join() {
    const code = normalizeTeneffusCode(joinCode);
    if (code.length !== 6) {
      setError('6 haneli oda kodunu gir.');
      return;
    }
    setError(null);
    setJoinCode('');
    router.push({ pathname: '/teneffus/oda/[code]', params: { code } });
  }

  function quickMatch(g: TeneffusGameMeta) {
    setError(null);
    if (!lobbyRef.current) {
      const c = new TeneffusLobbyConnection();
      lobbyRef.current = c;
      c.subscribe(setLobby);
    }
    setElapsed(0);
    setMatching(g);
    lobbyRef.current.joinQueue(g.id, band);
  }

  function cancelMatch() {
    lobbyRef.current?.leaveQueue();
    setMatching(null);
  }

  async function create(g: TeneffusGameMeta, opts: { classroomMode?: boolean; hostPlays?: boolean; vsBot?: boolean }) {
    if (matching) cancelMatch();
    setBusy(true);
    setError(null);
    try {
      const code = await createTeneffusRoom({
        gameId: g.id,
        gradeBand: band,
        classroomMode: opts.classroomMode ?? false,
        hostPlays: opts.hostPlays ?? true,
        vsBot: opts.vsBot ?? false,
      });
      router.push({ pathname: '/teneffus/oda/[code]', params: { code } });
    } catch (e) {
      setError((e as Error).message || 'Oda kurulamadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Appear>
        <LinearGradient
          colors={['#6366f1', '#a855f7', '#ec4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.hero}>
          <Floaters count={12} opacity={0.45} />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Bob size={30} delay={0}>
              ❌
            </Bob>
            <Bob size={52} delay={300} amp={9}>
              🎈
            </Bob>
            <Bob size={30} delay={600}>
              🎨
            </Bob>
          </View>
          <Text style={s.heroTitle}>Teneffüs Oyunları</Text>
          <Text style={s.heroSub}>
            Arkadaşlarınla canlı oyna: XOX, SOS, Amiral Battı, Tabu, İsim-Şehir ve daha fazlası. Web'deki arkadaşlarınla
            aynı odada buluşursun.
          </Text>
          {liveStats && liveStats.totalOnline > 0 ? (
            <View style={s.online}>
              <View style={s.onlineDot} />
              <Text style={s.onlineText}>{liveStats.totalOnline} kişi şu an çevrim içi</Text>
            </View>
          ) : null}
        </LinearGradient>
      </Appear>

      <Appear index={1} style={s.card}>
        <Text style={s.kicker}>ODA KODUYLA KATIL</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={joinCode}
            onChangeText={(x) => setJoinCode(normalizeTeneffusCode(x))}
            placeholder="Örn. K7M4PX"
            placeholderTextColor={t.c.textFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            returnKeyType="go"
            onSubmitEditing={join}
            style={s.codeInput}
            accessibilityLabel="Oda kodu"
          />
          <PressableScale accessibilityRole="button" accessibilityLabel="Katıl" onPress={join} style={s.joinBtn}>
            <Text style={s.joinText}>Katıl</Text>
          </PressableScale>
        </View>
        <Text style={s.kicker}>EŞLEŞME KADEMESİ</Text>
        <View style={s.chips}>
          {BANDS.map((b) => (
            <ChipBtn key={b.id} label={b.label} on={band === b.id} onPress={() => setBand(b.id)} />
          ))}
        </View>
      </Appear>

      {error ? (
        <Animated.View entering={FadeIn} style={s.errorBox}>
          <Ionicons name="alert-circle" size={18} color="#fff" />
          <Text style={s.errorText}>{error}</Text>
          <PressableScale accessibilityRole="button" accessibilityLabel="Kapat" onPress={() => setError(null)}>
            <Ionicons name="close" size={18} color="#fff" />
          </PressableScale>
        </Animated.View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => (
          <ChipBtn key={f.id} label={f.label} on={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </ScrollView>

      <View style={s.grid}>
        {games.map((g, i) => (
          <Appear key={g.id} index={i + 2} style={{ width: cellWidth(cols >= 3 ? 2 : 1), padding: 5 }}>
            <LinearGradient
              colors={t.mode === 'dark' ? [shade(g.accent, -0.7), t.c.surface] : [g.bgTint, '#ffffff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.game, { borderColor: g.accent, shadowColor: g.accent }]}>
              <View style={[s.gameStripe, { backgroundColor: g.accent }]} />
              <View style={s.gameTop}>
                <View style={[s.emojiBubble, { backgroundColor: `${g.accent}22` }]}>
                  <Bob size={30} delay={(i % 4) * 250} amp={4}>
                    {g.emoji}
                  </Bob>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.gameTitle}>{g.title}</Text>
                  <Text style={s.gameMeta}>
                    {g.minPlayers === g.maxPlayers ? `${g.maxPlayers} kişi` : `${g.minPlayers}-${g.maxPlayers} kişi`} ·
                    ~{g.avgDurationMin} dk
                  </Text>
                </View>
                {waitingFor(g) > 0 ? (
                  <View style={[s.waitBadge, { backgroundColor: g.accent }]}>
                    <Text style={s.waitText}>{waitingFor(g)} bekliyor</Text>
                  </View>
                ) : null}
              </View>
              <Text style={s.gameSub}>{g.subtitle}</Text>
              <View style={s.actions}>
                {g.supportsQuickMatch ? (
                  <ActionBtn
                    label="⚡ Hızlı eşleş"
                    color={g.accent}
                    solid
                    disabled={busy}
                    onPress={() => quickMatch(g)}
                  />
                ) : null}
                {g.supportsBot ? (
                  <ActionBtn
                    label="🤖 Bota karşı"
                    color={g.accent}
                    disabled={busy}
                    onPress={() => create(g, { vsBot: true })}
                  />
                ) : null}
                <ActionBtn label="👥 Arkadaşlarla" color={g.accent} disabled={busy} onPress={() => create(g, {})} />
                {teacher ? (
                  <ActionBtn
                    label="🏫 Sınıf modu (hakem)"
                    color={g.accent}
                    disabled={busy}
                    onPress={() => create(g, { classroomMode: true, hostPlays: false })}
                  />
                ) : null}
              </View>
            </LinearGradient>
          </Appear>
        ))}
      </View>
      {busy ? <ActivityIndicator color={t.c.primary} /> : null}

      <Modal visible={!!matching} transparent animationType="fade" onRequestClose={cancelMatch}>
        <View style={s.modalBack}>
          {matching ? (
            <Animated.View entering={ZoomIn.springify()} style={s.modal}>
              <RadarRings color={matching.accent}>
                <Bob size={50} amp={5}>
                  {matching.emoji}
                </Bob>
              </RadarRings>
              <Text style={s.modalTitle}>{matching.title}</Text>
              <Text style={s.modalSub}>
                Rakip aranıyor… {elapsed} sn
                {lobby && lobby.waiting > 1 ? ` · kuyrukta ${lobby.waiting} kişi` : ''}
              </Text>
              {matching.supportsBot ? (
                <GameButton
                  color={matching.accent}
                  label="🤖 Bekleme, bot ile oyna"
                  onPress={() => {
                    const g = matching;
                    cancelMatch();
                    void create(g, { vsBot: true });
                  }}
                />
              ) : null}
              <GameButton color={matching.accent} label="İptal et" tone="soft" onPress={cancelMatch} />
            </Animated.View>
          ) : null}
        </View>
      </Modal>
    </ScrollView>
  );
}

function ChipBtn({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </PressableScale>
  );
}

function ActionBtn({
  label,
  color,
  solid,
  disabled,
  onPress,
}: {
  label: string;
  color: string;
  solid?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const s = useStyles();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[s.action, { borderColor: color }, solid && { backgroundColor: color }, disabled && { opacity: 0.5 }]}>
      <Text style={[s.actionText, { color: solid ? '#fff' : color }]}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  hero: {
    borderRadius: radius.xl,
    padding: space.xl,
    gap: 6,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroTitle: { color: '#fff', fontSize: font.title, fontWeight: '900' },
  heroSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: font.small,
    fontWeight: '600',
    textAlign: 'center',
  },
  online: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginTop: 4,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ade80',
  },
  onlineText: { color: '#fff', fontWeight: '800', fontSize: font.small },
  card: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.lg,
    gap: space.sm,
  },
  kicker: {
    color: t.c.textMuted,
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  codeInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.background,
    color: t.c.text,
    paddingHorizontal: 14,
    fontSize: font.h2,
    fontWeight: '900',
    letterSpacing: 4,
  },
  joinBtn: {
    minHeight: 48,
    alignItems: 'center',
    backgroundColor: t.c.primary,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  joinText: { color: '#fff', fontWeight: '900', fontSize: font.body },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { color: t.c.text, fontWeight: '800', fontSize: font.small },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.danger,
  },
  errorText: { flex: 1, color: '#fff', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  game: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: space.md,
    paddingTop: space.md + 4,
    gap: 8,
    overflow: 'hidden',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  gameStripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 5 },
  emojiBubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gameTitle: { color: t.c.text, fontWeight: '900', fontSize: font.h3 },
  gameMeta: { color: t.c.textMuted, fontWeight: '700', fontSize: font.tiny },
  gameSub: { color: t.c.textMuted, fontWeight: '600', fontSize: font.small },
  waitBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  waitText: { color: '#fff', fontWeight: '900', fontSize: font.tiny },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  action: {
    borderWidth: 2,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  actionText: { fontWeight: '900', fontSize: font.small },
  modalBack: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  modal: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: t.c.surface,
    borderRadius: radius.xl,
    padding: space.xl,
    gap: space.md,
    alignItems: 'center',
  },
  modalTitle: { color: t.c.text, fontWeight: '900', fontSize: font.h2 },
  modalSub: { color: t.c.textMuted, fontWeight: '700', textAlign: 'center' },
}));
