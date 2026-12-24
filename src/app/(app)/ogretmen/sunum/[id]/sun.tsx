import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  deckById,
  endSession,
  goToSlide,
  revealAnswer,
  setLocked,
  startSession,
  watchResponses,
  watchSession,
} from '@/lib/presentation';
import { classMembers, watchClass } from '@/lib/teacher';
import { SLIDE_TYPES, tallySlide } from '@/shared/core/presentation';
import { SKETCH_COLORS, SKETCH_RATIO, SKETCH_SIZES, decodeSketch } from '@/shared/core/sketch';
import type { Classroom } from '@/shared/models/classroom';
import type { DeckResponse, DeckSession, Presentation } from '@/shared/models/presentation';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const TYPE_OF = Object.fromEntries(SLIDE_TYPES.map((x) => [x.type, x]));

/** /ogretmen/sunum/:id/sun?sinif=<classId>: canlı sunum kumandası; öğrenciler kendi cihazından katılır. */
export default function DeckPresentScreen() {
  const params = useLocalSearchParams<{ id: string; sinif?: string; oturum?: string }>();
  const deckId = String(params.id ?? '');
  const classId = String(params.sinif ?? '');
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [deck, setDeck] = useState<Presentation | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(params.oturum ? String(params.oturum) : null);
  const [session, setSession] = useState<DeckSession | null>(null);
  const [responses, setResponses] = useState<DeckResponse[]>([]);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showResults, setShowResults] = useState(true);
  const [showNames, setShowNames] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    let live = true;
    (async () => {
      try {
        const d = await deckById(deckId);
        if (!d || !d.slides.length) throw new Error('Sunum bulunamadı ya da boş.');
        if (!classId) throw new Error('Sınıf seçilmedi.');
        if (!live) return;
        setDeck(d);
        if (!sessionId) {
          const nid = await startSession(classId, user.uid, d);
          if (!live) return;
          setSessionId(nid);
          router.setParams({ oturum: nid });
        }
      } catch (err) {
        if (live) setError((err as Error)?.message ?? String(err));
      }
    })();
    return () => {
      live = false;
    };
    // Oturum bir kez açılır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, deckId, classId]);

  useEffect(() => {
    if (!classId) return;
    classMembers(classId)
      .then((l) => setMemberCount(l.length))
      .catch(() => setMemberCount(0));
    return watchClass(classId, setClassroom);
  }, [classId]);

  useEffect(() => {
    if (!sessionId || !classId) return;
    const a = watchSession(classId, sessionId, setSession);
    const b = watchResponses(classId, sessionId, setResponses);
    return () => {
      a();
      b();
    };
  }, [classId, sessionId]);

  const index = session?.slideIndex ?? 0;
  const slide = deck?.slides[index] ?? null;
  const tally = slide ? tallySlide(slide, responses, index) : null;
  const maxCount = Math.max(1, ...(tally?.counts ?? [0]));
  const interactive = !!slide && slide.type !== 'text';
  const revealed = session?.revealIndex !== null && session?.revealIndex !== undefined;

  async function go(d: -1 | 1) {
    if (!deck || !sessionId || busy) return;
    const next = index + d;
    if (next < 0 || next >= deck.slides.length) return;
    setBusy(true);
    try {
      await goToSlide(classId, sessionId, next, deck.slides[next]);
    } catch (err) {
      setError(`Slayt değişmedi: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  }

  function end() {
    if (!sessionId) return;
    showDialog('Sunumu bitir', 'Sunum bitirilsin mi? Öğrencilerin ekranı kapanır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Bitir',
        style: 'destructive',
        onPress: async () => {
          await endSession(classId, sessionId).catch(() => undefined);
          router.back();
        },
      },
    ]);
  }

  if (error) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background, padding: space.lg }]}>
        <Text style={[s.bold, { color: t.c.danger, textAlign: 'center' }]}>{error}</Text>
        <Button variant="ghost" label="Sunumlara dön" onPress={() => router.back()} />
      </View>
    );
  }
  if (!slide || !deck) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <ActivityIndicator color={t.c.primary} />
        <Muted>Sunum hazırlanıyor…</Muted>
      </View>
    );
  }

  const pct = (n: number) => (tally?.answered ? Math.round((n / tally.answered) * 100) : 0);
  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <Stack.Screen options={{ title: deck.title }} />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: space.xl }]}>
        <View style={s.rowBetween}>
          <Text style={s.live}>
            ● Canlı · {index + 1}/{deck.slides.length}
          </Text>
          <Text style={s.meta} numberOfLines={1}>
            {classroom?.name ?? ''}
          </Text>
          <PressableScale accessibilityRole="button" onPress={end} style={[s.small, { borderColor: t.c.danger }]}>
            <Text style={[s.smallText, { color: t.c.danger }]}>Bitir</Text>
          </PressableScale>
        </View>

        <View style={s.stage}>
          <Text style={s.type}>
            {TYPE_OF[slide.type]?.icon} {TYPE_OF[slide.type]?.label}
          </Text>
          {slide.title ? <Text style={s.slideTitle}>{slide.title}</Text> : null}
          {slide.body ? <Text style={s.slideBody}>{slide.body}</Text> : null}
          {slide.imageUrl ? <Image source={{ uri: slide.imageUrl }} style={s.img} contentFit="contain" /> : null}
          {slide.type === 'quiz' || slide.type === 'poll'
            ? slide.options.map((o, i) => (
                <View key={i} style={[s.opt, session?.revealIndex === i && s.optCorrect]}>
                  <Text style={s.optLetter}>{LETTERS[i]}</Text>
                  <Text style={s.optText}>{o}</Text>
                  {session?.revealIndex === i ? <Text style={s.optOk}>✓</Text> : null}
                </View>
              ))
            : null}
        </View>

        {interactive && showResults && tally ? (
          <View style={s.results}>
            <Text style={s.h3}>
              {tally.answered}/{memberCount} cevap
            </Text>
            {slide.type === 'draw' ? (
              <>
                <Chip label="İsimleri göster" on={showNames} onPress={() => setShowNames(!showNames)} />
                <View style={s.gallery}>
                  {tally.drawings.map((d) => (
                    <View key={d.uid} style={s.sketchBox}>
                      <SketchView data={d.drawing} background={slide.imageUrl} />
                      {showNames ? <Text style={s.meta}>{d.name}</Text> : null}
                    </View>
                  ))}
                </View>
                {!tally.drawings.length ? <Muted>Çizimler burada belirecek…</Muted> : null}
              </>
            ) : slide.type === 'open' ? (
              <>
                {tally.texts.map((x, i) => (
                  <View key={i} style={s.noteCard}>
                    <Text style={s.noteText}>{x.text}</Text>
                    <Text style={s.meta}>{x.name}</Text>
                  </View>
                ))}
                {!tally.texts.length ? <Muted>Cevaplar burada belirecek…</Muted> : null}
              </>
            ) : (
              tally.counts.map((c, i) => (
                <View key={i} style={s.barRow}>
                  <Text style={[s.optLetter, session?.revealIndex === i && { color: t.c.success }]}>{LETTERS[i]}</Text>
                  <View style={s.barTrack}>
                    <View
                      style={[
                        s.barFill,
                        {
                          width: `${(c / maxCount) * 100}%`,
                          backgroundColor: session?.revealIndex === i ? t.c.success : t.c.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={s.meta}>
                    {c} · %{pct(c)}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}

        {interactive ? (
          <View style={s.wrap}>
            <Chip
              label={showResults ? '🙈 Sonuçları gizle' : '📊 Sonuçları göster'}
              on={false}
              onPress={() => setShowResults(!showResults)}
            />
            <Chip
              label={session?.locked ? '🔓 Cevaplara aç' : '🔒 Cevapları kapat'}
              on={!!session?.locked}
              onPress={() => sessionId && void setLocked(classId, sessionId, !session?.locked)}
            />
            {slide.type === 'quiz' ? (
              <Chip
                label={revealed ? '↩️ Doğruyu gizle' : '✅ Doğruyu göster'}
                on={revealed}
                onPress={() => sessionId && void revealAnswer(classId, sessionId, revealed ? null : slide.correctIndex)}
              />
            ) : null}
          </View>
        ) : null}
        <Muted>Öğrenciler panellerindeki “Canlı ders” bandından katılır.</Muted>
      </ScrollView>

      <View style={[s.controls, { paddingBottom: insets.bottom + space.sm }]}>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="Önceki"
            icon="chevron-back"
            disabled={index === 0 || busy}
            onPress={() => go(-1)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Sonraki"
            icon="chevron-forward"
            disabled={index >= deck.slides.length - 1 || busy}
            onPress={() => go(1)}
          />
        </View>
      </View>
    </View>
  );
}

/** Öğrenci çizimi (web SketchView): 0..1 noktalar, 4:3 tahta. */
function SketchView({ data, background }: { data: string; background?: string }) {
  const strokes = decodeSketch(data);
  const W = 400;
  const H = W / SKETCH_RATIO;
  return (
    <View
      style={{
        width: '100%',
        aspectRatio: SKETCH_RATIO,
        backgroundColor: '#fff',
        borderRadius: 8,
        overflow: 'hidden',
      }}>
      {background ? (
        <Image
          source={{ uri: background }}
          style={{ position: 'absolute', inset: 0, opacity: 0.35 }}
          contentFit="contain"
        />
      ) : null}
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        {strokes.map((st, i) => {
          const pts: string[] = [];
          for (let k = 0; k + 1 < st.pts.length; k += 2) pts.push(`${st.pts[k] * W},${st.pts[k + 1] * H}`);
          return (
            <Polyline
              key={i}
              points={pts.join(' ')}
              fill="none"
              stroke={SKETCH_COLORS[st.color]}
              strokeWidth={(SKETCH_SIZES[st.size] * W) / 800}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </Svg>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 900, alignSelf: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  live: { fontWeight: '900', fontSize: font.small, color: t.c.danger },
  meta: { flex: 1, fontWeight: '600', fontSize: 12, color: t.c.textMuted },
  bold: { fontWeight: '800', fontSize: font.small, color: t.c.text },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  small: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  smallText: { fontWeight: '800', fontSize: 12 },
  stage: {
    backgroundColor: '#0f172a',
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
    minHeight: 260,
  },
  type: { color: '#a5b4fc', fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },
  slideTitle: { color: '#fff', fontWeight: '900', fontSize: font.title },
  slideBody: { color: 'rgba(255,255,255,0.9)', fontSize: font.body, lineHeight: 22 },
  img: { width: '100%', height: 180, borderRadius: radius.md },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  optCorrect: { backgroundColor: 'rgba(34,197,94,0.3)' },
  optLetter: { fontWeight: '900', fontSize: font.body, color: t.c.primary, width: 20 },
  optText: { flex: 1, color: '#fff', fontWeight: '700', fontSize: font.body },
  optOk: { color: '#4ade80', fontWeight: '900', fontSize: font.h3 },
  results: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: t.c.surface },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  barTrack: { flex: 2, height: 14, borderRadius: 7, backgroundColor: t.c.border, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 7 },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  sketchBox: { width: '48%', gap: 2 },
  noteCard: { padding: space.md, borderRadius: radius.md, backgroundColor: '#fef9c3', gap: 4 },
  noteText: { fontWeight: '700', color: '#422006', fontSize: font.body },
  controls: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
    backgroundColor: t.c.surface,
  },
}));
