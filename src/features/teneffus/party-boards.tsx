/**
 * Kelime ve parti tahtaları (web features/teneffus/games/*-board.ts karşılıkları):
 * Wordle Düellosu, Kelime Izgarası (Boggle), Harf Çorbası (Anagram), Kod Adları, Casus Kim?
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { BounceIn, FadeIn, FadeInDown, FlipInEasyX, ZoomIn } from 'react-native-reanimated';

import type {
  AnagramView,
  BoggleView,
  CodenamesColor,
  CodenamesView,
  SpyfallView,
  WordleTile,
  WordleVsView,
} from '@/shared/models/teneffus/games';
import type { TeneffusPlayerView } from '@/shared/models/teneffus/protocol';
import { font, radius } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { FlipCard, PopNumber, TurnBanner } from './fx';
import { Chip, GameButton, Hint, nameOf, PlayerPill, Row, tapLight, useBoardWidth, type BoardProps } from './kit';

const TILE: Record<WordleTile, string> = { G: '#16a34a', Y: '#d97706', X: '#64748b' };

/** Puan sırasına göre oyuncu rozetleri (scores: uid -> puan). */
function ScoreBar({
  players,
  myUid,
  scores,
  counts,
}: {
  players: TeneffusPlayerView[];
  myUid: string | null;
  scores: Record<string, number>;
  counts?: Record<string, number>;
}) {
  const list = players.filter((p) => !p.left).sort((a, b) => (scores[b.uid] ?? 0) - (scores[a.uid] ?? 0));
  return (
    <Row>
      {list.map((p) => (
        <PlayerPill
          key={p.uid}
          label={
            counts ? `${nameOf(players, p.uid, myUid)} · ${counts[p.uid] ?? 0} kel.` : nameOf(players, p.uid, myUid)
          }
          score={scores[p.uid] ?? 0}
          active={p.uid === myUid}
        />
      ))}
    </Row>
  );
}

// ---------------------------------------------------------------- Wordle

const KB_ROWS = ['ERTYUIOPĞÜ', 'ASDFGHJKLŞİ', 'ZCVBNMÖÇ'];

