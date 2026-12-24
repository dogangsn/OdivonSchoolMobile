import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Chip, Toggle } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  addColumn,
  deleteColumn,
  fileSafe,
  myRubrics,
  renameColumn,
  saveRubricMarks,
  saveScores,
  shareCsv,
  watchAllSubmissions,
  watchGradeColumns,
} from '@/lib/class-records';
import {
  MANUAL_KIND_LABEL,
  buildGradebook,
  clampScore,
  columnCsv,
  gradebookCsv,
  type GradeColumn,
  type ManualColumn,
  type ManualKind,
} from '@/shared/core/gradebook';
import { RUBRIC_PRESETS, cleanRubric, rubricScore, type Rubric, type SavedRubric } from '@/shared/core/rubric';
import type { Assignment, ClassMember, Classroom, Submission } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const KIND_LABEL: Record<GradeColumn['kind'], string> = { ...MANUAL_KIND_LABEL, odev: 'Ödev', sinav: 'Sınav' };
const KINDS = Object.entries(MANUAL_KIND_LABEL) as [ManualKind, string][];
const NAME_W = 132;
const CELL_W = 74;

/** Not defteri: ödev/sınav yüzdeleri kendiliğinden, elle not ve ölçekli sütunlar; Excel ve e-Okul paylaşımı. */
export function GradesTab({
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
  const [manual, setManual] = useState<ManualColumn[]>([]);
  const [subs, setSubs] = useState<Record<string, Submission[]>>({});
  const [showAuto, setShowAuto] = useState(true);
  const [zero, setZero] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<ManualKind>('yazili');
  const [newRubric, setNewRubric] = useState('');
  const [rubrics, setRubrics] = useState<SavedRubric[]>([]);
  const [busy, setBusy] = useState(false);
  const [colMenu, setColMenu] = useState<GradeColumn | null>(null);
  const [rename, setRename] = useState('');
  const [rb, setRb] = useState<{ col: ManualColumn; idx: number; marks: number[] } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => watchGradeColumns(cls.id, setManual), [cls.id]);
  useEffect(() => watchAllSubmissions(cls.id, assignments, setSubs), [cls.id, assignments]);
  useEffect(() => {
    if (profile) myRubrics(profile.uid).then(setRubrics);
  }, [profile]);

  const book = buildGradebook({
    members,
    assignments: showAuto ? assignments : [],
    submissions: subs,
    manual,
    missingAsZero: zero,
  });
  const manualOf = (col: GradeColumn) => manual.find((m) => `m:${m.id}` === col.key);
  const tone = (v: number | null | undefined) =>
    v === null || v === undefined
      ? { color: t.c.textFaint, backgroundColor: 'transparent' }
      : v >= 85
        ? { color: t.c.success, backgroundColor: t.c.successSoft }
        : v >= 50
          ? { color: t.c.warning, backgroundColor: t.c.warningSoft }
          : { color: t.c.danger, backgroundColor: t.c.dangerSoft };
  const fail = (msg: string) => showDialog('Olmadı', msg, undefined, { tone: 'danger' });

  const pickedRubric = (): Rubric | null => {
    if (newRubric.startsWith('m:')) {
      const r = rubrics.find((x) => x.id === newRubric.slice(2));
      return r ? cleanRubric(r) : null;
    }
    if (newRubric.startsWith('p:')) return cleanRubric(RUBRIC_PRESETS[+newRubric.slice(2)]);
    return null;
  };

  const add = async () => {
    if (!newTitle.trim() || busy) return;
    setBusy(true);
    try {
      await addColumn(cls.id, newTitle, newKind, pickedRubric());
      setNewTitle('');
      setNewRubric('');
      setAdding(false);
    } catch {
      fail('Sütun eklenemedi. Bağlantınızı kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  const setScore = async (col: ManualColumn, uid: string, raw: string) => {
    const v = clampScore(raw);
    if (raw.trim() !== '' && v === null) return;
    if ((col.scores[uid] ?? null) === v) return;
    const scores = { ...col.scores };
    if (v === null) delete scores[uid];
    else scores[uid] = v;
    try {
      await saveScores(cls.id, col.id, scores);
      setSaved(`${col.id}|${uid}`);
      setTimeout(() => setSaved((k) => (k === `${col.id}|${uid}` ? null : k)), 1200);
    } catch {
      fail('Not kaydedilemedi. Bağlantınızı kontrol edin.');
    }
  };

  const openRubric = (col: ManualColumn, idx: number) =>
    setRb({ col, idx, marks: [...(col.rubricMarks?.[book.rows[idx].uid] ?? [])] });

  const saveRubric = async (next: boolean) => {
    if (!rb?.col.rubric) return;
    const st = book.rows[rb.idx];
    const fresh = manual.find((x) => x.id === rb.col.id) ?? rb.col;
    const marks = { ...(fresh.rubricMarks ?? {}) };
    const scores = { ...fresh.scores };
    const sc = rubricScore(rb.col.rubric, rb.marks);
    if (sc.pct === null) {
      delete marks[st.uid];
      delete scores[st.uid];
    } else {
      marks[st.uid] = rb.col.rubric.criteria.map((_, i) => rb.marks[i] ?? -1);
      scores[st.uid] = sc.pct;
    }
    setBusy(true);
    try {
      await saveRubricMarks(cls.id, rb.col.id, marks, scores);
      const col = { ...fresh, rubricMarks: marks, scores };
      if (next && rb.idx < book.rows.length - 1)
        setRb({ col, idx: rb.idx + 1, marks: [...(marks[book.rows[rb.idx + 1].uid] ?? [])] });
      else if (next) setRb(null);
      else setRb({ ...rb, col });
    } catch {
      fail('Ölçek puanı kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const base = fileSafe(cls.name, 'sinif');
  const day = new Date().toISOString().slice(0, 10);
  const shareAll = () =>
    shareCsv(`${base}-not-defteri-${day}.csv`, gradebookCsv(book)).catch(() => fail('Dosya paylaşılamadı.'));
  const shareCol = (col: GradeColumn) =>
    shareCsv(`${base}-${fileSafe(col.title, 'not')}-e-okul.csv`, columnCsv(book, col.key)).catch(() =>
      fail('Dosya paylaşılamadı.')
    );

  const rbCol = rb?.col.rubric ? rb.col : null;
  const rbNow = rbCol?.rubric ? rubricScore(rbCol.rubric, rb!.marks) : null;

  return (
    <View style={{ gap: space.md }}>
      <Card>
        <Text style={s.h3}>📒 Not defteri</Text>
        <Muted>
          Ödev ve sınav puanları (doğru yüzdesi) kendiliğinden gelir. Yazılı, performans ve proje notlarını sütun
          ekleyip girin. Excel'e tamamını, e-Okul için tek sütunu paylaşabilirsiniz.
        </Muted>
        <View style={s.row}>
          <Button label="Not sütunu ekle" icon="add" onPress={() => setAdding(!adding)} />
          <Button
            label="Excel (CSV)"
            icon="download-outline"
            variant="ghost"
            disabled={!book.rows.length}
            onPress={shareAll}
          />
        </View>
        <Toggle label="Ödev ve sınavları göster" value={showAuto} onChange={setShowAuto} />
        <Toggle label="Süresi geçen yapılmamış ödevi 0 say" value={zero} onChange={setZero} />
        {adding ? (
          <View style={{ gap: space.sm }}>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              maxLength={60}
              placeholder="Örn. 1. Dönem 1. Yazılı"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
            />
            <View style={s.row}>
              {KINDS.map(([k, l]) => (
                <Chip key={k} label={l} on={newKind === k} onPress={() => setNewKind(k)} />
              ))}
            </View>
            <Text style={s.label}>Puanlama</Text>
            <View style={s.row}>
              <Chip label="Elle not" on={!newRubric} onPress={() => setNewRubric('')} />
              {rubrics.map((r) => (
                <Chip
                  key={r.id}
                  label={`📐 ${r.title}`}
                  on={newRubric === 'm:' + r.id}
                  onPress={() => setNewRubric('m:' + r.id)}
                />
              ))}
              {RUBRIC_PRESETS.map((p, i) => (
                <Chip
                  key={p.title}
                  label={`📐 ${p.title}`}
                  on={newRubric === 'p:' + i}
                  onPress={() => setNewRubric('p:' + i)}
                />
              ))}
            </View>
            <View style={s.row}>
              <Button label="Ekle" busy={busy} disabled={!newTitle.trim()} onPress={add} />
              <Button label="Ölçekleri düzenle" variant="ghost" onPress={() => router.push('/ogretmen/rubrikler')} />
            </View>
          </View>
        ) : null}
      </Card>

      {!members.length ? (
        <Muted>Sınıfta henüz öğrenci yok.</Muted>
      ) : !book.columns.length ? (
        <Muted>Henüz not yok. Ödev verin ya da "Not sütunu ekle" ile ilk yazılıyı girin.</Muted>
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: NAME_W, borderRightWidth: 1, borderColor: t.c.border }}>
              <View style={[s.headCell, { width: NAME_W, alignItems: 'flex-start' }]}>
                <Text style={s.headTitle}>Öğrenci</Text>
              </View>
              {book.rows.map((r, i) => (
                <View key={r.uid} style={[s.cell, { width: NAME_W, alignItems: 'flex-start' }]}>
                  <Text style={s.name} numberOfLines={1}>
                    {i + 1}. {r.name}
                  </Text>
                </View>
              ))}
              <View style={[s.cell, s.foot, { width: NAME_W, alignItems: 'flex-start' }]}>
                <Text style={s.footText}>Sınıf ort.</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View style={{ flexDirection: 'row' }}>
                  {book.columns.map((col) => (
                    <Pressable
                      key={col.key}
                      onPress={() => {
                        setColMenu(col);
                        setRename(col.title);
                      }}
                      style={s.headCell}>
                      <Text style={[s.kind, col.manual ? { color: t.c.primary } : null]}>{KIND_LABEL[col.kind]}</Text>
                      <Text style={s.headTitle} numberOfLines={2}>
                        {col.title}
                      </Text>
                    </Pressable>
                  ))}
                  <View style={s.headCell}>
                    <Text style={s.headTitle}>Ortalama</Text>
                  </View>
                </View>
                {book.rows.map((r, ri) => (
                  <View key={r.uid} style={{ flexDirection: 'row' }}>
                    {book.columns.map((col) => {
                      const v = r.cells[col.key];
                      const m = col.manual ? manualOf(col) : undefined;
                      if (m?.rubric)
                        return (
                          <Pressable key={col.key} style={s.cell} onPress={() => openRubric(m, ri)}>
                            <Text style={[s.val, tone(v)]}>{v ?? '📐'}</Text>
                          </Pressable>
                        );
                      if (m)
                        return (
                          <View key={col.key} style={s.cell}>
                            <TextInput
                              key={`${m.id}-${v ?? ''}`}
                              defaultValue={v?.toString() ?? ''}
                              keyboardType="number-pad"
                              maxLength={3}
                              accessibilityLabel={`${r.name} ${col.title}`}
                              onEndEditing={(e) => setScore(m, r.uid, e.nativeEvent.text)}
                              style={[
                                s.cellInput,
                                tone(v),
                                saved === `${m.id}|${r.uid}` ? { borderColor: t.c.success } : null,
                              ]}
                            />
                          </View>
                        );
                      return (
                        <View key={col.key} style={s.cell}>
                          <Text style={[s.val, tone(v)]}>{v ?? '–'}</Text>
                        </View>
                      );
                    })}
                    <View style={s.cell}>
                      <Text style={[s.val, tone(r.average), { fontWeight: '900' }]}>{r.average ?? '–'}</Text>
                    </View>
                  </View>
                ))}
                <View style={{ flexDirection: 'row' }}>
                  {book.columns.map((col) => (
                    <View key={col.key} style={[s.cell, s.foot]}>
                      <Text style={s.footText}>{book.columnAverages[col.key] ?? '–'}</Text>
                    </View>
                  ))}
                  <View style={[s.cell, s.foot]} />
                </View>
              </View>
            </ScrollView>
          </View>
        </Card>
      )}
      {book.columns.length ? (
        <Muted>
          Sütun başlığına dokunarak e-Okul dosyasını paylaşabilir, adını değiştirebilir ya da silebilirsiniz.
        </Muted>
      ) : null}

      <Modal visible={!!colMenu} transparent animationType="fade" onRequestClose={() => setColMenu(null)}>
        <Pressable style={s.backdrop} onPress={() => setColMenu(null)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={s.h3}>{colMenu?.title}</Text>
            <Button
              label="e-Okul için paylaş (CSV)"
              icon="share-outline"
              variant="ghost"
              onPress={() => {
                if (colMenu) shareCol(colMenu);
                setColMenu(null);
              }}
            />
            {colMenu?.manual ? (
              <>
                <TextInput value={rename} onChangeText={setRename} maxLength={60} style={s.input} />
                <Button
                  label="Adını kaydet"
                  disabled={!rename.trim() || rename.trim() === colMenu.title}
                  onPress={() => {
                    renameColumn(cls.id, colMenu.key.slice(2), rename).catch(() => fail('Ad değiştirilemedi.'));
                    setColMenu(null);
                  }}
                />
                <Button
                  label="Sütunu sil"
                  icon="trash-outline"
                  variant="danger"
                  onPress={() => {
                    const col = colMenu;
                    setColMenu(null);
                    showDialog('Sütun silinsin mi?', `"${col.title}" sütunu ve içindeki notlar silinecek.`, [
                      { text: 'Vazgeç', style: 'cancel' },
                      {
                        text: 'Sil',
                        style: 'destructive',
                        onPress: () => deleteColumn(cls.id, col.key.slice(2)).catch(() => fail('Sütun silinemedi.')),
                      },
                    ]);
                  }}
                />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={!!rbCol} animationType="slide" transparent onRequestClose={() => setRb(null)}>
        <View style={s.backdrop}>
          {rb && rbCol?.rubric ? (
            <View style={[s.sheet, { maxHeight: '88%' }]}>
              <View style={[s.row, { alignItems: 'center' }]}>
                <Button
                  label="‹"
                  variant="ghost"
                  disabled={rb.idx === 0}
                  onPress={() => openRubric(rbCol, rb.idx - 1)}
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.h3} numberOfLines={1}>
                    {book.rows[rb.idx]?.name}
                  </Text>
                  <Muted>
                    {rbCol.title} · {rb.idx + 1}/{book.rows.length}
                  </Muted>
                </View>
                <Button
                  label="›"
                  variant="ghost"
                  disabled={rb.idx >= book.rows.length - 1}
                  onPress={() => openRubric(rbCol, rb.idx + 1)}
                />
              </View>
              <ScrollView contentContainerStyle={{ gap: space.md }}>
                {rbCol.rubric.criteria.map((c, i) => (
                  <View key={i} style={{ gap: 6 }}>
                    <Text style={s.label}>
                      {i + 1}. {c.name}
                    </Text>
                    <View style={s.row}>
                      {rbCol.rubric!.levels.map((l, k) => (
                        <Chip
                          key={k}
                          label={`${l.label} · ${l.points}`}
                          on={rb.marks[i] === k}
                          onPress={() => {
                            const marks = [...rb.marks];
                            while (marks.length <= i) marks.push(-1);
                            marks[i] = marks[i] === k ? -1 : k;
                            setRb({ ...rb, marks });
                          }}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </ScrollView>
              {rbNow ? (
                <Text style={s.label}>
                  Toplam {rbNow.raw}/{rbNow.max} → Not {rbNow.pct ?? '–'}
                  {!rbNow.done && rbNow.pct !== null ? ' (eksik ölçüt var)' : ''}
                </Text>
              ) : null}
              <View style={s.row}>
                <Button label="Kapat" variant="ghost" onPress={() => setRb(null)} />
                <Button label="Kaydet" variant="ghost" busy={busy} onPress={() => saveRubric(false)} />
                <Button label="Kaydet, sonraki" busy={busy} onPress={() => saveRubric(true)} />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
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
  headCell: {
    width: CELL_W,
    height: 58,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: t.c.border,
    backgroundColor: t.c.track,
  },
  headTitle: { fontSize: 11, fontWeight: '800', color: t.c.text, textAlign: 'center' },
  kind: { fontSize: 9, fontWeight: '900', color: t.c.textMuted, textTransform: 'uppercase' },
  cell: {
    width: CELL_W,
    height: 44,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: t.c.border,
  },
  name: { fontSize: font.small, fontWeight: '700', color: t.c.text },
  val: {
    minWidth: 44,
    textAlign: 'center',
    fontSize: font.small,
    fontWeight: '800',
    paddingVertical: 4,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  cellInput: {
    width: 56,
    height: 34,
    textAlign: 'center',
    fontSize: font.small,
    fontWeight: '800',
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.sm,
    padding: 0,
  },
  foot: { backgroundColor: t.c.track, borderBottomWidth: 0 },
  footText: { fontSize: 12, fontWeight: '800', color: t.c.textMuted },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: t.c.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
}));
