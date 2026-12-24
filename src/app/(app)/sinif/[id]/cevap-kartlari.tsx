import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { Stepper, Toggle, esc, printSheet } from '@/features/tools/kit';
import { watchMembers } from '@/lib/class-admin';
import { saveCardMap, watchCardMap } from '@/lib/class-records';
import { watchClass } from '@/lib/teacher';
import { CARD_MAX, assignCards, cardPattern } from '@/shared/core/answer-cards';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted } from '@/ui';

const ORIGIN = 18;
const CELL = 64 / 7;

function cells(n: number) {
  const out: { x: number; y: number }[] = [];
  cardPattern(n).forEach((row, r) =>
    row.forEach((v, k) => v && out.push({ x: ORIGIN + k * CELL, y: ORIGIN + r * CELL }))
  );
  return out;
}

function cardSvg(n: number, name: string) {
  const rects = cells(n)
    .map((q) => `<rect x="${q.x}" y="${q.y}" width="${CELL + 0.05}" height="${CELL + 0.05}" fill="#000"/>`)
    .join('');
  const lt = (rot: number, l: string) => `<text x="50" y="12" class="lt" transform="rotate(${rot} 50 50)">${l}</text>`;
  return `<svg class="cd" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="0.4" y="0.4" width="99.2" height="99.2" rx="4" fill="#fff" stroke="#cbd5e1" stroke-width="0.4" stroke-dasharray="1.5 1"/>${rects}${lt(0, 'A')}${lt(90, 'B')}${lt(180, 'C')}${lt(270, 'D')}<text x="4" y="6" class="meta">${n}</text>${name ? `<text x="96" y="96" class="meta" text-anchor="end">${esc(name)}</text>` : ''}</svg>`;
}

const CSS = `@page{size:A4;margin:10mm}body{margin:0}
.sh{display:grid;grid-template-columns:repeat(2,92mm);gap:8mm 10mm;justify-content:center}
.cd{width:92mm;height:92mm;break-inside:avoid}
.lt{font:700 8px sans-serif;text-anchor:middle;fill:#334155}.meta{font:600 3.4px sans-serif;fill:#64748b}`;

/** /sinif/:id/cevap-kartlari (web CardPrint): öğrenci başına numaralı cevap kartı, A4'e 4 kart. */
export default function CardPrint() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[] | null>(null);
  const [map, setMap] = useState<Record<string, number> | null>(null);
  const [blank, setBlank] = useState(false);
  const [blankCount, setBlankCount] = useState(40);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchCardMap(id, setMap), [id]);

  const sorted = [...(members ?? [])].sort((a, b) => a.displayName.localeCompare(b.displayName, 'tr'));
  const assign = assignCards(
    map ?? {},
    sorted.map((m) => m.uid)
  );
  const list = blank
    ? Array.from({ length: Math.min(CARD_MAX, blankCount) }, (_, i) => ({ n: i + 1, name: '' }))
    : sorted
        .filter((m) => assign[m.uid])
        .map((m) => ({ n: assign[m.uid], name: m.displayName }))
        .sort((a, b) => a.n - b.n);

  // Yeni numaraları bir kez kaydet: yeniden basınca herkesin kartı aynı kalır.
  useEffect(() => {
    if (map === null || members === null || !members.length) return;
    const same =
      Object.keys(assign).length === Object.keys(map).length && Object.entries(assign).every(([u, n]) => map[u] === n);
    if (!same) saveCardMap(id, assign).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, members, id]);

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Muted>
        Her öğrencinin kendi numaralı kartı var. Öğrenci cevabı olan harfi üste getirip kartı kaldırır; siz Kartla cevap
        ekranından sınıfın fotoğrafını çekersiniz. Kalın kağıda basın, katlamayın.
      </Muted>
      <Toggle label="İsimsiz kartlar" value={blank} onChange={setBlank} />
      {blank ? <Stepper label="Adet" value={blankCount} min={1} max={CARD_MAX} onChange={setBlankCount} /> : null}
      {sorted.length > CARD_MAX ? (
        <Text style={[s.small, { color: t.c.danger }]}>Bir sınıfta en fazla {CARD_MAX} kart olabilir.</Text>
      ) : null}
      <Button
        label={`Yazdır / PDF (${list.length} kart)`}
        icon="print-outline"
        disabled={!list.length}
        onPress={() =>
          printSheet(
            `${cls?.name ?? ''} cevap kartları`,
            `<div class="sh">${list.map((c) => cardSvg(c.n, c.name)).join('')}</div>`,
            CSS
          )
        }
      />
      {!list.length && members !== null ? (
        <Muted>Sınıfta öğrenci yok. "İsimsiz kartlar" ile numaralı kart basabilirsiniz.</Muted>
      ) : null}
      <View style={s.grid}>
        {list.map((c) => (
          <View key={c.n} style={s.card}>
            <Svg viewBox="0 0 100 100" width="100%" height="100%">
              <Rect x={0.4} y={0.4} width={99.2} height={99.2} rx={4} fill="#fff" stroke="#cbd5e1" strokeWidth={0.4} />
              {cells(c.n).map((q, i) => (
                <Rect key={i} x={q.x} y={q.y} width={CELL + 0.05} height={CELL + 0.05} fill="#000" />
              ))}
              {(['A', 'B', 'C', 'D'] as const).map((l, i) => (
                <SvgText
                  key={l}
                  x={50}
                  y={12}
                  fontSize={8}
                  fontWeight="700"
                  fill="#334155"
                  textAnchor="middle"
                  transform={`rotate(${i * 90} 50 50)`}>
                  {l}
                </SvgText>
              ))}
              <SvgText x={4} y={6} fontSize={3.4} fill="#64748b">
                {c.n}
              </SvgText>
              {c.name ? (
                <SvgText x={96} y={96} fontSize={3.4} fill="#64748b" textAnchor="end">
                  {c.name}
                </SvgText>
              ) : null}
            </Svg>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md },
  card: { width: '48%', aspectRatio: 1 },
}));
