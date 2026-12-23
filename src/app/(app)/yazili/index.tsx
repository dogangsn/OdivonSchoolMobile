import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import {
  buildYaziliDraft,
  createYazili,
  loadYaziliCategories,
  rememberSchool,
  removeYazili,
  savedSchool,
  yaziliHistory,
  type YaziliRow,
} from '@/lib/yazili';
import { schoolYear } from '@/shared/core/paper-exam';
import { YAZILI_MAX_ITEMS, gradeBand, yaziliDefaults, yaziliTerms, type YaziliDraft } from '@/shared/core/yazili';
import type { TestCategory } from '@/shared/models/test-category';
import { font, pctColor, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Field, ListRow, Muted, PressableScale, SectionTitle } from '@/ui';
import { showDialog } from '@/ui/dialog';

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const TERMS = yaziliTerms(schoolYear());

/** Okul Yazılısı (web /yazili): ders + ünite seç, taslağı gör, kağıt görünümünde sınava gir. */
export default function YaziliHub() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const uid = profile?.uid;
  const own = profile?.grade ?? -1;

  const [grade, setGradeState] = useState<number>(-1);
  const [cats, setCats] = useState<TestCategory[]>([]);
  const [catsLoading, setCatsLoading] = useState(false);
  const [subject, setSubject] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [testCount, setTestCount] = useState(10);
  const [klasikCount, setKlasikCount] = useState(5);
  const [minutes, setMinutes] = useState(40);
  const [term, setTerm] = useState(TERMS[0]);
  const [school, setSchool] = useState('');
  const [draft, setDraft] = useState<YaziliDraft | null>(null);
  const [building, setBuilding] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<YaziliRow[] | null>(null);

  const setGrade = useCallback(async (g: number) => {
    setGradeState(g);
    setSubject(null);
    setSelected(new Set());
    setDraft(null);
    setCats([]);
    setError(null);
    if (g < 1) return;
    const d = yaziliDefaults(g);
    setTestCount(d.test);
    setKlasikCount(d.klasik);
    setMinutes(d.minutes);
    setCatsLoading(true);
    try {
      setCats(await loadYaziliCategories(g));
    } catch {
      setError('Üniteler yüklenemedi. İnternet bağlantını kontrol et.');
    } finally {
      setCatsLoading(false);
    }
  }, []);

  useEffect(() => {
    void setGrade(own >= 1 && own <= 12 ? own : -1);
    savedSchool().then((v) => setSchool(v || profile?.school || ''));
    // Yalnız ilk açılışta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      yaziliHistory(uid)
        .then(setHistory)
        .catch(() => setHistory([]));
    }, [uid])
  );

  const subjects = useMemo(() => [...new Set(cats.map((c) => c.subject))], [cats]);
  const units = useMemo(() => cats.filter((c) => c.subject === subject), [cats, subject]);
  const selectedUnits = units.filter((c) => selected.has(c.id));
  const total = testCount + klasikCount;
  const active = (history ?? []).filter((h) => h.status !== 'graded');
  const done = (history ?? []).filter((h) => h.status === 'graded');

  function pickSubject(x: string) {
    setSubject(x);
    // Okulda 1. yazılı genelde ilk üniteleri kapsar: ilk ikisi hazır seçili gelsin.
    setSelected(
      new Set(
        cats
          .filter((c) => c.subject === x)
          .slice(0, 2)
          .map((c) => c.id)
      )
    );
    setDraft(null);
    setError(null);
  }

  function toggleUnit(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
    setDraft(null);
  }

  async function makeDraft() {
    if (!uid || !selectedUnits.length || building || total < 1) return;
    setBuilding(true);
    setError(null);
    try {
      const d = await buildYaziliDraft(selectedUnits, uid, testCount, klasikCount);
      if (d.items.length < Math.min(5, total)) {
        setError(
          `Seçtiğin ünitelerde henüz yeterli soru yok (${d.items.length}/${total}). Başka ünite ekle ya da soru sayısını azalt.`
        );
        setDraft(null);
        return;
      }
      setDraft(d);
    } catch {
      setError('Sınav taslağı hazırlanamadı. Tekrar dene.');
    } finally {
      setBuilding(false);
    }
  }

  async function start() {
    if (!uid || !draft || grade < 1 || starting) return;
    setStarting(true);
    rememberSchool(school.trim());
    try {
      const id = await createYazili(
        uid,
        {
          title: `${subject} Yazılısı`.slice(0, 80),
          term,
          school: school.trim().slice(0, 80),
          grade,
          subject: subject ?? '',
          minutes,
        },
        draft
      );
      setDraft(null);
      router.push({ pathname: '/yazili/[id]', params: { id } });
    } catch {
      setError('Sınav kağıdı kaydedilemedi. Tekrar dene.');
    } finally {
      setStarting(false);
    }
  }

  function remove(row: YaziliRow) {
    if (!uid) return;
    showDialog('Yazılı silinsin mi?', row.title, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await removeYazili(uid, row.id).catch(() => undefined);
          setHistory((l) => (l ?? []).filter((h) => h.id !== row.id));
        },
      },
    ]);
  }

  const date = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const pointsOf = (items: { points: number }[]) => items.reduce((n, i) => n + i.points, 0);
  const dTest = draft?.items.filter((i) => i.type === 'test') ?? [];
  const dKlasik = draft?.items.filter((i) => i.type === 'klasik') ?? [];

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </PressableScale>
  );

  const Stepper = ({
    label,
    value,
    min,
    max,
    step = 1,
    unit,
    onChange,
  }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    onChange: (v: number) => void;
  }) => (
    <View style={s.stepRow}>
      <Text style={s.stepLabel}>{label}</Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${label} azalt`}
        onPress={() => onChange(Math.max(min, value - step))}
        style={s.stepBtn}>
        <Ionicons name="remove" size={18} color={t.c.primary} />
      </PressableScale>
      <Text style={s.stepValue}>
        {value}
        {unit ? ` ${unit}` : ''}
      </Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${label} artır`}
        onPress={() => onChange(Math.min(max, value + step))}
        style={s.stepBtn}>
        <Ionicons name="add" size={18} color={t.c.primary} />
      </PressableScale>
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Okuldaki yazılı kağıdı gibi: test ve klasik sorular, süre, 100 üzerinden not. Klasikleri cevap anahtarıyla
        kendin puanlarsın.
      </Muted>

      {active.length ? (
        <>
          <SectionTitle>Devam eden</SectionTitle>
          {active.map((h, i) => (
            <ListRow
              key={h.id}
              index={i}
              title={h.title}
              subtitle={
                h.status === 'ready' ? 'Başlanmadı' : h.status === 'done' ? 'Puanlama bekliyor' : 'Devam ediyor'
              }
              leading={<Text style={{ fontSize: 26 }}>📝</Text>}
              onPress={() => router.push({ pathname: '/yazili/[id]', params: { id: h.id } })}
            />
          ))}
        </>
      ) : null}

      <SectionTitle>Sınıf</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {GRADES.map((g) => (
          <Chip key={g} label={`${g}. sınıf`} on={g === grade} onPress={() => void setGrade(g)} />
        ))}
      </ScrollView>
      {grade < 1 ? <Muted>Yazılıya hazırlanmak için sınıfını seç.</Muted> : null}
      {catsLoading ? <ActivityIndicator color={t.c.primary} /> : null}

      {subjects.length ? (
        <>
          <SectionTitle>Ders</SectionTitle>
          <View style={s.wrap}>
            {subjects.map((x) => (
              <Chip key={x} label={x} on={x === subject} onPress={() => pickSubject(x)} />
            ))}
          </View>
        </>
      ) : grade >= 1 && !catsLoading ? (
        <Muted>Bu sınıf için henüz ünite yok.</Muted>
      ) : null}

      {subject ? (
        <>
          <SectionTitle
            action={
              <PressableScale
                accessibilityRole="button"
                onPress={() => {
                  setSelected(new Set(selectedUnits.length === units.length ? [] : units.map((c) => c.id)));
                  setDraft(null);
                }}>
                <Text style={s.link}>{selectedUnits.length === units.length ? 'Hiçbiri' : 'Tümünü seç'}</Text>
              </PressableScale>
            }>
            Üniteler
          </SectionTitle>
          <Card>
            {units.map((c) => {
              const on = selected.has(c.id);
              return (
                <PressableScale
                  key={c.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleUnit(c.id)}
                  style={s.unitRow}>
                  <Ionicons
                    name={on ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={on ? t.c.primary : t.c.textFaint}
                  />
                  <Text style={s.unitText}>{c.topic}</Text>
                </PressableScale>
              );
            })}
          </Card>

          <Card>
            <Stepper
              label="Test sorusu"
              value={testCount}
              min={0}
              max={25}
              onChange={(v) => (setTestCount(v), setDraft(null))}
            />
            <Stepper
              label="Klasik soru"
              value={klasikCount}
              min={0}
              max={10}
              onChange={(v) => (setKlasikCount(v), setDraft(null))}
            />
            <Stepper label="Süre" value={minutes} min={10} max={120} step={5} unit="dk" onChange={setMinutes} />
            {total > YAZILI_MAX_ITEMS ? (
              <Text style={{ color: t.c.warning, fontWeight: '700' }}>En fazla {YAZILI_MAX_ITEMS} soru olabilir.</Text>
            ) : null}
          </Card>

          <SectionTitle>Sınav</SectionTitle>
          <View style={{ gap: space.sm }}>
            {TERMS.map((x) => (
              <PressableScale
                key={x}
                accessibilityRole="radio"
                accessibilityState={{ selected: x === term }}
                onPress={() => setTerm(x)}
                style={s.unitRow}>
                <Ionicons
                  name={x === term ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={x === term ? t.c.primary : t.c.textFaint}
                />
                <Text style={s.unitText}>{x.replace(/^\S+ Eğitim-Öğretim Yılı /, '')}</Text>
              </PressableScale>
            ))}
          </View>
          <Field
            label="Okul adı (kağıdın başında yazar)"
            value={school}
            onChangeText={setSchool}
            maxLength={80}
            placeholder="İsteğe bağlı"
          />

          {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}

          {draft ? (
            <Card>
              <Text style={s.cardTitle}>Sınav kağıdın hazır</Text>
              <Muted>{draft.units.map((u) => u.name).join(' · ')}</Muted>
              {dTest.length ? (
                <Text style={s.line}>
                  {dTest.length} test sorusu · {pointsOf(dTest)} puan
                </Text>
              ) : null}
              {dKlasik.length ? (
                <Text style={s.line}>
                  {dKlasik.length} klasik soru · {pointsOf(dKlasik)} puan
                </Text>
              ) : null}
              <Text style={s.line}>{minutes} dakika · toplam 100 puan</Text>
              {draft.movedToTest ? (
                <Muted>
                  Havuzda yeterli açık uçlu soru olmadığı için {draft.movedToTest} klasik soru teste çevrildi.
                </Muted>
              ) : null}
              {draft.fresh < draft.items.length ? (
                <Muted>{draft.items.length - draft.fresh} soruyu daha önce görmüştün.</Muted>
              ) : null}
              <Button label="Sınava başla" icon="play" busy={starting} onPress={start} />
              <Button variant="ghost" label="Yeni taslak" icon="refresh" onPress={makeDraft} disabled={building} />
            </Card>
          ) : (
            <Button
              label="Sınav kağıdını hazırla"
              icon="document-text"
              busy={building}
              disabled={!selectedUnits.length || total < 1 || total > YAZILI_MAX_ITEMS}
              onPress={makeDraft}
            />
          )}
        </>
      ) : null}

      {done.length ? (
        <>
          <SectionTitle>Geçmiş yazılılar</SectionTitle>
          {done.map((h, i) => {
            const band = h.result ? gradeBand(h.result.score, h.grade) : null;
            const score = h.result?.score ?? 0;
            return (
              <ListRow
                key={h.id}
                index={i}
                title={h.title}
                subtitle={`${date(h.createdAt)} · ${h.grade}. sınıf${band ? ` · ${band.label}` : ''}`}
                leading={
                  <View style={[s.score, { borderColor: pctColor(t, score) }]}>
                    <Text style={[s.scoreText, { color: pctColor(t, score) }]}>{score}</Text>
                  </View>
                }
                trailing={
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Sil"
                    onPress={() => remove(h)}
                    style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={18} color={t.c.textFaint} />
                  </PressableScale>
                }
                onPress={() => router.push({ pathname: '/yazili/[id]', params: { id: h.id } })}
              />
            );
          })}
        </>
      ) : null}
      {history === null ? <ActivityIndicator color={t.c.primary} /> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small },
  unitRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 },
  unitText: { flex: 1, fontSize: font.body, color: t.c.text, fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  stepLabel: { flex: 1, fontSize: font.body, fontWeight: '700', color: t.c.text },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 56, textAlign: 'center', fontSize: font.body, fontWeight: '900', color: t.c.text },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  line: { fontSize: font.body, fontWeight: '700', color: t.c.text },
  score: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  scoreText: { fontSize: 16, fontWeight: '900' },
}));
