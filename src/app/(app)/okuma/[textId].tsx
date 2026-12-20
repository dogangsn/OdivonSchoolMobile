import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import * as Speech from 'expo-speech';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { NotFound, feel, useGameFinish } from '@/features/games/kit';
import { recordReading } from '@/lib/reading';
import { useAuth } from '@/lib/auth';
import type { GameMistake } from '@/shared/games/game-models';
import {
  alignWords,
  buildPassage,
  cleanWord,
  currentToken,
  heardWords,
  initialAlign,
  isFinished,
  listenerStatuses,
  readingFeedback,
  readingStars,
  readingStats,
  speedLevel,
  tokenHeard,
  tokenStatuses,
  type AlignState,
  type ReadingStats,
  type WordStatus,
} from '@/shared/games/reading-align';
import { SPEED_BANDS, readingTextById } from '@/shared/games/reading-texts';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

type Phase = 'intro' | 'reading' | 'confirm' | 'done';
type Mode = 'speech' | 'listener';

const RECOGNIZER_LAG_MS = 700;
const RESTART_DELAY_MS = 150;
const NOTE_UNSUPPORTED = 'Bu cihaz sesi yazıya çeviremiyor; bir büyüğün dinleyip takıldığın kelimelere dokunsun.';
const NOTE_DENIED = 'Mikrofona izin verilmedi. Sorun değil: bir büyüğün dinleyip takıldığın kelimelere dokunsun.';
const NOTE_NO_MIC = 'Mikrofon bulunamadı. Bir büyüğün dinleyip takıldığın kelimelere dokunsun.';
const NOTE_NETWORK =
  'Ses tanıma için internet bağlantısı gerekiyor. Şimdilik bir büyüğün dinleyip takıldığın kelimelere dokunsun.';

