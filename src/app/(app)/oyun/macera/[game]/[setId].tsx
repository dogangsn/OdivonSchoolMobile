import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Bubble,
  CostumePicker,
  HeroPicker,
  Pill,
  WorldView,
  loadPrefs,
  savePref,
  speakLine,
  stopSpeaking,
  useKit,
  useUnlocked,
} from '@/features/adv3d/kit';
import { Choice, GameResultView, NotFound, feel, useGameFinish } from '@/features/games/kit';
import { useAuth } from '@/lib/auth';
import { categoryById, pickQuestions, recordSeen } from '@/lib/study';
import type { AdventureWorld } from '@/shared/features/games/adventure3d/worlds3d';
import { createWorld } from '@/shared/features/games/adventure3d/worlds3d';
import {
  BEST_STARS_KEY,
  COSTUME_STORAGE_KEY,
  HERO_STORAGE_KEY,
  POOL_ADVENTURES,
  adventureById,
  adventurePoints,
  adventureSet,
  adventureStars,
  costumeById,
  heroById,
  poolRounds,
  roundsFor,
  withBestStars,
  type AdventureRound,
  type AdventureSet,
  type CostumeId,
  type HeroDef,
  type HeroId,
} from '@/shared/games/adventure3d';
import type { GameMistake } from '@/shared/games/game-models';
import { font, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar } from '@/ui';

type Phase = 'intro' | 'playing' | 'busy' | 'learn' | 'finishing' | 'done' | 'empty';

const HUD_ICON: Partial<Record<string, string>> = {
  uzay: '📦',
  pasta: '🎂',
  saat: '🔔',
  ada: '🏝️',
  lgs: '🏁',
  koordinat: '💰',
  molekul: '⚗️',
  kopru: '🌉',
  harita: '🚩',
  gezegen: '🪐',
};

