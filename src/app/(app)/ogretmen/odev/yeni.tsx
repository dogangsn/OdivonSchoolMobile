import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import WebView from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { createAssignment } from '@/lib/class-admin';
import { takeWrittenDraft } from '@/lib/drafts';
import { watchMyClasses } from '@/lib/teacher';
import {
  VIDEO_MAX_QUESTIONS,
  cleanQuizItem,
  embedUrl,
  parseClock,
  parseYouTube,
  validateVideoQuiz,
} from '@/shared/core/video';
import {
  WRITTEN_MAX_PROMPTS,
  WRITTEN_MAX_TOTAL,
  evenPoints,
  totalPoints,
  validatePrompts,
} from '@/shared/core/written';
import { SUBJECTS, type Classroom, type QuizItem, type WrittenPrompt } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

const LETTERS = ['A', 'B', 'C', 'D'];
const DUE: { label: string; days: number | null }[] = [
  { label: 'Süresiz', days: null },
  { label: 'Yarın', days: 1 },
  { label: '3 gün', days: 3 },
  { label: '1 hafta', days: 7 },
  { label: '2 hafta', days: 14 },
];
const dueAtFor = (days: number | null) => {
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.getTime();
};
const blankItem = (): QuizItem => ({ prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' });

/** /ogretmen/odev/yeni?sinif=&tur=yazili|video (web AssignmentBuilder): yazılı cevaplı ya da video ödevi. */
export default function AssignmentBuilder() {
  const params = useLocalSearchParams<{ sinif?: string; tur?: string; taslak?: string }>();
  const tur = params.tur === 'video' ? 'video' : 'yazili';
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [classId, setClassId] = useState(params.sinif ?? '');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Türkçe');
  const [due, setDue] = useState<number | null>(7);
  const [prompts, setPrompts] = useState<WrittenPrompt[]>([{ prompt: '', points: 100 }]);
  const [videoUrl, setVideoUrl] = useState('');
  const [items, setItems] = useState<QuizItem[]>([blankItem()]);
  const [stops, setStops] = useState<string[]>(['']);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    return watchMyClasses(
      profile.uid,
      (l) => setClasses(l.filter((c) => !c.archived)),
      () => setClasses([])
    );
  }, [profile]);
  useEffect(() => {
    if (!params.taslak) return;
    const d = takeWrittenDraft();
    if (d?.prompts.length) {
      setPrompts(d.prompts.slice(0, WRITTEN_MAX_PROMPTS));
      setTitle(d.title || '');
      if (d.subject) setSubject(d.subject);
    }
  }, [params.taslak]);

  const video = parseYouTube(videoUrl);
  const total = totalPoints(prompts);
  const stopErr = (txt: string) => {
    if (!txt.trim()) return '';
    const sec = parseClock(txt);
    if (sec === null) return 'Zamanı dk:sn olarak yazın (ör. 1:30).';
    if (sec <= (video?.start ?? 0)) return 'Videonun başlangıcından sonra bir an seçin.';
    return '';
  };

  const setPrompt = (i: number, p: Partial<WrittenPrompt>) =>
    setPrompts((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const addPrompt = () => {
    if (prompts.length >= WRITTEN_MAX_PROMPTS) return;
    const pts = evenPoints(prompts.length + 1);
    setPrompts([...prompts, { prompt: '', points: 0 }].map((p, i) => ({ ...p, points: pts[i] })));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= prompts.length) return;
    const l = [...prompts];
    [l[i], l[j]] = [l[j], l[i]];
    setPrompts(l);
  };
  const setItem = (i: number, p: Partial<QuizItem>) => setItems((l) => l.map((q, j) => (j === i ? { ...q, ...p } : q)));

  const save = async () => {
    const errs: string[] = [];
    if (tur === 'video') {
      errs.push(...validateVideoQuiz(video, items));
      stops.forEach((x, i) => {
        const e = stopErr(x);
        if (e) errs.push(`${i + 1}. soru: ${e}`);
      });
    } else {
      errs.push(
        ...validatePrompts(prompts.map((p) => ({ prompt: p.prompt.trim(), points: Math.round(Number(p.points)) })))
      );
    }
    if (!classId) errs.unshift('Bir sınıf seçin.');
    if (!title.trim()) errs.unshift('Ödeve bir başlık verin.');
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      const base = { title: title.trim().slice(0, 120), subject, dueAt: dueAtFor(due) };
      if (tur === 'video')
        await createAssignment(classId, {
          ...base,
          kind: 'video',
          video: { id: video!.id, start: video!.start },
          quizItems: items.map(cleanQuizItem),
          videoStops: stops.map((x) => parseClock(x) ?? 0),
        });
      else
        await createAssignment(classId, {
          ...base,
          kind: 'written',
          writtenPrompts: prompts.map((p) => ({ prompt: p.prompt.trim(), points: Math.round(Number(p.points)) })),
        });
      router.dismissTo({ pathname: '/sinif/[id]', params: { id: classId, sekme: 'odevler' } });
    } catch (err) {
      setErrors([`Ödev kaydedilemedi: ${(err as Error)?.message ?? err}`]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: tur === 'video' ? 'Video ödevi' : 'Yazılı ödev' }} />
      <Muted>
        {tur === 'video'
          ? 'Öğrenci videoyu izler; video, seçtiğiniz anlarda durup soruyu sorar. Puan kendiliğinden hesaplanır.'
          : 'Öğrenciler cevaplarını yazar; siz her soruya puan ve geri bildirim verirsiniz. Not, not defterine düşer.'}
      </Muted>

      <Text style={s.label}>Sınıf</Text>
      <View style={s.row}>
        {classes.map((c) => (
          <Chip key={c.id} label={c.name} on={classId === c.id} onPress={() => setClassId(c.id)} />
        ))}
        {!classes.length ? <Muted>Önce bir sınıf açın.</Muted> : null}
      </View>
      <Text style={s.label}>Başlık</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        placeholder={tur === 'video' ? 'ör. Fotosentez videosu' : 'ör. Paragraf yorumlama'}
        placeholderTextColor={t.c.textFaint}
        style={s.input}
      />
      <Text style={s.label}>Ders</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {SUBJECTS.map((x) => (
          <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} />
        ))}
      </ScrollView>
      <Text style={s.label}>Son gün</Text>
      <View style={s.row}>
        {DUE.map((d) => (
          <Chip key={d.label} label={d.label} on={due === d.days} onPress={() => setDue(d.days)} />
        ))}
      </View>

      {tur === 'yazili' ? (
        <>
          <View style={s.headRow}>
            <Text style={[s.label, { flex: 1 }]}>
              Sorular ({prompts.length}/{WRITTEN_MAX_PROMPTS})
            </Text>
            <Text style={[s.label, { color: total === WRITTEN_MAX_TOTAL ? t.c.success : t.c.warning }]}>
              Toplam {total}/{WRITTEN_MAX_TOTAL}
            </Text>
          </View>
          {prompts.map((p, i) => (
            <Card key={i}>
              <View style={s.headRow}>
                <Text style={[s.h4, { flex: 1 }]}>{i + 1}. soru</Text>
                <PressableScale onPress={() => move(i, -1)} disabled={i === 0} accessibilityLabel="Yukarı">
                  <Ionicons name="arrow-up" size={18} color={i === 0 ? t.c.textFaint : t.c.text} />
                </PressableScale>
                <PressableScale
                  onPress={() => move(i, 1)}
                  disabled={i === prompts.length - 1}
                  accessibilityLabel="Aşağı">
                  <Ionicons name="arrow-down" size={18} color={i === prompts.length - 1 ? t.c.textFaint : t.c.text} />
                </PressableScale>
                {prompts.length > 1 ? (
                  <PressableScale
                    onPress={() => setPrompts(prompts.filter((_, j) => j !== i))}
                    accessibilityLabel="Sil">
                    <Ionicons name="trash-outline" size={18} color={t.c.danger} />
                  </PressableScale>
                ) : null}
              </View>
              <TextInput
                value={p.prompt}
                onChangeText={(v) => setPrompt(i, { prompt: v })}
                multiline
                maxLength={1000}
                placeholder="Soruyu yazın"
                placeholderTextColor={t.c.textFaint}
                style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
              />
              <View style={s.headRow}>
                <Text style={s.small}>Puan</Text>
                <TextInput
                  value={String(p.points ?? '')}
                  onChangeText={(v) => setPrompt(i, { points: Number(v.replace(/\D/g, '')) || 0 })}
                  keyboardType="number-pad"
                  maxLength={3}
                  style={[s.input, { width: 72, textAlign: 'center' }]}
                />
              </View>
            </Card>
          ))}
          <View style={s.row}>
            <Button
              label="Soru ekle"
              icon="add"
              variant="ghost"
              disabled={prompts.length >= WRITTEN_MAX_PROMPTS}
              onPress={addPrompt}
            />
            <Button
              label="Puanı eşit dağıt"
              variant="ghost"
              onPress={() => {
                const pts = evenPoints(prompts.length);
                setPrompts(prompts.map((p, i) => ({ ...p, points: pts[i] })));
              }}
            />
          </View>
        </>
      ) : (
        <>
          <Text style={s.label}>YouTube bağlantısı</Text>
          <TextInput
            value={videoUrl}
            onChangeText={setVideoUrl}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://youtu.be/..."
            placeholderTextColor={t.c.textFaint}
            style={s.input}
          />
          {videoUrl.trim() && !video ? <Text style={s.err}>Bu bir YouTube video bağlantısı değil.</Text> : null}
          {video ? (
            <View style={s.player}>
              <WebView
                source={{
                  html: `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#000;height:100%}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="${embedUrl(video)}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`,
                  baseUrl: 'https://school.odivon.com',
                }}
                allowsFullscreenVideo
                mediaPlaybackRequiresUserAction
              />
            </View>
          ) : null}
          <Muted>
            Videoyu izleyip soru sormak istediğiniz anı (dk:sn) her sorunun yanına yazın. Boş bırakılan soru video
            bitince gelir.
          </Muted>
          {items.map((q, i) => (
            <Card key={i}>
              <View style={s.headRow}>
                <Text style={[s.h4, { flex: 1 }]}>{i + 1}. soru</Text>
                {items.length > 1 ? (
                  <PressableScale
                    onPress={() => {
                      setItems(items.filter((_, j) => j !== i));
                      setStops(stops.filter((_, j) => j !== i));
                    }}
                    accessibilityLabel="Sil">
                    <Ionicons name="trash-outline" size={18} color={t.c.danger} />
                  </PressableScale>
                ) : null}
              </View>
              <View style={s.headRow}>
                <Text style={s.small}>Duracağı an</Text>
                <TextInput
                  value={stops[i] ?? ''}
                  onChangeText={(v) => setStops((l) => l.map((x, j) => (j === i ? v : x)))}
                  placeholder="1:30"
                  keyboardType="numbers-and-punctuation"
                  placeholderTextColor={t.c.textFaint}
                  style={[s.input, { width: 90, textAlign: 'center' }]}
                />
              </View>
              {stopErr(stops[i] ?? '') ? <Text style={s.err}>{stopErr(stops[i] ?? '')}</Text> : null}
              <TextInput
                value={q.prompt}
                onChangeText={(v) => setItem(i, { prompt: v })}
                multiline
                placeholder="Soru"
                placeholderTextColor={t.c.textFaint}
                style={[s.input, { minHeight: 56, textAlignVertical: 'top' }]}
              />
              {q.options.map((o, k) => (
                <View key={k} style={s.headRow}>
                  <PressableScale
                    onPress={() => setItem(i, { correctIndex: k })}
                    accessibilityLabel={`${LETTERS[k]} doğru cevap`}
                    style={[
                      s.letter,
                      q.correctIndex === k ? { backgroundColor: t.c.success, borderColor: t.c.success } : null,
                    ]}>
                    <Text style={[s.letterText, q.correctIndex === k ? { color: '#fff' } : null]}>{LETTERS[k]}</Text>
                  </PressableScale>
                  <TextInput
                    value={o}
                    onChangeText={(v) => setItem(i, { options: q.options.map((x, j) => (j === k ? v : x)) })}
                    placeholder={`${LETTERS[k]} şıkkı`}
                    placeholderTextColor={t.c.textFaint}
                    style={[s.input, { flex: 1 }]}
                  />
                </View>
              ))}
              <Muted>Doğru şıkkın harfine dokunun.</Muted>
            </Card>
          ))}
          <Button
            label="Soru ekle"
            icon="add"
            variant="ghost"
            disabled={items.length >= VIDEO_MAX_QUESTIONS}
            onPress={() => {
              setItems([...items, blankItem()]);
              setStops([...stops, '']);
            }}
          />
        </>
      )}

      {errors.length ? (
        <Card style={{ backgroundColor: t.c.dangerSoft }}>
          {errors.map((e) => (
            <Text key={e} style={s.err}>
              • {e}
            </Text>
          ))}
        </Card>
      ) : null}
      <Button label="Ödevi ver" icon="send" busy={busy} onPress={save} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  label: { fontSize: font.small, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  h4: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '700' },
  err: { fontSize: font.small, color: t.c.danger, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
  player: { aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' },
  letter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '900', color: t.c.text },
}));
