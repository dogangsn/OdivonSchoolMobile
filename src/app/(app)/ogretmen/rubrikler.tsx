import Ionicons from '@expo/vector-icons/Ionicons';
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Toggle, esc, printSheet } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import {
  RUBRIC_MAX_CRITERIA,
  RUBRIC_MAX_LEVELS,
  RUBRIC_PRESETS,
  Rubric,
  SavedRubric,
  blankRubric,
  cleanRubric,
  rubricMax,
  validateRubric,
} from '@/shared/core/rubric';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function printRubric(r: Rubric) {
  const head = r.levels.map((l) => `<th>${esc(l.label)}<br><small>${l.points} puan</small></th>`).join('');
  const rows = r.criteria
    .map(
      (c, i) =>
        `<tr><td><b>${i + 1}.</b> ${esc(c.name)}</td>${r.levels
          .map((_, k) => `<td>${esc(c.cells?.[k] ?? '')}</td>`)
          .join('')}</tr>`
    )
    .join('');
  void printSheet(
    r.title || 'Dereceli puanlama anahtarı',
    `<h1>${esc(r.title || 'Dereceli puanlama anahtarı')}</h1><p class="name">Öğrenci: ........................ &nbsp; Sınıf: ........ &nbsp; Tarih: ........</p>
<table><thead><tr><th>Ölçüt</th>${head}</tr></thead><tbody>${rows}</tbody></table>
<p class="name">En yüksek toplam: ${rubricMax(r)} puan &nbsp; Toplam: ........ &nbsp; Not (100 üzerinden): ........</p>`,
    'table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #444;padding:6px;vertical-align:top}th{background:#e0e7ff}'
  );
}

