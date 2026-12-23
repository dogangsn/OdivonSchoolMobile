import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Chips, Stepper, useStyles } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { NoteDetail, NoteSummary, noteDetail, noteIndex } from '@/lib/notebook';
import type { EducationLevel } from '@/shared/models/test-category';
import {
  PlanRow,
  buildAnnualPlan,
  mondayOf,
  planToWordHtml,
  shortDay,
  suggestedWeeklyHours,
} from '@/shared/tools/annual-plan';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const LEVELS: { id: EducationLevel; title: string }[] = [
  { id: 'ilkokul', title: 'İlkokul' },
  { id: 'ortaokul', title: 'Ortaokul' },
  { id: 'lise', title: 'Lise' },
];

const KEY = 'odivon_evrak_info';

/** 2026-2027 için tahmini tatil haftaları; öğretmen gerçek takvime göre düzenler (web ile aynı). */
const DEFAULT_HOLIDAYS = [
  { monday: '2026-11-09', label: '1. ara tatil' },
  { monday: '2027-01-25', label: 'Yarıyıl tatili' },
  { monday: '2027-02-01', label: 'Yarıyıl tatili' },
  { monday: '2027-03-22', label: '2. ara tatil' },
];

interface Holiday {
  monday: string;
  label: string;
}

const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v + 'T00:00:00').getTime());

