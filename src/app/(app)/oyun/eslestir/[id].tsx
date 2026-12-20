import { Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";

import {
  feel,
  GameIntro,
  GameResultView,
  GameScreen,
  HudBar,
  NotFound,
  useGameFinish,
  useTimers,
} from "@/features/games/kit";
import type { GameMistake } from "@/shared/games/game-models";
import { matchSetById, pairsForGame } from "@/shared/games/match-sets";
import { shuffled } from "@/shared/games/math-generator";
import { matchStars } from "@/shared/games/scoring";
import { font, radius, space } from "@/theme";
import { makeStyles, useTheme } from "@/theme/provider";
import { PressableScale } from "@/ui";

interface MemCard {
  id: number;
  pairId: number;
  text: string;
  side: "a" | "b";
  state: "down" | "up" | "matched";
}

/** Eşleştir (web /oyun/eslestir/:setId): hafıza kartları, her çift bir terim ve karşılığı. */
export default function MemoryMatch() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const set = matchSetById(id);
  const t = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [cards, setCards] = useState<MemCard[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const r = useRef({
    pairs: [] as [string, string][],
    open: [] as MemCard[],
    busy: false,
    log: [] as GameMistake[],
    startedAt: 0,
    mistakes: 0,
  });

  if (!set) return <NotFound />;

  function start() {
    timers.clearAll();
    const pairs = pairsForGame(set!);
    const list: MemCard[] = [];
    pairs.forEach(([a, b], pairId) => {
      list.push({ id: pairId * 2, pairId, text: a, side: "a", state: "down" });
      list.push({
        id: pairId * 2 + 1,
        pairId,
        text: b,
        side: "b",
        state: "down",
      });
    });
    Object.assign(r.current, {
      pairs,
      open: [],
      busy: false,
      log: [],
      startedAt: Date.now(),
      mistakes: 0,
    });
    setCards(shuffled(Math.random, list));
    setMistakes(0);
    setSeconds(0);
    game.reset();
    setPhase("playing");
    timers.every(
      () => setSeconds(Math.floor((Date.now() - r.current.startedAt) / 1000)),
      500,
    );
  }

  function flip(card: MemCard) {
    if (r.current.busy || card.state !== "down" || phase !== "playing") return;
    feel.tap();
    let next = cards.map((c) =>
      c.id === card.id ? { ...c, state: "up" as const } : c,
    );
    r.current.open.push(card);
    if (r.current.open.length < 2) return setCards(next);
    const [a, b] = r.current.open;
    r.current.open = [];
    if (a.pairId === b.pairId) {
      next = next.map((c) =>
        c.id === a.id || c.id === b.id
          ? { ...c, state: "matched" as const }
          : c,
      );
      setCards(next);
      feel.good();
      if (next.every((c) => c.state === "matched")) finish(next.length / 2);
      return;
    }
    setCards(next);
    r.current.mistakes += 1;
    setMistakes(r.current.mistakes);
    const pair = r.current.pairs[a.pairId];
    if (!r.current.log.some((m) => m.prompt === a.text))
      r.current.log.push({
        prompt: a.text,
        correctAnswer: a.side === "a" ? pair[1] : pair[0],
        given: b.text,
      });
    feel.bad();
    r.current.busy = true;
    timers.later(() => {
      setCards((l) =>
        l.map((c) =>
          c.id === a.id || c.id === b.id ? { ...c, state: "down" } : c,
        ),
      );
      r.current.busy = false;
    }, 900);
  }

  function finish(pairs: number) {
    timers.clearAll();
    setPhase("done");
    const durationMs = Date.now() - r.current.startedAt;
    const m = r.current.mistakes;
    game.finish({
      gameType: "match",
      gameKey: set!.id,
      title: `Eşleştir · ${set!.title}`,
      subject: set!.subject,
      grade: set!.grades.length === 1 ? set!.grades[0] : null,
      score: Math.max(50, 600 - m * 40 - Math.floor(durationMs / 1000) * 2),
      stars: matchStars(m),
      correct: pairs,
      total: pairs + m,
      durationMs,
      mistakes: r.current.log,
      meta: { matchMistakes: m },
    });
  }

  const header = (
    <Stack.Screen options={{ title: `Eşleştir · ${set.title}` }} />
  );
  if (phase === "intro")
    return (
      <>
        {header}
        <GameIntro
          emoji={set.emoji}
          title={set.title}
          desc={set.description}
          rules={[
            "Kartları ikişer ikişer aç.",
            "Terimi karşılığıyla eşleştir.",
            "Ne kadar az hata, o kadar çok yıldız.",
          ]}
          onStart={start}
        />
      </>
    );
  if (phase === "done" && game.outcome)
    return (
      <>
        {header}
        <GameResultView
          outcome={game.outcome}
          reward={game.reward}
          onReplay={start}
        />
      </>
    );

  const matched = cards.filter((c) => c.state === "matched").length / 2;
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: "Eşleşen", value: `${matched}/${cards.length / 2}` },
          { label: "Hata", value: mistakes },
          { label: "Süre", value: `${seconds} sn` },
        ]}
      />
      <View style={s.grid}>
        {cards.map((c) => {
          const open = c.state !== "down";
          return (
            <View key={c.id} style={s.cell}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={open ? c.text : "Kapalı kart"}
                onPress={() => flip(c)}
                style={[
                  s.card,
                  open && {
                    backgroundColor: t.c.surface,
                    borderColor: t.c.primary,
                  },
                  c.state === "matched" && {
                    backgroundColor: t.c.successSoft,
                    borderColor: t.c.success,
                  },
                ]}
              >
                {open ? (
                  <Text
                    style={s.cardText}
                    adjustsFontSizeToFit
                    numberOfLines={4}
                  >
                    {c.text}
                  </Text>
                ) : (
                  <Text style={{ fontSize: 30 }}>❓</Text>
                )}
              </PressableScale>
            </View>
          );
        })}
      </View>
    </GameScreen>
  );
}

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -space.xs },
  cell: { width: "33.33%", padding: space.xs },
  card: {
    aspectRatio: 0.8,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.primary,
    backgroundColor: t.c.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  cardText: {
    fontSize: font.body,
    fontWeight: "800",
    color: t.c.text,
    textAlign: "center",
  },
}));
