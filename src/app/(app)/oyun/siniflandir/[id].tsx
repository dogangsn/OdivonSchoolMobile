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
  useStyles as useKit,
  useTimers,
} from "@/features/games/kit";
import type { GameMistake } from "@/shared/games/game-models";
import { sortStars } from "@/shared/games/scoring";
import {
  binLabel,
  itemsForGame,
  sortScore,
  sortSetById,
  type SortItem,
} from "@/shared/games/sort-sets";
import { font, radius, space } from "@/theme";
import { makeStyles, useTheme } from "@/theme/provider";
import { Appear, PressableScale } from "@/ui";

type Item = SortItem & { id: number; placed: boolean; missed: boolean };

/** Sınıflandır (web /oyun/siniflandir/:setId): öğe ekranda, doğru kutuya dokun. */
export default function SortGame() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const set = sortSetById(id);
  const t = useTheme();
  const s = useStyles();
  const k = useKit();
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [items, setItems] = useState<Item[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const r = useRef({ mistakes: 0, log: [] as GameMistake[], startedAt: 0 });

  if (!set) return <NotFound />;

  function start() {
    timers.clearAll();
    setItems(
      itemsForGame(set!).map((it, i) => ({
        ...it,
        id: i,
        placed: false,
        missed: false,
      })),
    );
    Object.assign(r.current, { mistakes: 0, log: [], startedAt: Date.now() });
    setSeconds(0);
    game.reset();
    setPhase("playing");
    timers.every(
      () => setSeconds(Math.floor((Date.now() - r.current.startedAt) / 1000)),
      500,
    );
  }

  const current = items.find((i) => !i.placed) ?? null;

  function drop(binId: string) {
    if (!current || phase !== "playing") return;
    if (current.bin !== binId) {
      feel.bad();
      r.current.mistakes += 1;
      if (!current.missed)
        r.current.log.push({
          prompt: current.text,
          correctAnswer: binLabel(set!, current.bin),
          given: binLabel(set!, binId),
        });
      setItems((l) =>
        l.map((i) => (i.id === current.id ? { ...i, missed: true } : i)),
      );
      setShake(binId);
      timers.later(() => setShake(null), 500);
      return;
    }
    feel.good();
    const next = items.map((i) =>
      i.id === current.id ? { ...i, placed: true } : i,
    );
    setItems(next);
    if (next.every((i) => i.placed)) {
      timers.clearAll();
      setPhase("done");
      const durationMs = Date.now() - r.current.startedAt;
      const m = r.current.mistakes;
      game.finish({
        gameType: "sort",
        gameKey: set!.id,
        title: `Sınıflandır · ${set!.title}`,
        subject: set!.subject,
        grade: set!.grades.length === 1 ? set!.grades[0] : null,
        score: sortScore(next.length, m, durationMs),
        stars: sortStars(m, next.length),
        correct: next.filter((i) => !i.missed).length,
        total: next.length,
        durationMs,
        mistakes: r.current.log,
      });
    }
  }

  const header = (
    <Stack.Screen options={{ title: `Sınıflandır · ${set.title}` }} />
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
            "Ekrana gelen kartı doğru kutuya yerleştir.",
            "Yanlış kutu hata sayılır, kart yerinde kalır.",
            "Hızlı bitirirsen bonus puan.",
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

  const placed = items.filter((i) => i.placed).length;
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: "Yerleşen", value: `${placed}/${items.length}` },
          { label: "Hata", value: r.current.mistakes },
          { label: "Süre", value: `${seconds} sn` },
        ]}
        pct={items.length ? (placed / items.length) * 100 : 0}
      />
      {current ? (
        <Appear key={current.id}>
          <View style={s.item}>
            {current.emoji ? (
              <Text style={{ fontSize: 54 }}>{current.emoji}</Text>
            ) : null}
            <Text style={s.itemText}>{current.text}</Text>
          </View>
        </Appear>
      ) : null}
      <Text style={[k.small, { textAlign: "center" }]}>
        Hangi kutuya ait? Kutuya dokun.
      </Text>
      <View style={s.bins}>
        {set.bins.map((b) => {
          const inBin = items.filter((i) => i.placed && i.bin === b.id);
          return (
            <View key={b.id} style={{ flex: 1 }}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`${b.label} kutusu`}
                onPress={() => drop(b.id)}
                style={[
                  s.bin,
                  shake === b.id && {
                    borderColor: t.c.danger,
                    backgroundColor: t.c.dangerSoft,
                  },
                ]}
              >
                <Text style={{ fontSize: 30 }}>{b.emoji}</Text>
                <Text style={s.binLabel}>{b.label}</Text>
                <Text style={s.binItems} numberOfLines={3}>
                  {inBin.map((i) => i.emoji ?? i.text).join(" ")}
                </Text>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </GameScreen>
  );
}

const useStyles = makeStyles((t) => ({
  item: {
    alignItems: "center",
    gap: space.sm,
    padding: space.xl,
    borderRadius: radius.xl,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.primary,
  },
  itemText: {
    fontSize: font.h2,
    fontWeight: "900",
    color: t.c.text,
    textAlign: "center",
  },
  bins: { flexDirection: "row", gap: space.sm },
  bin: {
    minHeight: 150,
    alignItems: "center",
    gap: 6,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  binLabel: {
    fontSize: font.body,
    fontWeight: "900",
    color: t.c.text,
    textAlign: "center",
  },
  binItems: { fontSize: 16, textAlign: "center", color: t.c.textMuted },
}));
