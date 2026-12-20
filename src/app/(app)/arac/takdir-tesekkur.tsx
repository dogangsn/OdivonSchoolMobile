import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Chip, Chips, ToolScreen, useStyles } from '@/features/tools/kit';
import { GRADE_PRESETS, calculateGradeAverage, type CourseRow, type GradePresetId } from '@/shared/tools/grade-average';
import { font, radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const rowsOf = (id: GradePresetId): CourseRow[] =>
  GRADE_PRESETS[id].courses.map((c, i) => ({ ...c, id: `${id}-${i}`, score: null }));

/** Takdir – Teşekkür ve ağırlıklı ortalama (web /araclar/takdir-tesekkur). */
export default function GradeAverage() {
  const t = useTheme();
  const s = useStyles();
  const [preset, setPreset] = useState<GradePresetId>('ortaokul');
  const [rows, setRows] = useState<CourseRow[]>(rowsOf('ortaokul'));
  const r = useMemo(() => calculateGradeAverage(rows), [rows]);
  const set = (id: string, patch: Partial<CourseRow>) =>
    setRows((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const verdict =
    r.certificate === 'takdir'
      ? { text: '🏅 Takdir Belgesi', color: t.c.success }
      : r.certificate === 'tesekkur'
        ? { text: '🎖️ Teşekkür Belgesi', color: t.c.primary }
        : r.certificate === 'blocked_fail'
          ? { text: `Belge alınamaz: ${r.failedCourses.join(', ')} 50'nin altında`, color: t.c.danger }
          : {
              text: r.filledCount ? `Teşekküre ${r.pointsToTesekkur} puan kaldı` : 'Notlarını gir',
              color: t.c.textMuted,
            };

  return (
    <ToolScreen id="takdir-tesekkur">
      <Chips>
        {(Object.keys(GRADE_PRESETS) as GradePresetId[]).map((id) => (
          <Chip
            key={id}
            label={GRADE_PRESETS[id].label}
            on={id === preset}
            onPress={() => {
              setPreset(id);
              setRows(rowsOf(id));
            }}
          />
        ))}
      </Chips>
      <Card>
        <Text style={[s.big, { fontSize: 48, color: verdict.color }]}>{r.average.toLocaleString('tr-TR')}</Text>
        <Text style={{ textAlign: 'center', fontWeight: '900', color: verdict.color, fontSize: font.h3 }}>
          {verdict.text}
        </Text>
        {r.filledCount && r.certificate !== 'takdir' && r.certificate !== 'blocked_fail' ? (
          <Muted>Takdire {r.pointsToTakdir} puan kaldı. Ortalama ders saatleriyle ağırlıklı hesaplanır.</Muted>
        ) : null}
      </Card>
      <Card>
        <View style={s.between}>
          <Text style={[s.small, { flex: 1, fontWeight: '800' }]}>Ders</Text>
          <Text style={[s.small, { width: 48, textAlign: 'center', fontWeight: '800' }]}>Saat</Text>
          <Text style={[s.small, { width: 64, textAlign: 'center', fontWeight: '800' }]}>Not</Text>
          <View style={{ width: 26 }} />
        </View>
        {rows.map((c) => (
          <View key={c.id} style={s.between}>
            <TextInput
              value={c.name}
              onChangeText={(v) => set(c.id, { name: v })}
              style={{ flex: 1, minWidth: 0, color: t.c.text, fontSize: font.small, paddingVertical: 6 }}
            />
            <TextInput
              value={String(c.hours)}
              onChangeText={(v) => set(c.id, { hours: Number(v.replace(/\D/g, '')) || 0 })}
              keyboardType="number-pad"
              style={[cell(t), { width: 48 }]}
            />
            <TextInput
              value={c.score === null ? '' : String(c.score)}
              onChangeText={(v) => {
                const d = v.replace(/[^\d.,]/g, '').replace(',', '.');
                set(c.id, { score: d === '' ? null : Math.min(100, Number(d) || 0) });
              }}
              keyboardType="decimal-pad"
              placeholder="—"
              placeholderTextColor={t.c.textFaint}
              style={[cell(t), { width: 64, borderColor: c.score !== null && c.score < 50 ? t.c.danger : t.c.border }]}
            />
            <Pressable
              accessibilityLabel="Dersi sil"
              hitSlop={8}
              onPress={() => setRows((l) => l.filter((x) => x.id !== c.id))}
              style={{ width: 26, alignItems: 'center' }}>
              <Ionicons name="close" size={18} color={t.c.textFaint} />
            </Pressable>
          </View>
        ))}
        <Button
          variant="ghost"
          label="Ders ekle"
          icon="add"
          onPress={() => setRows((l) => [...l, { id: `x${Date.now()}`, name: 'Yeni ders', hours: 1, score: null }])}
        />
      </Card>
      <Muted>
        Ortalama 85 ve üzeri Takdir, 70-84,99 Teşekkür. Ortalaması yetse de 50'nin altında dersi olan belge alamaz (MEB
        yönetmeliği).
      </Muted>
    </ToolScreen>
  );
}

const cell = (t: ReturnType<typeof useTheme>) => ({
  borderWidth: 1.5,
  borderColor: t.c.border,
  borderRadius: radius.sm,
  paddingVertical: 6,
  textAlign: 'center' as const,
  color: t.c.text,
  fontWeight: '800' as const,
  marginLeft: space.xs,
});
