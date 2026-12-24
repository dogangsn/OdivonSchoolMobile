import Ionicons from '@expo/vector-icons/Ionicons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Chip, Toggle } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  announce,
  fileSafe,
  type Announcement,
  removeEvent,
  saveEvent,
  watchAnnouncements,
  watchEvents,
} from '@/lib/class-records';
import {
  ANNOUNCE_MAX,
  EVENT_KINDS,
  KIND_EMOJI,
  byDay,
  calItems,
  localDay,
  monthGrid,
  toIcs,
  upcoming,
  validEvent,
  type CalItem,
  type ClassEvent,
  type EventKind,
} from '@/shared/core/calendar';
import type { Assignment, ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];
const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const dayLabel = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });
const longWhen = (date: string, time: string) => {
  const s = new Date(date + 'T12:00:00').toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  });
  return time ? `${s} saat ${time}` : s;
};

interface Form {
  id: string; // '' = yeni
  title: string;
  date: string;
  time: string;
  kind: EventKind;
  note: string;
  notify: boolean;
}

/** Takvim: ay görünümü (etkinlikler + ödev teslim günleri), etkinlik ekle/düzenle, velilere ve sınıfa toplu duyuru. */
export function CalendarTab({
  cls,
  members,
  assignments,
}: {
  cls: Classroom;
  members: ClassMember[];
  assignments: Assignment[];
}) {
  const s = useStyles();
  const t = useTheme();
  const { profile } = useAuth();
  const today = localDay(new Date());
  const [events, setEvents] = useState<ClassEvent[]>([]);
  const [log, setLog] = useState<Announcement[]>([]);
  const [ym, setYm] = useState({ y: new Date().getFullYear(), m: new Date().getMonth() });
  const [selected, setSelected] = useState(today);
  const [form, setForm] = useState<Form | null>(null);
  const [aText, setAText] = useState('');
  const [aParents, setAParents] = useState(true);
  const [aStudents, setAStudents] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => watchEvents(cls.id, setEvents), [cls.id]);
  useEffect(() => watchAnnouncements(cls.id, setLog), [cls.id]);

  const items = calItems(events, assignments, cls.id);
  const days = byDay(items) as Record<string, CalItem[] | undefined>;
  const next = upcoming(items, today, 45);
  const weeks = monthGrid(ym.y, ym.m);
  const fail = (m: string) => showDialog('Olmadı', m, undefined, { tone: 'danger' });

  const shift = (d: number) => {
    const x = new Date(ym.y, ym.m + d, 1);
    setYm({ y: x.getFullYear(), m: x.getMonth() });
  };
  const newOn = (date: string) => setForm({ id: '', title: '', date, time: '', kind: 'sinav', note: '', notify: true });
  const edit = (i: CalItem) => {
    if (i.kind === 'odev') return;
    const e = events.find((x) => x.id === i.id);
    if (e) setForm({ id: e.id, title: e.title, date: e.date, time: e.time, kind: e.kind, note: e.note, notify: false });
  };

  const save = async () => {
    if (!form || !profile) return;
    const err = validEvent({ title: form.title, date: form.date, time: form.time });
    if (err) return fail(err);
    setBusy(true);
    try {
      await saveEvent(
        cls.id,
        { title: form.title, date: form.date, time: form.time, kind: form.kind, note: form.note },
        form.id || undefined
      );
      let msg = 'Takvime eklendi.';
      if (form.notify) {
        const label = EVENT_KINDS.find((k) => k.id === form.kind)?.label ?? '';
        const extra =
          label && !form.title.toLocaleLowerCase('tr').includes(label.toLocaleLowerCase('tr')) ? ` (${label})` : '';
        const text = `${longWhen(form.date, form.time)}: ${form.title.trim()}${extra}.${form.note.trim() ? ' ' + form.note.trim() : ''}`;
        const n = await announce(cls.id, profile, members, text, true, true);
        msg = `Takvime eklendi ve ${n} veliye, sınıfa duyuruldu.`;
      }
      setNotice(msg);
      setSelected(form.date);
      setForm(null);
    } catch {
      fail('Kaydedilemedi. Bağlantınızı kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    const id = form?.id;
    if (!id) return;
    showDialog('Etkinlik silinsin mi?', undefined, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          removeEvent(cls.id, id).catch(() => fail('Silinemedi.'));
          setForm(null);
        },
      },
    ]);
  };

  const sendAnnouncement = async () => {
    if (!profile || !aText.trim()) return;
    if (!aParents && !aStudents) return fail('Duyuru kime gidecek? Velileri ya da öğrencileri seçin.');
    setBusy(true);
    try {
      const n = await announce(cls.id, profile, members, aText, aParents, aStudents);
      setNotice(
        `Duyuru gönderildi${aParents ? ` (${n} öğrencinin velisine)` : ''}${aStudents ? ', sınıf panosunda da görünüyor' : ''}.`
      );
      setAText('');
    } catch {
      fail('Duyuru gönderilemedi. Bağlantınızı kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  const shareIcs = async () => {
    try {
      const f = new File(Paths.cache, `${fileSafe(cls.name, 'sinif')}-takvim.ics`);
      f.create({ overwrite: true });
      f.write(toIcs(items, `${cls.name} takvimi`));
      await Sharing.shareAsync(f.uri, {
        mimeType: 'text/calendar',
        dialogTitle: 'Takvime ekle',
        UTI: 'public.calendar-event',
      });
    } catch {
      fail('Takvim dosyası paylaşılamadı.');
    }
  };

  const dayItems = days[selected] ?? [];
  const kindColor = (k: CalItem['kind']) =>
    k === 'sinav' ? t.c.danger : k === 'odev' ? t.c.info : k === 'tatil' ? t.c.success : t.c.primary;

  return (
    <View style={{ gap: space.md }}>
      {notice ? <Text style={[s.notice, { color: t.c.success }]}>✓ {notice}</Text> : null}
      <Card>
        <View style={s.head}>
          <PressableScale onPress={() => shift(-1)} accessibilityLabel="Önceki ay">
            <Ionicons name="chevron-back" size={22} color={t.c.text} />
          </PressableScale>
          <Text style={[s.h3, { flex: 1, textAlign: 'center' }]}>
            {MONTHS[ym.m]} {ym.y}
          </Text>
          <PressableScale onPress={() => shift(1)} accessibilityLabel="Sonraki ay">
            <Ionicons name="chevron-forward" size={22} color={t.c.text} />
          </PressableScale>
        </View>
        <View style={s.week}>
          {WEEKDAYS.map((w) => (
            <Text key={w} style={s.wd}>
              {w}
            </Text>
          ))}
        </View>
        {weeks.map((week, wi) => (
          <View key={wi} style={s.week}>
            {week.map((d) => {
              const list = days[d.date] ?? [];
              const on = d.date === selected;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => setSelected(d.date)}
                  style={[
                    s.day,
                    d.date === today ? { borderColor: t.c.primary } : null,
                    on ? { backgroundColor: t.c.primary } : null,
                  ]}>
                  <Text style={[s.dayN, !d.inMonth ? { color: t.c.textFaint } : null, on ? { color: '#fff' } : null]}>
                    {d.day}
                  </Text>
                  <View style={s.dots}>
                    {list.slice(0, 3).map((i) => (
                      <View key={i.id} style={[s.dot, { backgroundColor: on ? '#fff' : kindColor(i.kind) }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <View style={s.row}>
          <Button
            label="Bugün"
            variant="ghost"
            onPress={() => {
              setYm({ y: new Date().getFullYear(), m: new Date().getMonth() });
              setSelected(today);
            }}
          />
          <Button label="Telefona ekle (.ics)" icon="calendar-outline" variant="ghost" onPress={shareIcs} />
        </View>
      </Card>

      <Card>
        <View style={s.head}>
          <Text style={[s.h3, { flex: 1 }]}>{dayLabel(selected)}</Text>
          <Button label="Etkinlik" icon="add" onPress={() => newOn(selected)} />
        </View>
        {dayItems.length ? (
          dayItems.map((i) => (
            <Pressable key={i.id} onPress={() => edit(i)} style={s.item}>
              <View style={[s.bar, { backgroundColor: kindColor(i.kind) }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitle}>
                  {KIND_EMOJI[i.kind]} {i.time ? i.time + ' · ' : ''}
                  {i.title}
                </Text>
                {i.note ? <Muted>{i.note}</Muted> : null}
              </View>
              {i.kind !== 'odev' ? <Ionicons name="create-outline" size={18} color={t.c.textMuted} /> : null}
            </Pressable>
          ))
        ) : (
          <Muted>Bu günde etkinlik yok.</Muted>
        )}
      </Card>

      {form ? (
        <Card>
          <Text style={s.h3}>{form.id ? 'Etkinliği düzenle' : 'Yeni etkinlik'}</Text>
          <TextInput
            value={form.title}
            onChangeText={(v) => setForm({ ...form, title: v })}
            maxLength={100}
            placeholder="Örn. Matematik 1. yazılı"
            placeholderTextColor={t.c.textFaint}
            style={s.input}
          />
          <View style={s.row}>
            <TextInput
              value={form.date}
              onChangeText={(v) => setForm({ ...form, date: v })}
              placeholder="YYYY-AA-GG"
              maxLength={10}
              placeholderTextColor={t.c.textFaint}
              style={[s.input, { flex: 1.4 }]}
            />
            <TextInput
              value={form.time}
              onChangeText={(v) => setForm({ ...form, time: v })}
              placeholder="Saat (09:30)"
              maxLength={5}
              keyboardType="numbers-and-punctuation"
              placeholderTextColor={t.c.textFaint}
              style={[s.input, { flex: 1 }]}
            />
          </View>
          <View style={s.row}>
            {EVENT_KINDS.map((k) => (
              <Chip
                key={k.id}
                label={`${k.emoji} ${k.label}`}
                on={form.kind === k.id}
                onPress={() => setForm({ ...form, kind: k.id })}
              />
            ))}
          </View>
          <TextInput
            value={form.note}
            onChangeText={(v) => setForm({ ...form, note: v })}
            maxLength={500}
            multiline
            placeholder="Not (konular, getirilecekler…)"
            placeholderTextColor={t.c.textFaint}
            style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
          />
          <Toggle
            label="Velilere ve sınıfa duyur"
            value={form.notify}
            onChange={(v) => setForm({ ...form, notify: v })}
          />
          <View style={s.row}>
            {form.id ? <Button label="Sil" variant="danger" onPress={remove} /> : null}
            <Button label="Vazgeç" variant="ghost" onPress={() => setForm(null)} />
            <Button label="Kaydet" busy={busy} onPress={save} />
          </View>
        </Card>
      ) : null}

      <Card>
        <Text style={s.h3}>Yaklaşanlar</Text>
        {next.length ? (
          next.map((i) => (
            <Pressable
              key={i.id}
              onPress={() => {
                const [y, m] = i.date.split('-').map(Number);
                setYm({ y, m: m - 1 });
                setSelected(i.date);
              }}
              style={s.upRow}>
              <Text style={s.upDate}>{dayLabel(i.date)}</Text>
              <Text style={s.itemTitle} numberOfLines={1}>
                {KIND_EMOJI[i.kind]} {i.time ? i.time + ' · ' : ''}
                {i.title}
              </Text>
            </Pressable>
          ))
        ) : (
          <Muted>Önümüzdeki 45 günde etkinlik yok. Bir güne dokunup ekleyin.</Muted>
        )}
      </Card>

      <Card>
        <Text style={s.h3}>📢 Toplu duyuru</Text>
        <TextInput
          value={aText}
          onChangeText={setAText}
          maxLength={ANNOUNCE_MAX}
          multiline
          placeholder="Örn. Cuma günü okulumuzda bilim şenliği var."
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { minHeight: 90, textAlignVertical: 'top' }]}
        />
        <Toggle label={`Tüm velilere (${members.length} öğrenci)`} value={aParents} onChange={setAParents} />
        <Toggle label="Öğrencilerin sınıf panosuna" value={aStudents} onChange={setAStudents} />
        <Button label="Gönder" icon="send" busy={busy} disabled={!aText.trim()} onPress={sendAnnouncement} />
        <Muted>Veliler duyuruyu Veli Paneli'ndeki öğretmen mesajlarında görür.</Muted>
        {log.slice(0, 5).map((l) => (
          <View key={l.id} style={s.logRow}>
            <Text style={s.upDate}>
              {dayLabel(localDay(new Date(l.createdAt)))}
              {l.toParents ? ` · ${l.count} veli` : ''}
              {l.toStudents ? ' · sınıf' : ''}
            </Text>
            <Text style={s.small}>{l.text}</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.text },
  notice: { fontSize: font.small, fontWeight: '800' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  week: { flexDirection: 'row', gap: 4 },
  wd: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '800', color: t.c.textMuted },
  day: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayN: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  dots: { flexDirection: 'row', gap: 2, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  itemTitle: { fontSize: font.body, fontWeight: '700', color: t.c.text, flexShrink: 1 },
  upRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: 4 },
  upDate: { fontSize: 12, fontWeight: '800', color: t.c.textMuted, minWidth: 82 },
  logRow: { gap: 2, paddingTop: 6, borderTopWidth: 1, borderColor: t.c.border },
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
}));
