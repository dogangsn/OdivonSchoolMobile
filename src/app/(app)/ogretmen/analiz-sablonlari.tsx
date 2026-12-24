import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Toggle } from '@/features/tools/kit';
import { deleteTemplate, newTemplateId, saveTemplate, watchTemplates } from '@/lib/analysis';
import { useAuth } from '@/lib/auth';
import {
  COLORS,
  COLOR_LABEL,
  KIND_ICON,
  KIND_LABEL,
  MAX_ITEMS,
  MAX_SUBJECTS,
  NET_RULE_LABEL,
  presetTemplates,
  subjectKey,
  templateErrors,
  templateSummary,
  type AnalysisKind,
  type AnalysisTemplate,
  type NetRule,
} from '@/shared/core/analysis-report';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';
import { showDialog } from '@/ui/dialog';

const KINDS: AnalysisKind[] = ['dy', 'deneme', 'puan'];
const NET_RULES = Object.keys(NET_RULE_LABEL) as NetRule[];
const PRESETS = presetTemplates();
const SWATCH: Record<string, string> = {
  yesil: '#10b981',
  pembe: '#ec4899',
  amber: '#f59e0b',
  mor: '#8b5cf6',
  turuncu: '#f97316',
  mavi: '#0ea5e9',
  gri: '#64748b',
};

