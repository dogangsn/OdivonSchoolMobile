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
import type { GameMistake, GameProblem } from "@/shared/games/game-models";
import {
  generateProblem,
  presetById,
  type Difficulty,
} from "@/shared/games/math-generator";
import { comboMultiplier, speedStars } from "@/shared/games/scoring";
import { space } from "@/theme";
import { useTheme } from "@/theme/provider";
import { Button, Card } from "@/ui";

const GAME_MS = 60_000;
const LIVES = 3;
const POINTS = 10;
type Phase = "intro" | "countdown" | "playing" | "learn" | "done";

/** Hız Turu (web /oyun/hiz/:presetId): 60 sn, 3 can, kombo çarpanı; yanlışta süre durur ve çözüm anlatılır. */
export default function SpeedRound() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const preset = presetById(id);
  const t = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();

  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [problem, setProblem] = useState<GameProblem | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // Sayaçlar ref'te tutulur (zamanlayıcılar güncel değeri görsün), ekran render ile yenilenir.
  const st = useRef({
    left: GAME_MS,
    lives: LIVES,
    score: 0,
    correct: 0,
    answered: 0,
    streak: 0,
  });
  const [, render] = useState(0);
  const upd = (patch: Partial<typeof st.current>) => {
    Object.assign(st.current, patch);
    render((n) => n + 1);
  };
  const { left, lives, score, streak } = st.current;

  const r = useRef({
    diff: 1 as Difficulty,
    right: 0,
    wrong: 0,
    maxCombo: 0,
    mistakes: [] as GameMistake[],
    startedAt: 0,
    before: 0,
    stop: null as null | (() => void),
    phase: "intro" as Phase,
  });
  const go = (p: Phase) => {
    r.current.phase = p;
    setPhase(p);
  };

  if (!preset) return <NotFound />;

  function next() {
    let p = generateProblem(preset!, r.current.diff);
    if (p.text === problem?.text) p = generateProblem(preset!, r.current.diff);
    setProblem(p);
    setPicked(null);
  }

  function resume() {
    r.current.startedAt = Date.now();
    r.current.stop?.();
    r.current.stop = timers.every(() => {
      const ms =
        GAME_MS - r.current.before - (Date.now() - r.current.startedAt);
      upd({ left: Math.max(0, ms) });
      if (ms <= 0 && r.current.phase === "playing") finish();
    }, 100);
  }

  function pause() {
    r.current.before += Date.now() - r.current.startedAt;
    r.current.stop?.();
  }

  function start() {
    timers.clearAll();
    Object.assign(r.current, {
      diff: 1,
      right: 0,
      wrong: 0,
      maxCombo: 0,
      mistakes: [],
      before: 0,
      stop: null,
    });
    upd({
      left: GAME_MS,
      lives: LIVES,
      score: 0,
      correct: 0,
      answered: 0,
      streak: 0,
    });
    setProblem(null);
    game.reset();
    go("countdown");
    setCount(3);
    let n = 3;
    const stop = timers.every(() => {
      n -= 1;
      if (n > 0) return setCount(n);
      stop();
      go("playing");
      next();
      resume();
    }, 800);
  }

  function choose(opt: string) {
    if (!problem || r.current.phase !== "playing" || picked !== null) return;
    setPicked(opt);
    const c = st.current;
    if (opt === problem.answer) {
      const ns = c.streak + 1;
      const mult = comboMultiplier(ns);
      mult > comboMultiplier(c.streak) ? feel.combo() : feel.tap();
      r.current.maxCombo = Math.max(r.current.maxCombo, ns);
      upd({
        answered: c.answered + 1,
        streak: ns,
        correct: c.correct + 1,
        score: c.score + POINTS * mult,
      });
      r.current.wrong = 0;
      if (++r.current.right >= 5 && r.current.diff < 3) {
        r.current.diff = (r.current.diff + 1) as Difficulty;
        r.current.right = 0;
      }
      timers.later(next, 280);
      return;
    }
    feel.bad();
    upd({ answered: c.answered + 1, lives: c.lives - 1, streak: 0 });
    r.current.right = 0;
    if (++r.current.wrong >= 2 && r.current.diff > 1) {
      r.current.diff = (r.current.diff - 1) as Difficulty;
      r.current.wrong = 0;
    }
    r.current.mistakes.push({
      prompt: problem.text,
      correctAnswer: problem.answer,
      given: opt,
    });
    pause();
    go("learn");
  }

  function cont() {
    if (st.current.lives <= 0 || st.current.left <= 0) return finish();
    go("playing");
    next();
    resume();
  }

  function finish() {
    if (r.current.phase === "done") return;
    r.current.stop?.();
    go("done");
    const c = st.current;
    game.finish({
      gameType: "speed",
      gameKey: preset!.id,
      title: `Hız Turu · ${preset!.title}`,
      subject: "Matematik",
      grade: preset!.grade,
      score: c.score,
      stars: speedStars(c.correct, c.answered),
      correct: c.correct,
      total: c.answered,
      durationMs: GAME_MS - c.left,
      mistakes: r.current.mistakes,
      meta: { maxCombo: r.current.maxCombo },
    });
  }

  const header = (
    <Stack.Screen options={{ title: `Hız Turu · ${preset.title}` }} />
  );

  if (phase === "intro")
    return (
      <>
        {header}
        <GameIntro
          emoji={preset.emoji}
          title={preset.title}
          desc={preset.description}
          rules={[
            "60 saniyede olabildiğince çok soru çöz.",
            "3 canın var; yanlışta süre durur ve çözümü görürsün.",
            "Üst üste doğrular kombo çarpanını artırır.",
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

  if (phase === "countdown")
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: t.c.background,
        }}
      >
        {header}
        <Text style={{ fontSize: 96, fontWeight: "900", color: t.c.primary }}>
          {count}
        </Text>
      </View>
    );

  const mult = comboMultiplier(streak);
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: "Puan", value: score },
          {
            label: "Can",
            value:
              "❤️".repeat(Math.max(0, lives)) +
              "🤍".repeat(Math.max(0, LIVES - lives)),
          },
          { label: "Kombo", value: mult > 1 ? `x${mult}` : "—" },
          { label: "Süre", value: Math.ceil(left / 1000) },
        ]}
        pct={(left / GAME_MS) * 100}
        danger={left < 10_000}
      />
      {problem ? (
        <>
          <Card>
            <Text
              style={{
                fontSize: 40,
                fontWeight: "900",
                color: t.c.text,
                textAlign: "center",
                paddingVertical: space.lg,
              }}
            >
              {problem.text}
            </Text>
          </Card>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
          >
            {problem.options.map((o) => (
              <View key={o} style={{ width: "48%", flexGrow: 1 }}>
                <Choice
                  big
                  label={o}
                  onPress={() => choose(o)}
                  disabled={phase !== "playing"}
                  state={
                    picked === null
                      ? null
                      : o === problem.answer
                        ? "right"
                        : o === picked
                          ? "wrong"
                          : "dim"
                  }
                />
              </View>
            ))}
          </View>
        </>
      ) : null}
      {phase === "learn" && problem ? (
        <Card>
          <Text style={s.cardTitle}>💡 Doğru cevap: {problem.answer}</Text>
          <Text style={s.rule}>{problem.explanation}</Text>
          {problem.visual ? (
            <View
              style={{ alignSelf: "center", gap: 4, marginVertical: space.sm }}
            >
              {Array.from({ length: problem.visual.rows }, (_, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 4 }}>
                  {Array.from({ length: problem.visual!.cols }, (_, j) => (
                    <View
                      key={j}
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: t.c.accent,
                      }}
                    />
                  ))}
                </View>
              ))}
              <Text style={s.small}>
                {problem.visual.rows} sıra, her sırada {problem.visual.cols}{" "}
                nokta
              </Text>
            </View>
          ) : null}
          <Button
            label={lives > 0 ? "Anladım, devam" : "Sonuçları gör"}
            icon="arrow-forward"
            onPress={cont}
          />
        </Card>
      ) : null}
    </GameScreen>
  );
}