/** /ogretmen/rubrikler: dereceli puanlama anahtarları (hazır şablonlar + kendi ölçeklerim). */
export default function RubricLibraryScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [mine, setMine] = useState<SavedRubric[]>([]);
  const [draft, setDraft] = useState<Rubric | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCells, setShowCells] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    return onSnapshot(
      query(collection(db, 'teacherRubrics'), where('ownerId', '==', profile.uid)),
      (snap) => setMine(snap.docs.map((d) => d.data() as SavedRubric).sort((a, b) => b.updatedAt - a.updatedAt)),
      () => setMine([])
    );
  }, [profile]);

  const open = (r: Rubric, id: string | null) => {
    const copy = clone(cleanRubric(r));
    setDraft(copy);
    setEditingId(id);
    setShowCells(copy.criteria.some((c) => c.cells?.some((x) => x)));
    setErrors([]);
    setNotice(null);
  };
  const edit = (fn: (r: Rubric) => void) =>
    setDraft((d) => {
      if (!d) return d;
      const r = clone(d);
      fn(r);
      return r;
    });

  const save = async () => {
    if (!profile || !draft) return;
    const errs = validateRubric(draft);
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      const ref = editingId ? doc(db, `teacherRubrics/${editingId}`) : doc(collection(db, 'teacherRubrics'));
      const d: SavedRubric = { ...cleanRubric(draft), id: ref.id, ownerId: profile.uid, updatedAt: Date.now() };
      await setDoc(ref, d);
      setEditingId(ref.id);
      setNotice('Ölçek kaydedildi. Not defterinde sütun eklerken seçebilirsiniz.');
    } catch {
      setErrors(['Kaydedilemedi, tekrar deneyin.']);
    } finally {
      setBusy(false);
    }
  };

  const remove = (r: SavedRubric) =>
    showDialog('Silinsin mi?', `"${r.title}" silinsin mi? Bu ölçekle verilmiş notlar not defterinde kalır.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => void deleteDoc(doc(db, `teacherRubrics/${r.id}`)).catch(() => undefined),
      },
    ]);

  const field = (value: string, onChange: (v: string) => void, placeholder: string, max: number, extra?: object) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={t.c.textFaint}
      maxLength={max}
      style={[s.input, extra]}
    />
  );

  const listRow = (title: string, sub: string, onPress: () => void, onDelete?: () => void, key?: string) => (
    <View key={key ?? title} style={s.row}>
      <View style={{ flex: 1 }}>
        <PressableScale accessibilityRole="button" onPress={onPress} style={s.rowBtn}>
          <Text style={s.rowTitle}>{title}</Text>
          <Text style={s.meta}>{sub}</Text>
        </PressableScale>
      </View>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Sil" onPress={onDelete} hitSlop={8}>
          <Ionicons name="trash-outline" size={20} color={t.c.danger} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.c.background }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}>
        <Muted>
          Performans görevi, proje ve sunum için ölçütleri ve düzeyleri belirleyin. Not defterinde sütun eklerken ölçeği
          seçin; not 100 üzerinden kendiliğinden hesaplanır.
        </Muted>
        <Button label="Boş ölçek" icon="add" onPress={() => open(blankRubric(), null)} />
        <Text style={s.h3}>Ölçeklerim</Text>
        {mine.length ? (
          mine.map((r) =>
            listRow(
              r.title,
              `${r.criteria.length} ölçüt`,
              () => open(r, r.id),
              () => remove(r),
              r.id
            )
          )
        ) : (
          <Muted>Henüz kayıtlı ölçeğiniz yok. Bir hazır şablondan başlayabilirsiniz.</Muted>
        )}
        <Text style={s.h3}>Hazır şablonlar</Text>
        {RUBRIC_PRESETS.map((p) => listRow(p.title, `${p.criteria.length} ölçüt`, () => open(p, null)))}
      </ScrollView>

      <Modal visible={!!draft} animationType="slide" onRequestClose={() => setDraft(null)}>
        {draft ? (
          <View style={{ flex: 1, backgroundColor: t.c.background, paddingTop: insets.top }}>
            <View style={s.head}>
              <Text style={[s.h3, { flex: 1 }]}>{editingId ? 'Ölçeği düzenle' : 'Yeni ölçek'}</Text>
              <Button label="Kapat" variant="ghost" onPress={() => setDraft(null)} />
            </View>
            <ScrollView
              contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: insets.bottom + space.xxl }}
              keyboardShouldPersistTaps="handled">
              {field(
                draft.title,
                (v) => edit((r) => (r.title = v)),
                'Ölçeğin adı, örn. 7. sınıf Fen proje ölçeği',
                100
              )}

              <Card style={{ gap: space.sm }}>
                <Text style={s.label}>Düzeyler (en iyiden başlayarak)</Text>
                {draft.levels.map((l, i) => (
                  <View key={i} style={s.inline}>
                    {field(l.label, (v) => edit((r) => (r.levels[i].label = v)), 'Düzey', 30, { flex: 1, minWidth: 0 })}
                    {field(
                      String(l.points),
                      (v) => edit((r) => (r.levels[i].points = Number(v.replace(/\D/g, '')) || 0)),
                      'Puan',
                      3,
                      { width: 64, textAlign: 'center' }
                    )}
                    <Text style={s.meta}>puan</Text>
                    {draft.levels.length > 2 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Düzeyi sil"
                        hitSlop={8}
                        onPress={() =>
                          edit((r) => {
                            r.levels.splice(i, 1);
                            r.criteria.forEach((c) => c.cells?.splice(i, 1));
                          })
                        }>
                        <Ionicons name="close-circle" size={22} color={t.c.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>
                ))}
                {draft.levels.length < RUBRIC_MAX_LEVELS ? (
                  <Button
                    label="Düzey ekle"
                    icon="add"
                    variant="ghost"
                    onPress={() =>
                      edit((r) => {
                        const last = r.levels[r.levels.length - 1];
                        r.levels.push({ label: 'Yetersiz', points: Math.max(0, (last?.points ?? 1) - 1) });
                      })
                    }
                  />
                ) : null}
                <Text style={s.meta}>En yüksek toplam: {rubricMax(draft)} puan → 100</Text>
              </Card>

              <Toggle label="Her düzey için açıklama yaz" value={showCells} onChange={setShowCells} />

              {draft.criteria.map((c, i) => (
                <Card key={i} style={{ gap: space.sm }}>
                  <View style={s.inline}>
                    <Text style={[s.label, { flex: 1 }]}>{i + 1}. ölçüt</Text>
                    {(
                      [
                        ['arrow-up', 'Yukarı', -1],
                        ['arrow-down', 'Aşağı', 1],
                      ] as const
                    ).map(([icon, label, d]) => (
                      <Pressable
                        key={label}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        hitSlop={6}
                        onPress={() =>
                          edit((r) => {
                            const j = i + d;
                            if (j < 0 || j >= r.criteria.length) return;
                            [r.criteria[i], r.criteria[j]] = [r.criteria[j], r.criteria[i]];
                          })
                        }>
                        <Ionicons name={icon} size={20} color={t.c.textMuted} />
                      </Pressable>
                    ))}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Ölçütü sil"
                      hitSlop={6}
                      onPress={() => edit((r) => r.criteria.splice(i, 1))}>
                      <Ionicons name="trash-outline" size={20} color={t.c.danger} />
                    </Pressable>
                  </View>
                  {field(c.name, (v) => edit((r) => (r.criteria[i].name = v)), `${i + 1}. ölçüt`, 120)}
                  {showCells
                    ? draft.levels.map((l, k) => (
                        <View key={k} style={{ gap: 2 }}>
                          <Text style={s.meta}>
                            {l.label} ({l.points} puan)
                          </Text>
                          {field(
                            c.cells?.[k] ?? '',
                            (v) =>
                              edit((r) => {
                                const cells = r.criteria[i].cells ?? new Array(r.levels.length).fill('');
                                cells[k] = v;
                                r.criteria[i].cells = cells;
                              }),
                            '(isteğe bağlı)',
                            200
                          )}
                        </View>
                      ))
                    : null}
                </Card>
              ))}
              <Button
                label="Ölçüt ekle"
                icon="add"
                variant="ghost"
                disabled={draft.criteria.length >= RUBRIC_MAX_CRITERIA}
                onPress={() =>
                  edit((r) => void (r.criteria.length < RUBRIC_MAX_CRITERIA && r.criteria.push({ name: '' })))
                }
              />
              {errors.map((e) => (
                <Text key={e} style={{ color: t.c.danger, fontWeight: '700' }}>
                  {e}
                </Text>
              ))}
              {notice ? <Text style={{ color: t.c.success, fontWeight: '700' }}>✓ {notice}</Text> : null}
              <Button
                label="Boş ölçeği yazdır"
                icon="print-outline"
                variant="ghost"
                onPress={() => printRubric(draft)}
              />
              <Button
                label={editingId ? 'Kaydet' : 'Ölçeklerime kaydet'}
                icon="save-outline"
                busy={busy}
                onPress={() => void save()}
              />
            </ScrollView>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  meta: { fontSize: font.small, color: t.c.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  rowBtn: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  rowTitle: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
}));