/** /ogretmen/analiz-sablonlari (web AnalysisTemplates): ders/soru sayıları, kitap listesi, renk. */
export default function AnalysisTemplates() {
  useLocalSearchParams<{ sinif?: string }>();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid ?? '';
  const [own, setOwn] = useState<AnalysisTemplate[]>([]);
  const [edit, setEdit] = useState<AnalysisTemplate | null>(null);
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState('');

  useEffect(() => watchTemplates(uid, setOwn), [uid]);

  const start = (from?: AnalysisTemplate) => {
    const now = Date.now();
    const base: AnalysisTemplate = from
      ? JSON.parse(JSON.stringify(from))
      : {
          id: '',
          ownerId: uid,
          name: '',
          kind: 'dy',
          subjects: [{ key: 'turkce', name: 'Türkçe', questions: 10 }],
          netRule: 'none',
          score: true,
          ranks: true,
          items: [],
          maxScore: 100,
          scoringNote: '',
          color: 'yesil',
          createdAt: now,
          updatedAt: now,
        };
    base.id = newTemplateId();
    base.ownerId = uid;
    base.createdAt = now;
    if (from && from.ownerId) base.name = `${from.name} (kopya)`.slice(0, 100);
    setEdit(base);
  };
  const patch = (p: Partial<AnalysisTemplate>) => setEdit((x) => (x ? { ...x, ...p } : x));
  const errors = edit ? templateErrors(edit) : [];

  const setKind = (kind: AnalysisKind) => {
    if (!edit) return;
    const p: Partial<AnalysisTemplate> = { kind };
    if (kind === 'puan' && !edit.items.length) p.items = Array.from({ length: 10 }, (_, i) => `${i + 1}. kitap`);
    if (kind !== 'puan' && !edit.subjects.length) p.subjects = [{ key: 'turkce', name: 'Türkçe', questions: 10 }];
    patch(p);
  };

  const save = async () => {
    if (!edit || errors.length) return;
    setBusy(true);
    try {
      const t = edit;
      const clean: AnalysisTemplate = {
        ...t,
        name: t.name.trim().slice(0, 100),
        subjects: t.kind === 'puan' ? [] : t.subjects.map((x) => ({ ...x, name: x.name.trim().slice(0, 40) })),
        items: t.kind === 'puan' ? t.items.map((x) => x.trim()) : [],
        score: t.kind === 'deneme' && t.score,
        ranks: t.kind === 'deneme' && t.ranks,
        netRule: t.kind === 'deneme' ? t.netRule : 'none',
        scoringNote: t.scoringNote.trim().slice(0, 200),
        maxScore: Math.round(+t.maxScore || 100),
      };
      await saveTemplate(clean);
      setEdit(null);
      showDialog('Şablon kaydedildi', `“${clean.name}” artık sınıflarınızda kullanılabilir.`, undefined, {
        tone: 'success',
      });
    } catch {
      showDialog('Kaydedilemedi', 'Tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const remove = (t: AnalysisTemplate) =>
    showDialog(`“${t.name}” silinsin mi?`, 'Bu şablonla girilmiş sonuçlar silinmez.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteTemplate(t.id);
          if (edit?.id === t.id) setEdit(null);
        },
      },
    ]);

  const isOwn = (t: AnalysisTemplate) => own.some((x) => x.id === t.id);

  return (
    <ScrollView
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled">
      {edit ? (
        <Card>
          <Text style={s.h}>{isOwn(edit) ? 'Şablonu düzenle' : 'Yeni şablon'}</Text>
          <Text style={s.label}>Ad</Text>
          <TextInput
            style={s.input}
            value={edit.name}
            onChangeText={(v) => patch({ name: v.slice(0, 100) })}
            placeholder="Ör. 4. sınıf haftalık değerlendirme"
            placeholderTextColor="#94a3b8"
          />
          <Text style={s.label}>Tür</Text>
          <View style={s.wrap}>
            {KINDS.map((k) => (
              <Chip
                key={k}
                label={`${KIND_ICON[k]} ${KIND_LABEL[k]}`}
                on={edit.kind === k}
                onPress={() => setKind(k)}
              />
            ))}
          </View>

          {edit.kind !== 'puan' ? (
            <>
              <Text style={s.label}>Dersler ({edit.subjects.reduce((a, x) => a + (+x.questions || 0), 0)} soru)</Text>
              {edit.subjects.map((sub, i) => (
                <View key={i} style={s.inline}>
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    value={sub.name}
                    onChangeText={(name) => {
                      const subjects = edit.subjects.map((x, j) => (j === i ? { ...x, name } : x));
                      subjects[i].key = subjectKey(
                        name,
                        subjects.filter((_, j) => j !== i).map((x) => x.key)
                      );
                      patch({ subjects });
                    }}
                  />
                  <TextInput
                    style={[s.input, s.num]}
                    keyboardType="number-pad"
                    value={sub.questions ? String(sub.questions) : ''}
                    onChangeText={(v) =>
                      patch({
                        subjects: edit.subjects.map((x, j) =>
                          j === i ? { ...x, questions: parseInt(v, 10) || 0 } : x
                        ),
                      })
                    }
                  />
                  <Chip
                    label="✕"
                    on={false}
                    onPress={() => patch({ subjects: edit.subjects.filter((_, j) => j !== i) })}
                  />
                </View>
              ))}
              {edit.subjects.length < MAX_SUBJECTS ? (
                <Button
                  label="Ders ekle"
                  icon="add"
                  variant="ghost"
                  onPress={() => {
                    const name = `Ders ${edit.subjects.length + 1}`;
                    patch({
                      subjects: [
                        ...edit.subjects,
                        {
                          key: subjectKey(
                            name,
                            edit.subjects.map((x) => x.key)
                          ),
                          name,
                          questions: 10,
                        },
                      ],
                    });
                  }}
                />
              ) : null}
            </>
          ) : null}

          {edit.kind === 'deneme' ? (
            <>
              <Text style={s.label}>Net hesabı</Text>
              <View style={s.wrap}>
                {NET_RULES.map((n) => (
                  <Chip
                    key={n}
                    label={NET_RULE_LABEL[n]}
                    on={edit.netRule === n}
                    onPress={() => patch({ netRule: n })}
                  />
                ))}
              </View>
              <Toggle label="Puan alanı" value={edit.score} onChange={(v) => patch({ score: v })} />
              <Toggle label="Derece ve yüzdelik dilim" value={edit.ranks} onChange={(v) => patch({ ranks: v })} />
            </>
          ) : null}

          {edit.kind === 'puan' ? (
            <>
              <Text style={s.label}>Kitaplar / ölçütler ({edit.items.length})</Text>
              {edit.items.map((it, i) => (
                <View key={i} style={s.inline}>
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    value={it}
                    onChangeText={(v) => patch({ items: edit.items.map((x, j) => (j === i ? v.slice(0, 80) : x)) })}
                  />
                  <Chip label="✕" on={false} onPress={() => patch({ items: edit.items.filter((_, j) => j !== i) })} />
                </View>
              ))}
              {edit.items.length < MAX_ITEMS ? (
                <Button
                  label="Kitap ekle"
                  icon="add"
                  variant="ghost"
                  onPress={() => patch({ items: [...edit.items, `${edit.items.length + 1}. kitap`] })}
                />
              ) : null}
              <TextInput
                style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
                multiline
                value={paste}
                onChangeText={setPaste}
                placeholder="Kitap adlarını yapıştırın (her satır bir kitap)"
                placeholderTextColor="#94a3b8"
              />
              {paste.trim() ? (
                <Button
                  label="Listeyi uygula"
                  variant="ghost"
                  onPress={() => {
                    const items = paste
                      .split(/\r?\n/)
                      .map((x) => x.trim())
                      .filter(Boolean)
                      .slice(0, MAX_ITEMS)
                      .map((x) => x.slice(0, 80));
                    if (items.length) patch({ items });
                    setPaste('');
                  }}
                />
              ) : null}
              <View style={s.inline}>
                <Text style={[s.small, { flex: 1 }]}>Kitap başına en yüksek puan</Text>
                <TextInput
                  style={[s.input, s.num]}
                  keyboardType="number-pad"
                  value={edit.maxScore ? String(edit.maxScore) : ''}
                  onChangeText={(v) => patch({ maxScore: parseInt(v, 10) || 0 })}
                />
              </View>
              <TextInput
                style={s.input}
                value={edit.scoringNote}
                onChangeText={(v) => patch({ scoringNote: v.slice(0, 200) })}
                placeholder="Puanlama notu (ör. 12 test × 5 + 5 açık uçlu × 8)"
                placeholderTextColor="#94a3b8"
              />
            </>
          ) : null}

          <Text style={s.label}>Renk</Text>
          <View style={s.wrap}>
            {COLORS.map((c) => (
              <Chip key={c} label={`● ${COLOR_LABEL[c]}`} on={edit.color === c} onPress={() => patch({ color: c })} />
            ))}
          </View>
          <View style={[s.swatch, { backgroundColor: SWATCH[edit.color] }]} />

          {errors.map((e) => (
            <Text key={e} style={s.err}>
              • {e}
            </Text>
          ))}
          <View style={s.wrap}>
            <Button label="Vazgeç" variant="ghost" onPress={() => setEdit(null)} />
            <Button label="Kaydet" icon="save-outline" onPress={save} busy={busy} disabled={!!errors.length} />
          </View>
        </Card>
      ) : (
        <Card>
          <Text style={s.h}>🧩 Değerlendirme şablonları</Text>
          <Muted>
            Ders ve soru sayılarını, deneme ayarlarını ya da kitap listesini bir kez tanımlayın; her sınıfta sonuç
            girerken kullanın.
          </Muted>
          <Button label="Boş şablon" icon="add" onPress={() => start()} />
        </Card>
      )}

      <Text style={s.section}>Şablonlarım</Text>
      {own.map((t) => (
        <Card key={t.id}>
          <Text style={s.name}>
            {KIND_ICON[t.kind]} {t.name}
          </Text>
          <Muted>{templateSummary(t)}</Muted>
          <View style={s.wrap}>
            <Chip label="Düzenle" on={false} onPress={() => setEdit(JSON.parse(JSON.stringify(t)))} />
            <Chip label="Kopyala" on={false} onPress={() => start(t)} />
            <Chip label="Sil" on={false} onPress={() => remove(t)} />
          </View>
        </Card>
      ))}
      {!own.length ? (
        <Muted>Henüz şablonunuz yok. Hazır şablonlardan birini kopyalayarak başlayabilirsiniz.</Muted>
      ) : null}

      <Text style={s.section}>Hazır şablonlar</Text>
      {PRESETS.map((t) => (
        <Card key={t.id}>
          <Text style={s.name}>
            {KIND_ICON[t.kind]} {t.name}
          </Text>
          <Muted>{templateSummary(t)}</Muted>
          <Chip label="Kopyala ve düzenle" on={false} onPress={() => start(t)} />
        </Card>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  section: {
    fontSize: font.small,
    fontWeight: '900',
    color: t.c.textMuted,
    textTransform: 'uppercase',
    marginTop: space.sm,
  },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text, marginTop: space.xs },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  err: { fontSize: font.small, color: t.c.danger, fontWeight: '700' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  swatch: { height: 6, borderRadius: 3 },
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
  num: { width: 64, textAlign: 'center', paddingHorizontal: 4 },
}));
