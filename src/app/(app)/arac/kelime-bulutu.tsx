import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ToolScreen, esc, printSheet, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, tap } from '@/ui';

const PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];
const SAMPLE = {
  Fotosentez: 6,
  Kloroplast: 4,
  Oksijen: 5,
  Güneş: 3,
  Glikoz: 3,
  Yaprak: 2,
  Karbondioksit: 4,
  Enerji: 2,
};

/** Kelime bulutu & çıkış bileti (web /araclar/kelime-bulutu): çok söylenen kavram büyür. */
export default function WordCloud() {
  const t = useTheme();
  const s = useStyles();
  const [question, setQuestion] = useState('Bugünkü dersten aklında kalan en önemli kavram ne?');
  const [draft, setDraft] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const cloud = useMemo(() => {
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = entries[0]?.[1] ?? 1;
    return entries.map(([text, count], i) => ({
      text,
      count,
      size: Math.round(16 + (count / max) * 26),
      color: PALETTE[i % PALETTE.length],
    }));
  }, [counts]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  function add(raw: string) {
    const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 32);
    if (!clean) return;
    const key = clean.charAt(0).toLocaleUpperCase('tr') + clean.slice(1).toLocaleLowerCase('tr');
    setCounts((m) => ({ ...m, [key]: (m[key] ?? 0) + 1 }));
  }
  function submit() {
    if (!draft.trim()) return;
    draft.split(',').forEach(add);
    setDraft('');
    tap();
  }
  function print() {
    const words = cloud
      .map(
        (w) =>
          `<span style="font-size:${w.size + 6}px;color:${w.color}">${esc(w.text)}${w.count > 1 ? `<sup>${w.count}</sup>` : ''}</span>`
      )
      .join('');
    void printSheet(
      'Kelime Bulutu',
      `<h1>${esc(question || 'Dersin Kelime Bulutu')}</h1><div class="c">${words}</div><p class="name">Toplam yanıt: ${total} · Farklı kavram: ${cloud.length}</p>`,
      `.c{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 22px;padding:24px}.c span{font-weight:800}sup{font-size:.45em}`
    );
  }

  return (
    <ToolScreen id="kelime-bulutu">
      <Card>
        <Text style={s.small}>Tahta sorusu</Text>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Bugünkü dersten aklında kalan tek kelime ne?"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
        />
      </Card>
      <Card style={{ minHeight: 240, borderWidth: 1.5, borderColor: t.c.primarySoft }}>
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>{question || 'Dersin Kelime Bulutu'}</Text>
        {cloud.length ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              columnGap: 16,
              rowGap: 6,
              paddingVertical: space.md,
            }}>
            {cloud.map((w) => (
              <Pressable key={w.text} onPress={() => add(w.text)} accessibilityLabel={`${w.text}, ${w.count} kez`}>
                <Text style={{ fontSize: w.size, fontWeight: '900', color: w.color }}>
                  {w.text}
                  {w.count > 1 ? <Text style={{ fontSize: 11, opacity: 0.7 }}> {w.count}</Text> : null}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={[s.small, { textAlign: 'center', marginVertical: space.xl }]}>
            Henüz kelime yok. Aşağıdan ekle ya da örneği yükle.
          </Text>
        )}
        <Text style={s.small}>
          Toplam yanıt: {total} · Farklı kavram: {cloud.length}
        </Text>
      </Card>
      <Card>
        <Text style={s.cardTitle}>Yanıt ekle</Text>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            returnKeyType="done"
            maxLength={120}
            placeholder="Kelime yaz (virgülle çoklu)"
            placeholderTextColor={t.c.textFaint}
            style={[s.input, { flex: 1, minWidth: 0 }]}
          />
          <View style={{ width: 90 }}>
            <Button label="Ekle" onPress={submit} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button variant="ghost" label="Örnek yükle" icon="sparkles" onPress={() => setCounts(SAMPLE)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button variant="danger" label="Temizle" icon="trash-outline" onPress={() => setCounts({})} />
          </View>
        </View>
        {cloud.slice(0, 8).map((w) => (
          <View key={w.text} style={s.between}>
            <Text style={{ flex: 1, color: t.c.text, fontWeight: '700' }}>{w.text}</Text>
            <Text style={{ fontWeight: '900', color: t.c.text }}>{w.count}</Text>
            <Pressable
              hitSlop={8}
              accessibilityLabel={`${w.text} sil`}
              onPress={() =>
                setCounts((m) => {
                  const next = { ...m };
                  delete next[w.text];
                  return next;
                })
              }>
              <Ionicons name="close-circle" size={20} color={t.c.danger} />
            </Pressable>
          </View>
        ))}
      </Card>
      <Button variant="ghost" label="Yazdır / PDF" icon="print-outline" onPress={print} disabled={!cloud.length} />
    </ToolScreen>
  );
}
