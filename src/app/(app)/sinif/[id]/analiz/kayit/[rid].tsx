import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Toggle } from '@/features/tools/kit';
import { saveRecord, watchRecord } from '@/lib/analysis';
import { watchMembers } from '@/lib/class-admin';
import {
  KIND_ICON,
  KIND_LABEL,
  NET_RULE_LABEL,
  RANK_KEYS,
  RANK_LABEL,
  byName,
  cellError,
  cellsFromEntry,
  dyTotal,
  entryComplete,
  entryFromCells,
  gridColumns,
  level,
  puanSummary,
  type AnalysisEntry,
  type AnalysisRecord,
  type GridColumn,
  type RankKey,
} from '@/shared/core/analysis-report';
import type { ClassMember } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

type RowState = 'bos' | 'girmedi' | 'eksik' | 'tam' | 'hata';
const STATE_LABEL: Record<RowState, string> = {
  bos: 'Boş',
  girmedi: 'Katılmadı',
  eksik: 'Eksik',
  tam: 'Tam',
  hata: 'Hatalı',
};

/** /sinif/:id/analiz/kayit/:rid (web AnalysisEntryPage): bir değerlendirmenin sonuçlarını öğrenci öğrenci girme. */
export default function AnalysisEntryScreen() {
  const { id, rid } = useLocalSearchParams<{ id: string; rid: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<ClassMember[]>([]);
  const [saved, setSaved] = useState<AnalysisRecord | null | undefined>(undefined);
  const [rec, setRec] = useState<AnalysisRecord | null>(null);
  const [cells, setCells] = useState<Record<string, Record<string, string>>>({});
  const [absent, setAbsent] = useState<Record<string, boolean>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const inputs = useRef<Record<string, TextInputInstance | null>>({});

  useEffect(() => watchMembers(id, setList), [id]);
  useEffect(() => watchRecord(id, rid, setSaved), [id, rid]);
  useEffect(() => {
    if (!saved || dirty) return;
    setRec(JSON.parse(JSON.stringify(saved)));
    const c: Record<string, Record<string, string>> = {};
    const a: Record<string, boolean> = {};
    for (const [uid, e] of Object.entries(saved.results ?? {})) {
      if (e === null) a[uid] = true;
      else c[uid] = cellsFromEntry(saved, e);
    }
    setCells(c);
    setAbsent(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const members = byName(list);
  const cols: GridColumn[] = rec ? gridColumns(rec) : [];

  const rows = members.map((m) => {
    const c = cells[m.uid] ?? {};
    const ab = !!absent[m.uid];
    const errors: Record<string, string> = {};
    if (rec && !ab)
      for (const col of cols) {
        const e = cellError(rec, col, c);
        if (e) errors[col.key] = e;
      }
    const entry = rec && !ab ? entryFromCells(rec, c) : null;
    let state: RowState = ab
      ? 'girmedi'
      : entry === undefined
        ? 'bos'
        : rec && entryComplete(rec, entry)
          ? 'tam'
          : 'eksik';
    if (Object.keys(errors).length) state = 'hata';
    let total = '';
    let pct: number | null = null;
    if (rec && state !== 'hata' && entry) {
      if (rec.kind === 'puan') {
        const p = puanSummary(rec, entry);
        pct = p.average;
        total = p.read ? `${p.read} kitap` : '';
      } else {
        const d = dyTotal(rec, entry);
        if (d) {
          total = `${d.d}D / ${d.y}Y`;
          pct = d.pct;
        }
      }
    }
    return { uid: m.uid, name: m.displayName, absent: ab, cells: c, errors, state, total, pct };
  });
  const counts = { tam: 0, eksik: 0, girmedi: 0, bos: 0, hata: 0 };
  for (const r of rows) counts[r.state]++;
  const done = rows.filter((r) => r.pct !== null && r.state === 'tam');
  const classAvg = done.length ? Math.round(done.reduce((a, r) => a + (r.pct ?? 0), 0) / done.length) : null;

  const patch = (p: Partial<AnalysisRecord>) => {
    setRec((r) => (r ? { ...r, ...p } : r));
    setDirty(true);
  };
  const setCell = (uid: string, key: string, v: string) => {
    setCells((all) => ({ ...all, [uid]: { ...(all[uid] ?? {}), [key]: v } }));
    setDirty(true);
  };
  const focusNext = (k: number) => {
    for (let j = k + 1; j < cols.length; j++) {
      const el = inputs.current[cols[j].key];
      if (el && !cols[j].disabled) return el.focus();
    }
  };
  const onCell = (uid: string, col: GridColumn, k: number, v: string) => {
    setCell(uid, col.key, v);
    if (/^\d+$/.test(v) && +v * 10 > col.max && col.group !== 'Derece') focusNext(k);
    else if (col.type === 'item' && /^[x\-]$/i.test(v)) focusNext(k);
  };

  const save = async () => {
    if (!rec) return;
    if (counts.hata) return showDialog('Hatalı hücreler var', 'Kırmızı alanları düzeltmeden kaydedilemez.');
    if (!rec.title.trim()) return showDialog('Başlık gerekli', 'Değerlendirmeye bir başlık verin.');
    const results: Record<string, AnalysisEntry | null> = {};
    const ids = new Set(members.map((m) => m.uid));
    for (const [uid, e] of Object.entries(saved?.results ?? {})) if (!ids.has(uid)) results[uid] = e;
    for (const r of rows) {
      if (r.absent) results[r.uid] = null;
      else {
        const e = entryFromCells(rec, r.cells);
        if (e) results[r.uid] = e;
      }
    }
    setBusy(true);
    try {
      await saveRecord(id, {
        ...rec,
        title: rec.title.trim().slice(0, 80),
        notes: (rec.notes ?? '').slice(0, 500),
        week: rec.week && rec.week > 0 ? Math.round(rec.week) : null,
        results,
      });
      setDirty(false);
      showDialog(
        'Kaydedildi',
        `${counts.tam} öğrenci tam${counts.eksik ? `, ${counts.eksik} öğrencide eksik ders var (rapora “sonuç girilmedi” olarak yansır)` : ''}${counts.girmedi ? `, ${counts.girmedi} öğrenci katılmadı` : ''}.`,
        undefined,
        { tone: counts.eksik ? 'warning' : 'success' }
      );
    } catch {
      showDialog('Kaydedilemedi', 'İnternet bağlantınızı kontrol edip tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  if (saved === undefined || (saved && !rec))
    return (
      <View style={{ padding: space.lg }}>
        <Muted>Yükleniyor…</Muted>
      </View>
    );
  if (!rec)
    return (
      <View style={{ padding: space.lg }}>
        <Muted>Değerlendirme bulunamadı.</Muted>
      </View>
    );

  const lvColor = (p: number | null) => {
    const l = level(p);
    return l === 'turkuaz'
      ? '#06b6d4'
      : l === 'yesil'
        ? t.c.success
        : l === 'sari'
          ? t.c.warning
          : l === 'kirmizi'
            ? t.c.danger
            : t.c.textFaint;
  };
  const stateColor = (st: RowState) =>
    st === 'tam' ? t.c.success : st === 'hata' ? t.c.danger : st === 'eksik' ? t.c.warning : t.c.textFaint;
  const cur = open !== null ? rows[open] : null;
  const groups: { group: string; cols: { c: GridColumn; k: number }[] }[] = [];
  cols.forEach((c, k) => {
    const g = rec.kind === 'puan' ? c.key : c.group;
    const last = groups[groups.length - 1];
    if (last && last.group === g) last.cols.push({ c, k });
    else groups.push({ group: g, cols: [{ c, k }] });
  });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: rec.title }} />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 110 }]}>
        <Card>
          <Text style={s.h}>
            {KIND_ICON[rec.kind]} {rec.title}
          </Text>
          <Muted>
            {KIND_LABEL[rec.kind]} · {rec.templateName}
          </Muted>
          <View style={s.wrap}>
            <Text style={[s.badge, { color: t.c.success }]}>✓ {counts.tam} tam</Text>
            {counts.eksik ? <Text style={[s.badge, { color: t.c.warning }]}>◐ {counts.eksik} eksik</Text> : null}
            {counts.girmedi ? <Text style={s.badge}>– {counts.girmedi} katılmadı</Text> : null}
            {counts.bos ? <Text style={s.badge}>○ {counts.bos} boş</Text> : null}
            {counts.hata ? <Text style={[s.badge, { color: t.c.danger }]}>! {counts.hata} hatalı</Text> : null}
            {classAvg !== null ? (
              <Text style={[s.badge, { color: lvColor(classAvg) }]}>Sınıf ort. %{classAvg}</Text>
            ) : null}
          </View>
          <Button
            label={settings ? 'Ayarları gizle' : 'Başlık ve ayarlar'}
            icon="settings-outline"
            variant="ghost"
            onPress={() => setSettings(!settings)}
          />
          {settings ? (
            <View style={{ gap: space.sm }}>
              <Text style={s.label}>Başlık</Text>
              <TextInput style={s.input} value={rec.title} onChangeText={(v) => patch({ title: v.slice(0, 80) })} />
              {rec.kind === 'dy' ? (
                <>
                  <Text style={s.label}>Hafta</Text>
                  <TextInput
                    style={s.input}
                    keyboardType="number-pad"
                    value={rec.week ? String(rec.week) : ''}
                    onChangeText={(v) => patch({ week: parseInt(v, 10) || null })}
                  />
                </>
              ) : null}
              <Text style={s.label}>Tarih (GG.AA.YYYY ya da boş)</Text>
              <TextInput
                style={s.input}
                value={rec.date ? rec.date.split('-').reverse().join('.') : ''}
                placeholder="15.10.2026"
                placeholderTextColor="#94a3b8"
                onChangeText={(v) => {
                  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(v.trim());
                  patch({ date: m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '' });
                }}
              />
              {rec.kind !== 'puan' ? (
                <>
                  <Text style={s.label}>Soru sayıları</Text>
                  {rec.subjects.map((sub) => (
                    <View key={sub.key} style={s.inline}>
                      <Text style={[s.small, { flex: 1 }]}>{sub.name}</Text>
                      <TextInput
                        style={[s.input, s.num]}
                        keyboardType="number-pad"
                        value={String(sub.questions)}
                        onChangeText={(v) =>
                          patch({
                            subjects: rec.subjects.map((x) =>
                              x.key === sub.key
                                ? { ...x, questions: Math.max(1, Math.min(100, parseInt(v, 10) || 1)) }
                                : x
                            ),
                          })
                        }
                      />
                    </View>
                  ))}
                </>
              ) : null}
              {rec.kind === 'deneme' ? <Muted>Net kuralı: {NET_RULE_LABEL[rec.netRule]}</Muted> : null}
              {rec.kind === 'deneme' && rec.ranks ? (
                <>
                  <Text style={s.label}>Katılım (derecenin paydası)</Text>
                  {RANK_KEYS.map((k: RankKey) => (
                    <View key={k} style={s.inline}>
                      <Text style={[s.small, { flex: 1 }]}>{RANK_LABEL[k]}</Text>
                      <TextInput
                        style={[s.input, s.num]}
                        keyboardType="number-pad"
                        value={rec.participation[k] ? String(rec.participation[k]) : ''}
                        onChangeText={(v) => {
                          const p = { ...rec.participation };
                          const n = parseInt(v, 10);
                          if (n > 0) p[k] = n;
                          else delete p[k];
                          patch({ participation: p });
                        }}
                      />
                    </View>
                  ))}
                </>
              ) : null}
              {rec.kind === 'puan' ? (
                <>
                  <Text style={s.label}>Kitaplar (dağıtılmayanı “Sırada” yapın)</Text>
                  {rec.items.map((it, i) => (
                    <View key={i} style={s.inline}>
                      <TextInput
                        style={[s.input, { flex: 1 }]}
                        value={it.title}
                        onChangeText={(v) =>
                          patch({ items: rec.items.map((x, j) => (j === i ? { ...x, title: v.slice(0, 80) } : x)) })
                        }
                      />
                      <Chip
                        label={it.status === 'okundu' ? 'Dağıtıldı' : 'Sırada'}
                        on={it.status === 'okundu'}
                        onPress={() =>
                          patch({
                            items: rec.items.map((x, j) =>
                              j === i ? { ...x, status: x.status === 'okundu' ? 'sirada' : 'okundu' } : x
                            ),
                          })
                        }
                      />
                    </View>
                  ))}
                  {rec.scoringNote ? <Muted>Puanlama: {rec.scoringNote}</Muted> : null}
                </>
              ) : null}
              <Text style={s.label}>Not (raporda görünmez)</Text>
              <TextInput
                style={[s.input, { minHeight: 60 }]}
                multiline
                value={rec.notes ?? ''}
                onChangeText={(v) => patch({ notes: v.slice(0, 500) })}
              />
            </View>
          ) : null}
        </Card>

        <Muted>
          Öğrenciye dokunup sonuçlarını girin. {rec.kind === 'puan' ? 'Okumadıysa x yazın ya da boş bırakın.' : ''}
        </Muted>
        {rows.map((r, i) => (
          <PressableScale key={r.uid} onPress={() => setOpen(i)}>
            <View style={s.student}>
              <View style={[s.dot, { backgroundColor: stateColor(r.state) }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{r.name}</Text>
                <Text style={[s.small, { color: stateColor(r.state) }]}>
                  {STATE_LABEL[r.state]}
                  {r.total ? ` · ${r.total}` : ''}
                  {r.state === 'hata' ? ` · ${Object.values(r.errors)[0]}` : ''}
                </Text>
              </View>
              {r.pct !== null ? <Text style={[s.pct, { color: lvColor(r.pct) }]}>%{r.pct}</Text> : null}
            </View>
          </PressableScale>
        ))}
        {!rows.length ? <Muted>Sınıfta öğrenci yok.</Muted> : null}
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

      <Modal visible={!!cur} animationType="slide" transparent onRequestClose={() => setOpen(null)}>
        <View style={s.backdrop}>
          {cur && open !== null ? (
            <View style={[s.sheet, { paddingBottom: insets.bottom + space.md }]}>
              <View style={s.inline}>
                <Button label="‹" variant="ghost" disabled={open === 0} onPress={() => setOpen(open - 1)} />
                <View style={{ flex: 1 }}>
                  <Text style={s.h} numberOfLines={1}>
                    {cur.name}
                  </Text>
                  <Muted>
                    {open + 1}/{rows.length} · {STATE_LABEL[cur.state]}
                    {cur.total ? ` · ${cur.total}` : ''}
                    {cur.pct !== null ? ` · %${cur.pct}` : ''}
                  </Muted>
                </View>
                <Button
                  label="›"
                  variant="ghost"
                  disabled={open >= rows.length - 1}
                  onPress={() => setOpen(open + 1)}
                />
              </View>
              <Toggle
                label={rec.kind === 'puan' ? 'Seti almadı / katılmadı' : 'Sınava katılmadı'}
                value={cur.absent}
                onChange={(v) => {
                  setAbsent((a) => ({ ...a, [cur.uid]: v }));
                  setDirty(true);
                }}
              />
              {!cur.absent ? (
                <ScrollView
                  style={{ maxHeight: 380 }}
                  contentContainerStyle={{ gap: space.sm }}
                  keyboardShouldPersistTaps="handled">
                  {groups.map((g) => (
                    <View key={g.group} style={s.inline}>
                      <Text style={[s.small, { flex: 1 }]} numberOfLines={2}>
                        {g.cols[0].c.group}
                      </Text>
                      {g.cols.map(({ c, k }) => (
                        <View key={c.key} style={{ alignItems: 'center' }}>
                          <Text style={s.tiny}>{rec.kind === 'puan' ? `/${c.max}` : c.label}</Text>
                          <TextInput
                            ref={(el) => {
                              inputs.current[c.key] = el;
                            }}
                            editable={!c.disabled}
                            style={[
                              s.input,
                              s.num,
                              cur.errors[c.key] ? { borderColor: t.c.danger } : null,
                              c.disabled ? { opacity: 0.4 } : null,
                            ]}
                            keyboardType={
                              rec.kind === 'puan' ? 'default' : c.type === 'num' ? 'decimal-pad' : 'number-pad'
                            }
                            placeholder={c.disabled ? 'sırada' : '–'}
                            placeholderTextColor="#94a3b8"
                            value={cur.cells[c.key] ?? ''}
                            onChangeText={(v) => onCell(cur.uid, c, k, v)}
                          />
                        </View>
                      ))}
                    </View>
                  ))}
                  {Object.values(cur.errors).length ? (
                    <Text style={[s.small, { color: t.c.danger }]}>{Object.values(cur.errors)[0]}</Text>
                  ) : null}
                </ScrollView>
              ) : null}
              <View style={s.inline}>
                <Button
                  label="Temizle"
                  variant="ghost"
                  onPress={() => {
                    setCells((a) => ({ ...a, [cur.uid]: {} }));
                    setAbsent((a) => ({ ...a, [cur.uid]: false }));
                    setDirty(true);
                  }}
                />
                <View style={{ flex: 1 }}>
                  <Button
                    label={open < rows.length - 1 ? 'Sonraki öğrenci' : 'Bitti'}
                    icon={open < rows.length - 1 ? 'arrow-forward' : 'checkmark'}
                    onPress={() => setOpen(open < rows.length - 1 ? open + 1 : null)}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.sm },
  h: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  tiny: { fontSize: font.tiny, color: t.c.textFaint, fontWeight: '800' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: {
    fontSize: font.small,
    fontWeight: '800',
    color: t.c.textMuted,
    backgroundColor: t.c.track,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  student: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pct: { fontSize: font.h3, fontWeight: '900' },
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
  num: { width: 58, textAlign: 'center', paddingHorizontal: 4 },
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
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: t.c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
  },
}));
