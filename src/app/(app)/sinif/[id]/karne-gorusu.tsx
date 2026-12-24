import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, esc, printSheet } from '@/features/tools/kit';
import { watchAssignments, watchMembers } from '@/lib/class-admin';
import {
  fileSafe,
  saveReportComments,
  shareCsv,
  watchAllSubmissions,
  watchAttendance,
  watchBehavior,
  watchGradeColumns,
  watchReportComments,
} from '@/lib/class-records';
import { watchClass } from '@/lib/teacher';
import { attendanceSummary, type AttendanceDay } from '@/shared/core/attendance';
import { buildGradebook, type ManualColumn } from '@/shared/core/gradebook';
import { COMMENT_MAX, draftComment, termId, termLabel } from '@/shared/core/report-comment';
import { csvCell } from '@/shared/core/tracking';
import type { Assignment, ClassMember, Classroom, Submission } from '@/shared/models/classroom';
import type { BehaviorEvent } from '@/shared/models/family';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const TERMS = (() => {
  const tm = termId();
  const [a, b, n] = tm.split('-');
  return n === '2' ? [tm, `${a}-${b}-1`] : [tm, `${+a - 1}-${+b - 1}-2`];
})();

/** /sinif/:id/karne-gorusu (web ReportCommentsPage): not, devam ve davranıştan öğretmen görüşü taslağı. */
export default function ReportComments() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [subs, setSubs] = useState<Record<string, Submission[]>>({});
  const [manual, setManual] = useState<ManualColumn[]>([]);
  const [days, setDays] = useState<AttendanceDay[]>([]);
  const [behavior, setBehavior] = useState<BehaviorEvent[]>([]);
  const [term, setTerm] = useState(TERMS[0]);
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchAssignments(id, setAssignments), [id]);
  useEffect(() => watchAllSubmissions(id, assignments, setSubs), [id, assignments]);
  useEffect(() => watchGradeColumns(id, setManual), [id]);
  useEffect(() => watchAttendance(id, setDays), [id]);
  useEffect(() => watchBehavior(id, setBehavior), [id]);
  useEffect(() => watchReportComments(id, term, setSaved), [id, term]);
  useEffect(() => {
    if (saved && !dirty) setDrafts({ ...saved });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const book = buildGradebook({ members, assignments, submissions: subs, manual, missingAsZero: false });
  const att = new Map(attendanceSummary(members, days).map((r) => [r.uid, r]));
  const rows = book.rows.map((r) => {
    const ev = behavior.filter((e) => e.studentUid === r.uid);
    const skills: Record<string, number> = {};
    for (const e of ev) skills[e.skillId] = (skills[e.skillId] ?? 0) + 1;
    return {
      uid: r.uid,
      name: r.name,
      average: r.average,
      absences: att.get(r.uid)?.yok ?? 0,
      plus: ev.filter((e) => e.points > 0).reduce((a, e) => a + e.points, 0),
      minus: ev.filter((e) => e.points < 0).reduce((a, e) => a - e.points, 0),
      skills,
    };
  });
  type Row = (typeof rows)[number];
  const filled = rows.filter((r) => (drafts[r.uid] ?? '').trim()).length;
  const draftFor = (r: Row) =>
    draftComment({ name: r.name, average: r.average, absences: r.absences, skillCounts: r.skills });
  const edit = (uid: string, v: string) => {
    setDrafts((d) => ({ ...d, [uid]: v.slice(0, COMMENT_MAX) }));
    setDirty(true);
  };

  const pickTerm = (x: string) => {
    if (x === term) return;
    const go = () => {
      setDirty(false);
      setSaved(null);
      setDrafts({});
      setTerm(x);
    };
    if (!dirty) return go();
    showDialog('Kaydedilmemiş değişiklikler var', 'Yine de dönemi değiştirelim mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Değiştir', style: 'destructive', onPress: go },
    ]);
  };

  const fillEmpty = () => {
    const d = { ...drafts };
    for (const r of rows) if (!(d[r.uid] ?? '').trim()) d[r.uid] = draftFor(r);
    setDrafts(d);
    setDirty(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      await saveReportComments(id, term, drafts);
      setDirty(false);
      showDialog('Görüşler kaydedildi', undefined, undefined, { tone: 'success' });
    } catch {
      showDialog('Kaydedilemedi', 'Tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const csv = () => {
    const lines = [
      ['Sıra', 'Adı Soyadı', 'Öğretmen görüşü'],
      ...rows.map((r, i) => [i + 1, r.name, drafts[r.uid] ?? '']),
    ];
    shareCsv(
      `${fileSafe(cls?.name ?? '', 'sinif')}-karne-gorusu-${term}.csv`,
      lines.map((l) => l.map((c) => csvCell(c as string | number)).join(';')).join('\r\n')
    ).catch(() => undefined);
  };

  const print = () =>
    printSheet(
      'Öğretmen görüşleri',
      `<h1>${esc(cls?.name ?? '')} · ${esc(termLabel(term))}</h1><p class="name">Öğretmen görüşleri</p>` +
        rows
          .map((r, i) => `<div class="it"><b>${i + 1}. ${esc(r.name)}</b><p>${esc(drafts[r.uid] ?? '')}</p></div>`)
          .join(''),
      '.it{border-bottom:1px solid #e2e8f0;padding:6px 0;break-inside:avoid}.it p{margin:4px 0 0;font-size:12px;line-height:1.5}'
    );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Her öğrenci için not ortalaması, devamsızlık ve davranış puanlarından bir taslak yazılır; siz düzenleyip
        kaydedersiniz. e-Okul'a girerken Kopyala düğmesini ya da Excel dosyasını kullanın.
      </Muted>
      <Card>
        <View style={s.wrap}>
          {TERMS.map((x) => (
            <Chip key={x} label={termLabel(x)} on={term === x} onPress={() => pickTerm(x)} />
          ))}
        </View>
        <Text style={s.small}>
          {filled} / {rows.length} öğrenciye görüş yazıldı
        </Text>
        <View style={s.wrap}>
          <Button label="✨ Boşlara taslak" variant="ghost" disabled={!rows.length} onPress={fillEmpty} />
          <Button label="Excel (CSV)" icon="download-outline" variant="ghost" disabled={!rows.length} onPress={csv} />
          <Button label="Yazdır" icon="print-outline" variant="ghost" disabled={!rows.length} onPress={print} />
        </View>
        <Button
          label={dirty ? 'Kaydet' : '✓ Kayıtlı'}
          icon="save-outline"
          busy={busy}
          disabled={!dirty}
          onPress={save}
        />
      </Card>
      {!rows.length ? <Muted>Sınıfta öğrenci yok.</Muted> : null}
      {rows.map((r, i) => (
        <Card key={r.uid}>
          <Text style={s.name}>
            {i + 1}. {r.name}
          </Text>
          <Text style={s.small}>
            📊 {r.average ?? '–'} · 🗓️ {r.absences} gün · ⭐ +{r.plus} / −{r.minus}
          </Text>
          <TextInput
            value={drafts[r.uid] ?? ''}
            onChangeText={(v) => edit(r.uid, v)}
            maxLength={COMMENT_MAX}
            multiline
            placeholder="Öğretmen görüşü…"
            placeholderTextColor={t.c.textFaint}
            style={s.input}
          />
          <View style={[s.wrap, { alignItems: 'center' }]}>
            <Text style={[s.small, { flex: 1 }]}>
              {(drafts[r.uid] ?? '').length} / {COMMENT_MAX}
            </Text>
            <Button label="✨ Taslak" variant="ghost" onPress={() => edit(r.uid, draftFor(r))} />
            <Button
              label={copied === r.uid ? '✓ Kopyalandı' : 'Kopyala'}
              icon="copy-outline"
              variant="ghost"
              disabled={!drafts[r.uid]}
              onPress={async () => {
                await Clipboard.setStringAsync(drafts[r.uid] ?? '');
                setCopied(r.uid);
                setTimeout(() => setCopied((c) => (c === r.uid ? null : c)), 1500);
              }}
            />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  name: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: {
    minHeight: 90,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    color: t.c.text,
    fontSize: font.body,
    textAlignVertical: 'top',
    backgroundColor: t.c.surface,
  },
}));