export function WordleVsBoard({ view: v, isBoard, act }: BoardProps<WordleVsView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(340);
  const [guess, setGuess] = useState('');
  const tile = Math.floor((width - 4 * 6) / 5);
  const canType = !isBoard && !v.revealedWord && v.myGuesses.length < 6;
  // Klavyede harflerin bilinen en iyi durumu (yeşil > sarı > gri).
  const keyState = useMemo(() => {
    const m: Record<string, WordleTile> = {};
    for (const g of v.myGuesses) {
      [...g.word].forEach((ch, i) => {
        const st = g.tiles[i];
        const prev = m[ch];
        if (st === 'G' || (st === 'Y' && prev !== 'G') || (st === 'X' && !prev)) m[ch] = st;
      });
    }
    return m;
  }, [v.myGuesses]);
  const type = (ch: string) => {
    if (!canType || [...guess].length >= 5) return;
    tapLight();
    setGuess(guess + ch);
  };
  const submit = () => {
    if ([...guess].length !== 5) return;
    tapLight();
    act({ kind: 'guess', word: guess });
    setGuess('');
  };
  const rowLetters = (row: number): string[] => {
    if (row < v.myGuesses.length) return [...v.myGuesses[row].word];
    if (row === v.myGuesses.length && canType) return [...guess];
    return [];
  };
  return (
    <View style={s.wrap}>
      <Row>
        <Chip label={`🟩 Tur ${v.round} / ${v.maxRounds}`} />
        {v.revealedWord ? <Chip tone="ok" label={`Kelime: ${v.revealedWord}`} /> : null}
      </Row>
      {!isBoard ? (
        <View style={{ gap: 6 }}>
          {[0, 1, 2, 3, 4, 5].map((row) => {
            const letters = rowLetters(row);
            const done = v.myGuesses[row];
            return (
              <View key={row} style={{ flexDirection: 'row', gap: 6 }}>
                {[0, 1, 2, 3, 4].map((col) => {
                  const ch = letters[col] ?? '';
                  const st = done?.tiles[col];
                  const front = (
                    <View style={[s.wlTile, { width: tile, height: tile }, ch ? s.wlTileFilled : null]}>
                      <Text style={[s.wlLetter, { fontSize: tile * 0.45 }]}>{ch}</Text>
                    </View>
                  );
                  if (!st) return <View key={col}>{front}</View>;
                  return (
                    <Animated.View
                      key={`${row}-${col}-${st}`}
                      entering={FlipInEasyX.delay(col * 110).duration(320)}
                      style={[
                        s.wlTile,
                        { width: tile, height: tile, backgroundColor: TILE[st], borderColor: TILE[st] },
                      ]}>
                      <Text style={[s.wlLetter, { fontSize: tile * 0.45, color: '#fff' }]}>{ch}</Text>
                    </Animated.View>
                  );
                })}
              </View>
            );
          })}
        </View>
      ) : null}
      {canType ? (
        <View style={{ gap: 6, alignSelf: 'stretch' }}>
          {KB_ROWS.map((r, ri) => (
            <View key={ri} style={{ flexDirection: 'row', gap: 4, justifyContent: 'center' }}>
              {ri === 2 ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Gönder"
                  onPress={submit}
                  style={[s.kbKey, s.kbWide, { backgroundColor: t.c.primary }]}>
                  <Ionicons name="return-down-back" size={18} color="#fff" />
                </PressableScale>
              ) : null}
              {[...r].map((k) => {
                const st = keyState[k];
                return (
                  <PressableScale
                    key={k}
                    accessibilityRole="button"
                    accessibilityLabel={k}
                    onPress={() => type(k)}
                    style={[s.kbKey, st && { backgroundColor: TILE[st], borderColor: TILE[st] }]}>
                    <Text style={[s.kbText, st && { color: '#fff' }]}>{k}</Text>
                  </PressableScale>
                );
              })}
              {ri === 2 ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Sil"
                  onPress={() => setGuess([...guess].slice(0, -1).join(''))}
                  style={[s.kbKey, s.kbWide]}>
                  <Ionicons name="backspace-outline" size={18} color={t.c.text} />
                </PressableScale>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={s.panel}>
        <Text style={s.panelTitle}>🏁 Canlı yarış (harfler gizli)</Text>
        {v.progress.map((p) => (
          <View key={p.uid} style={[s.wlProg, p.solved && { borderColor: t.c.success }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.wlProgName} numberOfLines={1}>
                {p.name}
              </Text>
              <Text style={s.wlProgSub}>
                {p.solved ? '🏆 Buldu!' : `${p.attempts}/6`} · {p.score}p
              </Text>
            </View>
            <View style={{ gap: 2 }}>
              {p.rows.map((r, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 2 }}>
                  {r.map((x, j) => (
                    <View key={j} style={[s.miniTile, { backgroundColor: x === 'X' ? t.c.track : TILE[x] }]} />
                  ))}
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Harf seçme tepsisi

/** Dokunarak kelime kurma: seçilen harfler, sil / temizle / ekle. */
function WordTray({
  letters,
  picked,
  onBack,
  onClear,
  onSubmit,
}: {
  letters: string[];
  picked: number[];
  onBack: () => void;
  onClear: () => void;
  onSubmit: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const word = picked.map((i) => letters[i]).join('');
  return (
    <View style={{ gap: 10, alignSelf: 'stretch' }}>
      <View style={s.trayWord}>
        {word ? (
          [...word].map((ch, i) => (
            <Animated.Text key={`${i}-${ch}`} entering={ZoomIn.duration(160)} style={s.trayLetter}>
              {ch}
            </Animated.Text>
          ))
        ) : (
          <Text style={s.trayPlaceholder}>Harflere dokunarak kelime kur</Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Sil" onPress={onBack} style={s.trayBtn}>
          <Ionicons name="backspace-outline" size={20} color={t.c.text} />
        </PressableScale>
        <PressableScale accessibilityRole="button" accessibilityLabel="Temizle" onPress={onClear} style={s.trayBtn}>
          <Ionicons name="close" size={20} color={t.c.text} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <GameButton label="Ekle ✓" onPress={onSubmit} disabled={[...word].length < 3} />
        </View>
      </View>
    </View>
  );
}

function FoundWords({ words }: { words: { word: string; points: number }[] }) {
  const s = useStyles();
  if (!words.length) return <Hint>Henüz kelime bulmadın.</Hint>;
  return (
    <View style={s.foundWrap}>
      {words.map((w) => (
        <Animated.View key={w.word} entering={BounceIn} style={s.found}>
          <Text style={s.foundText}>{w.word}</Text>
          <Text style={s.foundPts}>+{w.points}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

function AllWords({
  players,
  myUid,
  allWords,
}: {
  players: TeneffusPlayerView[];
  myUid: string | null;
  allWords: Record<string, string[]>;
}) {
  const s = useStyles();
  const ids = Object.keys(allWords);
  if (!ids.length) return null;
  return (
    <View style={s.panel}>
      <Text style={s.panelTitle}>📜 Bulunan kelimeler</Text>
      {ids.map((uid) => (
        <Text key={uid} style={s.allRow}>
          <Text style={{ fontWeight: '900' }}>{nameOf(players, uid, myUid)}: </Text>
          {allWords[uid].join(', ') || '—'}
        </Text>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- Boggle

const adjacent = (a: number, b: number) => {
  const ar = Math.floor(a / 4);
  const ac = a % 4;
  const br = Math.floor(b / 4);
  const bc = b % 4;
  return a !== b && Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1;
};

export function BoggleBoard({ view: v, myUid, players, isBoard, act }: BoardProps<BoggleView>) {
  const s = useStyles();
  const width = useBoardWidth(340);
  const [path, setPath] = useState<number[]>([]);
  const gap = 8;
  const cube = Math.floor((width - gap * 3) / 4);
  const playing = !isBoard && v.phase === 'playing';
  const last = path[path.length - 1];
  const canTap = (i: number) => playing && !path.includes(i) && (last === undefined || adjacent(last, i));
  const submit = () => {
    const w = path.map((i) => v.grid[i]).join('');
    if ([...w].length < 3) return;
    tapLight();
    act({ kind: 'word', text: w });
    setPath([]);
  };
  return (
    <View style={s.wrap}>
      <View style={[s.bgFrame, { width: width + 20 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, width }}>
          {v.grid.map((ch, i) => {
            const on = path.includes(i);
            const ok = canTap(i);
            return (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={ch}
                disabled={!ok}
                onPress={() => {
                  tapLight();
                  setPath([...path, i]);
                }}
                style={[
                  s.cube,
                  { width: cube, height: cube },
                  on && s.cubeOn,
                  playing && !on && !ok && path.length > 0 && { opacity: 0.45 },
                ]}>
                <Text style={[s.cubeText, { fontSize: cube * 0.42 }, on && { color: '#fff' }]}>{ch}</Text>
                {on ? <Text style={s.cubeOrder}>{path.indexOf(i) + 1}</Text> : null}
              </PressableScale>
            );
          })}
        </View>
      </View>
      {playing ? (
        <>
          <WordTray
            letters={v.grid}
            picked={path}
            onBack={() => setPath(path.slice(0, -1))}
            onClear={() => setPath([])}
            onSubmit={submit}
          />
          <Hint>Yan yana (çapraz da olur) harflere sırayla dokun. Her harf bir kez.</Hint>
          <FoundWords words={v.myWords} />
        </>
      ) : null}
      <ScoreBar players={players} myUid={myUid} scores={v.scores} counts={v.counts} />
      {v.phase === 'done' ? <AllWords players={players} myUid={myUid} allWords={v.allWords} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------- Anagram

export function AnagramBoard({ view: v, myUid, players, isBoard, act }: BoardProps<AnagramView>) {
  const s = useStyles();
  const width = useBoardWidth(380);
  const [picked, setPicked] = useState<number[]>([]);
  const [order, setOrder] = useState<number[] | null>(null);
  const idx = order && order.length === v.letters.length ? order : v.letters.map((_, i) => i);
  const gap = 6;
  const tile = Math.min(56, Math.floor((width - gap * 3) / 4));
  const playing = !isBoard && v.phase === 'playing';
  const submit = () => {
    const w = picked.map((i) => v.letters[i]).join('');
    if ([...w].length < 3) return;
    tapLight();
    act({ kind: 'word', text: w });
    setPicked([]);
  };
  const shuffle = () => {
    const a = [...idx];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    tapLight();
    setOrder(a);
  };
  return (
    <View style={s.wrap}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, justifyContent: 'center', width }}>
        {idx.map((i) => {
          const used = picked.includes(i);
          return (
            <PressableScale
              key={`${i}-${v.letters[i]}`}
              accessibilityRole="button"
              accessibilityLabel={v.letters[i]}
              disabled={!playing || used}
              onPress={() => {
                tapLight();
                setPicked([...picked, i]);
              }}
              style={[s.anTile, { width: tile, height: tile }, used && { opacity: 0.3 }]}>
              <Text style={[s.anText, { fontSize: tile * 0.5 }]}>{v.letters[i]}</Text>
            </PressableScale>
          );
        })}
      </View>
      {playing ? (
        <>
          <WordTray
            letters={v.letters}
            picked={picked}
            onBack={() => setPicked(picked.slice(0, -1))}
            onClear={() => setPicked([])}
            onSubmit={submit}
          />
          <GameButton label="🔀 Harfleri karıştır" tone="soft" onPress={shuffle} />
          <FoundWords words={v.myWords} />
        </>
      ) : null}
      <ScoreBar players={players} myUid={myUid} scores={v.scores} counts={v.counts} />
      {v.phase === 'done' ? <AllWords players={players} myUid={myUid} allWords={v.allWords} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------- Kod Adları

const CN_COLORS: Record<CodenamesColor, { bg: string; fg: string; soft: string }> = {
  A: { bg: '#2563eb', fg: '#fff', soft: 'rgba(37,99,235,0.25)' },
  B: { bg: '#dc2626', fg: '#fff', soft: 'rgba(220,38,38,0.25)' },
  N: { bg: '#d6c7a1', fg: '#422006', soft: 'rgba(214,199,161,0.35)' },
  X: { bg: '#111827', fg: '#fff', soft: 'rgba(17,24,39,0.45)' },
};

export function CodenamesBoard({ view: v, myUid, players, act }: BoardProps<CodenamesView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(520);
  const gap = 5;
  const cw = Math.floor((width - gap * 4) / 5);
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState(2);
  const canGiveClue = v.phase === 'clue' && v.spymasters[v.activeTeam] === myUid;
  // İki kişilik oyunda sunucu kaptanın da kart açmasına izin verir.
  const twoPlayer = players.filter((p) => !p.left).length === 2;
  const canPick =
    v.phase === 'guess' &&
    v.myTeam === v.activeTeam &&
    (v.myRole === 'operative' || (twoPlayer && v.myRole === 'spymaster'));
  const spy = v.myRole === 'spymaster';
  const teamColor = v.activeTeam === 'A' ? CN_COLORS.A.bg : CN_COLORS.B.bg;
  const sendClue = () => {
    const w = clueWord.trim();
    if (!w) return;
    tapLight();
    act({ kind: 'clue', word: w, count: clueCount });
    setClueWord('');
  };
  const roleLabel = spy ? '🕵️ Kaptan (gizli harita)' : v.myRole === 'board' ? '🖥️ Akıllı tahta' : '🔎 Ajan';
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill label="🔵 Mavi" score={v.remaining.A} active={v.activeTeam === 'A'} color={CN_COLORS.A.bg} />
        <Chip
          label={`${roleLabel}${v.myTeam ? ` · ${v.myTeam === 'A' ? 'Mavi' : 'Kırmızı'}` : ''}`}
          tone={spy ? 'warn' : 'muted'}
        />
        <PlayerPill label="🔴 Kırmızı" score={v.remaining.B} active={v.activeTeam === 'B'} color={CN_COLORS.B.bg} />
      </Row>
      {v.clue ? (
        <Animated.View entering={FadeInDown} style={[s.cnClue, { borderColor: teamColor }]}>
          <Text style={s.cnClueText}>
            🎯 İpucu: <Text style={{ fontWeight: '900', color: teamColor }}>{v.clue.word}</Text> — {v.clue.count}
          </Text>
          <Text style={s.cnClueSub}>Kalan hak: {v.guessesLeft}</Text>
          {canPick ? <GameButton label="Turu bitir" tone="soft" onPress={() => act({ kind: 'end_turn' })} /> : null}
        </Animated.View>
      ) : canGiveClue ? (
        <View style={s.cnForm}>
          <TextInput
            value={clueWord}
            onChangeText={setClueWord}
            placeholder="Tek kelime ipucu..."
            placeholderTextColor={t.c.textFaint}
            maxLength={20}
            autoCorrect={false}
            style={s.cnInput}
          />
          <View style={s.cnStepper}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Azalt"
              onPress={() => setClueCount(Math.max(1, clueCount - 1))}
              style={s.cnStepBtn}>
              <Text style={s.cnStepText}>−</Text>
            </PressableScale>
            <Text style={s.cnStepVal}>{clueCount}</Text>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Artır"
              onPress={() => setClueCount(Math.min(9, clueCount + 1))}
              style={s.cnStepBtn}>
              <Text style={s.cnStepText}>+</Text>
            </PressableScale>
          </View>
          <GameButton label="İpucu ver" color={teamColor} onPress={sendClue} disabled={!clueWord.trim()} />
        </View>
      ) : v.phase !== 'done' ? (
        <TurnBanner
          mine={false}
          color={teamColor}
          text={`🕵️ ${v.activeTeam === 'A' ? 'Mavi' : 'Kırmızı'} kaptan ipucu hazırlıyor...`}
        />
      ) : null}
      {canPick ? <TurnBanner mine color={teamColor} text="⚡ Takımının kelimelerine dokun!" /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, width }}>
        {v.cards.map((c, i) => {
          const col = c.color ? CN_COLORS[c.color] : null;
          const showFull = c.revealed && col;
          return (
            <PressableScale
              key={i}
              accessibilityRole="button"
              accessibilityLabel={c.word}
              disabled={!canPick || c.revealed}
              onPress={() => {
                tapLight();
                act({ kind: 'pick', index: i });
              }}
              style={[
                s.cnCard,
                { width: cw, height: Math.max(48, cw * 0.72) },
                showFull
                  ? { backgroundColor: col.bg, borderColor: col.bg }
                  : col
                    ? { backgroundColor: col.soft, borderColor: col.bg }
                    : null,
              ]}>
              {showFull ? (
                <Animated.View entering={ZoomIn} style={{ alignItems: 'center' }}>
                  <Text style={[s.cnWord, { color: col.fg }]} numberOfLines={1} adjustsFontSizeToFit>
                    {c.word}
                  </Text>
                </Animated.View>
              ) : (
                <Text
                  style={[s.cnWord, c.revealed && { textDecorationLine: 'line-through' }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit>
                  {c.word}
                </Text>
              )}
              {c.color === 'X' && (spy || c.revealed) ? <Text style={s.cnBomb}>💣</Text> : null}
            </PressableScale>
          );
        })}
      </View>
      {spy && v.phase !== 'done' ? <Hint>Renkli kartları yalnız kaptanlar görür. Siyah kart mayın!</Hint> : null}
    </View>
  );
}

// ---------------------------------------------------------------- Casus Kim?

export function SpyfallBoard({ view: v, myUid, players, act }: BoardProps<SpyfallView>) {
  const t = useTheme();
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const cardW = useBoardWidth(520);
  const myVote = v.votes[myUid ?? ''];
  const voteCount = (uid: string) => Object.values(v.votes).filter((x) => x === uid).length;
  const isBoardRole = !v.isSpy && !v.myLocation;
  const dossier = (
    <View style={[s.sfCard, { backgroundColor: '#1e293b' }]}>
      <Text style={s.sfBadge}>GİZLİ DOSYA</Text>
      <Text style={{ fontSize: 40 }}>🗂️</Text>
      <Text style={s.sfTitle}>Rolünü görmek için dokun</Text>
      <Text style={s.sfSub}>Ekranını kimseye gösterme!</Text>
    </View>
  );
  const role = (
    <View style={[s.sfCard, { backgroundColor: v.isSpy ? '#7f1d1d' : '#14532d' }]}>
      <Text style={s.sfBadge}>{v.isSpy ? 'GİZLİ DOSYA' : 'GİZLİ GÖREV'}</Text>
      <Text style={s.sfTitle}>{v.isSpy ? '🕵️ SEN CASUSSUN!' : `📍 ${v.myLocation}`}</Text>
      <Text style={s.sfSub}>
        {v.isSpy
          ? 'Mekânı bilmiyorsun. Sorulardan ipucu topla, kendini ele verme!'
          : 'Aranızda 1 casus var. Sorularla onu yakala!'}
      </Text>
      <Text style={[s.sfSub, { opacity: 0.7 }]}>Gizlemek için dokun</Text>
    </View>
  );
  return (
    <View style={s.wrap}>
      {isBoardRole ? (
        <View style={[s.sfCard, { backgroundColor: '#1e293b', alignSelf: 'stretch' }]}>
          <Text style={s.sfBadge}>AKILLI TAHTA</Text>
          <Text style={s.sfTitle}>🔎 Casus kim?</Text>
          <Text style={s.sfSub}>Öğrenciler gizli rollerini kendi ekranlarında görüyor.</Text>
        </View>
      ) : (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={open ? 'Rolü gizle' : 'Rolü göster'}
          onPress={() => {
            tapLight();
            setOpen(!open);
          }}
          style={{ width: cardW }}>
          <FlipCard open={open} size={{ width: cardW, height: 170 }} front={role} back={dossier} />
        </PressableScale>
      )}
      {v.phase === 'done' ? (
        <Animated.View entering={BounceIn} style={[s.panel, { alignItems: 'center' }]}>
          <Text style={s.panelTitle}>🎬 Perde iniyor!</Text>
          <Text style={s.sfReveal}>
            Casus: <Text style={{ fontWeight: '900' }}>{nameOf(players, v.revealedSpyUid, myUid)}</Text>
          </Text>
          <Text style={s.sfReveal}>
            Mekân: <Text style={{ fontWeight: '900' }}>{v.revealedLocation ?? '—'}</Text>
          </Text>
        </Animated.View>
      ) : (
        <View style={s.panel}>
          <Text style={s.sfPromptLbl}>💬 Örnek tartışma sorusu</Text>
          <Animated.Text key={v.promptQuestion} entering={FadeIn} style={s.sfPrompt}>
            “{v.promptQuestion}”
          </Animated.Text>
          {v.phase === 'discuss' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <GameButton label="🔄 Başka soru" tone="soft" onPress={() => act({ kind: 'next_prompt' })} />
              </View>
              <View style={{ flex: 1 }}>
                <GameButton label="🗳️ Oylamaya geç" onPress={() => act({ kind: 'start_vote' })} />
              </View>
            </View>
          ) : null}
        </View>
      )}
      {v.phase === 'vote' ? (
        <View style={s.panel}>
          <Text style={s.panelTitle}>🗳️ Casus olduğunu düşündüğün kişiye oy ver</Text>
          <View style={s.gridWrap}>
            {players
              .filter((p) => !p.left)
              .map((p) => {
                const sel = myVote === p.uid;
                return (
                  <PressableScale
                    key={p.uid}
                    accessibilityRole="button"
                    accessibilityLabel={p.name}
                    onPress={() => {
                      tapLight();
                      act({ kind: 'vote', suspectUid: p.uid });
                    }}
                    style={[s.optBtn, sel && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
                    <Text style={s.optText} numberOfLines={1}>
                      {nameOf(players, p.uid, myUid)}
                    </Text>
                    <PopNumber value={voteCount(p.uid)} style={s.voteCnt} />
                  </PressableScale>
                );
              })}
          </View>
        </View>
      ) : null}
      {v.isSpy && v.phase !== 'done' ? (
        <View style={[s.panel, { borderColor: '#b91c1c' }]}>
          <Text style={s.panelTitle}>🎯 Mekânı tahmin et (doğruysa hemen kazanırsın!)</Text>
          <View style={s.gridWrap}>
            {v.locations.map((loc) => (
              <PressableScale
                key={loc}
                accessibilityRole="button"
                accessibilityLabel={loc}
                onPress={() => {
                  tapLight();
                  act({ kind: 'spy_guess', location: loc });
                }}
                style={s.optBtn}>
                <Text style={s.optText}>{loc}</Text>
              </PressableScale>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 14 },
  panel: {
    alignSelf: 'stretch',
    gap: 8,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  panelTitle: { fontWeight: '900', color: t.c.text, fontSize: font.body },
  // Wordle
  wlTile: {
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wlTileFilled: { borderColor: t.c.textMuted },
  wlLetter: { fontWeight: '900', color: t.c.text },
  kbKey: {
    minWidth: 28,
    flexShrink: 1,
    flexGrow: 1,
    maxWidth: 38,
    height: 44,
    borderRadius: 8,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kbWide: { maxWidth: 56, minWidth: 44 },
  kbText: { fontWeight: '900', color: t.c.text, fontSize: font.body },
  wlProg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  wlProgName: { fontWeight: '900', color: t.c.text },
  wlProgSub: { color: t.c.textMuted, fontWeight: '700', fontSize: font.small },
  miniTile: { width: 10, height: 10, borderRadius: 2 },
  // Tepsi
  trayWord: {
    minHeight: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 8,
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: t.c.primary,
    backgroundColor: t.c.primarySoft,
  },
  trayLetter: { fontSize: font.title, fontWeight: '900', color: t.c.text },
  trayPlaceholder: { color: t.c.textMuted, fontWeight: '700' },
  trayBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foundWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  found: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: t.c.successSoft,
  },
  foundText: { fontWeight: '800', color: t.c.text },
  foundPts: { fontWeight: '900', color: t.c.success },
  allRow: { color: t.c.text, fontSize: font.small, lineHeight: 20 },
  // Boggle
  bgFrame: {
    padding: 10,
    borderRadius: radius.lg,
    backgroundColor: '#1d4ed8',
    borderBottomWidth: 6,
    borderBottomColor: '#1e3a8a',
  },
  cube: {
    borderRadius: 12,
    backgroundColor: '#fff7ed',
    borderBottomWidth: 4,
    borderBottomColor: '#fdba74',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cubeOn: { backgroundColor: '#f97316', borderBottomColor: '#c2410c' },
  cubeText: { fontWeight: '900', color: '#7c2d12' },
  cubeOrder: { position: 'absolute', top: 3, right: 6, color: '#fff', fontSize: 11, fontWeight: '900' },
  // Anagram
  anTile: {
    borderRadius: 12,
    backgroundColor: '#fef3c7',
    borderBottomWidth: 4,
    borderBottomColor: '#f59e0b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  anText: { fontWeight: '900', color: '#78350f' },
  // Kod Adları
  cnClue: {
    alignSelf: 'stretch',
    gap: 6,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 2,
    backgroundColor: t.c.surface,
  },
  cnClueText: { color: t.c.text, fontSize: font.h3, fontWeight: '700', textAlign: 'center' },
  cnClueSub: { color: t.c.textMuted, fontWeight: '700', textAlign: 'center' },
  cnForm: { alignSelf: 'stretch', gap: 8 },
  cnInput: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    color: t.c.text,
    paddingHorizontal: 12,
    fontSize: font.body,
    fontWeight: '700',
  },
  cnStepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  cnStepBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: t.c.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cnStepText: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  cnStepVal: { fontSize: font.title, fontWeight: '900', color: t.c.text, minWidth: 30, textAlign: 'center' },
  cnCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.mode === 'dark' ? '#334155' : '#fefce8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cnBomb: { position: 'absolute', top: 1, right: 2, fontSize: 10 },
  cnWord: { fontWeight: '900', fontSize: 11, color: t.c.text, textAlign: 'center' },
  // Casus
  sfCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sfBadge: {
    color: '#fde68a',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 2,
  },
  sfTitle: { color: '#fff', fontWeight: '900', fontSize: font.h2, textAlign: 'center' },
  sfSub: { color: '#e2e8f0', fontWeight: '600', textAlign: 'center', fontSize: font.small },
  sfPromptLbl: { color: t.c.textMuted, fontWeight: '800', fontSize: font.small },
  sfPrompt: { color: t.c.text, fontWeight: '900', fontSize: font.h3 },
  sfReveal: { color: t.c.text, fontSize: font.h3 },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    maxWidth: '100%',
  },
  optText: { fontWeight: '800', color: t.c.text, flexShrink: 1 },
  voteCnt: { fontWeight: '900', color: t.c.primary },
}));
