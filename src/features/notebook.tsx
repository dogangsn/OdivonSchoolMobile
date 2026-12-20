import { Text, View } from 'react-native';

import type { NoteBlock, NoteColor } from '@/lib/notebook';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';

export const NOTE_SWATCH: Record<NoteColor, string> = {
  sari: '#facc15',
  mavi: '#60a5fa',
  yesil: '#34d399',
  pembe: '#f472b6',
  mor: '#a78bfa',
};

export const NOTE_COLOR_LABELS: Record<NoteColor, string> = {
  sari: 'Sarı',
  mavi: 'Mavi',
  yesil: 'Yeşil',
  pembe: 'Pembe',
  mor: 'Mor',
};

/** Kişisel notun gövdesi: başlık, madde, "Akılda Kalsın" ve paragraf blokları. */
export function NoteBlocks({ blocks }: { blocks: NoteBlock[] }) {
  const s = useStyles();
  return (
    <View style={{ gap: space.sm }}>
      {blocks.map((b, i) =>
        b.kind === 'heading' ? (
          <Text key={i} style={s.h}>
            {b.text}
          </Text>
        ) : b.kind === 'list' ? (
          <View key={i} style={{ gap: 4 }}>
            {b.items.map((x, k) => (
              <Text key={k} style={s.p}>
                • {x}
              </Text>
            ))}
          </View>
        ) : b.kind === 'remember' ? (
          <View key={i} style={s.remember}>
            <Text style={s.p}>📌 {b.text}</Text>
          </View>
        ) : (
          <Text key={i} style={s.p} selectable>
            {b.text}
          </Text>
        )
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h: { fontSize: font.h3, fontWeight: '900', color: t.c.primary },
  p: { fontSize: font.body, color: t.c.text, lineHeight: 23 },
  remember: { backgroundColor: t.c.warningSoft, borderRadius: radius.md, padding: space.md },
}));