/** /evraklar: Yıllık plan oluşturucu. Temalar ders saatine göre haftalara dağılır; yazdır / PDF. */
export default function AnnualPlanScreen() {
  const t = useTheme();
  const s = useStyles();
  const x = useLocal();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [index, setIndex] = useState<NoteSummary[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [level, setLevel] = useState<EducationLevel>('ilkokul');
  const [grade, setGrade] = useState(1);
  const [subject, setSubject] = useState('');
  const [themes, setThemes] = useState<NoteDetail[]>([]);
  const [loading, setLoading] = useState(false);

  const [school, setSchool] = useState('');
  const [teacher, setTeacher] = useState('');
  const [year, setYear] = useState('2026-2027');
  const [start, setStart] = useState('2026-09-14');
  const [startText, setStartText] = useState('2026-09-14');
  const [weeks, setWeeks] = useState(36);
  const [weeklyHours, setWeeklyHours] = useState<number | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>(DEFAULT_HOLIDAYS);
  const [holidayText, setHolidayText] = useState<string[]>(DEFAULT_HOLIDAYS.map((h) => h.monday));

  useEffect(() => {
    noteIndex()
      .then(setIndex)
      .catch(() => setLoadError(true));
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const info = JSON.parse(raw || '{}') as { school?: string; teacher?: string };
        if (info.school) setSchool(String(info.school).slice(0, 120));
        if (info.teacher) setTeacher(String(info.teacher).slice(0, 120));
        else if (profile?.displayName) setTeacher(profile.displayName);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveInfo = (next: { school: string; teacher: string }) => {
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  };

  const grades = useMemo(
    () => [...new Set(index.filter((r) => r.level === level).map((r) => r.grade))].sort((a, b) => a - b),
    [index, level]
  );
  const subjects = useMemo(
    () =>
      [...new Set(index.filter((r) => r.level === level && r.grade === grade).map((r) => r.subject))].sort((a, b) =>
        a.localeCompare(b, 'tr')
      ),
    [index, level, grade]
  );

  // Kademe / sınıf değişince geçerli seçimde kal.
  useEffect(() => {
    if (grades.length && !grades.includes(grade)) setGrade(grades[0]);
  }, [grades, grade]);
  useEffect(() => {
    if (subjects.length && !subjects.includes(subject)) setSubject(subjects[0]);
  }, [subjects, subject]);

  useEffect(() => {
    if (!subject) return;
    let alive = true;
    setLoading(true);
    const rows = index.filter((n) => n.grade === grade && n.subject === subject && n.level === level);
    Promise.all(rows.map((r) => noteDetail(r.slug)))
      .then((list) => {
        if (alive) setThemes(list.filter((d): d is NoteDetail => !!d).sort((a, b) => a.order - b.order));
      })
      .catch(() => alive && setLoadError(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [index, level, grade, subject]);

  const planThemes = useMemo(
    () =>
      themes.map((th) => ({
        order: th.order,
        title: th.title,
        hours: th.hours,
        keyConcepts: th.keyConcepts,
        outcomes: th.outcomes,
      })),
    [themes]
  );
  const suggested = suggestedWeeklyHours(planThemes, weeks);
  const hours = weeklyHours ?? suggested;
  const totalHours = themes.reduce((n, th) => n + (th.hours ?? 0), 0);

  const rows = useMemo<PlanRow[]>(
    () =>
      planThemes.length
        ? buildAnnualPlan(planThemes, {
            start,
            teachingWeeks: weeks,
            weeklyHours: hours,
            holidays: holidays.map((h) => h.monday),
            holidayLabels: Object.fromEntries(holidays.map((h) => [mondayOf(h.monday), h.label])),
          })
        : [],
    [planThemes, start, weeks, hours, holidays]
  );

  const setHoliday = (i: number, patch: Partial<Holiday>) =>
    setHolidays((list) => list.map((h, k) => (k === i ? { ...h, ...patch } : h)));

  const addHoliday = () => {
    const monday = mondayOf(start);
    setHolidays((h) => [...h, { monday, label: 'Tatil' }]);
    setHolidayText((h) => [...h, monday]);
  };
  const removeHoliday = (i: number) => {
    setHolidays((h) => h.filter((_, k) => k !== i));
    setHolidayText((h) => h.filter((_, k) => k !== i));
  };

  const print = async () => {
    const html = planToWordHtml(rows, {
      title: `${grade}. Sınıf ${subject} Yıllık Plan`,
      school: school || 'Okul Adı',
      teacher,
      year,
      subject,
      grade,
    });
    try {
      await Print.printAsync({ html, orientation: Print.Orientation.landscape });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (!/cancel/i.test(msg))
        showDialog('Yazdırılamadı', 'Yazdırma penceresi açılamadı.', undefined, { tone: 'warning', icon: 'print' });
    }
  };

  const field = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts: { placeholder?: string; bad?: boolean } = {}
  ) => (
    <View style={{ gap: 4 }}>
      <Text style={x.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={opts.placeholder}
        placeholderTextColor={t.c.textFaint}
        style={[s.input, opts.bad && { borderColor: t.c.danger }]}
        maxLength={120}
      />
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Yıllık plan' }} />
      <Muted>
        Sınıfı ve dersi seç; temalar ders saatlerine göre haftalara, kazanımlar da temanın haftalarına otomatik
        dağıtılsın. Yazdır ya da PDF olarak kaydet.
      </Muted>

      {loadError ? (
        <Card>
          <Text style={{ color: t.c.danger, fontWeight: '700' }}>
            Müfredat yüklenemedi. İnternetini kontrol edip tekrar dene.
          </Text>
        </Card>
      ) : null}

      <Card style={{ gap: space.md }}>
        <Text style={s.cardTitle}>1. Ders</Text>
        <Chips>
          {LEVELS.map((l) => (
            <Chip key={l.id} label={l.title} on={level === l.id} onPress={() => setLevel(l.id)} />
          ))}
        </Chips>
        {!index.length && !loadError ? <ActivityIndicator color={t.c.primary} /> : null}
        {grades.length ? (
          <Chips>
            {grades.map((g) => (
              <Chip key={g} label={`${g}. sınıf`} on={grade === g} onPress={() => setGrade(g)} />
            ))}
          </Chips>
        ) : null}
        {subjects.length ? (
          <Chips>
            {subjects.map((sub) => (
              <Chip key={sub} label={sub} on={subject === sub} onPress={() => setSubject(sub)} />
            ))}
          </Chips>
        ) : null}
      </Card>

      <Card style={{ gap: space.md }}>
        <Text style={s.cardTitle}>2. Okul bilgileri</Text>
        {field(
          'Okul adı',
          school,
          (v) => {
            setSchool(v);
            saveInfo({ school: v, teacher });
          },
          { placeholder: 'Örn. Atatürk İlkokulu' }
        )}
        {field('Öğretmen', teacher, (v) => {
          setTeacher(v);
          saveInfo({ school, teacher: v });
        })}
        {field('Eğitim-öğretim yılı', year, setYear)}
      </Card>

      <Card style={{ gap: space.md }}>
        <Text style={s.cardTitle}>3. Takvim</Text>
        {field(
          'İlk ders günü (YYYY-AA-GG)',
          startText,
          (v) => {
            setStartText(v);
            if (isDay(v)) setStart(v);
          },
          { bad: !isDay(startText) }
        )}
        <Stepper label="Ders haftası" value={weeks} min={1} max={52} onChange={setWeeks} />
        <Stepper label="Haftalık ders saati" value={hours} min={1} max={40} onChange={(v) => setWeeklyHours(v)} />
        <Text style={s.small}>
          Programdaki toplam {totalHours} saate göre önerilen: {suggested}
          {weeklyHours !== null ? (
            <Text style={s.link} onPress={() => setWeeklyHours(null)}>
              {'  '}Öneriye dön
            </Text>
          ) : null}
        </Text>

        <View style={{ gap: space.sm }}>
          <Text style={x.label}>Tatil haftaları</Text>
          <Text style={s.small}>Tarihler tahminidir; okulunuzun takvimine göre düzenleyin.</Text>
          {holidays.map((h, i) => (
            <View key={i} style={x.holiday}>
              <TextInput
                value={holidayText[i] ?? h.monday}
                onChangeText={(v) => {
                  setHolidayText((list) => list.map((d, k) => (k === i ? v : d)));
                  if (isDay(v)) setHoliday(i, { monday: mondayOf(v) });
                }}
                style={[s.input, x.date, !isDay(holidayText[i] ?? h.monday) && { borderColor: t.c.danger }]}
                maxLength={10}
              />
              <TextInput
                value={h.label}
                onChangeText={(v) => setHoliday(i, { label: v.slice(0, 40) })}
                style={[s.input, { flex: 1, minWidth: 0 }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tatili sil"
                hitSlop={8}
                onPress={() => removeHoliday(i)}>
                <Ionicons name="close-circle" size={24} color={t.c.textMuted} />
              </Pressable>
            </View>
          ))}
          <Button label="Tatil haftası ekle" icon="add" variant="ghost" onPress={addHoliday} />
        </View>
      </Card>

      <Button label="Yazdır / PDF kaydet" icon="print-outline" disabled={!rows.length} onPress={() => void print()} />

      <Card style={{ gap: space.sm }}>
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>
          {year} Eğitim-Öğretim Yılı {school || 'Okul Adı'}
        </Text>
        <Text style={[s.small, { textAlign: 'center' }]}>
          {grade}. Sınıf {subject} Dersi Ünitelendirilmiş Yıllık Planı
        </Text>
        {loading ? (
          <ActivityIndicator color={t.c.primary} />
        ) : !rows.length ? (
          <Muted>Bu ders için tema bulunamadı.</Muted>
        ) : (
          rows.map((r) =>
            r.kind === 'holiday' ? (
              <View key={r.start} style={[x.row, { backgroundColor: t.c.warningSoft }]}>
                <Text style={x.when}>
                  {r.month} · {shortDay(r.start)} - {shortDay(r.end)}
                </Text>
                <Text style={x.theme}>🏖️ {r.label}</Text>
              </View>
            ) : (
              <View key={r.start} style={[x.row, r.week!.themeStart && { borderLeftColor: t.c.primary }]}>
                <Text style={x.when}>
                  {r.month} · {r.week!.week}. hafta · {shortDay(r.start)} - {shortDay(r.end)} · {r.week!.hours} saat
                </Text>
                <Text style={x.theme}>
                  {r.week!.themeOrder}. {r.week!.themeTitle}
                </Text>
                {r.week!.outcomes.length ? (
                  r.week!.outcomes.map((o) => (
                    <Text key={o.code} style={x.out}>
                      <Text style={{ fontWeight: '800' }}>{o.code}</Text> {o.text}
                    </Text>
                  ))
                ) : (
                  <Text style={x.out}>Tema etkinlikleri, tekrar ve değerlendirme</Text>
                )}
                {r.week!.keyConcepts.length ? (
                  <Text style={[x.out, { color: t.c.textMuted }]}>Kavramlar: {r.week!.keyConcepts.join(', ')}</Text>
                ) : null}
              </View>
            )
          )
        )}
      </Card>
    </ScrollView>
  );
}

const useLocal = makeStyles((t) => ({
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  holiday: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  date: { width: 124, paddingHorizontal: space.sm },
  row: {
    padding: space.sm,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: t.c.border,
    backgroundColor: t.c.background,
    gap: 2,
  },
  when: { fontSize: font.tiny, fontWeight: '800', color: t.c.textMuted },
  theme: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  out: { fontSize: font.tiny, color: t.c.text },
}));
