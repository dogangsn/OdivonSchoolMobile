import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bubble, HeroPicker, Pill, WorldView, loadPrefs, savePref, speakLine, useUnlocked } from '@/features/adv3d/kit';
import { LessonRunner } from '@/features/adv3d/lesson-runner';
import { Choice, GameResultView, NotFound, useGameFinish } from '@/features/games/kit';
import { LESSON_PHASES, heroLessonBySlug } from '@/shared/core/hero-lessons';
import { createLessonWorld } from '@/shared/features/hero-lesson/lesson-world3d';
import { HERO_STORAGE_KEY, costumeById, heroById, type CostumeId, type HeroDef } from '@/shared/games/adventure3d';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar } from '@/ui';

const VOICE_KEY = 'odivon.lessonVoice';

/** /konu/:slug: Kahramanla Ders, 3B kahraman konuyu altı bölümde anlatır (web HeroLessonPage). */
export default function HeroLessonScreen() {
  // Ders durumu değişken bir nesnede (LessonRunner); React Compiler bu ekranı önbelleğe almasın.
  'use no memo';
  const { slug = '' } = useLocalSearchParams<{ slug: string }>();
  const lesson = heroLessonBySlug(slug);
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const unlocked = useUnlocked();
  const result = useGameFinish();
  const [, render] = useState(0);
  const [costume, setCostume] = useState<CostumeId>('yok');
  const [ready, setReady] = useState(false);
  const [worldKey, setWorldKey] = useState(0);
  const runner = useRef<LessonRunner | null>(null);
  if (lesson && !runner.current) {
    runner.current = new LessonRunner(
      lesson,
      heroById('odi'),
      () => render((n) => n + 1),
      (o) => result.finish(o)
    );
  }
  const r = runner.current;

  useEffect(() => {
    let live = true;
    void Promise.all([loadPrefs(), AsyncStorage.getItem(VOICE_KEY).catch(() => null)]).then(([p, v]) => {
      if (!live || !runner.current) return;
      runner.current.hero = heroById(p.hero);
      runner.current.voice = v !== 'off';
      setCostume(p.costume);
      setReady(true);
    });
    return () => {
      live = false;
      runner.current?.destroy();
    };
  }, []);

  if (!lesson || !r) return <NotFound />;
  if (!ready) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <Muted>Sahne hazırlanıyor…</Muted>
      </View>
    );
  }
  if (!unlocked(r.hero)) r.hero = heroById('odi');

  const chooseHero = (h: HeroDef) => {
    if (!unlocked(h)) return r.setLine(`${h.name} ${h.level}. seviyede açılır`);
    r.hero = h;
    savePref(HERO_STORAGE_KEY, h.id);
    r.world?.setHero(h.id);
    r.setLine(h.cheers[0]);
  };
  const toggleVoice = () => {
    r.voice = !r.voice;
    AsyncStorage.setItem(VOICE_KEY, r.voice ? 'on' : 'off').catch(() => undefined);
    render((n) => n + 1);
  };

  if (r.stage === 'done' && result.outcome) {
    return (
      <>
        <Stack.Screen options={{ title: lesson.title }} />
        <GameResultView
          outcome={result.outcome}
          reward={result.reward}
          onReplay={() => {
            result.reset();
            r.replay();
            setWorldKey((n) => n + 1);
          }}
        />
      </>
    );
  }

  const beat = r.beat;
  const phaseIdx = LESSON_PHASES.findIndex((p) => p.id === (beat?.phase ?? 'merak'));
  const opts = r.options;
  const wait = r.wait;

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: lesson.title }} />
      {r.stage === 'lesson' ? (
        <>
          <ProgressBar pct={r.progressPct} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {LESSON_PHASES.map((p, i) => (
              <Text key={p.id} style={[s.phase, i < phaseIdx && s.phaseDone, i === phaseIdx && s.phaseNow]}>
                {i < phaseIdx ? '✓' : p.emoji} {p.label}
              </Text>
            ))}
          </ScrollView>
        </>
      ) : null}

      <WorldView
        key={worldKey}
        label={`${lesson.title} ders sahnesi`}
        style={{ aspectRatio: 0.9 }}
        create={(gl, host) => {
          const c = costumeById(costume);
          const w = createLessonWorld(
            lesson.world,
            gl as unknown as HTMLCanvasElement,
            host as unknown as HTMLElement,
            r.hero.id,
            unlocked(c) ? c.id : 'yok'
          );
          r.attach(w);
          return { dispose: () => w.dispose() };
        }}
        onTap={(ev) => r.tap(ev)}>
        <View style={s.hud} pointerEvents="none">
          <Pill>
            {lesson.emoji} {lesson.title}
          </Pill>
        </View>
        {r.card ? (
          <View style={s.card} pointerEvents="none">
            <Text style={s.cardKick}>💡 Kavram</Text>
            <Text style={s.cardTitle}>{r.card.title}</Text>
            <Text style={s.cardText}>{r.card.text}</Text>
          </View>
        ) : null}
        {r.remember ? (
          <View style={s.card} pointerEvents="none">
            <Text style={s.cardKick}>⭐ Hatırla</Text>
            {r.remember.map((it) => (
              <Text key={it} style={s.cardText}>
                • {it}
              </Text>
            ))}
          </View>
        ) : null}
        {r.stage === 'lesson' && r.line ? (
          <Bubble who={`${r.hero.emoji} ${r.hero.name}`} text={r.shown || ' '} />
        ) : null}
      </WorldView>

      {r.stage === 'intro' ? (
        <Card>
          <Text style={s.kicker}>
            🦸 Kahramanla Ders · {lesson.subject} · {lesson.grades.join('-')}. sınıf · ~{lesson.minutes} dk
          </Text>
          <Text style={s.h1}>
            {lesson.emoji} {lesson.title}
          </Text>
          <Muted>{lesson.summary}</Muted>
          <Text style={s.h2}>Dersi kim anlatsın?</Text>
          <HeroPicker value={r.hero.id} onPick={chooseHero} unlocked={unlocked} />
          <Button
            label={r.voice ? `🗣️ ${r.hero.name} dersi sesli anlatacak` : '🤐 Sesli anlatım kapalı'}
            variant="ghost"
            onPress={toggleVoice}
          />
          <Button label={`▶ ${r.hero.name} ile derse başla`} onPress={() => r.start()} />
        </Card>
      ) : null}

      {r.stage === 'lesson' ? (
        <>
          {r.explain ? (
            <Card>
              <Text style={s.h2}>💡 Doğru cevap: {opts[r.correctIdx]}</Text>
              <Muted>{r.explain}</Muted>
            </Card>
          ) : null}
          {opts.length ? (
            <View style={s.options}>
              {opts.map((o, i) => (
                <View key={i} style={{ width: opts.length === 2 ? '48.5%' : '100%' }}>
                  <Choice
                    label={o}
                    onPress={() => void r.choose(i)}
                    disabled={(wait !== 'answer' && wait !== 'practice') || r.disabled.includes(i)}
                    state={
                      i === r.correctIdx && (wait === 'reveal' || wait === 'practice-learn' || r.picked === i)
                        ? 'right'
                        : r.disabled.includes(i) || (wait === 'practice-learn' && r.picked === i)
                          ? 'wrong'
                          : null
                    }
                  />
                </View>
              ))}
            </View>
          ) : null}
          {wait === 'do' && beat?.kind === 'do' ? (
            <>
              <Button label={beat.button} onPress={() => void r.doNow()} />
              <Muted>Sahneye dokunarak da yapabilirsin.</Muted>
            </>
          ) : null}
          {wait === 'next' ? <Button label="Devam ▶" onPress={() => r.next()} /> : null}
          {wait === 'reveal' || wait === 'practice-learn' ? (
            <Button label="Anladım, devam ▶" onPress={() => r.next()} />
          ) : null}
          {wait === 'finish' ? <Button label="🏁 Dersi bitir" onPress={() => r.finish()} /> : null}
          {wait === 'answer' && beat?.kind === 'ask' && beat.pickScene ? (
            <Muted>Sahnedeki pastaya dokunarak da seçebilirsin.</Muted>
          ) : null}
          <View style={s.tools}>
            <View style={{ flex: 1 }}>
              <Button label="🔁 Tekrar dinle" variant="ghost" onPress={() => r.line && void speakLine(r.line)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={r.voice ? '🗣️ Ses açık' : '🤐 Ses kapalı'} variant="ghost" onPress={toggleVoice} />
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  hud: { flexDirection: 'row', gap: 6, padding: space.sm },
  phase: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '800',
    color: t.c.textMuted,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  phaseDone: { color: t.c.success, borderColor: t.c.success },
  phaseNow: { color: '#fff', backgroundColor: t.c.primary, borderColor: t.c.primary },
  card: {
    marginHorizontal: space.sm,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: radius.lg,
    padding: space.sm,
    gap: 2,
  },
  cardKick: { fontSize: 11, fontWeight: '900', color: '#b45309' },
  cardTitle: { fontSize: font.body, fontWeight: '900', color: '#0f172a' },
  cardText: { fontSize: font.small, color: '#334155', lineHeight: 19 },
  kicker: { fontSize: 12, fontWeight: '800', color: t.c.primary },
  h1: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.body, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
  tools: { flexDirection: 'row', gap: space.sm },
}));
