import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import { watchMyClasses } from '@/lib/teacher';
import {
  DAY_NAMES,
  emptyTimetable,
  isoDay,
  makeBells,
  MAX_SLOTS,
  nowInfo,
  planKey,
  prunePlans,
  validBells,
  weeklyCounts,
  type Bell,
  type Lesson,
  type Timetable,
} from '@/shared/core/timetable';
import type { Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, Segmented } from '@/ui';

type View_ = 'hafta' | 'zil' | 'plan';
const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** /ogretmen/ders-programi (web ile aynı belge: teacherTimetable/{uid}): zil saatleri, haftalık çizelge, şu anki ders, plan notları. */
export default function TeacherTimetableScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [tt, setTt] = useState<Timetable | null>(null);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [view, setView] = useState<View_>('hafta');
  const [day, setDay] = useState(() => Math.min(5, isoDay(new Date())));
  const [cell, setCell] = useState<{ day: number; slot: number } | null>(null);
  const [planDate, setPlanDate] = useState(localDate());
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, `teacherTimetable/${user.uid}`))
      .then((snap) => setTt(snap.exists() ? { ...emptyTimetable(), ...(snap.data() as Timetable) } : emptyTimetable()))
      .catch(() => setTt(emptyTimetable()));
    return watchMyClasses(user.uid, setClasses, () => setClasses([]));
  }, [user?.uid]);
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const change = (fn: (x: Timetable) => void) => {
    setTt((cur) => {
      if (!cur) return cur;
      const next = structuredClone(cur);
      fn(next);
      return next;
    });
    setDirty(true);
    setMsg(null);
  };

  const now = useMemo(() => (tt ? nowInfo(tt, clock) : null), [tt, clock]);
  const counts = useMemo(() => (tt ? weeklyCounts(tt) : []), [tt]);
  const bellErrors = useMemo(() => validBells(tt?.bells ?? []), [tt]);
  const days = tt && Object.keys(tt.week['6'] ?? {}).length ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  async function save() {
    if (!user || !tt) return;
    if (bellErrors.length) {
      setMsg({ ok: false, text: 'Zil saatlerini düzeltin: ' + bellErrors[0] });
      return;
    }
    setBusy(true);
    try {
      const d: Timetable = {
        bells: tt.bells,
        week: tt.week,
        plans: prunePlans(tt.plans, localDate()),
        updatedAt: Date.now(),
      };
      await setDoc(doc(db, `teacherTimetable/${user.uid}`), d);
      setDirty(false);
      setMsg({ ok: true, text: 'Ders programı kaydedildi.' });
    } catch (e) {
      setMsg({
        ok: false,
        text:
          (e as { code?: string })?.code === 'permission-denied'
            ? 'Kaydetme yetkiniz yok.'
            : 'Kaydedilemedi, tekrar deneyin.',
      });
    } finally {
      setBusy(false);
    }
  }

  if (!tt) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  }

  const nowText = (() => {
    if (!now) return '';
    const name = (l: Lesson | null) => (l ? `${l.label}${l.subject ? ` · ${l.subject}` : ''}` : 'boş saat');
    switch (now.state) {
      case 'ders':
        return `Şu an ${now.slot! + 1}. ders: ${name(now.lesson)} · ${now.minutesLeft} dk kaldı`;
      case 'teneffus':
        return `Teneffüs · ${now.minutesLeft} dk sonra ${now.slot! + 1}. ders: ${name(now.lesson)}`;
      case 'once':
        return `İlk ders ${now.minutesLeft} dk sonra: ${name(now.lesson)}`;
      case 'bitti':
        return 'Bugünkü dersler bitti.';
      default:
        return 'Bugün ders yok.';
    }
  })();

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled">
        <View style={[s.now, { backgroundColor: now?.state === 'ders' ? t.c.successSoft : t.c.primarySoft }]}>
          <Text style={[s.nowText, { color: now?.state === 'ders' ? t.c.success : t.c.primary }]}>🔔 {nowText}</Text>
        </View>
        <Segmented
          value={view}
          options={[
            { value: 'hafta', label: 'Haftalık' },
            { value: 'zil', label: 'Zil saatleri' },
            { value: 'plan', label: 'Günlük plan' },
          ]}
          onChange={setView}
        />

        {view === 'hafta' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <Chip
                  key={d}
                  label={`${DAY_NAMES[d - 1]} (${Object.keys(tt.week[String(d)] ?? {}).length})`}
                  on={day === d}
                  onPress={() => setDay(d)}
                />
              ))}
            </ScrollView>
            {tt.bells.map((b, i) => {
              const l = tt.week[String(day)]?.[String(i)] ?? null;
              const live = now?.state === 'ders' && now.slot === i && isoDay(clock) === day;
              return (
                <PressableScale
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={`${i + 1}. ders ${l ? l.label : 'boş'}, düzenle`}
                  onPress={() => setCell({ day, slot: i })}
                  style={[s.slot, live && { borderColor: t.c.success, borderWidth: 2 }]}>
                  <View style={s.slotNo}>
                    <Text style={s.slotNoText}>{i + 1}</Text>
                  </View>
                  <Text style={s.slotTime}>
                    {b.start}
                    {'\n'}
                    {b.end}
                  </Text>
                  <View style={{ flex: 1 }}>
                    {l ? (
                      <>
                        <Text style={s.slotLabel}>{l.label}</Text>
                        {l.subject ? <Text style={s.slotSub}>{l.subject}</Text> : null}
                      </>
                    ) : (
                      <Text style={s.slotEmpty}>+ Ders ekle</Text>
                    )}
                  </View>
                  {live ? <Text style={[s.slotSub, { color: t.c.success }]}>ŞİMDİ</Text> : null}
                </PressableScale>
              );
            })}
            {counts.length ? (
              <Card>
                <Text style={s.h}>Haftalık ders yükü: {counts.reduce((a, c) => a + c.count, 0)} saat</Text>
                <Text style={s.small}>{counts.map((c) => `${c.label}: ${c.count}`).join(' · ')}</Text>
              </Card>
            ) : null}
            {!days.includes(6) ? <Muted>Cumartesi dersin varsa Cumartesi'yi seçip ekleyebilirsin.</Muted> : null}
          </>
        ) : null}

        {view === 'zil' ? <Bells tt={tt} change={change} errors={bellErrors} /> : null}

        {view === 'plan' ? <Plans tt={tt} change={change} date={planDate} setDate={setPlanDate} /> : null}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + space.sm }]}>
        {msg ? <Text style={[s.small, { color: msg.ok ? t.c.success : t.c.danger }]}>{msg.text}</Text> : null}
        <Button
          label={dirty ? 'Kaydet' : 'Kaydedildi'}
          icon="save-outline"
          busy={busy}
          disabled={!dirty}
          onPress={save}
        />
      </View>

      {cell ? (
        <CellEditor
          lesson={tt.week[String(cell.day)]?.[String(cell.slot)] ?? null}
          title={`${DAY_NAMES[cell.day - 1]} · ${cell.slot + 1}. ders (${tt.bells[cell.slot]?.start})`}
          classes={classes}
          onClose={() => setCell(null)}
          onSave={(l, fillWeek) => {
            change((x) => {
              const targets = fillWeek && l ? [1, 2, 3, 4, 5] : [cell.day];
              for (const d of targets) {
                const dd = { ...(x.week[String(d)] ?? {}) };
                if (l) dd[String(cell.slot)] = l;
                else delete dd[String(cell.slot)];
                if (Object.keys(dd).length) x.week[String(d)] = dd;
                else delete x.week[String(d)];
              }
            });
            setCell(null);
          }}
        />
      ) : null}
    </View>
  );
}

