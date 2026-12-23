import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import * as Print from 'expo-print';
import { ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { parseNames } from '@/shared/tools/class-list';
import { TOOLS } from '@/shared/features/tools/tool-catalog';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

/** Araç ekranı: katalogdaki başlık + açıklama, kaydırılabilir içerik. */
export function ToolScreen({ id, children, scroll = true }: { id: string; children: ReactNode; scroll?: boolean }) {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const tool = TOOLS.find((x) => x.id === id);
  const head = (
    <>
      <Stack.Screen options={{ title: tool?.title ?? 'Araç' }} />
      {tool ? <Muted>{tool.description}</Muted> : null}
    </>
  );
  if (!scroll) {
    return (
      <View style={[s.content, { flex: 1, backgroundColor: t.c.background, paddingBottom: insets.bottom + space.md }]}>
        {head}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      {head}
      {children}
    </ScrollView>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </PressableScale>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>;
}

export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.stepRow}>
      <Text style={s.stepLabel}>{label}</Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${label} azalt`}
        onPress={() => onChange(Math.max(min, value - step))}
        style={s.stepBtn}>
        <Ionicons name="remove" size={18} color={t.c.primary} />
      </PressableScale>
      <Text style={s.stepValue}>
        {value}
        {unit ? ` ${unit}` : ''}
      </Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${label} artır`}
        onPress={() => onChange(Math.min(max, value + step))}
        style={s.stepBtn}>
        <Ionicons name="add" size={18} color={t.c.primary} />
      </PressableScale>
    </View>
  );
}

/** Aç/kapa satırı (web'deki onay kutuları). */
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.stepRow}>
      <Text style={s.stepLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: t.c.primary, false: t.c.border }}
        thumbColor="#fff"
        accessibilityLabel={label}
      />
    </View>
  );
}

export const esc = (v: unknown) =>
  String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Yazdır / PDF olarak kaydet: sistemin yazdırma penceresini açar. */
export async function printSheet(title: string, body: string, css = '') {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  body{font-family:-apple-system,Roboto,Arial,sans-serif;color:#0f172a;margin:24px}
  h1{text-align:center;font-size:22px;margin:0 0 6px}.name{text-align:center;color:#334155;font-size:13px;margin:0 0 16px}
  ${css}</style></head><body>${body}</body></html>`;
  try {
    await Print.printAsync({ html });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (!/cancel/i.test(msg))
      showDialog('Yazdırılamadı', 'Yazdırma penceresi açılamadı.', undefined, { tone: 'warning', icon: 'print' });
  }
}

const CLASS_KEY = 'odivon_tools_class_list';

/** Tahta araçlarının sınıf listesi (web'de localStorage; burada cihazda). */
export function useClassList(): [string[], (names: string[]) => void, boolean] {
  const [names, setNames] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(CLASS_KEY)
      .then((raw) => {
        const list = raw ? JSON.parse(raw) : [];
        setNames(Array.isArray(list) ? list.filter((n) => typeof n === 'string') : []);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);
  const save = useCallback((next: string[]) => {
    setNames(next);
    void AsyncStorage.setItem(CLASS_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return [names, save, loaded];
}

/** Sınıf listesi kartı: her satıra bir ad (ya da virgülle). */
export function ClassListEditor({ names, onChange }: { names: string[]; onChange: (n: string[]) => void }) {
  const t = useTheme();
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => {
    if (!names.length) setOpen(true);
  }, [names.length]);
  return (
    <Card>
      <View style={s.between}>
        <Text style={s.cardTitle}>Sınıf listesi ({names.length})</Text>
        <PressableScale
          onPress={() => {
            setText(names.join('\n'));
            setOpen(!open);
          }}>
          <Text style={s.link}>{open ? 'Kapat' : 'Düzenle'}</Text>
        </PressableScale>
      </View>
      {open ? (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={'Her satıra bir öğrenci adı\nAli\nAyşe\nZeynep'}
            placeholderTextColor={t.c.textFaint}
            style={s.list}
            textAlignVertical="top"
          />
          <Button
            label="Listeyi kaydet"
            icon="save-outline"
            onPress={() => {
              onChange(parseNames(text));
              setOpen(false);
            }}
          />
        </>
      ) : (
        <Text style={s.small} numberOfLines={2}>
          {names.join(', ')}
        </Text>
      )}
    </Card>
  );
}

export const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  chipText: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  stepLabel: { flex: 1, fontSize: font.body, fontWeight: '700', color: t.c.text },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 64, textAlign: 'center', fontSize: font.body, fontWeight: '900', color: t.c.text },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  cardTitle: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small },
  small: { fontSize: font.small, color: t.c.textMuted },
  list: {
    minHeight: 140,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
  },
  big: { fontSize: 64, fontWeight: '900', color: t.c.text, textAlign: 'center', fontVariant: ['tabular-nums'] },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
}));
