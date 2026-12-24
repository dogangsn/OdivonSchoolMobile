import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Chip, Stepper } from '@/features/tools/kit';
import { fileSafe, saveAttendanceDay, saveSeating, shareCsv, watchAttendance, watchSeating } from '@/lib/class-records';
import {
  MARKS,
  SEAT_MAX,
  attendanceCsv,
  attendanceSummary,
  dateKey,
  fillSeats,
  normalizeSeats,
  seatKey,
  shuffled,
  type AttendanceDay,
  type Mark,
  type SeatingPlan,
} from '@/shared/core/attendance';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, Segmented } from '@/ui';
import { showDialog } from '@/ui/dialog';

type View3 = 'yoklama' | 'oturma' | 'ozet';

const shiftDay = (key: string, by: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + by));
};
const pretty = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Yoklama: günlük Var/Yok/Geç/İzinli, oturma planı (yoklamada sıraya dokununca yok yazar) ve devamsızlık özeti. */
export function AttendanceTab({ cls, members }: { cls: Classroom; members: ClassMember[] }) {
  const s = useStyles();
  const t = useTheme();
  const [view, setView] = useState<View3>('yoklama');
  const [days, setDays] = useState<AttendanceDay[]>([]);
  const [plan, setPlan] = useState<SeatingPlan | null>(null);
  const [date, setDate] = useState(dateKey());
  const [draft, setDraft] = useState<Record<string, Mark>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Oturma planı
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(6);
  const [seats, setSeats] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [seatDirty, setSeatDirty] = useState(false);

  useEffect(() => watchAttendance(cls.id, setDays), [cls.id]);
  useEffect(() => watchSeating(cls.id, setPlan), [cls.id]);

  const saved = days.find((d) => d.date === date) ?? null;
  useEffect(() => {
    if (!dirty) setDraft({ ...(saved?.marks ?? {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, date]);

  useEffect(() => {
    if (seatDirty || !plan) return;
    setRows(plan.rows);
    setCols(plan.cols);
    setSeats(normalizeSeats(plan, new Set(members.map((m) => m.uid))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, members]);

  const sorted = [...members].sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'tr'));
  const nameOf = new Map(members.map((m) => [m.uid, m.displayName || 'Öğrenci']));
  const counts: Record<Mark, number> = { var: 0, yok: 0, gec: 0, izinli: 0 };
  for (const v of Object.values(draft)) counts[v]++;
  const unmarked = members.length - counts.var - counts.yok - counts.gec - counts.izinli;
  const absent = sorted.filter((m) => draft[m.uid] === 'yok').map((m) => m.displayName);

  const mark = (uid: string, m: Mark) => {
    setDraft((d) => ({ ...d, [uid]: m }));
    setDirty(true);
    setNotice(null);
  };

  const goDate = (next: string) => {
    if (next > dateKey()) return;
    const go = () => {
      setDirty(false);
      setDate(next);
    };
    if (!dirty) return go();
    showDialog('Kaydedilmemiş yoklama', 'Yine de tarihi değiştirelim mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Değiştir', style: 'destructive', onPress: go },
    ]);
  };

  const allPresent = () => {
    const d = { ...draft };
    for (const m of members) if (!d[m.uid]) d[m.uid] = 'var';
    setDraft(d);
    setDirty(true);
  };

  const saveDay = async () => {
    setBusy(true);
    try {
      const ids = new Set(members.map((m) => m.uid));
      await saveAttendanceDay(cls.id, date, Object.fromEntries(Object.entries(draft).filter(([u]) => ids.has(u))));
      setDirty(false);
      setNotice(`${date.split('-').reverse().join('.')} yoklaması kaydedildi.`);
    } catch (err) {
      showDialog('Kaydedilemedi', String((err as Error)?.message ?? err), undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  // --- Oturma planı ---
  const setSize = (r: number, c: number) => {
    setRows(r);
    setCols(c);
    setSeats(normalizeSeats({ rows: r, cols: c, seats }, new Set(members.map((m) => m.uid))));
    setSeatDirty(true);
  };
  const seated = new Set(Object.values(seats));
  const unseated = sorted.filter((m) => !seated.has(m.uid));

  const tapSeat = (key: string) => {
    const next = { ...seats };
    const here = next[key];
    if (!picked) {
      if (here) setPicked(`s:${key}`);
      return;
    }
    if (picked.startsWith('s:')) {
      const from = picked.slice(2);
      const mover = next[from];
      if (from !== key) {
        if (here) next[from] = here;
        else delete next[from];
        next[key] = mover;
      }
    } else {
      for (const [k, v] of Object.entries(next)) if (v === picked) delete next[k];
      next[key] = picked;
    }
    setSeats(next);
    setPicked(null);
    setSeatDirty(true);
  };

  const unseat = () => {
    if (!picked?.startsWith('s:')) return;
    const next = { ...seats };
    delete next[picked.slice(2)];
    setSeats(next);
    setPicked(null);
    setSeatDirty(true);
  };

  const arrange = (how: 'abc' | 'random' | 'clear') => {
    const uids = sorted.map((m) => m.uid);
    setSeats(how === 'clear' ? {} : fillSeats(how === 'random' ? shuffled(uids) : uids, rows, cols));
    setPicked(null);
    setSeatDirty(true);
  };

  const savePlan = async () => {
    setBusy(true);
    try {
      await saveSeating(cls.id, { rows, cols, seats });
      setSeatDirty(false);
      setNotice('Oturma planı kaydedildi.');
    } catch (err) {
      showDialog('Kaydedilemedi', String((err as Error)?.message ?? err), undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const summary = attendanceSummary(members, days);
  const markColor: Record<Mark, { fg: string; bg: string }> = {
    var: { fg: t.c.success, bg: t.c.successSoft },
    yok: { fg: t.c.danger, bg: t.c.dangerSoft },
    gec: { fg: t.c.warning, bg: t.c.warningSoft },
    izinli: { fg: t.c.info, bg: t.c.infoSoft },
  };

  return (
    <View style={{ gap: space.md }}>
      <Segmented
        value={view}
        onChange={(v) => setView(v as View3)}
        options={[
          { value: 'yoklama', label: '🗓️ Yoklama' },
          { value: 'oturma', label: '🪑 Oturma' },
          { value: 'ozet', label: '📈 Özet' },
        ]}
      />
      {notice ? <Text style={[s.notice, { color: t.c.success }]}>✓ {notice}</Text> : null}

      {!members.length ? (
        <Muted>Sınıfta henüz öğrenci yok.</Muted>
      ) : view === 'yoklama' ? (
        <>
          <Card>
            <View style={s.dateRow}>
              <PressableScale onPress={() => goDate(shiftDay(date, -1))} accessibilityLabel="Önceki gün">
                <Ionicons name="chevron-back" size={22} color={t.c.text} />
              </PressableScale>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={s.h3}>{pretty(date)}</Text>
                {date !== dateKey() ? (
                  <Pressable onPress={() => goDate(dateKey())}>
                    <Text style={[s.small, { color: t.c.primary }]}>Bugüne dön</Text>
                  </Pressable>
                ) : (
                  <Text style={s.small}>Bugün</Text>
                )}
              </View>
              <PressableScale
                onPress={() => goDate(shiftDay(date, 1))}
                disabled={date >= dateKey()}
                accessibilityLabel="Sonraki gün">
                <Ionicons name="chevron-forward" size={22} color={date >= dateKey() ? t.c.textFaint : t.c.text} />
              </PressableScale>
            </View>
            <Text style={s.small}>
              ✓ {counts.var} · ✕ {counts.yok} · Geç {counts.gec} · İzinli {counts.izinli} · {unmarked} işaretsiz
            </Text>
            <View style={s.row}>
              <Button label='Kalanlar "Var"' variant="ghost" onPress={allPresent} />
              <Button
                label={dirty ? 'Yoklamayı kaydet' : saved ? '✓ Kayıtlı' : 'Yoklamayı kaydet'}
                icon="save-outline"
                busy={busy}
                disabled={!dirty}
                onPress={saveDay}
              />
            </View>
          </Card>
          {sorted.map((m, i) => (
            <Card key={m.uid} style={s.studentRow}>
              <Text style={s.name} numberOfLines={1}>
                {i + 1}. {m.displayName}
              </Text>
              <View style={s.marks}>
                {MARKS.map((k) => {
                  const on = draft[m.uid] === k.mark;
                  const c = markColor[k.mark];
                  return (
                    <PressableScale
                      key={k.mark}
                      onPress={() => mark(m.uid, k.mark)}
                      accessibilityLabel={`${m.displayName} ${k.label}`}
                      accessibilityState={{ selected: on }}
                      style={[
                        s.markBtn,
                        on ? { backgroundColor: c.bg, borderColor: c.fg } : { borderColor: t.c.border },
                      ]}>
                      <Text style={[s.markText, { color: on ? c.fg : t.c.textMuted }]}>{k.label}</Text>
                    </PressableScale>
                  );
                })}
              </View>
            </Card>
          ))}
          {absent.length ? <Muted>Gelmeyenler: {absent.join(', ')}</Muted> : null}
        </>
      ) : view === 'oturma' ? (
        <>
          <Card>
            <Stepper label="Sıra" value={rows} min={1} max={SEAT_MAX} onChange={(v) => setSize(v, cols)} />
            <Stepper label="Sütun" value={cols} min={1} max={SEAT_MAX} onChange={(v) => setSize(rows, v)} />
            <View style={s.row}>
              <Button label="🔤 Alfabetik" variant="ghost" onPress={() => arrange('abc')} />
              <Button label="🎲 Karıştır" variant="ghost" onPress={() => arrange('random')} />
              <Button label="Temizle" variant="ghost" onPress={() => arrange('clear')} />
            </View>
            <Button label="Planı kaydet" icon="save-outline" busy={busy} disabled={!seatDirty} onPress={savePlan} />
          </Card>
          {members.length > rows * cols ? (
            <Text style={[s.notice, { color: t.c.warning }]}>
              Sıralar tüm öğrencilere yetmiyor; sıra ya da sütun ekleyin.
            </Text>
          ) : null}
          <Muted>
            Bir öğrenciye sonra bir sıraya dokunarak yerleştirin. İki sırayı yer değiştirmek için ikisine sırayla
            dokunun. Yoklamada "Yok" işaretlenenler kırmızı görünür.
          </Muted>
          {picked?.startsWith('s:') ? <Button label="Sıradan kaldır" variant="ghost" onPress={unseat} /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ gap: 6 }}>
              <View style={[s.board, { width: cols * 84 + (cols - 1) * 6 }]}>
                <Text style={s.boardText}>Tahta</Text>
              </View>
              {Array.from({ length: rows }, (_, r) => (
                <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
                  {Array.from({ length: cols }, (_, c) => {
                    const k = seatKey(r, c);
                    const uid = seats[k];
                    const isPicked = picked === `s:${k}`;
                    const isAbsent = !!uid && draft[uid] === 'yok';
                    return (
                      <Pressable
                        key={k}
                        onPress={() => tapSeat(k)}
                        style={[
                          s.seat,
                          uid ? { backgroundColor: t.c.primarySoft, borderStyle: 'solid' } : null,
                          isAbsent ? { backgroundColor: t.c.dangerSoft, borderColor: t.c.danger } : null,
                          isPicked ? { borderColor: t.c.primary, borderWidth: 2.5 } : null,
                        ]}>
                        <Text style={s.seatText} numberOfLines={2}>
                          {uid ? nameOf.get(uid) : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
          {unseated.length ? (
            <Card>
              <Text style={s.small}>Yerleşmemiş öğrenciler ({unseated.length})</Text>
              <View style={s.row}>
                {unseated.map((m) => (
                  <Chip
                    key={m.uid}
                    label={m.displayName}
                    on={picked === m.uid}
                    onPress={() => setPicked(picked === m.uid ? null : m.uid)}
                  />
                ))}
              </View>
            </Card>
          ) : null}
        </>
      ) : (
        <>
          <Card>
            <Text style={s.h3}>{days.length} gün yoklama alındı</Text>
            <Button
              label="Excel (CSV) paylaş"
              icon="share-outline"
              variant="ghost"
              disabled={!days.length}
              onPress={() =>
                shareCsv(`${fileSafe(cls.name, 'sinif')}-yoklama-${dateKey()}.csv`, attendanceCsv(members, days)).catch(
                  () => showDialog('Paylaşılamadı', 'Dosya hazırlanamadı.', undefined, { tone: 'danger' })
                )
              }
            />
          </Card>
          <Card style={{ padding: 0 }}>
            <View style={[s.sumRow, s.sumHead]}>
              <Text style={[s.sumName, s.sumHeadText]}>Öğrenci</Text>
              {['Gün', 'Yok', 'Geç', 'İzin', 'Devam'].map((h) => (
                <Text key={h} style={[s.sumCell, s.sumHeadText]}>
                  {h}
                </Text>
              ))}
            </View>
            {summary.map((r) => (
              <View key={r.uid} style={[s.sumRow, r.yok >= 5 ? { backgroundColor: t.c.dangerSoft } : null]}>
                <Text style={s.sumName} numberOfLines={1}>
                  {r.name}
                </Text>
                <Text style={s.sumCell}>{r.days}</Text>
                <Text style={[s.sumCell, { fontWeight: '900' }]}>{r.yok}</Text>
                <Text style={s.sumCell}>{r.gec}</Text>
                <Text style={s.sumCell}>{r.izinli}</Text>
                <Text style={s.sumCell}>{r.rate === null ? '–' : `%${r.rate}`}</Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  notice: { fontSize: font.small, fontWeight: '800' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  studentRow: { gap: space.sm, paddingVertical: space.md },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  marks: { flexDirection: 'row', gap: 6 },
  markBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  markText: { fontSize: font.small, fontWeight: '800' },
  board: {
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: t.c.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardText: { color: t.c.background, fontWeight: '900', fontSize: 12 },
  seat: {
    width: 84,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  seatText: { fontSize: 11, fontWeight: '800', color: t.c.text, textAlign: 'center' },
  sumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: t.c.border,
  },
  sumHead: { backgroundColor: t.c.track },
  sumHeadText: { fontWeight: '900', color: t.c.textMuted, fontSize: 11 },
  sumName: { flex: 1, fontSize: font.small, fontWeight: '700', color: t.c.text },
  sumCell: { width: 44, textAlign: 'center', fontSize: font.small, color: t.c.text },
}));