function CellEditor({
  lesson,
  title,
  classes,
  onClose,
  onSave,
}: {
  lesson: Lesson | null;
  title: string;
  classes: Classroom[];
  onClose: () => void;
  onSave: (l: Lesson | null, fillWeek: boolean) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const [classId, setClassId] = useState(lesson?.classId ?? '');
  const [label, setLabel] = useState(lesson?.label ?? '');
  const [subject, setSubject] = useState(lesson?.subject ?? '');
  const build = (): Lesson | null => {
    const l = label.trim().slice(0, 40);
    const sub = subject.trim().slice(0, 40);
    return l || sub ? { classId, label: l || 'Ders', subject: sub } : null;
  };
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={s.sheet}>
        <Text style={s.h}>{title}</Text>
        {classes.length ? (
          <>
            <Text style={s.small}>Sınıfım</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {classes.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  on={classId === c.id}
                  onPress={() => {
                    setClassId(c.id);
                    setLabel(c.name);
                  }}
                />
              ))}
            </View>
          </>
        ) : null}
        <TextInput
          value={label}
          onChangeText={(v) => {
            setLabel(v);
            setClassId('');
          }}
          placeholder="Sınıf / grup (ör. 7-A)"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
          accessibilityLabel="Sınıf ya da grup adı"
        />
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Ders (ör. Matematik)"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
          accessibilityLabel="Ders adı"
        />
        <Button label="Kaydet" icon="checkmark" onPress={() => onSave(build(), false)} />
        <Button
          variant="ghost"
          label="Bu saati hafta içi her güne kopyala"
          icon="copy-outline"
          onPress={() => onSave(build(), true)}
        />
        {lesson ? (
          <Button variant="danger" label="Dersi sil" icon="trash-outline" onPress={() => onSave(null, false)} />
        ) : null}
      </View>
    </Modal>
  );
}

