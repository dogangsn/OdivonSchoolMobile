import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ANALYSIS_CSS, analysisSheetsHtml, nickOf, resolveSections } from '@/features/class/analysis-print';
import { Chip, printSheet } from '@/features/tools/kit';
import { SECTION_TITLE, saveReport, watchRecords, watchReport } from '@/lib/analysis';
import { watchMembers } from '@/lib/class-admin';
import { watchClass } from '@/lib/teacher';
import {
  ANALYSIS_COMMENT_MAX,
  KIND_ICON,
  KIND_SHORT,
  LOGO_MAX_CHARS,
  byName,
  commentInputFor,
  draftAnalysisComment,
  type AnalysisKind,
  type AnalysisRecord,
  type AnalysisReport,
  type ReportSection,
} from '@/shared/core/analysis-report';
import { termId, termLabel } from '@/shared/core/report-comment';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const KINDS: AnalysisKind[] = ['dy', 'deneme', 'puan'];
const TERMS = (() => {
  const tm = termId();
  const [a, b, n] = tm.split('-');
  return n === '2' ? [tm, `${a}-${b}-1`] : [tm, `${+a - 1}-${+b - 1}-2`, `${a}-${b}-2`];
})();

/** /sinif/:id/analiz/rapor/:rid (web AnalysisReportPage): bölümler, öğretmen görüşleri, tek A4 yazdırma. */
export default function AnalysisReportScreen() {
  const { id, rid } = useLocalSearchParams<{ id: string; rid: string }>();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [list, setList] = useState<ClassMember[]>([]);
  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [saved, setSaved] = useState<AnalysisReport | null | undefined>(undefined);
  const [r, setR] = useState<AnalysisReport | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setList), [id]);
  useEffect(() => watchRecords(id, setRecords), [id]);
  useEffect(() => watchReport(id, rid, setSaved), [id, rid]);
  useEffect(() => {
    if (saved && !dirty) setR(JSON.parse(JSON.stringify(saved)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  if (saved === undefined || (saved && !r))
    return (
      <View style={{ padding: space.lg }}>
        <Muted>Yükleniyor…</Muted>
      </View>
    );
  if (!r)
    return (
      <View style={{ padding: space.lg }}>
        <Muted>Rapor bulunamadı.</Muted>
      </View>
    );

  const members = byName(list);
  const sections = resolveSections(r, records);
  const patch = (p: Partial<AnalysisReport>) => {
    setR((x) => (x ? { ...x, ...p } : x));
    setDirty(true);
  };
  const patchSection = (i: number, p: Partial<ReportSection>) =>
    patch({ sections: r.sections.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const move = (i: number, d: -1 | 1) => {
    const l = [...r.sections];
    const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    patch({ sections: l });
  };
  const addSection = (kind: AnalysisKind) => {
    if (r.sections.length >= 8) return;
    patch({
      sections: [...r.sections, { id: `b${Date.now().toString(36)}`, title: SECTION_TITLE[kind], kind, recordIds: [] }],
    });
  };
  const draftFor = (uid: string, full: string) =>
    draftAnalysisComment(
      commentInputFor(
        uid,
        nickOf(r, uid, full),
        sections.map((x) => ({ kind: x.s.kind, records: x.records }))
      )
    );
  const fill = (all: boolean) => {
    const run = () => {
      const c = { ...r.comments };
      let n = 0;
      for (const m of members)
        if (all || !(c[m.uid] ?? '').trim()) {
          c[m.uid] = draftFor(m.uid, m.displayName);
          n++;
        }
      patch({ comments: c });
      showDialog(
        'Taslaklar yazıldı',
        `${n} öğrenciye görüş taslağı yazıldı. Okuyup düzenleyin, sonra kaydedin.`,
        undefined,
        {
          tone: 'success',
        }
      );
    };
    if (all)
      showDialog('Tüm görüşler yeniden yazılsın mı?', 'Elle yaptığınız düzeltmeler kaybolur.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Yeniden yaz', style: 'destructive', onPress: run },
      ]);
    else run();
  };
  const pickLogo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    try {
      for (const [w, q] of [
        [220, 0.85],
        [140, 0.7],
      ] as const) {
        const ref = await ImageManipulator.manipulate(res.assets[0].uri).resize({ width: w }).renderAsync();
        const out = await ref.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: q });
        const url = `data:image/jpeg;base64,${out.base64}`;
        if (out.base64 && url.length <= LOGO_MAX_CHARS) return patch({ logo: url });
      }
      throw new Error();
    } catch {
      showDialog('Logo yüklenemedi', 'Daha küçük bir resim deneyin.', undefined, { tone: 'danger' });
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      const comments = Object.fromEntries(
        Object.entries(r.comments)
          .map(([k, v]) => [k, v.trim().slice(0, ANALYSIS_COMMENT_MAX)])
          .filter(([, v]) => v)
      );
      const nicknames = Object.fromEntries(
        Object.entries(r.nicknames)
          .map(([k, v]) => [k, v.trim()])
          .filter(([, v]) => v)
      );
      await saveReport(id, {
        ...r,
        title: r.title.trim().slice(0, 120) || 'ÖĞRENCİ BİREYSEL ANALİZ FORMU',
        schoolName: r.schoolName.trim().slice(0, 120),
        teacherName: r.teacherName.trim().slice(0, 80),
        comments,
        nicknames,
      });
      setDirty(false);
      showDialog('Kaydedildi', 'Rapor ve görüşler kaydedildi.', undefined, { tone: 'success' });
    } catch {
      showDialog('Kaydedilemedi', 'Tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  const print = (only?: ClassMember) =>
    printSheet(r.title, analysisSheetsHtml(r, cls?.name ?? '', sections, only ? [only] : members), ANALYSIS_CSS);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Analiz raporu' }} />
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 110 }]}
        keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.h}>{r.title}</Text>
          <Muted>
            {members.length} öğrenci, her biri tek A4 sayfa · {termLabel(r.term)}
          </Muted>
          <View style={s.wrap}>
            <Button label="Yazdır / PDF" icon="print-outline" onPress={() => print()} disabled={!members.length} />
            <Button
              label={settings ? 'Ayarları gizle' : 'Başlık ve bölümler'}
              icon="settings-outline"
              variant="ghost"
              onPress={() => setSettings(!settings)}
            />
          </View>
        </Card>

        {settings ? (
          <Card>
            <Text style={s.label}>Rapor başlığı</Text>
            <TextInput style={s.input} value={r.title} onChangeText={(v) => patch({ title: v.slice(0, 120) })} />
            <Text style={s.label}>Okul</Text>
            <TextInput
              style={s.input}
              value={r.schoolName}
              onChangeText={(v) => patch({ schoolName: v.slice(0, 120) })}
            />
            <Text style={s.label}>Sınıf öğretmeni</Text>
            <TextInput
              style={s.input}
              value={r.teacherName}
              onChangeText={(v) => patch({ teacherName: v.slice(0, 80) })}
            />
            <Text style={s.label}>Dönem</Text>
            <View style={s.wrap}>
              {TERMS.map((tm) => (
                <Chip key={tm} label={termLabel(tm)} on={r.term === tm} onPress={() => patch({ term: tm })} />
              ))}
            </View>
            <Text style={s.label}>Okul logosu</Text>
            <View style={s.inline}>
              {r.logo ? <Image source={{ uri: r.logo }} style={s.logo} /> : null}
              <Button
                label={r.logo ? 'Değiştir' : 'Logo seç'}
                icon="image-outline"
                variant="ghost"
                onPress={pickLogo}
              />
              {r.logo ? <Button label="Kaldır" variant="ghost" onPress={() => patch({ logo: '' })} /> : null}
            </View>

            <Text style={[s.label, { marginTop: space.md }]}>Bölümler</Text>
            {r.sections.map((sec, i) => {
              const pool = records.filter((x) => x.kind === sec.kind);
              return (
                <View key={sec.id} style={s.section}>
                  <View style={s.inline}>
                    <Text style={s.tag}>
                      {KIND_ICON[sec.kind]} {KIND_SHORT[sec.kind]}
                    </Text>
                    <View style={{ flex: 1 }} />
                    <Chip label="↑" on={false} onPress={() => move(i, -1)} />
                    <Chip label="↓" on={false} onPress={() => move(i, 1)} />
                    <Chip
                      label="🗑"
                      on={false}
                      onPress={() => patch({ sections: r.sections.filter((_, j) => j !== i) })}
                    />
                  </View>
                  <TextInput
                    style={s.input}
                    value={sec.title}
                    onChangeText={(v) => patchSection(i, { title: v.slice(0, 80) })}
                  />
                  <View style={s.wrap}>
                    {pool.map((rec) => (
                      <Chip
                        key={rec.id}
                        label={rec.title}
                        on={sec.recordIds.includes(rec.id)}
                        onPress={() =>
                          patchSection(i, {
                            recordIds: sec.recordIds.includes(rec.id)
                              ? sec.recordIds.filter((x) => x !== rec.id)
                              : [...sec.recordIds, rec.id],
                          })
                        }
                      />
                    ))}
                    {!pool.length ? <Muted>Bu türde değerlendirme yok.</Muted> : null}
                  </View>
                </View>
              );
            })}
            {r.sections.length < 8 ? (
              <View style={s.wrap}>
                {KINDS.map((k) => (
                  <Chip key={k} label={`+ ${KIND_ICON[k]} ${KIND_SHORT[k]}`} on={false} onPress={() => addSection(k)} />
                ))}
              </View>
            ) : null}
          </Card>
        ) : null}

        <Card>
          <Text style={s.h2}>✨ Öğretmen görüşleri</Text>
          <Muted>Taslaklar sonuçlardan yazılır; okuyup düzenleyin.</Muted>
          <View style={s.wrap}>
            <Button label="Boş olanları doldur" icon="sparkles-outline" variant="ghost" onPress={() => fill(false)} />
            <Button label="Tümünü yeniden yaz" variant="ghost" onPress={() => fill(true)} />
          </View>
        </Card>

        {members.map((m) => {
          const c = r.comments[m.uid] ?? '';
          return (
            <Card key={m.uid}>
              <View style={s.inline}>
                <Text style={[s.name, { flex: 1 }]}>{m.displayName}</Text>
                <Chip label="🖨" on={false} onPress={() => print(m)} />
              </View>
              <View style={s.inline}>
                <Text style={s.small}>Hitap adı</Text>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={nickOf(r, m.uid, m.displayName)}
                  onChangeText={(v) => patch({ nicknames: { ...r.nicknames, [m.uid]: v.slice(0, 40) } })}
                />
              </View>
              <TextInput
                style={[s.input, s.area]}
                multiline
                value={c}
                placeholder="Görüş yazın ya da “Taslak” düğmesini kullanın…"
                placeholderTextColor="#94a3b8"
                onChangeText={(v) => patch({ comments: { ...r.comments, [m.uid]: v.slice(0, ANALYSIS_COMMENT_MAX) } })}
              />
              <View style={s.inline}>
                <Text style={[s.small, { flex: 1 }]}>
                  {c.length} / {ANALYSIS_COMMENT_MAX}
                </Text>
                <Chip
                  label="✨ Taslak"
                  on={false}
                  onPress={() => patch({ comments: { ...r.comments, [m.uid]: draftFor(m.uid, m.displayName) } })}
                />
              </View>
            </Card>
          );
        })}
      </ScrollView>
      <View style={[s.bar, { paddingBottom: insets.bottom + space.sm }]}>
        <Button
          label={dirty ? 'Kaydet' : 'Kaydedildi'}
          icon="save-outline"
          onPress={save}
          busy={busy}
          disabled={!dirty}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tag: { fontSize: font.small, fontWeight: '900', color: t.c.primary },
  logo: { width: 48, height: 48, borderRadius: radius.sm },
  section: { gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: t.c.border },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
  area: { minHeight: 96, textAlignVertical: 'top' },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    backgroundColor: t.c.background,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
}));