/** /oyun/macera/:game/:setId: 3B Macera oyunları (web AdventureGame); dünyalar web ile aynı kod. */
export default function AdventureGameScreen() {
  const { game = '', setId = '' } = useLocalSearchParams<{ game: string; setId: string }>();
  const adv = adventureById(game);
  const t = useTheme();
  const s = useStyles();
  const k = useKit();
  const insets = useSafeAreaInsets();
  const { firebaseUser } = useAuth();
  const unlocked = useUnlocked();
  const result = useGameFinish();

  const [set, setSet] = useState<AdventureSet | null | undefined>(undefined);
  const [hero, setHero] = useState<HeroId>('odi');
  const [costume, setCostume] = useState<CostumeId>('yok');
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  const [rounds, setRounds] = useState<AdventureRound[]>([]);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [worldKey, setWorldKey] = useState(0);

  const world = useRef<AdventureWorld | null>(null);
  const run = useRef({ phase: 'intro' as Phase, streak: 0, maxCombo: 0, mistakes: [] as GameMistake[], startedAt: 0 });
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  // Puan, zamanuyumsuz cevap akışında güncel kalsın diye ref'te.
  const scoreRef = useRef(0);
  const go = (p: Phase) => {
    run.current.phase = p;
    setPhase(p);
  };

  useEffect(() => {
    alive.current = true;
    void loadPrefs().then((p) => {
      if (!alive.current) return;
      setHero(p.hero);
      setCostume(p.costume);
      setReady(true);
    });
    return () => {
      alive.current = false;
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
      stopSpeaking();
    };
  }, []);

  // Seçilen kahraman kilitliyse (ör. çıkış yapınca) ücretsiz olana düşer.
  useEffect(() => {
    if (!unlocked(heroById(hero))) setHero('odi');
    if (!unlocked(costumeById(costume))) setCostume('yok');
  }, [hero, costume, unlocked]);

  useEffect(() => {
    if (!adv) {
      setSet(null);
      return;
    }
    if (!POOL_ADVENTURES.includes(adv.id)) {
      setSet(adventureSet(adv.id, setId) ?? null);
      return;
    }
    void categoryById(setId)
      .then((cat) =>
        setSet(
          cat
            ? {
                adventure: adv.id,
                setId: cat.id,
                title: cat.topic,
                description: cat.subject,
                emoji: '📚',
                subject: cat.subject,
                grade: cat.grades?.length === 1 ? cat.grades[0] : null,
              }
            : null
        )
      )
      .catch(() => setSet(null));
  }, [adv, setId]);

  if (!adv || set === null) return <NotFound />;
  if (set === undefined || !ready) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <Muted>Yükleniyor…</Muted>
      </View>
    );
  }

  const say = (text: string) => {
    setBubble(text);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(null), 1600);
  };

  const chooseHero = (h: HeroDef) => {
    if (!unlocked(h)) return say(`${h.name} ${h.level}. seviyede açılır`);
    setHero(h.id);
    savePref(HERO_STORAGE_KEY, h.id);
    world.current?.setHero(h.id);
    say(h.cheers[0]);
  };
  const chooseCostume = (id: CostumeId) => {
    const c = costumeById(id);
    if (!unlocked(c)) return say(c.premium ? `${c.label} Pro üyelere özel` : `${c.label} ${c.level}. seviyede açılır`);
    setCostume(id);
    savePref(COSTUME_STORAGE_KEY, id);
    world.current?.setCostume(id);
  };

  const showRound = (list: AdventureRound[], i: number) => {
    const r = list[i];
    if (!r) return;
    setPicked(null);
    world.current?.showRound(r, i);
    go('playing');
  };

  const start = async () => {
    setLoading(true);
    let list: AdventureRound[];
    if (POOL_ADVENTURES.includes(adv.id)) {
      const pick = await pickQuestions(firebaseUser?.uid ?? '', set.setId, adv.rounds).catch(() => null);
      list = poolRounds(pick?.questions ?? []);
    } else list = roundsFor(adv.id, set.setId);
    setLoading(false);
    if (list.length < 3) return go('empty');
    run.current = { ...run.current, streak: 0, maxCombo: 0, mistakes: [], startedAt: Date.now() };
    scoreRef.current = 0;
    setRounds(list);
    setIndex(0);
    setCorrect(0);
    setStreak(0);
    setScore(0);
    result.reset();
    showRound(list, 0);
  };

  const finish = async (right: number) => {
    go('finishing');
    setIndex(rounds.length);
    feel.combo();
    const stars = adventureStars(right, rounds.length);
    say(stars === 3 ? 'Muhteşem, hepsini bildin!' : stars === 2 ? 'Çok iyi gidiyorsun!' : 'Bitirdin, tekrar dene!');
    await world.current?.celebrate();
    await new Promise((r) => setTimeout(r, 600));
    if (!alive.current) return;
    const pool = POOL_ADVENTURES.includes(adv.id);
    if (!pool) {
      const p = await loadPrefs();
      savePref(BEST_STARS_KEY, JSON.stringify(withBestStars(p.best, adv.id, stars)));
    }
    world.current = null;
    go('done');
    result.finish({
      gameType: 'adventure',
      gameKey: `${adv.id}-${set.setId}`,
      title: `${adv.title} · ${set.title}`,
      subject: set.subject,
      grade: set.grade,
      categoryId: pool ? set.setId : undefined,
      score: scoreRef.current,
      stars,
      correct: right,
      total: rounds.length,
      durationMs: Date.now() - run.current.startedAt,
      mistakes: run.current.mistakes,
      meta: { maxCombo: run.current.maxCombo },
    });
    if (pool && firebaseUser) {
      void recordSeen(
        firebaseUser.uid,
        rounds
          .filter((r) => r.questionId)
          .map((r) => ({ questionId: r.questionId!, categoryId: set.setId, correct: !!r.answeredRight }))
      );
    }
  };

  const next = (right: number) => {
    if (index + 1 >= rounds.length) return void finish(right);
    setIndex(index + 1);
    showRound(rounds, index + 1);
  };

  const choose = async (i: number) => {
    const r = rounds[index];
    if (!r || run.current.phase !== 'playing' || i < 0 || i >= r.options.length) return;
    go('busy');
    setPicked(i);
    const ok = i === r.correct;
    r.answeredRight = ok;
    let right = correct;
    if (ok) {
      const before = run.current.streak;
      right = correct + 1;
      run.current.streak = before + 1;
      run.current.maxCombo = Math.max(run.current.maxCombo, run.current.streak);
      scoreRef.current += adventurePoints(before);
      setScore(scoreRef.current);
      setCorrect(right);
      setStreak(run.current.streak);
      (run.current.streak >= 3 ? feel.combo : feel.good)();
      const cheers = heroById(hero).cheers;
      say(run.current.streak >= 3 ? `${run.current.streak} doğru üst üste!` : cheers[index % cheers.length]);
    } else {
      feel.bad();
      run.current.streak = 0;
      setStreak(0);
      run.current.mistakes.push({ prompt: r.prompt, correctAnswer: r.options[r.correct], given: r.options[i] });
    }
    await world.current?.playAnswer(i, ok, r.correct);
    if (!alive.current || (run.current.phase as Phase) !== 'busy') return;
    if (ok) next(right);
    else go('learn');
  };

  const replay = () => {
    result.reset();
    setRounds([]);
    setIndex(0);
    scoreRef.current = 0;
    setWorldKey((n) => n + 1);
    go('intro');
  };

  if (phase === 'done' && result.outcome) {
    return (
      <>
        <Stack.Screen options={{ title: adv.title }} />
        <GameResultView outcome={result.outcome} reward={result.reward} onReplay={replay} />
      </>
    );
  }

  const round = rounds[index] ?? null;
  const hudIcon =
    adv.id === 'kule'
      ? '🏢'
      : adv.id === 'kosu'
        ? '🪙'
        : adv.id === 'labirent' || adv.id === 'kelime'
          ? '🚪'
          : (HUD_ICON[adv.id] ?? '🏝️');
  const pct = rounds.length ? (index / rounds.length) * 100 : 0;

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: adv.title }} />
      {phase !== 'intro' ? <ProgressBar pct={pct} /> : null}
      <WorldView
        key={worldKey}
        label={`${adv.title} oyun sahnesi`}
        style={{ aspectRatio: 0.92 }}
        create={(gl, host) => {
          const w = createWorld(
            adv.id,
            gl as unknown as HTMLCanvasElement,
            host as unknown as HTMLElement,
            hero,
            costume
          );
          world.current = w;
          return { dispose: () => w.dispose() };
        }}
        onTap={(ev) => {
          if (run.current.phase !== 'playing') return;
          const i = world.current?.pickOption(ev);
          if (i !== null && i !== undefined) void choose(i);
        }}>
        <View style={s.hud} pointerEvents="none">
          <Pill>
            {adv.emoji} {adv.title}
          </Pill>
          {phase !== 'intro' ? (
            <>
              <Pill>
                {hudIcon} {adv.id === 'kule' ? `${correct} kat` : correct}
              </Pill>
              {streak >= 3 ? <Pill>🔥 {streak}</Pill> : null}
              <Pill>⭐ {score}</Pill>
            </>
          ) : null}
        </View>
        {round && phase !== 'intro' && phase !== 'finishing' ? (
          <View style={s.prompt} pointerEvents="none">
            {adv.id === 'ada' ? <Text style={s.promptSmall}>Eşini bul:</Text> : null}
            <Text style={[s.promptText, round.prompt.length > 60 && { fontSize: font.small }]}>{round.prompt}</Text>
          </View>
        ) : null}
        {bubble ? <Bubble who={heroById(hero).emoji} text={bubble} /> : null}
      </WorldView>

      {phase === 'intro' ? (
        <Card>
          <Text style={s.h1}>
            {adv.emoji} {adv.title}
          </Text>
          <Text style={s.meta}>
            {set.emoji} {set.title} · {set.description}
          </Text>
          <Muted>{adv.howTo}</Muted>
          <Text style={s.h2}>Kahramanını seç</Text>
          <HeroPicker value={hero} onPick={chooseHero} unlocked={unlocked} />
          <Text style={s.h2}>Kostüm</Text>
          <CostumePicker value={costume} onPick={chooseCostume} unlocked={unlocked} />
          <Button label={`▶ ${heroById(hero).name} ile başla`} busy={loading} onPress={() => void start()} />
        </Card>
      ) : null}

      {phase === 'empty' ? (
        <Card>
          <Text style={s.h1}>🌱 Bu konuda henüz yeterli soru yok</Text>
          <Muted>Soru havuzu doldukça bu oyun da açılacak. Başka bir konu seçebilirsin.</Muted>
        </Card>
      ) : null}

      {phase === 'learn' && round ? (
        <Card>
          <Text style={s.h2}>💡 Doğru cevap: {round.options[round.correct]}</Text>
          {adv.id !== 'ada' ? <Muted>{round.explanation}</Muted> : null}
          <Button label="Anladım, devam →" onPress={() => next(correct)} />
        </Card>
      ) : null}

      {round && (phase === 'playing' || phase === 'busy' || phase === 'learn') ? (
        <>
          <View style={s.options}>
            {round.options.map((o, i) => (
              <View key={i} style={{ width: round.options.length === 2 ? '48.5%' : '100%' }}>
                <Choice
                  label={adv.id === 'kule' ? `${i === 0 ? '✅' : '❌'} ${o}` : o}
                  onPress={() => void choose(i)}
                  disabled={phase !== 'playing'}
                  state={
                    picked !== null && phase !== 'busy' && i === round.correct
                      ? 'right'
                      : picked === i && i !== round.correct && phase !== 'busy'
                        ? 'wrong'
                        : picked === i
                          ? 'picked'
                          : null
                  }
                />
              </View>
            ))}
          </View>
          <View style={s.tools}>
            <Button
              label="🔊 Sesli oku"
              variant="ghost"
              onPress={() =>
                void speakLine(
                  `${round.prompt}.${adv.id === 'kule' ? '' : ` Seçenekler: ${round.options.join(', ')}.`}`
                )
              }
            />
          </View>
          {adv.id !== 'kule' ? (
            <Muted>İpucu: Sahnedeki {adv.id === 'ada' ? 'adalara' : 'kapılara'} dokunarak da seçebilirsin.</Muted>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  hud: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: space.sm },
  prompt: {
    marginHorizontal: space.sm,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 16,
    padding: space.sm,
    alignItems: 'center',
  },
  promptSmall: { fontSize: 11, fontWeight: '800', color: '#64748b' },
  promptText: { fontSize: font.body, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  h1: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.body, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  meta: { fontWeight: '800', color: t.c.primary, fontSize: font.small },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
  tools: { flexDirection: 'row', justifyContent: 'center' },
}));
