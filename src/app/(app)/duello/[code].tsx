import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Share, Text, View } from "react-native";

import { useAuth } from "@/lib/auth";
import {
  classmates as loadClassmates,
  duelErrorText,
  duelShareUrl,
  inviteToDuel,
  useDuelRoom,
  watchFriends,
  type Classmate,
} from "@/lib/duel";
import { completeGame, recordLearning } from "@/lib/study";
import { badgeById, quizStars } from "@/shared/games/scoring";
import type { GameMistake, GameReward } from "@/shared/games/game-models";
import type { AnsweredPoolQuestion } from "@/shared/models/learning";
import {
  DUEL_REACTIONS,
  normalizeRoomCode,
  type RevealView,
  type RoomPlayerView,
  type FriendEntry,
} from "@/shared/models/duel-live";
import { font, radius, space } from "@/theme";
import { makeStyles, useTheme } from "@/theme/provider";
import {
  Appear,
  Avatar,
  Button,
  Card,
  Muted,
  PressableScale,
  ProgressBar,
  SectionTitle,
} from "@/ui";

const LETTERS = ["A", "B", "C", "D", "E"];
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toLocaleUpperCase("tr-TR"))
    .join("") || "?";

/** Canlı düello odası (web /duello/:code): lobi, soru, açıklama, sonuç. Hakem sunucudur. */
export default function DuelRoomScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = normalizeRoomCode(params.code) ?? "";
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const { conn, state } = useDuelRoom(code);
  const { room, mine, uid: myUid, status, error } = state;

  // Sunucu saatiyle geri sayım için 10 Hz yenileme.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(id);
  }, []);
  const serverNow = conn?.serverNow() ?? Date.now();

  const isHost = !!room && room.hostUid === myUid;
  const me = room?.players.find((p) => p.uid === myUid) ?? null;
  const amPlayer = !!me;
  const players = useMemo(
    () => [...(room?.players ?? [])].sort((a, b) => b.score - a.score),
    [room],
  );

  const phase = room?.phase;
  const countdown =
    room && phase === "question"
      ? Math.max(0, Math.ceil((room.showAt - serverNow) / 1000))
      : 0;
  const showing = !!room && phase === "question" && serverNow >= room.showAt;
  const timeLeft =
    room && phase === "question"
      ? Math.max(
          0,
          Math.ceil((room.endsAt - Math.max(serverNow, room.showAt)) / 1000),
        )
      : 0;
  const canAnswer = showing && amPlayer && !mine && !me?.left && timeLeft > 0;
  const reveal: RevealView | null = room?.reveal ?? null;
  const myReveal = reveal?.answers.find((a) => a.uid === myUid) ?? null;
  const winner = reveal?.winnerUid
    ? (room?.players.find((p) => p.uid === reveal.winnerUid) ?? null)
    : null;

  // ---- davet hedefleri
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [mates, setMates] = useState<Classmate[]>([]);
  const [invited, setInvited] = useState<
    Record<string, "sending" | "sent" | "error">
  >({});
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
        seen.add(f.uid) &&
          out.push({ uid: f.uid, name: f.name, note: "Arkadaş" });
    for (const c of mates)
      if (!inRoom.has(c.uid) && !seen.has(c.uid))
        seen.add(c.uid) &&
          out.push({ uid: c.uid, name: c.name, note: c.className });
    return out;
  }, [friends, mates, room?.players]);

  async function invite(to: string) {
    setInvited((m) => ({ ...m, [to]: "sending" }));
    try {
      await inviteToDuel(code, to);
      setInvited((m) => ({ ...m, [to]: "sent" }));
    } catch (err) {
      setInvited((m) => ({ ...m, [to]: "error" }));
      setLocalError(duelErrorText(err));
    }
  }

  function share() {
    const url = duelShareUrl(code);
    void Share.share({
      message: `⚔️ Seni düelloya çağırıyorum: "${room?.config.title ?? ""}". Odivon uygulamasında Düello > Kodla katıl: ${code}\n${url}`,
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
    if (room.phase === "reveal" && reveal) {
      const key = `${room.matchId}:${reveal.index}`;
      if (recorded.current.has(key)) return;
      recorded.current.add(key);
      const mineAns = reveal.answers.find((a) => a.uid === myUid);
      const right = !!mineAns?.correct;
      if (reveal.winnerUid === myUid || right)
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      else if (mineAns)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => {},
        );
      const opts = room.question?.options ?? [];
      if (!right)
        mistakes.current.push({
          prompt: room.question?.prompt ?? "",
          correctAnswer: opts[reveal.correctIndex] ?? "",
          given: mineAns ? (opts[mineAns.choice] ?? null) : null,
        });
      if (reveal.questionId && reveal.categoryId) {
        learned.current.push({
          questionId: reveal.questionId,
          categoryId: reveal.categoryId,
          subject: room.config.subject,
          outcomeCode: reveal.outcomeCode,
          correct: right,
          chosen:
            mineAns && reveal.optionIds
              ? (reveal.optionIds[mineAns.choice] ?? null)
              : null,
        });
      }
    }
    if (
      room.phase === "finished" &&
      user &&
      savedMatch.current !== room.matchId
    ) {
      const rank = room.ranking?.find((r) => r.uid === myUid);
      if (!rank) return;
      savedMatch.current = room.matchId;
      if (learned.current.length)
        void recordLearning(user, learned.current, "duello").catch(
          () => undefined,
        );
      // Sunucunun verdiği rozetler profile yazılsın diye kısa bekleme (web de bekler).
      const wait = room.badges?.[user.uid]?.length ? 2500 : 0;
      const total = room.total + (room.qIndex >= room.total ? 1 : 0);
      setTimeout(() => {
        completeGame(
          {
            ...user,
            badges: [
              ...new Set([
                ...(user.badges ?? []),
                ...(room.badges?.[user.uid] ?? []),
              ]),
            ],
          },
          {
            gameType: "quiz",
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
          },
        )
          .then(setReward)
          .catch(() => undefined);
      }, wait);
    }
    if (
      room.phase === "lobby" &&
      savedMatch.current &&
      savedMatch.current !== room.matchId
    ) {
      learned.current = [];
      mistakes.current = [];
      setReward(null);
    }
  }, [room, reveal, myUid, amPlayer, user]);

  function choose(i: number) {
    if (!room || !canAnswer) return;
    Haptics.selectionAsync().catch(() => {});
    conn?.send({ t: "answer", q: room.qIndex, choice: i });
  }

  function leave() {
    conn?.send({ t: "leave" });
    router.back();
  }

  const playerState = (p: RoomPlayerView) => {
    if (p.left) return "ayrıldı";
    if (!p.connected) return "bağlantı koptu…";
    if (phase === "question" && showing)
      return p.locked
        ? "🔒 kilitlendi"
        : p.answered
          ? "✓ cevapladı"
          : "düşünüyor…";
    if (phase === "reveal") {
      const pts = reveal?.answers.find((a) => a.uid === p.uid)?.points ?? 0;
      return pts ? `+${pts}` : "";
    }
    return "";
  };

  // ---------------------------------------------------------------- görünüm
  const header = (
    <Stack.Screen
      options={{ title: room ? room.config.title : `Düello ${code}` }}
    />
  );

  if (!code) {
    return (
      <View style={s.center}>
        {header}
        <Text style={s.msg}>Oda kodu geçersiz.</Text>
        <Button label="Düello merkezine dön" onPress={() => router.back()} />
      </View>
    );
  }

  if (!room) {
    return (
      <View style={s.center}>
        {header}
        {error || status === "closed" ? (
          <>
            <Text style={{ fontSize: 44 }}>😕</Text>
            <Text style={s.msg}>
              {error?.message ?? "Odaya bağlanılamadı. Oda kapanmış olabilir."}
            </Text>
            <Button
              label="Düello merkezine dön"
              icon="arrow-back"
              onPress={() => router.back()}
            />
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={t.c.primary} />
            <Text style={s.msg}>
              {status === "reconnecting"
                ? "Yeniden bağlanıyor…"
                : `${code} odasına bağlanıyor…`}
            </Text>
          </>
        )}
      </View>
    );
  }

  const linkBanner =
    status !== "open" ? (
      <View style={[s.banner, { backgroundColor: t.c.warningSoft }]}>
        <ActivityIndicator size="small" color={t.c.warning} />
        <Text style={[s.bannerText, { color: t.c.warning }]}>
          Bağlantı koptu, yeniden bağlanıyor…
        </Text>
      </View>
    ) : null;
  const errorText = error?.message ?? localError;

  const scoreStrip = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: space.sm }}
    >
      {players.map((p) => (
        <View
          key={p.uid}
          style={[
            s.pChip,
            p.uid === myUid && { borderColor: t.c.primary },
            (p.left || !p.connected) && { opacity: 0.5 },
          ]}
        >
          <Avatar
            text={initials(p.name)}
            fg={t.c.primary}
            bg={t.c.primarySoft}
            size={30}
            round
          />
          <View>
            <Text style={s.pName} numberOfLines={1}>
              {p.uid === myUid ? "Sen" : p.name}
            </Text>
            <Text style={s.pScore}>
              {p.score} p {playerState(p) ? `· ${playerState(p)}` : ""}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  // ---- lobi
  if (phase === "lobby") {
    const connected = room.players.filter((p) => p.connected).length;
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={s.content}
      >
        {header}
        {linkBanner}
        <Card>
          <Text style={s.small}>Oda kodu</Text>
          <Text style={s.code} selectable>
            {code}
          </Text>
          <Muted>
            {room.config.levelLabel ? `${room.config.levelLabel} · ` : ""}
            {room.config.mode === "kapis" ? "Kapış" : "Herkes cevaplar"} ·{" "}
            {room.total} soru · {room.config.secPerQ} sn
          </Muted>
          <Button
            variant="ghost"
            icon="share-social-outline"
            label="Kodu paylaş"
            onPress={share}
          />
        </Card>

        <SectionTitle>
          Oyuncular ({connected}/{room.config.maxPlayers})
        </SectionTitle>
        {room.players.map((p, i) => (
          <Appear key={p.uid} index={i}>
            <View style={s.playerRow}>
              <Avatar
                text={initials(p.name)}
                fg={t.c.primary}
                bg={t.c.primarySoft}
                size={40}
                round
              />
              <View style={{ flex: 1 }}>
                <Text style={s.pNameBig}>
                  {p.name}
                  {p.uid === room.hostUid ? " 👑" : ""}
                  {p.uid === myUid ? " (sen)" : ""}
                </Text>
                <Text style={s.small}>
                  {p.left
                    ? "ayrıldı"
                    : p.connected
                      ? p.limitReached
                        ? "günlük hakkı bitti"
                        : "hazır"
                      : "bağlanıyor…"}
                </Text>
              </View>
              {isHost && p.uid !== myUid ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={`${p.name} odadan çıkar`}
                  onPress={() => conn?.send({ t: "kick", uid: p.uid })}
                  style={{ padding: 6 }}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={22}
                    color={t.c.textFaint}
                  />
                </PressableScale>
              ) : null}
            </View>
          </Appear>
        ))}
        {room.players.length < 2 ? (
          <Muted>
            Rakibini bekliyoruz. Kodu paylaş ya da aşağıdan davet et.
          </Muted>
        ) : null}

        {errorText ? <Text style={s.error}>{errorText}</Text> : null}
        {isHost ? (
          <Button
            label="Düelloyu başlat"
            icon="play"
            onPress={() => conn?.send({ t: "start" })}
            disabled={room.players.length < (room.config.hostPlays ? 2 : 1)}
          />
        ) : (
          <Muted>Oda sahibi başlatınca ilk soru gelecek.</Muted>
        )}

        {targets.length ? (
          <>
            <SectionTitle>Davet et</SectionTitle>
            {targets.slice(0, 30).map((x) => {
              const st = invited[x.uid];
              return (
                <View key={x.uid} style={s.playerRow}>
                  <Avatar
                    text={initials(x.name)}
                    fg={t.c.accent}
                    bg={t.c.accentSoft}
                    size={36}
                    round
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={s.pNameBig} numberOfLines={1}>
                      {x.name}
                    </Text>
                    <Text style={s.small}>{x.note}</Text>
                  </View>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`${x.name} davet et`}
                    disabled={st === "sending" || st === "sent"}
                    onPress={() => invite(x.uid)}
                    style={[
                      s.inviteBtn,
                      st === "sent" && { backgroundColor: t.c.successSoft },
                    ]}
                  >
                    <Text
                      style={[
                        s.inviteText,
                        st === "sent" && { color: t.c.success },
                      ]}
                    >
                      {st === "sending"
                        ? "…"
                        : st === "sent"
                          ? "Gönderildi"
                          : st === "error"
                            ? "Tekrar"
                            : "Davet et"}
                    </Text>
                  </PressableScale>
                </View>
              );
            })}
          </>
        ) : null}
        <Button
          variant="danger"
          icon="exit-outline"
          label="Odadan çık"
          onPress={leave}
        />
      </ScrollView>
    );
  }

  // ---- sonuç
  if (phase === "finished" || phase === "closed") {
    const ranking = room.ranking ?? [];
    const myRank = ranking.find((r) => r.uid === myUid) ?? null;
    const badges = (room.badges?.[myUid ?? ""] ?? [])
      .map((id) => badgeById(id))
      .filter((b) => !!b);
    const headline = !myRank
      ? "Düello bitti"
      : myRank.place === 1
        ? ranking.filter((r) => r.place === 1).length > 1
          ? "🤝 Berabere!"
          : "🏆 Kazandın!"
        : `${myRank.place}. oldun`;
    return (
      <ScrollView
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={s.content}
      >
        {header}
        <Card>
          <Text style={s.headline}>{headline}</Text>
          {room.forfeit ? (
            <Muted>Rakip ayrıldığı için düello hükmen bitti.</Muted>
          ) : null}
          {room.message ? <Muted>{room.message}</Muted> : null}
          {myRank ? (
            <Muted>
              {myRank.correct} doğru · {myRank.score} puan
            </Muted>
          ) : null}
          {reward ? (
            <Text style={[s.pNameBig, { color: t.c.success }]}>
              +{reward.xpGained} XP kazandın
            </Text>
          ) : null}
        </Card>
        {ranking.map((r, i) => (
          <Appear key={r.uid} index={i}>
            <View
              style={[
                s.playerRow,
                r.uid === myUid && {
                  borderColor: t.c.primary,
                  borderWidth: 1.5,
                },
              ]}
            >
              <Text style={s.medal}>
                {["🥇", "🥈", "🥉"][r.place - 1] ?? `${r.place}.`}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={s.pNameBig}>
                  {r.name}
                  {r.uid === myUid ? " (sen)" : ""}
                </Text>
                <Text style={s.small}>
                  {r.correct} doğru{r.left ? " · ayrıldı" : ""}
                </Text>
              </View>
              <Text style={s.points}>{r.score}</Text>
            </View>
          </Appear>
        ))}
        {badges.length ? (
          <Card>
            <Text style={s.pNameBig}>Yeni rozet</Text>
            {badges.map((b) => (
              <Text key={b!.id} style={s.msg}>
                {b!.emoji} {b!.title}
              </Text>
            ))}
          </Card>
        ) : null}
        {phase === "finished" ? (
          <Button
            label="Rövanş"
            icon="refresh"
            onPress={() => conn?.send({ t: "rematch" })}
          />
        ) : null}
        <Button
          variant="ghost"
          icon="arrow-back"
          label="Düello merkezine dön"
          onPress={leave}
        />
      </ScrollView>
    );
  }

  // ---- soru ve açıklama
  const q = room.question;
  const optStyle = (i: number) => {
    const right = !!reveal && i === reveal.correctIndex;
    const picked = (mine?.choice ?? myReveal?.choice) === i;
    const wrong = !!reveal && picked && !right;
    if (right)
      return { backgroundColor: t.c.successSoft, borderColor: t.c.success };
    if (wrong)
      return { backgroundColor: t.c.dangerSoft, borderColor: t.c.danger };
    if (picked)
      return { backgroundColor: t.c.primarySoft, borderColor: t.c.primary };
    if (reveal || mine) return { opacity: 0.55 };
    return null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      {header}
      <ScrollView contentContainerStyle={s.content}>
        {linkBanner}
        {scoreStrip}
        <View style={s.qHead}>
          <Text style={s.qIndex}>
            {q?.golden
              ? "⭐ Altın soru"
              : `Soru ${room.qIndex + 1}/${room.total}`}
          </Text>
          {phase === "question" && showing ? (
            <Text style={[s.timer, timeLeft <= 5 && { color: t.c.danger }]}>
              {timeLeft} sn
            </Text>
          ) : null}
        </View>
        {phase === "question" && showing ? (
          <ProgressBar
            pct={Math.round((timeLeft / room.config.secPerQ) * 100)}
            color={timeLeft <= 5 ? t.c.danger : t.c.primary}
            height={8}
          />
        ) : null}

        {phase === "question" && !showing ? (
          <View style={s.countBox}>
            <Text style={s.countNum}>{countdown || "…"}</Text>
            <Muted>Hazır ol!</Muted>
          </View>
        ) : q ? (
          <>
            <Card>
              <Text style={s.prompt}>{q.prompt}</Text>
            </Card>
            {q.options.map((o, i) => (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`${LETTERS[i]} şıkkı: ${o}`}
                disabled={!canAnswer}
                onPress={() => choose(i)}
                style={[s.option, optStyle(i)]}
              >
                <View style={s.letter}>
                  <Text style={s.letterText}>{LETTERS[i]}</Text>
                </View>
                <Text style={s.optionText}>{o}</Text>
              </PressableScale>
            ))}
          </>
        ) : null}

        {phase === "question" && mine ? (
          <Muted>
            {room.config.mode === "kapis" && !mine.correct
              ? "🔒 Yanlış, bu soruda kilitlendin."
              : "Cevabın alındı, diğerleri bekleniyor…"}
          </Muted>
        ) : null}
        {phase === "question" && showing && !amPlayer ? (
          <Muted>Oyuncular cevaplıyor…</Muted>
        ) : null}

        {phase === "reveal" && reveal ? (
          <Card>
            <Text style={s.pNameBig}>
              {room.config.mode === "kapis"
                ? winner
                  ? winner.uid === myUid
                    ? `⚡ Soruyu sen aldın! (${((reveal.winnerMs ?? 0) / 1000).toFixed(1)} sn)`
                    : `${winner.name} aldı (${((reveal.winnerMs ?? 0) / 1000).toFixed(1)} sn)`
                  : "Kimse alamadı"
                : myReveal?.correct
                  ? `✓ Doğru! +${myReveal.points}`
                  : myReveal
                    ? "✗ Yanlış"
                    : "Süre doldu"}
            </Text>
            {reveal.explanation ? <Muted>{reveal.explanation}</Muted> : null}
          </Card>
        ) : null}
        {errorText ? <Text style={s.error}>{errorText}</Text> : null}
      </ScrollView>

      <View style={s.reactBar}>
        {DUEL_REACTIONS.map((e, i) => (
          <PressableScale
            key={e}
            accessibilityRole="button"
            accessibilityLabel={`Tepki ${e}`}
            onPress={() => conn?.send({ t: "react", e: i })}
            style={s.reactBtn}
          >
            <Text style={{ fontSize: 22 }}>{e}</Text>
          </PressableScale>
        ))}
        {isHost ? null : (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Odadan çık"
            onPress={leave}
            style={s.reactBtn}
          >
            <Ionicons name="exit-outline" size={22} color={t.c.textMuted} />
          </PressableScale>
        )}
      </View>
      {state.reactions.length ? (
        <View pointerEvents="none" style={s.floating}>
          {state.reactions.map((r) => (
            <Appear key={r.id}>
              <Text style={s.floatText}>
                {DUEL_REACTIONS[r.e] ?? ""}{" "}
                <Text style={s.small}>
                  {r.uid === myUid
                    ? "sen"
                    : (room.players.find((p) => p.uid === r.uid)?.name ?? "")}
                </Text>
              </Text>
            </Appear>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    padding: space.xl,
    backgroundColor: t.c.background,
  },
  msg: {
    fontSize: font.body,
    color: t.c.text,
    textAlign: "center",
    fontWeight: "600",
  },
  small: { fontSize: 12, color: t.c.textMuted, fontWeight: "600" },
  error: { color: t.c.danger, fontWeight: "700" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
  },
  bannerText: { fontWeight: "800", fontSize: font.small },
  code: {
    fontSize: 40,
    fontWeight: "900",
    letterSpacing: 6,
    color: t.c.primary,
  },
  headline: { fontSize: font.title, fontWeight: "900", color: t.c.text },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === "dark" ? 1 : 0,
    borderColor: t.c.border,
  },
  pNameBig: { fontSize: font.body, fontWeight: "800", color: t.c.text },
  medal: {
    width: 34,
    fontSize: 22,
    fontWeight: "900",
    color: t.c.text,
    textAlign: "center",
  },
  points: { fontSize: font.h2, fontWeight: "900", color: t.c.primary },
  inviteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: t.c.primarySoft,
  },
  inviteText: { fontWeight: "800", fontSize: font.small, color: t.c.primary },
  pChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    maxWidth: 220,
  },
  pName: { fontSize: 12, fontWeight: "800", color: t.c.text },
  pScore: { fontSize: 11, fontWeight: "700", color: t.c.textMuted },
  qHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qIndex: { fontSize: font.small, fontWeight: "900", color: t.c.textMuted },
  timer: { fontSize: font.h3, fontWeight: "900", color: t.c.primary },
  countBox: { alignItems: "center", paddingVertical: space.xxl, gap: space.sm },
  countNum: { fontSize: 72, fontWeight: "900", color: t.c.primary },
  prompt: {
    fontSize: font.h3,
    fontWeight: "700",
    color: t.c.text,
    lineHeight: 25,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: t.c.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  letterText: { fontWeight: "900", color: t.c.primary },
  optionText: {
    flex: 1,
    fontSize: font.body,
    fontWeight: "600",
    color: t.c.text,
  },
  reactBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  reactBtn: { padding: 6 },
  floating: {
    position: "absolute",
    right: space.lg,
    bottom: 70,
    gap: 4,
    alignItems: "flex-end",
  },
  floatText: { fontSize: 26 },
}));
