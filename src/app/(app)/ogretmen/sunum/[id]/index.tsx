import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { deckById, saveDeck } from '@/lib/presentation';
import { watchMyClasses } from '@/lib/teacher';
import { DECK_MAX_SLIDES, SLIDE_TYPES, blankSlide, safeImageUrl, validateDeck } from '@/shared/core/presentation';
import { SUBJECTS, type Classroom } from '@/shared/models/classroom';
import type { Slide, SlideType } from '@/shared/models/presentation';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const TYPE_OF = Object.fromEntries(SLIDE_TYPES.map((x) => [x.type, x]));

/** /ogretmen/sunum/:id ('yeni' = yeni): slayt düzenleyici + sınıfta sun. */
export default function DeckEditorScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [id, setId] = useState<string | null>(params.id && params.id !== 'yeni' ? String(params.id) : null);
  const [loading, setLoading] = useState(!!id);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Matematik');
  const [grade, setGrade] = useState(4);
  const [slides, setSlides] = useState<Slide[]>([blankSlide('text')]);
  const [current, setCurrent] = useState(0);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [presentClass, setPresentClass] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    deckById(id)
      .then((d) => {
        if (!d) return setErrors(['Sunum bulunamadı.']);
        setTitle(d.title);
        setSubject(d.subject);
        setGrade(d.grade);
        setSlides(d.slides.length ? d.slides : [blankSlide('text')]);
      })
      .catch(() => setErrors(['Sunum yüklenemedi.']))
      .finally(() => setLoading(false));
    // Yalnız ilk açılışta yüklenir; kaydedince id değişse de yeniden okunmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    return watchMyClasses(user.uid, setClasses, () => setClasses([]));
  }, [user?.uid]);

  const active = classes.filter((c) => !c.archived);
  const slide = slides[current] ?? slides[0];
  const patch = (p: Partial<Slide>) => setSlides((list) => list.map((x, j) => (j === current ? { ...x, ...p } : x)));

  function setType(type: SlideType) {
    const b = blankSlide(type);
    patch({
      type,
      options: b.options.length ? (slide.options.length >= 2 ? slide.options : b.options) : [],
      correctIndex: b.correctIndex === -1 ? -1 : Math.max(0, slide.correctIndex),
    });
  }

  function addSlide(type: SlideType) {
    if (slides.length >= DECK_MAX_SLIDES) return;
    const at = current + 1;
    setSlides((l) => [...l.slice(0, at), blankSlide(type), ...l.slice(at)]);
    setCurrent(at);
  }

  function duplicate() {
    if (slides.length >= DECK_MAX_SLIDES) return;
    const at = current + 1;
    setSlides((l) => [...l.slice(0, at), { ...slide, options: [...slide.options] }, ...l.slice(at)]);
    setCurrent(at);
  }

  function removeSlide() {
    if (slides.length <= 1) return;
    setSlides((l) => l.filter((_, j) => j !== current));
    setCurrent(Math.max(0, current - 1));
  }

  function move(d: -1 | 1) {
    const j = current + d;
    if (j < 0 || j >= slides.length) return;
    setSlides((l) => {
      const c = [...l];
      [c[current], c[j]] = [c[j], c[current]];
      return c;
    });
    setCurrent(j);
  }

  function removeOption(i: number) {
    if (slide.options.length <= 2) return;
    const ci = slide.correctIndex === i ? 0 : slide.correctIndex > i ? slide.correctIndex - 1 : slide.correctIndex;
    patch({ options: slide.options.filter((_, j) => j !== i), correctIndex: slide.type === 'quiz' ? ci : -1 });
  }

  async function save(): Promise<string | null> {
    if (!user) return null;
    const errs = validateDeck(title, slides);
    setErrors(errs);
    if (errs.length) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return null;
    }
    setSaving(true);
    try {
      const nid = await saveDeck(user.uid, { title, subject, grade, slides }, id ?? undefined);
      if (!id) {
        setId(nid);
        router.setParams({ id: nid });
      }
      setSavedAt(Date.now());
      return nid;
    } catch (err) {
      setErrors([`Kaydedilemedi: ${(err as Error)?.message ?? err}`]);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function present() {
    if (!presentClass) {
      setErrors(['Sunmak için bir sınıf seçin.']);
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const nid = await save();
    if (nid) router.push({ pathname: '/ogretmen/sunum/[id]/sun', params: { id: nid, sinif: presentClass } });
  }

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  }

  const withOptions = slide.type === 'quiz' || slide.type === 'poll';
  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: id ? 'Sunumu düzenle' : 'Yeni sunum' }} />
      {errors.length ? (
        <View style={[s.errBox, { backgroundColor: t.c.dangerSoft }]}>
          {errors.map((e) => (
            <Text key={e} style={[s.bold, { color: t.c.danger }]}>
              • {e}
            </Text>
          ))}
        </View>
      ) : savedAt ? (
        <Text style={[s.bold, { color: t.c.success }]}>✓ Kaydedildi.</Text>
      ) : null}

      <Card>
        <TextInput
          value={title}
          onChangeText={setTitle}
          maxLength={120}
          placeholder="Sunum adı, ör. Kesirlerle tanışalım"
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { fontWeight: '800' }]}
          accessibilityLabel="Sunum adı"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {SUBJECTS.map((x) => (
            <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {GRADES.map((g) => (
            <Chip key={g} label={`${g}. sınıf`} on={grade === g} onPress={() => setGrade(g)} />
          ))}
        </ScrollView>
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {slides.map((x, i) => (
          <PressableScale
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1}. slayt`}
            accessibilityState={{ selected: i === current }}
            onPress={() => setCurrent(i)}
            style={[s.thumb, i === current && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
            <Text style={s.thumbNo}>
              {i + 1} {TYPE_OF[x.type]?.icon}
            </Text>
            <Text style={s.thumbText} numberOfLines={2}>
              {x.title || x.body || 'Boş slayt'}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>

      <Card>
        <View style={s.rowBetween}>
          <Text style={s.h3}>
            {current + 1}. slayt · {TYPE_OF[slide.type]?.label}
          </Text>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            <IconBtn icon="chevron-back" label="Sola taşı" onPress={() => move(-1)} />
            <IconBtn icon="chevron-forward" label="Sağa taşı" onPress={() => move(1)} />
            <IconBtn icon="copy-outline" label="Çoğalt" onPress={duplicate} />
            <IconBtn icon="trash-outline" label="Slaytı sil" danger onPress={removeSlide} />
          </View>
        </View>
        <View style={s.wrap}>
          {SLIDE_TYPES.map((x) => (
            <Chip
              key={x.type}
              label={`${x.icon} ${x.label}`}
              on={slide.type === x.type}
              onPress={() => setType(x.type)}
            />
          ))}
        </View>
        <Muted>{TYPE_OF[slide.type]?.hint}</Muted>
        <Text style={s.label}>Başlık</Text>
        <TextInput
          value={slide.title}
          onChangeText={(v) => patch({ title: v })}
          maxLength={120}
          placeholder={slide.type === 'text' ? 'Slayt başlığı' : 'Soru'}
          placeholderTextColor={t.c.textFaint}
          style={s.input}
          accessibilityLabel="Slayt başlığı"
        />
        <Text style={s.label}>Metin</Text>
        <TextInput
          value={slide.body}
          onChangeText={(v) => patch({ body: v })}
          maxLength={1500}
          multiline
          placeholder="Açıklama, anlatım metni ya da yönerge"
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
          accessibilityLabel="Slayt metni"
        />
        <Text style={s.label}>Görsel bağlantısı (https://)</Text>
        <TextInput
          value={slide.imageUrl}
          onChangeText={(v) => patch({ imageUrl: v })}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://…"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
          accessibilityLabel="Görsel bağlantısı"
        />
        {slide.imageUrl.trim() ? (
          safeImageUrl(slide.imageUrl) ? (
            <Image source={{ uri: safeImageUrl(slide.imageUrl) }} style={s.preview} contentFit="contain" />
          ) : (
            <Text style={[s.bold, { color: t.c.warning }]}>Bağlantı https:// ile başlamalı.</Text>
          )
        ) : null}
        {withOptions ? (
          <>
            <Text style={s.label}>Seçenekler{slide.type === 'quiz' ? ' (doğru olana dokunun)' : ''}</Text>
            {slide.options.map((o, i) => (
              <View key={i} style={s.optRow}>
                <PressableScale
                  accessibilityRole={slide.type === 'quiz' ? 'radio' : 'text'}
                  accessibilityState={{ selected: slide.type === 'quiz' && slide.correctIndex === i }}
                  disabled={slide.type !== 'quiz'}
                  onPress={() => patch({ correctIndex: i })}
                  style={[
                    s.letter,
                    slide.type === 'quiz' && slide.correctIndex === i && { backgroundColor: t.c.success },
                  ]}>
                  {slide.type === 'quiz' && slide.correctIndex === i ? (
                    <Ionicons name="checkmark" size={18} color="#fff" />
                  ) : (
                    <Text style={s.letterText}>{LETTERS[i]}</Text>
                  )}
                </PressableScale>
                <TextInput
                  value={o}
                  onChangeText={(v) => patch({ options: slide.options.map((x, j) => (j === i ? v : x)) })}
                  maxLength={120}
                  placeholder={`${LETTERS[i]} seçeneği`}
                  placeholderTextColor={t.c.textFaint}
                  style={[s.input, { flex: 1 }]}
                  accessibilityLabel={`${LETTERS[i]} seçeneği`}
                />
                {slide.options.length > 2 ? (
                  <IconBtn icon="close" label="Seçeneği sil" danger onPress={() => removeOption(i)} />
                ) : null}
              </View>
            ))}
            {slide.options.length < 6 ? (
              <PressableScale
                accessibilityRole="button"
                onPress={() => patch({ options: [...slide.options, ''] })}
                style={s.small}>
                <Text style={s.smallText}>+ Seçenek ekle</Text>
              </PressableScale>
            ) : null}
          </>
        ) : null}
      </Card>

      <Text style={s.label}>
        Sonrasına slayt ekle ({slides.length}/{DECK_MAX_SLIDES})
      </Text>
      <View style={s.wrap}>
        {SLIDE_TYPES.map((x) => (
          <PressableScale key={x.type} accessibilityRole="button" onPress={() => addSlide(x.type)} style={s.small}>
            <Text style={s.smallText}>
              + {x.icon} {x.label}
            </Text>
          </PressableScale>
        ))}
      </View>

      <Card>
        <Text style={s.h3}>Sınıfta sun</Text>
        {active.length ? (
          <View style={s.wrap}>
            {active.map((c) => (
              <Chip key={c.id} label={c.name} on={presentClass === c.id} onPress={() => setPresentClass(c.id)} />
            ))}
          </View>
        ) : (
          <Muted>Sunmak için önce bir sınıf açın.</Muted>
        )}
        <Muted>Öğrenciler panellerindeki “Canlı ders” bandından katılır. Telefonunuzla slaytları ilerletirsiniz.</Muted>
        <Button label="Sınıfta sun" icon="play" disabled={saving} onPress={present} />
      </Card>
      <Button variant="ghost" label="Kaydet" icon="save-outline" busy={saving} onPress={() => void save()} />
    </ScrollView>
  );
}

function IconBtn({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.iconBtn}>
      <Ionicons name={icon} size={18} color={danger ? t.c.danger : t.c.textMuted} />
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text, flexShrink: 1 },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  bold: { fontWeight: '800', fontSize: font.small },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  errBox: { borderRadius: radius.md, padding: space.md, gap: 4 },
  input: {
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
    minWidth: 0,
  },
  thumb: {
    width: 108,
    height: 72,
    padding: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    gap: 2,
  },
  thumbNo: { fontWeight: '900', fontSize: 12, color: t.c.primary },
  thumbText: { fontWeight: '600', fontSize: 11, color: t.c.text },
  preview: { width: '100%', height: 160, borderRadius: radius.md, backgroundColor: t.c.border },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  letter: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '900', color: t.c.primary },
  small: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: t.c.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smallText: { fontWeight: '800', fontSize: 12, color: t.c.primary },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17 },
}));
