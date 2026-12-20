import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Choice, GameResultView, feel, useGameFinish } from '@/features/games/kit';
import { Chip, Chips } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import type { GameMistake } from '@/shared/games/game-models';
import { countWords } from '@/shared/games/reading-align';
import { dailyTextIndex, questionsFor, wordsPerMinute } from '@/shared/games/reading-questions';
import { readingTextsForGrade } from '@/shared/games/reading-texts';
import { quizStars } from '@/shared/games/scoring';
import { EYE_PATTERNS, eyePoint, type EyePattern } from '@/shared/tools/eye-paths';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

type Step = 'start' | 'warmup' | 'read' | 'questions' | 'done';
const WARMUP: EyePattern[] = ['yatay', 'dikey', 'z'];
const WARMUP_SEC = 15;
const STEPS: [Step, string][] = [
  ['warmup', '👀 Isınma'],
  ['read', '📖 Okuma'],
  ['questions', '❓ Anlama'],
  ['done', '🏁 Sonuç'],
];

/** Günün Okuması (web /okuma/gunun-okumasi): göz ısınması → sessiz okuma (hız) → 3 anlama sorusu. */
export default function DailyReading() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const g = profile?.grade;
  const [grade, setGrade] = useState(g && g >= 1 && g <= 4 ? g : 2);
  const [step, setStep] = useState<Step>('start');
  const text = useMemo(() => {
    const list = readingTextsForGrade(grade);
    return list[dailyTextIndex(new Date(), list.length)] ?? null;
  }, [grade]);
  const words = countWords(text?.text ?? '');
  const questions = useMemo(() => questionsFor(text?.id ?? ''), [text]);
  const [reading, setReading] = useState(false);
  const [readingMs, setReadingMs] = useState(0);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const game = useGameFinish();
  const ref = useRef({ readStart: 0, startedAt: 0, mistakes: [] as GameMistake[] });
  const wpm = wordsPerMinute(words, readingMs);

  useEffect(() => {
    if (!reading) return;
    const id = setInterval(() => setReadingMs(Date.now() - ref.current.readStart), 200);
    return () => clearInterval(id);
  }, [reading]);

  function begin() {
    ref.current = { readStart: 0, startedAt: Date.now(), mistakes: [] };
    setCorrect(0);
    setQi(0);
    setPicked(null);
    setReadingMs(0);
    game.reset();
    setStep('warmup');
  }

  function answer(i: number) {
    const q = questions[qi];
    if (!q || picked !== null) return;
    setPicked(i);
    if (i === q.answer) {
      setCorrect((n) => n + 1);
      feel.good();
    } else {
      feel.bad();
      ref.current.mistakes.push({ prompt: q.q, correctAnswer: q.options[q.answer], given: q.options[i] });
    }
  }

  function next() {
    if (qi < questions.length - 1) {
      setQi(qi + 1);
      setPicked(null);
      return;
    }
    if (!text) return;
    setStep('done');
    const total = questions.length;
    game.finish({
      gameType: 'reading',
      gameKey: `gunun_${text.id}`,
      title: `Günün Okuması · ${text.title}`,
      subject: 'Türkçe',
      grade: text.grade,
      score: correct * 100 + Math.min(200, wpm),
      stars: quizStars(correct, total),
      correct,
      total,
      durationMs: Date.now() - ref.current.startedAt,
      mistakes: ref.current.mistakes,
    });
  }

  const idx = STEPS.findIndex(([k]) => k === step);

  if (step === 'done' && game.outcome) {
    return (
      <View style={{ flex: 1, backgroundColor: t.c.background }}>
        <View style={{ flexDirection: 'row', gap: space.sm, padding: space.lg, paddingBottom: 0 }}>
          <View style={{ flex: 1 }}>
            <Card style={{ alignItems: 'center' }}>
              <Text style={s.big}>{wpm}</Text>
              <Text style={s.small}>kelime/dakika</Text>
            </Card>
          </View>
          <View style={{ flex: 1 }}>
            <Card style={{ alignItems: 'center' }}>
              <Text style={s.big}>
                {correct}/{questions.length}
              </Text>
              <Text style={s.small}>doğru cevap</Text>
            </Card>
          </View>
        </View>
        <GameResultView outcome={game.outcome} reward={game.reward} onReplay={begin} />
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      {profile?.streakDays ? <Text style={s.small}>🔥 {profile.streakDays} günlük seri</Text> : null}
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {STEPS.map(([k, label], i) => (
          <View
            key={k}
            style={[
              s.step,
              i < idx && { backgroundColor: t.c.successSoft },
              i === idx && { backgroundColor: t.c.primary },
            ]}>
            <Text
              style={{ fontSize: 11, fontWeight: '800', color: i === idx ? '#fff' : t.c.textMuted }}
              numberOfLines={1}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      {step === 'start' ? (
        <Card>
          <Text style={s.badge}>☀️ Günün Okuması</Text>
          <Text style={s.h1}>Her gün 10 dakika, birlikte okuyalım!</Text>
          <Muted>
            Önce gözlerimizi ısıtıyoruz, sonra günün metnini okuyup hızımızı ölçüyor ve üç soruyla ne anladığımıza
            bakıyoruz.
          </Muted>
          <Chips>
            {[1, 2, 3, 4].map((n) => (
              <Chip key={n} label={`${n}. sınıf`} on={grade === n} onPress={() => setGrade(n)} />
            ))}
          </Chips>
          {text ? (
            <View style={s.today}>
              <Text style={{ fontSize: 34 }}>{text.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.small}>Bugünün metni</Text>
                <Text style={s.h3}>{text.title}</Text>
                <Text style={s.small}>{words} kelime · 3 soru</Text>
              </View>
            </View>
          ) : null}
          <Button label="Başlayalım" icon="play" onPress={begin} />
        </Card>
      ) : null}

      {step === 'warmup' ? <EyeWarmup onDone={() => setStep('read')} /> : null}

      {step === 'read' && text ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.h3}>
              {text.emoji} {text.title}
            </Text>
            {reading ? <Text style={s.timer}>⏱️ {Math.round(readingMs / 1000)} sn</Text> : null}
          </View>
          {reading ? (
            <>
              <Text style={s.passage}>{text.text}</Text>
              <Button
                label="Okumayı bitirdim"
                icon="checkmark"
                onPress={() => {
                  setReading(false);
                  setReadingMs(Date.now() - ref.current.readStart);
                  feel.good();
                  setStep('questions');
                }}
              />
            </>
          ) : (
            <>
              <Muted>
                Hazır olduğunda "Okumaya başla"ya bas; metin görünecek ve süre başlayacak. Bitirince hemen "Okumayı
                bitirdim"e bas.
              </Muted>
              <Button
                label="Okumaya başla"
                icon="play"
                onPress={() => {
                  ref.current.readStart = Date.now();
                  setReading(true);
                }}
              />
              <Button
                variant="ghost"
                label="Sesli Okuma Koçu ile oku"
                icon="mic"
                onPress={() => router.push(`/okuma/${text.id}`)}
              />
            </>
          )}
        </Card>
      ) : null}

      {step === 'questions' && questions[qi] ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.h3}>
              Soru {qi + 1}/{questions.length}
            </Text>
            <Text style={s.timer}>⚡ {wpm} kelime/dk</Text>
          </View>
          <Text style={[s.h3, { fontWeight: '700' }]}>{questions[qi].q}</Text>
          {questions[qi].options.map((o, i) => (
            <Choice
              key={i}
              label={o}
              disabled={picked !== null}
              onPress={() => answer(i)}
              state={picked === null ? null : i === questions[qi].answer ? 'right' : picked === i ? 'wrong' : 'dim'}
            />
          ))}
          {picked !== null ? (
            <Button label={qi < questions.length - 1 ? 'Sonraki soru' : 'Sonucu gör'} onPress={next} />
          ) : null}
        </Card>
      ) : null}
    </ScrollView>
  );
}

