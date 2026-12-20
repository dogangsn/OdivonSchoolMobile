import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Stepper, Toggle, ToolScreen, esc, printSheet, useStyles } from '@/features/tools/kit';
import { answerCells, buildWordSearch, parseWords, type WordSearch } from '@/shared/tools/word-search';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const START = 'kalem\nsilgi\ndefter\nkitap\nçanta\ncetvel\nboya\nmakas';

/** Kelime avı tasarla (web /araclar/kelime-avi): kelimelerden bulmaca üret, yazdır. */
export default function WordSearchMaker() {
  const t = useTheme();
  const s = useStyles();
  const [title, setTitle] = useState('Kelime Avı');
  const [text, setText] = useState(START);
  const [size, setSize] = useState(12);
  const [diagonal, setDiagonal] = useState(true);
  const [backwards, setBackwards] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const make = (o: { size?: number; diagonal?: boolean; backwards?: boolean } = {}) =>
    buildWordSearch(parseWords(text), {
      size: o.size ?? size,
      diagonal: o.diagonal ?? diagonal,
      backwards: o.backwards ?? backwards,
    });
  const [puzzle, setPuzzle] = useState<WordSearch>(() =>
    buildWordSearch(parseWords(START), { size: 12, diagonal: true, backwards: false })
  );
  const hits = useMemo(() => answerCells(puzzle.placed), [puzzle]);
  const words = useMemo(() => puzzle.placed.map((p) => p.word).sort((a, b) => a.localeCompare(b, 'tr')), [puzzle]);
  const n = puzzle.grid.length;

  function print() {
    const grid = puzzle.grid
      .map(
        (row, r) =>
          `<tr>${row.map((ch, c) => `<td class="${showAnswers && hits.has(`${r}-${c}`) ? 'hit' : ''}">${ch}</td>`).join('')}</tr>`
      )
      .join('');
    void printSheet(
      title,
      `<h1>${esc(title)}</h1><p class="name">Ad Soyad: .............................. Sınıf: ..........</p>
       <table>${grid}</table><div class="words">${words.map((w) => `<span>${w}</span>`).join('')}</div>`,
      `table{border-collapse:collapse;margin:0 auto}td{width:30px;height:30px;border:1px solid #94a3b8;text-align:center;font-weight:700;font-size:16px}
       td.hit{background:#fde68a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
       .words{display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:center;margin-top:18px;font-weight:700}`
    );
  }

  return (
    <ToolScreen id="kelime-avi">
      <Card>
        <Text style={s.cardTitle}>{title}</Text>
        <View style={{ borderWidth: 1, borderColor: t.c.border, borderRadius: radius.sm, overflow: 'hidden' }}>
          {puzzle.grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((ch, c) => (
                <View
                  key={c}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 0.5,
                    borderColor: t.c.border,
                    backgroundColor: showAnswers && hits.has(`${r}-${c}`) ? '#fde68a' : 'transparent',
                  }}>
                  <Text
                    style={{
                      fontSize: n > 15 ? 10 : n > 11 ? 13 : 16,
                      fontWeight: '800',
                      color: showAnswers && hits.has(`${r}-${c}`) ? '#0f172a' : t.c.text,
                    }}>
                    {ch}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
          {words.map((w) => (
            <Text key={w} style={{ fontWeight: '800', color: t.c.text }}>
              {w}
            </Text>
          ))}
        </View>
        {puzzle.skipped.length ? (
          <Text style={{ color: t.c.danger, fontSize: 13 }}>
            Sığmayan kelimeler: {puzzle.skipped.join(', ')}. Tabloyu büyütmeyi dene.
          </Text>
        ) : null}
      </Card>
      <Card>
        <Text style={s.small}>Başlık</Text>
        <TextInput value={title} onChangeText={setTitle} style={s.input} maxLength={60} />
        <Text style={s.small}>Kelimeler (her satıra bir tane, en çok 20)</Text>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          style={[s.list, { minHeight: 120 }]}
          textAlignVertical="top"
        />
        <Stepper
          label="Tablo boyutu"
          value={size}
          min={6}
          max={20}
          unit={`× ${size}`}
          onChange={(v) => (setSize(v), setPuzzle(make({ size: v })))}
        />
        <Toggle
          label="Çapraz kelimeler"
          value={diagonal}
          onChange={(v) => (setDiagonal(v), setPuzzle(make({ diagonal: v })))}
        />
        <Toggle
          label="Ters yazılmış kelimeler"
          value={backwards}
          onChange={(v) => (setBackwards(v), setPuzzle(make({ backwards: v })))}
        />
        <Toggle label="Cevapları göster" value={showAnswers} onChange={setShowAnswers} />
      </Card>
      <Button label="Yeniden oluştur" icon="dice" onPress={() => setPuzzle(make())} />
      <Button variant="ghost" label="Yazdır / PDF" icon="print-outline" onPress={print} />
      <Muted>Cevap anahtarı için önce "Cevapları göster"i aç, sonra yazdır.</Muted>
    </ToolScreen>
  );
}
