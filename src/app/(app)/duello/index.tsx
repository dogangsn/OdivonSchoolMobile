import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';

import { ArenaBackdrop } from '@/features/duel/arena';
import { useAuth } from '@/lib/auth';
import {
  createDuel,
  dismissInvite,
  duelErrorText,
  duelStats,
  rankLeague,
  watchFriends,
  watchHistory,
  watchIncoming,
  watchInvites,
  type LeagueRow,
} from '@/lib/duel';
import { categoriesByLevel } from '@/lib/study';
import { watchMyClasses } from '@/lib/teacher';
import { isUnlimited } from '@/shared/core/entitlements';
import { SPEED_PRESETS } from '@/shared/games/math-generator';
import type { Classroom } from '@/shared/models/classroom';
import {
  DUEL_COUNTS,
  DUEL_SECONDS,
  FREE_DAILY_DUELS,
  MAX_STUDENT_ROOM,
  MAX_TEACHER_ROOM,
  istanbulDay,
  normalizeRoomCode,
  type DuelHistoryEntry,
  type DuelInvite,
  type DuelMode,
  type DuelRoomConfig,
  type DuelStats,
  type FriendEntry,
  type FriendRequest,
} from '@/shared/models/duel-live';
import { levelForGrade, type EducationLevel, type TestCategory } from '@/shared/models/test-category';
import { isTeacher } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, ListRow, Muted, PressableScale, SectionTitle, Segmented } from '@/ui';

const MIX = '__mix__';