/** Göz ısınması: yatay, dikey, Z; her biri 15 sn (web EyeGym gömülü sürümü). */
function EyeWarmup({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const s = useStyles();
  const [i, setI] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const start = Date.now();
    let raf = 0;
    const loop = () => {
      const e = (Date.now() - start) / 1000;
      if (e >= WARMUP_SEC) {
        feel.good();
        if (i < WARMUP.length - 1) setI(i + 1);
        else done.current();
        return;
      }
      setElapsed(e);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [i]);
  const info = EYE_PATTERNS.find((p) => p.id === WARMUP[i])!;
  const pt = eyePoint(WARMUP[i], elapsed, 0.5);
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.h3}>
          {info.title} · {i + 1}/{WARMUP.length}
        </Text>
        <Text style={s.timer}>{Math.max(0, Math.ceil(WARMUP_SEC - elapsed))} sn</Text>
      </View>
      <View
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={{ height: 240, borderRadius: radius.lg, backgroundColor: '#0f172a', overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            left: pt.x * box.w - 16,
            top: pt.y * box.h - 16,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: '#f97316',
            borderWidth: 3,
            borderColor: '#fff',
          }}
        />
      </View>
      <Muted>{info.hint}</Muted>
      <Button variant="ghost" label="Geç" icon="play-skip-forward" onPress={() => done.current()} />
      <Text style={[s.small, { color: t.c.textFaint }]}>Başını oynatmadan yalnızca gözlerinle takip et.</Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  badge: { color: t.c.primary, fontWeight: '900' },
  h1: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted },
  big: { fontSize: 30, fontWeight: '900', color: t.c.text },
  timer: { fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] },
  passage: { fontSize: 20, lineHeight: 32, color: t.c.text, fontWeight: '600' },
  step: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  today: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.primarySoft,
  },
}));
