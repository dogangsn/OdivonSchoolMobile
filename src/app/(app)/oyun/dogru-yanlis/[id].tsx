import { Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";

import {
  Choice,
  feel,
  GameIntro,
  GameResultView,
  GameScreen,
  HudBar,
  NotFound,
  useGameFinish,
  useStyles,
  useTimers,
} from "@/features/games/kit";
import type { GameMistake } from "@/shared/games/game-models";
import { quizStars } from "@/shared/games/scoring";
import {
  answerLabel,
  STATEMENT_MS,
  statementsForGame,
  trueFalsePoints,
  trueFalseSetById,
  type TrueFalseStatement,
} from "@/shared/games/truefalse-sets";
import { space } from "@/theme";
import { useTheme } from "@/theme/provider";
import { Button, Card } from "@/ui";

const CORRECT_PAUSE_MS = 900;

/** Doğru mu Yanlış mı (web /oyun/dogru-yanlis/:setId): her ifade 8 sn, hız ve seri bonusu. */
export default function TrueFalse() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const set = trueFalseSetById(id);
  const t = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();
  const [phase, setPhase] = useState<"intro" | "playing" | "reveal" | "done">(
    "intro",
  );
  const [list, setList] = useState<TrueFalseStatement[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [left, setLeft] = useState(STATEMENT_MS);
  const [points, setPoints] = useState(0);
  const r = useRef({
    score: 0,
    correct: 0,
    streak: 0,
    maxCombo: 0,
    mistakes: [] as GameMistake[],
    startedAt: 0,
    shownAt: 0,
    phase: "intro",
    stop: null as null | (() => void),
  });

  if (!set) return <NotFound />;
  const current = list[index] ?? null;

  function show(i: number, all = list) {
    setIndex(i);
    setPicked(null);
    setPoints(0);
    setLeft(STATEMENT_MS);
    r.current.shownAt = Date.now();
    r.current.phase = "playing";
    setPhase("playing");
    r.current.stop?.();
    r.current.stop = timers.every(() => {
      const ms = STATEMENT_MS - (Date.now() - r.current.shownAt);
      setLeft(Math.max(0, ms));
      if (ms <= 0 && r.current.phase === "playing") {
        r.current.stop?.();
        miss(all[i], null);
      }
    }, 100);
  }

  function start() {
    timers.clearAll();
    const picked = statementsForGame(set!);
    Object.assign(r.current, {
      score: 0,
      correct: 0,
      streak: 0,
      maxCombo: 0,
      mistakes: [],
      startedAt: Date.now(),
    });
    setList(picked);
    game.reset();
    show(0, picked);
  }

  function miss(st: TrueFalseStatement, given: boolean | null) {
    r.current.streak = 0;
    r.current.mistakes.push({
      prompt: st.text,
      correctAnswer: answerLabel(st.answer),
      given: given === null ? null : answerLabel(given),
    });
    feel.bad();
    r.current.phase = "reveal";
    setPhase("reveal");
  }

  function answer(v: boolean) {
    if (!current || r.current.phase !== "playing") return;
    r.current.stop?.();
    setPicked(v);
    if (v === current.answer) {
      const p = trueFalsePoints(
        Date.now() - r.current.shownAt,
        r.current.streak,
      );
      setPoints(p);
      r.current.score += p;
      r.current.correct += 1;
      r.current.streak += 1;
      r.current.maxCombo = Math.max(r.current.maxCombo, r.current.streak);
      r.current.streak % 3 === 0 ? feel.combo() : feel.good();
      r.current.phase = "reveal";
      setPhase("reveal");
      timers.later(next, CORRECT_PAUSE_MS);
    } else miss(current, v);
  }

  function next() {
    if (r.current.phase !== "reveal") return;
    if (index >= list.length - 1) return finish();
    show(index + 1);
  }

  function finish() {
    timers.clearAll();
    r.current.phase = "done";
    setPhase("done");
    game.finish({
      gameType: "truefalse",
      gameKey: set!.id,
      title: `Doğru mu Yanlış mı · ${set!.title}`,
      subject: set!.subject,
      grade: set!.grades.length === 1 ? set!.grades[0] : null,
      score: r.current.score,
      stars: quizStars(r.current.correct, list.length),
      correct: r.current.correct,
      total: list.length,
      durationMs: Date.now() - r.current.startedAt,
      mistakes: r.current.mistakes,
      meta: { maxCombo: r.current.maxCombo },
    });
  }

  const header = <Stack.Screen options={{ title: set.title }} />;
  if (phase === "intro")
    return (
      <>
        {header}
        <GameIntro
          emoji={set.emoji}
          title={`Doğru mu Yanlış mı · ${set.title}`}
          desc={set.description}
          rules={[
            "Her ifade için 8 saniyen var.",
            "Hızlı ve üst üste doğrulara bonus puan.",
            "Yanlışta kısa açıklamayı oku, sonra devam et.",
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
  if (!current) return null;

  const right = picked === current.answer;
  const stateOf = (v: boolean) =>
    phase !== "reveal"
      ? null
      : v === current.answer
        ? "right"
        : v === picked
          ? "wrong"
          : "dim";
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: "Soru", value: `${index + 1}/${list.length}` },
          { label: "Puan", value: r.current.score },
          {
            label: "Seri",
            value: r.current.streak ? `🔥 ${r.current.streak}` : "—",
          },
          { label: "Süre", value: Math.ceil(left / 1000) },
        ]}
        pct={(left / STATEMENT_MS) * 100}
        danger={left < 3000}
      />
      <Card>
        <Text
          style={{
            fontSize: 22,
            fontWeight: "800",
            color: t.c.text,
            textAlign: "center",
            paddingVertical: space.lg,
            lineHeight: 30,
          }}
        >
          {current.text}
        </Text>
      </Card>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Choice
            big
            label="✓ Doğru"
            onPress={() => answer(true)}
            disabled={phase !== "playing"}
            state={stateOf(true)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Choice
            big
            label="✗ Yanlış"
            onPress={() => answer(false)}
            disabled={phase !== "playing"}
            state={stateOf(false)}
          />
        </View>
      </View>
      {phase === "reveal" && right ? (
        <Text style={[s.note, { textAlign: "center" }]}>+{points} puan</Text>
      ) : null}
      {phase === "reveal" && !right ? (
        <Card>
          <Text style={s.cardTitle}>
            {picked === null ? "⏰ Süre doldu." : "✗ Olmadı."} Bu ifade{" "}
            {answerLabel(current.answer).toLocaleLowerCase("tr")}.
          </Text>
          <Text style={s.rule}>{current.explanation}</Text>
          <Button
            label={index >= list.length - 1 ? "Sonuçları gör" : "Sonraki"}
            icon="arrow-forward"
            onPress={next}
          />
        </Card>
      ) : null}
    </GameScreen>
  );
}