function Chips<T extends string | number>({
  items,
  value,
  onPick,
}: {
  items: { value: T; label: string }[];
  value: T | null;
  onPick: (v: T) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.chips}>
      {items.map((it) => {
        const on = it.value === value;
        return (
          <PressableScale
            key={String(it.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onPick(it.value)}
            style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
            <Text style={[s.chipText, on && { color: '#fff' }]}>{it.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

function ArenaStat({ value, label }: { value: number; label: string }) {
  const s = useStyles();
  return (
    <View style={s.arenaStat}>
      <Text style={s.arenaStatValue}>{value}</Text>
      <Text style={s.arenaStatLabel}>{label}</Text>
    </View>
  );
}

/** Düello merkezi (web /duello): kodla katıl, davetler, oda kur, geçmiş, arkadaş ligi. */
export default function DuelHub() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const params = useLocalSearchParams<{ kod?: string; sinif?: string; katil?: string }>();
  const teacher = isTeacher(user);
  const uid = user?.uid;

  const blocked =
    user?.role === 'parent'
      ? 'Düello öğrenciler içindir. Çocuğunun düellolarını veli panelinden takip edebilirsin.'
      : user?.gradeLevel === 'okuloncesi'
        ? 'Minik kademesinde düello yok; Minik etkinliklerine göz at.'
        : null;

  // ---- canlı listeler
  const [invites, setInvites] = useState<DuelInvite[]>([]);
  const [history, setHistory] = useState<DuelHistoryEntry[] | null>(null);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [league, setLeague] = useState<LeagueRow[]>([]);
  const [myStats, setMyStats] = useState<DuelStats | null>(null);

  useEffect(() => {
    if (!uid) return;
    const offs = [
      watchInvites(uid, setInvites),
      watchHistory(uid, 10, setHistory),
      watchFriends(uid, setFriends),
      watchIncoming(uid, setRequests),
    ];
    if (teacher) offs.push(watchMyClasses(uid, setClasses, () => setClasses([])));
    return () => offs.forEach((o) => o());
  }, [uid, teacher]);

  const friendKey = friends.map((f) => f.uid).join(',');
  useEffect(() => {
    if (!uid) return;
    duelStats([uid, ...friends.map((f) => f.uid)]).then((stats) => {
      setMyStats(stats.find((x) => x.uid === uid) ?? null);
      setLeague(rankLeague(stats, uid).slice(0, 10));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, friendKey]);

  const liveInvites = invites.filter((i) => i.expiresAt > Date.now());
  const dailyLeft =
    !user || isUnlimited(user) || teacher
      ? null
      : Math.max(0, FREE_DAILY_DUELS - (myStats && myStats.day === istanbulDay(Date.now()) ? myStats.dayPlayed : 0));

  // ---- kodla katıl
  const [joinCode, setJoinCode] = useState(normalizeRoomCode(params.kod) ?? '');
  const [joinError, setJoinError] = useState<string | null>(null);
  function join(raw = joinCode) {
    const code = normalizeRoomCode(raw);
    if (!code) {
      setJoinError('Kod 6 karakter olmalı (ör. K7M4PX).');
      return;
    }
    setJoinError(null);
    router.push({ pathname: '/duello/[code]', params: { code } });
  }

  // ---- oda kurma
  const [classId, setClassId] = useState<string | null>(params.sinif ?? null);
  const classroom = classes.find((c) => c.id === classId) ?? null;
  const [pickedGrade, setPickedGrade] = useState<number | null>(null);
  const grade = pickedGrade ?? classroom?.grade ?? user?.grade ?? null;
  const level: EducationLevel =
    pickedGrade == null && !classroom && user?.gradeLevel === 'kpss'
      ? 'kpss'
      : grade
        ? levelForGrade(grade)
        : user?.gradeLevel && user.gradeLevel !== 'okuloncesi'
          ? user.gradeLevel
          : 'ilkokul';
  const gradeChoices = teacher
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    : user?.grade
      ? user.grade > 1
        ? [user.grade, user.grade - 1]
        : [user.grade]
      : [];
  const levelLabel = level === 'kpss' ? 'KPSS' : grade ? `${grade}. Sınıf` : '';

  const [levelCats, setLevelCats] = useState<TestCategory[] | null>(null);
  useEffect(() => {
    let live = true;
    setLevelCats(null);
    categoriesByLevel(level)
      .then((l) => live && setLevelCats(l))
      .catch(() => live && setLevelCats([]));
    return () => {
      live = false;
    };
  }, [level]);
  const categories = useMemo(
    () => (levelCats ?? []).filter((c) => !grade || !c.grades?.length || c.grades.includes(grade)),
    [levelCats, grade]
  );
  const subjects = useMemo(() => {
    const m = new Map<string, TestCategory[]>();
    for (const c of categories) m.set(c.subject, [...(m.get(c.subject) ?? []), c]);
    return [...m.entries()].map(([subject, topics]) => ({ subject, topics }));
  }, [categories]);
  const speedPresets = grade && grade <= 4 ? SPEED_PRESETS.filter((p) => p.grade <= grade).reverse() : [];

  const [subject, setSubject] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [speed, setSpeed] = useState<string | null>(null);
  const [mode, setMode] = useState<DuelMode>('kapis');
  const [count, setCount] = useState(10);
  const [secPerQ, setSecPerQ] = useState(20);
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [hostPlays, setHostPlays] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Öğretmen sınıf için kuruyorsa: kalabalık oda, Herkes Cevaplar.
    if (teacher && classId) {
      setHostPlays(false);
      setMode('herkes');
      setMaxPlayers(40);
    }
  }, [teacher, classId]);

  const topicsOfSubject = subjects.find((x) => x.subject === subject)?.topics ?? [];
  const bigRoom = teacher && !hostPlays;
  const playerChoices = bigRoom
    ? [10, 20, 30, 40].filter((n) => n <= MAX_TEACHER_ROOM)
    : Array.from({ length: MAX_STUDENT_ROOM - 1 }, (_, i) => i + 2);

  const config: DuelRoomConfig | null = (() => {
    const base = {
      levelLabel,
      grade: level === 'kpss' ? null : grade,
      mode,
      count,
      secPerQ,
      maxPlayers,
      hostPlays: teacher ? hostPlays : true,
      classId: teacher ? classId : null,
    };
    if (speed) {
      const p = SPEED_PRESETS.find((x) => x.id === speed);
      return p
        ? {
            ...base,
            source: 'speed',
            refs: [p.id],
            title: `Hız Turu · ${p.title}`,
            subject: 'Matematik',
          }
        : null;
    }
    if (!subject) return null;
    if (subject === MIX)
      return categories.length
        ? {
            ...base,
            source: 'pool',
            refs: categories.map((c) => c.id),
            title: 'Karışık · tüm dersler',
            subject: 'Karışık',
          }
        : null;
    if (!topic) return null;
    if (topic === MIX)
      return topicsOfSubject.length
        ? {
            ...base,
            source: 'pool',
            refs: topicsOfSubject.map((c) => c.id),
            title: `${subject} · karışık`,
            subject,
          }
        : null;
    const cat = categories.find((c) => c.id === topic);
    return cat
      ? {
          ...base,
          source: 'pool',
          refs: [cat.id],
          title: `${cat.subject} · ${cat.topic}`,
          subject: cat.subject,
        }
      : null;
  })();

  async function create() {
    if (!config || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { code } = await createDuel(config);
      router.push({ pathname: '/duello/[code]', params: { code } });
    } catch (err) {
      setError(duelErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (blocked) {
    return (
      <View style={[s.content, { flex: 1, backgroundColor: t.c.background }]}>
        <Card>
          <Text style={s.cardTitle}>⚔️ Düello</Text>
          <Muted>{blocked}</Muted>
        </Card>
      </View>
    );
  }

  const rivals = (h: DuelHistoryEntry) =>
    h.players
      .filter((p) => p.uid !== uid)
      .map((p) => p.name)
      .join(', ') || '—';
  const outcome = (o: string) => (o === 'win' ? '🏆 Kazandın' : o === 'draw' ? '🤝 Berabere' : '💪 Kaybettin');

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      {/* Kodla katıl */}
      <View style={s.arenaWrap}>
        <ArenaBackdrop dark={t.mode === 'dark'} fill={false} style={s.arena}>
          <Text style={s.arenaKicker}>DÜELLO ARENASI</Text>
          <Text style={s.arenaTitle}>⚔️ Kodla arenaya gir</Text>
          <View style={s.joinRow}>
            <TextInput
              value={joinCode}
              onChangeText={(v) => setJoinCode(v.toUpperCase())}
              placeholder="K7M4PX"
              placeholderTextColor={t.c.textFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              onSubmitEditing={() => join()}
              autoFocus={params.katil === '1'}
              style={s.codeInput}
              accessibilityLabel="Oda kodu"
            />
            <View style={{ width: 110 }}>
              <Button label="Katıl" icon="enter-outline" onPress={() => join()} />
            </View>
          </View>
          {joinError ? <Text style={[s.error, { color: '#fff' }]}>⚠️ {joinError}</Text> : null}
          {myStats?.played ? (
            <View style={s.arenaStats}>
              <ArenaStat value={myStats.wins} label="galibiyet" />
              <ArenaStat value={myStats.played} label="düello" />
              <ArenaStat value={myStats.bestStreak} label="en iyi seri" />
            </View>
          ) : null}
          {dailyLeft != null ? (
            <Text style={s.arenaNote}>
              Bugün {dailyLeft}/{FREE_DAILY_DUELS} ücretsiz düello hakkın kaldı.
            </Text>
          ) : null}
        </ArenaBackdrop>
      </View>

      {liveInvites.length ? (
        <>
          <SectionTitle>Gelen davetler</SectionTitle>
          {liveInvites.map((inv, i) => (
            <ListRow
              key={inv.id}
              index={i}
              title={`${inv.fromName} seni çağırıyor`}
              subtitle={`${inv.title} · Kod ${inv.code}`}
              leading={<Text style={{ fontSize: 26 }}>⚔️</Text>}
              trailing={
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Daveti kapat"
                  onPress={() => uid && dismissInvite(uid, inv.id)}
                  style={{ padding: 6 }}>
                  <Text style={{ color: t.c.textFaint, fontWeight: '800' }}>✕</Text>
                </PressableScale>
              }
              onPress={() => {
                if (uid) void dismissInvite(uid, inv.id);
                join(inv.code);
              }}
            />
          ))}
        </>
      ) : null}

      {/* Oda kur */}
      <SectionTitle>Oda kur</SectionTitle>
      <Card>
        {teacher && classes.length ? (
          <>
            <Text style={s.label}>Sınıf için mi?</Text>
            <Chips
              items={[{ value: '', label: 'Hayır' }, ...classes.map((c) => ({ value: c.id, label: c.name }))]}
              value={classId ?? ''}
              onPick={(v) => {
                setClassId(v || null);
                setPickedGrade(null);
                setSubject(null);
                setTopic(null);
                setSpeed(null);
              }}
            />
          </>
        ) : null}
        {teacher ? (
          <>
            <Text style={s.label}>Sen de oynayacak mısın?</Text>
            <Segmented
              value={hostPlays ? 'evet' : 'hayir'}
              options={[
                { value: 'evet', label: 'Ben de oynarım' },
                { value: 'hayir', label: 'Yönetirim' },
              ]}
              onChange={(v) => {
                const on = v === 'evet';
                setHostPlays(on);
                setMaxPlayers(on ? 2 : 30);
                setMode(on ? 'kapis' : 'herkes');
              }}
            />
          </>
        ) : null}

        {gradeChoices.length > 1 ? (
          <>
            <Text style={s.label}>Sınıf</Text>
            <Chips
              items={gradeChoices.map((g) => ({
                value: g,
                label: `${g}. sınıf`,
              }))}
              value={grade}
              onPick={(g) => {
                setPickedGrade(g);
                setSubject(null);
                setTopic(null);
                setSpeed(null);
              }}
            />
          </>
        ) : null}

        <Text style={s.label}>Ders</Text>
        {levelCats === null ? (
          <ActivityIndicator color={t.c.primary} />
        ) : (
          <Chips
            items={[
              { value: MIX, label: '🎲 Karışık' },
              ...subjects.map((x) => ({ value: x.subject, label: x.subject })),
            ]}
            value={speed ? null : subject}
            onPick={(v) => {
              setSubject(v);
              setTopic(null);
              setSpeed(null);
            }}
          />
        )}
        {speedPresets.length ? (
          <>
            <Text style={s.label}>Hız Turu (işlem)</Text>
            <Chips
              items={speedPresets.map((p) => ({
                value: p.id,
                label: `${p.emoji} ${p.title}`,
              }))}
              value={speed}
              onPick={(v) => {
                setSpeed(v);
                setSubject(null);
                setTopic(null);
              }}
            />
          </>
        ) : null}
        {subject && subject !== MIX ? (
          <>
            <Text style={s.label}>Ünite / konu</Text>
            <Chips
              items={[
                { value: MIX, label: `Karışık ${subject}` },
                ...topicsOfSubject.map((c) => ({
                  value: c.id,
                  label: c.topic,
                })),
              ]}
              value={topic}
              onPick={setTopic}
            />
          </>
        ) : null}

        <Text style={s.label}>Oyun</Text>
        <Segmented
          value={mode}
          options={[
            { value: 'kapis', label: 'Kapış' },
            { value: 'herkes', label: 'Herkes cevaplar' },
          ]}
          onChange={setMode}
        />
        <Muted>
          {mode === 'kapis'
            ? 'Soruyu ilk doğru bilen alır; yanlış yapan o soruda kilitlenir.'
            : 'Doğru bilen herkes puan alır, hızlı olan daha çok.'}
        </Muted>

        <Text style={s.label}>Soru sayısı</Text>
        <Chips
          items={DUEL_COUNTS.map((n) => ({
            value: n as number,
            label: `${n} soru`,
          }))}
          value={count}
          onPick={setCount}
        />
        <Text style={s.label}>Soru başına süre</Text>
        <Chips
          items={DUEL_SECONDS.map((n) => ({
            value: n as number,
            label: `${n} sn`,
          }))}
          value={secPerQ}
          onPick={setSecPerQ}
        />
        <Text style={s.label}>Oyuncu sayısı</Text>
        <Chips
          items={playerChoices.map((n) => ({
            value: n,
            label: bigRoom ? `en çok ${n}` : `${n} kişi`,
          }))}
          value={maxPlayers}
          onPick={setMaxPlayers}
        />

        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button
          label={config ? 'Odayı kur' : 'Önce ders ve konu seç'}
          icon="flash"
          onPress={create}
          busy={busy}
          disabled={!config}
        />
      </Card>

      <ListRow
        title="Arkadaşlar"
        subtitle={`${friends.length} arkadaş${requests.length ? ` · ${requests.length} yeni istek` : ''}`}
        leading={<Text style={{ fontSize: 26 }}>🤝</Text>}
        onPress={() => router.push('/arkadaslar')}
      />

      {league.length > 1 ? (
        <Card>
          <Text style={s.cardTitle}>Bu hafta arkadaş ligi</Text>
          {league.map((r) => (
            <View key={r.uid} style={[s.leagueRow, r.me && { backgroundColor: t.c.primarySoft }]}>
              <Text style={s.place}>{['🥇', '🥈', '🥉'][r.place - 1] ?? `${r.place}.`}</Text>
              <Text style={[s.leagueName, r.me && { color: t.c.primary }]} numberOfLines={1}>
                {r.name}
                {r.me ? ' (sen)' : ''}
              </Text>
              <Text style={s.leagueVal}>
                {r.weekWins} G · {r.weekPoints} p
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <SectionTitle>Son düellolar</SectionTitle>
      {history === null ? (
        <ActivityIndicator color={t.c.primary} />
      ) : history.length === 0 ? (
        <Muted>Henüz düello yok. Bir oda kur ya da arkadaşını davet et.</Muted>
      ) : (
        history.map((h, i) => (
          <ListRow
            key={h.matchId}
            index={i}
            title={`${outcome(h.outcome)} · ${h.title}`}
            subtitle={`${rivals(h)} · ${h.myCorrect}/${h.total} doğru · ${h.myScore} puan${h.forfeit ? ' · hükmen' : ''}`}
            trailing={<View />}
          />
        ))
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  arenaWrap: { borderRadius: 24, overflow: 'hidden' },
  arena: { padding: space.lg, gap: space.md },
  arenaKicker: { color: '#fde047', fontWeight: '900', fontSize: 12, letterSpacing: 1.5 },
  arenaTitle: { color: '#fff', fontWeight: '900', fontSize: font.h2 },
  arenaNote: { color: 'rgba(255,255,255,0.88)', fontWeight: '700', fontSize: font.small },
  arenaStats: { flexDirection: 'row', gap: space.sm },
  arenaStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  arenaStatValue: { color: '#fff', fontWeight: '900', fontSize: font.h2 },
  arenaStatLabel: { color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 11 },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  label: {
    fontSize: font.small,
    fontWeight: '800',
    color: t.c.textMuted,
    marginTop: space.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  joinRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  codeInput: {
    flex: 1,
    minWidth: 0,
    width: 0,
    borderWidth: 0,
    borderBottomWidth: 4,
    borderBottomColor: '#c7d2fe',
    backgroundColor: '#fff',
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 4,
    color: '#312e81',
  },
  error: { color: t.c.danger, fontWeight: '700' },
  leagueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 8,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
  },
  place: { width: 32, fontSize: 18, fontWeight: '900', color: t.c.text },
  leagueName: {
    flex: 1,
    fontSize: font.body,
    fontWeight: '700',
    color: t.c.text,
  },
  leagueVal: { fontSize: font.small, fontWeight: '800', color: t.c.textMuted },
}));