function recognitionAvailable() {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const WORD_COLORS: Record<WordStatus | 'current', { bg: string; fg: string } | null> = {
  pending: null,
  correct: { bg: '#dcfce7', fg: '#166534' },
  wrong: { bg: '#fee2e2', fg: '#b91c1c' },
  skipped: { bg: '#fef3c7', fg: '#92400e' },
  current: { bg: '#e0e7ff', fg: '#3730a3' },
};

/**
 * Sesli Okuma Koçu (web /okuma/:id): çocuk metni yüksek sesle okur; telefonun
 * ses tanıması (tr-TR) takip eder ve kelimeleri renklendirir. Ses tanıma yoksa
 * ya da mikrofon izni verilmezse dinleyici modu: bir büyüğü takılınan kelimelere dokunur.
 * Ses kaydedilmez.
 */
export default function Reader() {
  const { textId } = useLocalSearchParams<{ textId: string }>();
  const text = readingTextById(String(textId ?? ''));
  if (!text) return <NotFound />;
  return <ReaderInner key={text.id} id={text.id} />;
}

function ReaderInner({ id }: { id: string }) {
  const text = readingTextById(id)!;
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const passage = useMemo(() => buildPassage(text.text), [text.text]);
  const band = SPEED_BANDS[text.grade];
  const speechAvailable = useMemo(recognitionAvailable, []);
  const game = useGameFinish();

  const [mode, setMode] = useState<Mode>(speechAvailable ? 'speech' : 'listener');
  const [note, setNote] = useState<string | null>(speechAvailable ? null : NOTE_UNSUPPORTED);
  const [phase, setPhase] = useState<Phase>('intro');
  const [listening, setListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [align, setAlign] = useState<AlignState>(() => initialAlign(passage));
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [lastRead, setLastRead] = useState(passage.tokens.length - 1);
  const [stats, setStats] = useState<ReadingStats | null>(null);
  const [finalStatuses, setFinalStatuses] = useState<WordStatus[]>([]);

  const r = useRef({
    active: false,
    finalText: '',
    interim: '',
    startedAt: 0,
    firstHeardAt: null as number | null,
    lastProgressAt: null as number | null,
    endedAt: 0,
    align: initialAlign(passage),
    restart: null as ReturnType<typeof setTimeout> | null,
    phase: 'intro' as Phase,
  });
  r.current.phase = phase;

  useEffect(() => {
    if (phase !== 'reading') return;
    const id = setInterval(() => setElapsed(Date.now() - r.current.startedAt), 250);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(
    () => () => {
      stopRecognition();
      Speech.stop();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const statuses: WordStatus[] = useMemo(() => {
    if (phase === 'done') return finalStatuses;
    if (mode === 'listener') {
      if (phase === 'confirm') return listenerStatuses(passage.tokens.length, marked, lastRead);
      return passage.tokens.map((_, i) => (marked.has(i) ? 'wrong' : 'pending'));
    }
    return tokenStatuses(passage, align);
  }, [phase, finalStatuses, mode, marked, lastRead, passage, align]);
  const current = mode === 'speech' && phase === 'reading' ? currentToken(passage, align) : -1;
  const readCount = statuses.filter((x) => x !== 'pending').length;

  // ---- ses tanıma ----
  function startRecognition() {
    try {
      ExpoSpeechRecognitionModule.start({
        lang: 'tr-TR',
        interimResults: true,
        continuous: true,
        maxAlternatives: 1,
        addsPunctuation: false,
      });
    } catch {
      switchToListener(NOTE_UNSUPPORTED);
    }
  }
  function stopRecognition() {
    r.current.active = false;
    if (r.current.restart) clearTimeout(r.current.restart);
    r.current.restart = null;
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      /* zaten durdu */
    }
    setListening(false);
  }
  function switchToListener(reason: string | null) {
    stopRecognition();
    setMode('listener');
    setNote(reason);
    setPhase('intro');
  }

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('result', (e) => {
    const c = r.current;
    if (!c.active) return;
    const said = e.results[0]?.transcript ?? '';
    if (e.isFinal) {
      c.finalText += ` ${said}`;
      c.interim = '';
    } else c.interim = said;
    const words = heardWords(`${c.finalText} ${c.interim}`);
    const now = Date.now();
    if (words.length && c.firstHeardAt === null) c.firstHeardAt = now;
    const next = alignWords(passage, words);
    if (next.pointer > c.align.pointer) c.lastProgressAt = now;
    c.align = next;
    setAlign(next);
    if (isFinished(passage, next)) finishSpeech();
  });
  useSpeechRecognitionEvent('error', (e) => {
    if (!r.current.active) return;
    switch (e.error) {
      case 'not-allowed':
      case 'service-not-allowed':
        return switchToListener(NOTE_DENIED);
      case 'audio-capture':
        return switchToListener(NOTE_NO_MIC);
      case 'network':
        return switchToListener(NOTE_NETWORK);
      case 'language-not-supported':
        return switchToListener(NOTE_UNSUPPORTED);
      default:
      // no-speech / aborted: 'end' yeniden başlatır
    }
  });
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    const c = r.current;
    if (!c.active || c.phase !== 'reading') return;
    if (c.interim.trim()) {
      c.finalText += ` ${c.interim}`;
      c.interim = '';
    }
    c.restart = setTimeout(() => {
      if (r.current.active) startRecognition();
    }, RESTART_DELAY_MS);
  });

  // ---- akış ----
  async function start() {
    stopRecognition();
    const fresh = initialAlign(passage);
    Object.assign(r.current, {
      finalText: '',
      interim: '',
      firstHeardAt: null,
      lastProgressAt: null,
      startedAt: Date.now(),
      align: fresh,
    });
    setAlign(fresh);
    setMarked(new Set());
    setLastRead(passage.tokens.length - 1);
    setStats(null);
    game.reset();
    setElapsed(0);
    if (mode === 'speech') {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync().catch(() => null);
      if (!perm?.granted) return switchToListener(NOTE_DENIED);
      r.current.startedAt = Date.now();
      r.current.active = true;
      setPhase('reading');
      startRecognition();
    } else setPhase('reading');
  }

  function stop() {
    if (phase !== 'reading') return;
    if (mode === 'listener') {
      r.current.endedAt = Date.now();
      setPhase('confirm');
      return;
    }
    finishSpeech();
  }

  function finishSpeech() {
    if (r.current.phase !== 'reading') return;
    r.current.phase = 'done';
    stopRecognition();
    const c = r.current;
    const now = Date.now();
    const begin = c.firstHeardAt ? Math.max(c.startedAt, c.firstHeardAt - RECOGNIZER_LAG_MS) : c.startedAt;
    const end = c.lastProgressAt ?? now;
    complete(tokenStatuses(passage, c.align), Math.max(1000, end - begin), tokenHeard(passage, c.align));
  }

  function complete(st: WordStatus[], durationMs: number, heard: (string | null)[]) {
    const res = readingStats(passage, st, durationMs);
    setFinalStatuses(st);
    setStats(res);
    setPhase('done');
    feel.good();
    const seen = new Set<string>();
    const mistakes: GameMistake[] = [];
    st.forEach((x, i) => {
      const token = passage.tokens[i];
      if ((x !== 'wrong' && x !== 'skipped') || seen.has(token.norm)) return;
      seen.add(token.norm);
      const word = cleanWord(token.display);
      if (word) mistakes.push({ prompt: word, correctAnswer: word, given: heard[i] ?? null });
    });
    game.finish({
      gameType: 'reading',
      gameKey: text.id,
      title: `Sesli Okuma · ${text.title}`,
      subject: 'Türkçe',
      grade: text.grade,
      score: res.wcpm,
      stars: readingStars(res.accuracy, res.wcpm, band, res.correct),
      correct: res.correct,
      total: res.totalWords,
      durationMs: res.durationMs,
      mistakes,
    });
    if (profile && res.correct > 0) {
      void recordReading(profile, {
        textId: text.id,
        wcpm: res.wcpm,
        accuracy: res.accuracy,
        struggled: res.struggled,
        at: Date.now(),
      });
    }
  }

  function tapWord(i: number) {
    if (mode !== 'listener') return;
    if (phase === 'reading') {
      setMarked((m) => {
        const next = new Set(m);
        if (next.has(i)) next.delete(i);
        else next.add(i);
        return next;
      });
    } else if (phase === 'confirm') setLastRead(i);
  }

  const words = (
    <Text style={[s.passage, { fontSize: text.grade <= 2 ? 24 : 20, lineHeight: text.grade <= 2 ? 40 : 34 }]}>
      {passage.tokens.map((tok, i) => {
        const c = WORD_COLORS[current === i ? 'current' : statuses[i]];
        const tappable = mode === 'listener' && (phase === 'reading' || phase === 'confirm');
        return (
          <Text key={i}>
            <Text
              onPress={tappable ? () => tapWord(i) : undefined}
              suppressHighlighting
              style={c ? { backgroundColor: c.bg, color: c.fg, borderRadius: 6 } : undefined}>
              {tok.display}
            </Text>{' '}
          </Text>
        );
      })}
    </Text>
  );

  if (phase === 'done' && stats) {
    const level = speedLevel(stats.wcpm, band);
    const stars = game.outcome?.stars ?? 0;
    const scaleMax = band.max * 1.5;
    return (
      <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
        <Stack.Screen options={{ title: text.title }} />
        <Card style={{ alignItems: 'center', gap: space.sm }}>
          <Text style={{ fontSize: 40 }}>
            {[1, 2, 3].map((n) => (
              <Text key={n} style={{ color: stars >= n ? '#f59e0b' : t.c.track }}>
                ★
              </Text>
            ))}
          </Text>
          <Text style={[s.h2, { textAlign: 'center' }]}>{readingFeedback(stats, band)}</Text>
          <View style={{ flexDirection: 'row', gap: space.lg, marginTop: space.sm }}>
            <Big value={String(stats.wcpm)} label="doğru kelime / dk" />
            <Big value={`%${stats.accuracy}`} label="doğruluk" />
            <Big value={formatDuration(stats.durationMs)} label="süre" />
          </View>
        </Card>
        <Card>
          <Text style={s.small}>
            🎯 {text.grade}. sınıf hedefi: {band.min}–{band.max} doğru kelime/dakika
          </Text>
          <View style={{ height: 14, borderRadius: 7, backgroundColor: t.c.track, overflow: 'hidden' }}>
            <View
              style={{
                position: 'absolute',
                left: `${(band.min / scaleMax) * 100}%`,
                width: `${((band.max - band.min) / scaleMax) * 100}%`,
                top: 0,
                bottom: 0,
                backgroundColor: t.c.successSoft,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: `${Math.min(97, (stats.wcpm / scaleMax) * 100)}%`,
                top: 1,
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: level === 'growing' ? t.c.warning : t.c.success,
              }}
            />
          </View>
          <Text style={s.small}>
            {stats.correct} kelimeyi doğru okudun
            {stats.wrong ? ` · ${stats.wrong} kelimede zorlandın` : ''}
            {stats.skipped ? ` · ${stats.skipped} kelime atlandı` : ''}
            {stats.unread ? ` · ${stats.unread} kelimeye gelmedin` : ''}
          </Text>
        </Card>
        <Card>
          {stats.struggled.length ? (
            <>
              <Text style={s.h3}>🔊 Takıldığın kelimeler</Text>
              <Muted>Dinlemek için kelimeye dokun, sonra sen de yüksek sesle söyle.</Muted>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {stats.struggled.map((w) => (
                  <Pressable key={w} onPress={() => Speech.speak(w, { language: 'tr-TR', rate: 0.85 })} style={s.chip}>
                    <Text style={{ fontWeight: '800', color: t.c.primary }}>🔊 {w}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : stats.correct > 0 ? (
            <Text style={s.h3}>🎉 Hiç takılmadın!</Text>
          ) : null}
        </Card>
        <Text style={[s.small, { textAlign: 'center' }]}>
          {game.reward
            ? `+${game.reward.xpGained} XP · 🔥 ${game.reward.streakDays} gün`
            : profile
              ? 'Sonucun kaydediliyor…'
              : ''}
        </Text>
        <Button label="Tekrar oku" icon="refresh" onPress={start} />
        <Button variant="ghost" label="Başka metin" icon="library-outline" onPress={() => router.back()} />
        <Card>
          <Text style={s.h3}>Okuman</Text>
          {words}
          <Legend />
        </Card>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <Stack.Screen options={{ title: text.title }} />
      <ScrollView contentContainerStyle={s.content}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Text style={{ fontSize: 40 }}>{text.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>{text.title}</Text>
            <Text style={s.small}>
              {text.grade}. sınıf · {passage.tokens.length} kelime · hedef {band.min}–{band.max} doğru kelime/dk
            </Text>
          </View>
        </View>

        {phase === 'intro' ? (
          <Card>
            {note ? <Text style={{ color: t.c.warning, fontWeight: '700' }}>ℹ️ {note}</Text> : null}
            {mode === 'speech' ? (
              <>
                <Muted>Butona bas, sonra metni yüksek sesle oku. Okudukça kelimeler renklenecek.</Muted>
                <Button label="Okumaya başla" icon="mic" onPress={start} />
                <Button
                  variant="ghost"
                  label="Mikrofon yerine bir büyüğüm dinlesin"
                  onPress={() => switchToListener(null)}
                />
              </>
            ) : (
              <>
                <Muted>
                  Dinleyici modu: Başla'ya basın, çocuk okurken takıldığı kelimelere dokunun. Bitince Bitir'e basın.
                </Muted>
                <Button label="Başla" icon="play" onPress={start} />
                {speechAvailable ? (
                  <Button
                    variant="ghost"
                    label="Mikrofonla okumayı dene"
                    onPress={() => {
                      setMode('speech');
                      setNote(null);
                    }}
                  />
                ) : null}
              </>
            )}
            <Text style={s.small}>🔒 Sesin kaydedilmez; yalnızca okuma hızın ve takıldığın kelimeler saklanır.</Text>
          </Card>
        ) : null}

        {phase === 'reading' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Text style={s.pill}>
              {mode === 'speech' ? (listening ? '🎤 Dinliyorum…' : '🎤 Bekle…') : '👂 Dinleyici modu'}
            </Text>
            <Text style={s.pill}>⏱ {formatDuration(elapsed)}</Text>
            {mode === 'speech' ? (
              <Text style={s.pill}>
                📖 {readCount}/{passage.tokens.length}
              </Text>
            ) : null}
            <View style={{ flex: 1 }} />
            <View style={{ width: 110 }}>
              <Button label="Bitir" icon="stop" onPress={stop} />
            </View>
          </View>
        ) : null}
        {phase === 'reading' && mode === 'listener' ? (
          <Muted>Çocuğun takıldığı kelimeye dokunun (yanlışlıkla dokunduysanız bir daha dokunun).</Muted>
        ) : null}
        {phase === 'confirm' ? (
          <Card>
            <Muted>Metnin sonuna kadar okudu mu? Daha önce durduysa son okuduğu kelimeye dokunun.</Muted>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button variant="ghost" label="Hepsini okudu" onPress={() => setLastRead(passage.tokens.length - 1)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Sonucu gör"
                  onPress={() =>
                    complete(
                      listenerStatuses(passage.tokens.length, marked, lastRead),
                      r.current.endedAt - r.current.startedAt,
                      []
                    )
                  }
                />
              </View>
            </View>
          </Card>
        ) : null}

        <Card>{words}</Card>
        {phase === 'reading' && mode === 'speech' ? <Legend current /> : null}
      </ScrollView>
    </View>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: 28, fontWeight: '900', color: t.c.text }}>{value}</Text>
      <Text style={{ fontSize: 11, color: t.c.textMuted, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function Legend({ current = false }: { current?: boolean }) {
  const items: [WordStatus | 'current', string][] = [
    ['correct', 'doğru'],
    ['wrong', 'zorlandı'],
    ['skipped', 'atlandı'],
  ];
  if (current) items.push(['current', 'sıradaki']);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map(([k, label]) => (
        <Text
          key={k}
          style={{
            backgroundColor: WORD_COLORS[k]!.bg,
            color: WORD_COLORS[k]!.fg,
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 6,
            fontSize: 12,
            fontWeight: '700',
          }}>
          {label}
        </Text>
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  h2: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted },
  passage: { color: t.c.text, fontWeight: '600' },
  pill: {
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontWeight: '800',
    color: t.c.text,
    overflow: 'hidden',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: t.c.primarySoft,
  },
}));