function Bells({
  tt,
  change,
  errors,
}: {
  tt: Timetable;
  change: (fn: (x: Timetable) => void) => void;
  errors: string[];
}) {
  const t = useTheme();
  const s = useStyles();
  const [count, setCount] = useState(String(tt.bells.length || 8));
  const [start, setStart] = useState(tt.bells[0]?.start ?? '08:30');
  const [lesson, setLesson] = useState('40');
  const [rest, setRest] = useState('10');
  const [lunchAfter, setLunchAfter] = useState('0');
  const [lunch, setLunch] = useState('40');
  const num = (v: string, d: number) => (Number.isFinite(+v) && +v > 0 ? +v : d);
  const field = (label: string, value: string, set: (v: string) => void, kb: 'numeric' | 'default' = 'numeric') => (
    <View style={{ flex: 1, minWidth: 90, gap: 4 }}>
      <Text style={s.small}>{label}</Text>
      <TextInput value={value} onChangeText={set} keyboardType={kb} style={s.input} accessibilityLabel={label} />
    </View>
  );
  return (
    <>
      <Card>
        <Text style={s.h}>Zil saatlerini oluştur</Text>
        <View style={s.fields}>
          {field('Ders sayısı', count, setCount)}
          {field('İlk ders', start, setStart, 'default')}
          {field('Ders (dk)', lesson, setLesson)}
          {field('Teneffüs (dk)', rest, setRest)}
          {field('Öğle arası şu dersten sonra (0 = yok)', lunchAfter, setLunchAfter)}
          {field('Öğle arası (dk)', lunch, setLunch)}
        </View>
        <Button
          variant="ghost"
          label="Saatleri oluştur"
          icon="time-outline"
          onPress={() => {
            const bells = makeBells(
              num(count, 8),
              start,
              num(lesson, 40),
              num(rest, 10),
              +lunchAfter || 0,
              num(lunch, 40)
            );
            change((x) => {
              x.bells = bells;
              for (const k of Object.keys(x.week)) {
                x.week[k] = Object.fromEntries(Object.entries(x.week[k]!).filter(([sl]) => +sl < bells.length));
                if (!Object.keys(x.week[k]!).length) delete x.week[k];
              }
            });
          }}
        />
      </Card>
      {tt.bells.map((b, i) => (
        <View key={i} style={s.bellRow}>
          <Text style={s.slotNoText}>{i + 1}.</Text>
          {(['start', 'end'] as (keyof Bell)[]).map((k) => (
            <TextInput
              key={k}
              value={b[k]}
              onChangeText={(v) => change((x) => (x.bells[i] = { ...x.bells[i]!, [k]: v }))}
              style={[s.input, { flex: 1 }]}
              accessibilityLabel={`${i + 1}. ders ${k === 'start' ? 'başlangıç' : 'bitiş'}`}
            />
          ))}
        </View>
      ))}
      {errors.length ? <Text style={[s.small, { color: t.c.danger }]}>{errors[0]}</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="Ders ekle"
            icon="add"
            disabled={tt.bells.length >= MAX_SLOTS}
            onPress={() =>
              change((x) => {
                const last = x.bells[x.bells.length - 1];
                let st = '08:30';
                if (last) {
                  const [h, m] = last.end.split(':').map(Number);
                  const v = (h ?? 8) * 60 + (m ?? 0) + 10;
                  st = `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
                }
                x.bells.push(makeBells(1, st, 40)[0]!);
              })
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            variant="ghost"
            label="Son dersi sil"
            icon="remove"
            disabled={tt.bells.length <= 1}
            onPress={() =>
              change((x) => {
                const last = x.bells.length - 1;
                x.bells.pop();
                for (const k of Object.keys(x.week)) delete x.week[k]![String(last)];
              })
            }
          />
        </View>
      </View>
    </>
  );
}

function Plans({
  tt,
  change,
  date,
  setDate,
}: {
  tt: Timetable;
  change: (fn: (x: Timetable) => void) => void;
  date: string;
  setDate: (d: string) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const d = new Date(date + 'T12:00:00');
  const dayNo = isoDay(d);
  const rows = tt.bells
    .map((b, i) => ({ slot: i, bell: b, lesson: tt.week[String(dayNo)]?.[String(i)] ?? null }))
    .filter((r) => r.lesson);
  const shift = (n: number) => {
    const x = new Date(date + 'T12:00:00');
    x.setDate(x.getDate() + n);
    setDate(localDate(x));
  };
  return (
    <>
      <View style={s.dateRow}>
        <Button variant="ghost" label="‹" onPress={() => shift(-1)} />
        <Text style={[s.h, { flex: 1, textAlign: 'center' }]}>
          {DAY_NAMES[dayNo - 1]} · {d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
        </Text>
        <Button variant="ghost" label="›" onPress={() => shift(1)} />
      </View>
      {rows.length === 0 ? <Muted>Bu gün programında ders yok.</Muted> : null}
      {rows.map((r) => (
        <Card key={r.slot}>
          <Text style={s.slotLabel}>
            {r.slot + 1}. ders · {r.bell.start} · {r.lesson!.label}
            {r.lesson!.subject ? ` · ${r.lesson!.subject}` : ''}
          </Text>
          <TextInput
            value={tt.plans[planKey(date, r.slot)] ?? ''}
            onChangeText={(v) =>
              change((x) => {
                const k = planKey(date, r.slot);
                if (v.trim()) x.plans[k] = v.slice(0, 1000);
                else delete x.plans[k];
              })
            }
            placeholder="Bu derste ne yapılacak? (konu, ödev, hatırlatma)"
            placeholderTextColor={t.c.textFaint}
            multiline
            style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
            accessibilityLabel={`${r.slot + 1}. ders planı`}
          />
        </Card>
      ))}
    </>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  now: { borderRadius: radius.lg, padding: space.md },
  nowText: { fontWeight: '800', fontSize: font.small },
  h: { fontWeight: '900', fontSize: font.body, color: t.c.text },
  small: { fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  slotNo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotNoText: { fontWeight: '900', color: t.c.primary },
  slotTime: { width: 46, fontWeight: '700', fontSize: 12, color: t.c.textMuted, textAlign: 'center' },
  slotLabel: { fontWeight: '800', fontSize: font.body, color: t.c.text },
  slotSub: { fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  slotEmpty: { fontWeight: '700', fontSize: font.small, color: t.c.textFaint },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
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
  bellRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: space.md,
    gap: 6,
    backgroundColor: t.c.surface,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: t.c.background,
    padding: space.lg,
    gap: space.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
}));
