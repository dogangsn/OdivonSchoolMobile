import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { useAuth } from "@/lib/auth";
import {
  answeredPool,
  categoryById,
  pickQuestions,
  recordLearning,
  shuffle,
} from "@/lib/study";
import {
  Choice,
  feel,
  GameIntro,
  GameResultView,
  GameScreen,
  HudBar,
  useGameFinish,
  useStyles,
  useTimers,
} from "@/features/games/kit";
import type { GameMistake } from "@/shared/games/game-models";
import { quizStars } from "@/shared/games/scoring";
import type { Question } from "@/shared/models/question";
import type { TestCategory } from "@/shared/models/test-category";
import { space } from "@/theme";
import { useTheme } from "@/theme/provider";
import { Button, Card, Muted } from "@/ui";

const COUNT = 10;
const MIN = 3;
const QUESTION_MS = 25_000;
const LETTERS = ["A", "B", "C", "D", "E"];

/** Bilgi Yarışması (web /oyun/yarisma/:categoryId): havuz soruları, süre, hız/seri bonusu, 50:50 jokeri. */
export default function QuizGame() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const timers = useTimers();
  const game = useGameFinish();
  const [cat, setCat] = useState<TestCategory | null>(null);
  const [pool, setPool] = useState<Question[] | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [phase, setPhase] = useState<"intro" | "playing" | "reveal" | "done">(
    "intro",
  );
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [joker, setJoker] = useState(false);
  const [left, setLeft] = useState(QUESTION_MS);
  const [points, setPoints] = useState(0);
  const r = useRef({
    score: 0,
    correct: 0,
    streak: 0,
    maxCombo: 0,
    mistakes: [] as GameMistake[],
    log: [] as { q: Question; correct: boolean; chosen: string | null }[],
    startedAt: 0,
    shownAt: 0,
    phase: "intro",
    stop: null as null | (() => void),
  });

  useEffect(() => {
    let live = true;
    Promise.all([
      categoryById(id).catch(() => null),
      profile
        ? pickQuestions(profile.uid, id, COUNT).then((p) => p.questions)
        : Promise.resolve([]),
    ])
      .then(([c, q]) => {
        if (!live) return;
        setCat(c);
        setPool(q);
      })
      .catch(() => live && setPool([]));
    return () => {
      live = false;
    };
  }, [id, profile?.uid]);

  const title = cat ? `${cat.subject} – ${cat.topic}` : "Bilgi Yarışması";
  const header = <Stack.Screen options={{ title: "Bilgi Yarışması" }} />;
  if (pool === null)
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
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  if (pool.length < MIN)
    return (
      <GameScreen>
        {header}
        <Card>
          <Text style={s.title}>Bu konuda henüz yeterli soru yok</Text>
          <Muted>
            Başka bir konu seç; yeni sorular eklendikçe burada da açılacak.
          </Muted>
        </Card>
      </GameScreen>
    );

  const current = qs[index] ?? null;

  function show(i: number, list: Question[]) {
    setIndex(i);
    setPicked(null);
    setHidden(new Set());
    setPoints(0);
    setLeft(QUESTION_MS);
    r.current.shownAt = Date.now();
    r.current.phase = "playing";
    setPhase("playing");
    r.current.stop?.();
    r.current.stop = timers.every(() => {
      const ms = QUESTION_MS - (Date.now() - r.current.shownAt);
      setLeft(Math.max(0, ms));
      if (ms <= 0 && r.current.phase === "playing") {
        r.current.stop?.();
        r.current.log.push({ q: list[i], correct: false, chosen: null });
        miss(list[i], null);
      }
    }, 100);
  }

  function start() {
    timers.clearAll();
    const list = shuffle(pool!).map((q) => ({
      ...q,
      options: shuffle(q.options),
    }));
    Object.assign(r.current, {
      score: 0,
      correct: 0,
      streak: 0,
      maxCombo: 0,
      mistakes: [],
      log: [],
      startedAt: Date.now(),
    });
    setQs(list);
    setJoker(false);
    game.reset();
    show(0, list);
  }

  function miss(q: Question, optionId: string | null) {
    r.current.streak = 0;
    r.current.mistakes.push({
      prompt: q.prompt,
      correctAnswer:
        q.options.find((o) => o.id === q.correctOptionId)?.text ?? "",
      given:
        optionId === null
          ? null
          : (q.options.find((o) => o.id === optionId)?.text ?? optionId),
    });
    feel.bad();
    r.current.phase = "reveal";
    setPhase("reveal");
  }

  function choose(optionId: string) {
    if (!current || r.current.phase !== "playing") return;
    r.current.stop?.();
    setPicked(optionId);
    const ok = optionId === current.correctOptionId;
    r.current.log.push({ q: current, correct: ok, chosen: optionId });
    if (!ok) return miss(current, optionId);
    const elapsed = Date.now() - r.current.shownAt;
    const p =
      100 +
      Math.round(50 * Math.max(0, 1 - elapsed / QUESTION_MS)) +
      Math.min(50, 10 * r.current.streak);
    setPoints(p);
    r.current.score += p;
    r.current.correct += 1;
    r.current.streak += 1;
    r.current.maxCombo = Math.max(r.current.maxCombo, r.current.streak);
    feel.good();
    r.current.phase = "reveal";
    setPhase("reveal");
  }

  function takeJoker() {
    if (!current || joker || phase !== "playing") return;
    const wrong = shuffle(
      current.options
        .filter((o) => o.id !== current.correctOptionId)
        .map((o) => o.id),
    );
    setHidden(new Set(wrong.slice(0, Math.max(0, current.options.length - 2))));
    setJoker(true);
  }

  function next() {
    if (index >= qs.length - 1) return finish();
    show(index + 1, qs);
  }

  function finish() {
    timers.clearAll();
    r.current.phase = "done";
    setPhase("done");
    game.finish({
      gameType: "quiz",
      gameKey: id,
      title: `Bilgi Yarışması · ${cat ? `${cat.subject} – ${cat.topic}` : "Karışık"}`,
      subject: cat?.subject ?? "",
      grade: cat?.grades?.length === 1 ? cat.grades[0] : null,
      categoryId: id,
      score: r.current.score,
      stars: quizStars(r.current.correct, qs.length),
      correct: r.current.correct,
      total: qs.length,
      durationMs: Date.now() - r.current.startedAt,
      mistakes: r.current.mistakes,
      meta: { maxCombo: r.current.maxCombo },
    });
    if (profile)
      void recordLearning(
        profile,
        r.current.log.map((a) => answeredPool(a.q, a.correct, a.chosen)),
        "quiz",
      ).catch(() => undefined);
  }

  if (phase === "intro")
    return (
      <>
        {header}
        <GameIntro
          emoji="🏆"
          title={title}
          desc={`${pool.length} soruluk bilgi yarışması`}
          rules={[
            "Her soru için 25 saniyen var.",
            "Hızlı ve üst üste doğrulara bonus puan.",
            "Bir kez 50:50 jokeri kullanabilirsin.",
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

  const correctText =
    current.options.find((o) => o.id === current.correctOptionId)?.text ?? "";
  return (
    <GameScreen>
      {header}
      <HudBar
        items={[
          { label: "Soru", value: `${index + 1}/${qs.length}` },
          { label: "Puan", value: r.current.score },
          {
            label: "Seri",
            value: r.current.streak ? `🔥 ${r.current.streak}` : "—",
          },
          { label: "Süre", value: Math.ceil(left / 1000) },
        ]}
        pct={(left / QUESTION_MS) * 100}
        danger={left < 5000}
      />
      <Card>
        <Text style={[s.rule, { fontSize: 18, lineHeight: 26 }]}>
          {current.prompt}
        </Text>
      </Card>
      {current.options.map((o, i) =>
        hidden.has(o.id) ? null : (
          <Choice
            key={o.id}
            sub={LETTERS[i]}
            label={o.text}
            onPress={() => choose(o.id)}
            disabled={phase !== "playing"}
            state={
              phase !== "reveal"
                ? null
                : o.id === current.correctOptionId
                  ? "right"
                  : o.id === picked
                    ? "wrong"
                    : "dim"
            }
          />
        ),
      )}
      {phase === "playing" ? (
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="ghost"
              label={joker ? "50:50 kullanıldı" : "50:50 jokeri"}
              onPress={takeJoker}
              disabled={joker}
            />
          </View>
        </View>
      ) : null}
      {phase === "reveal" ? (
        <Card>
          <Text style={s.cardTitle}>
            {picked === current.correctOptionId
              ? `✓ Doğru! +${points}`
              : picked === null
                ? `⏰ Süre doldu. Doğrusu: ${correctText}`
                : `✗ Doğrusu: ${correctText}`}
          </Text>
          {current.explanation ? (
            <Text style={s.rule}>{current.explanation}</Text>
          ) : null}
          <Button
            label={index >= qs.length - 1 ? "Sonuçları gör" : "Sonraki soru"}
            icon="arrow-forward"
            onPress={next}
          />
        </Card>
      ) : null}
    </GameScreen>
  );
}
