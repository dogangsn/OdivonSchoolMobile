/**
 * 1v1 strateji tahtaları (web features/teneffus/games/*-board.ts karşılıkları):
 * Mangala, Noktalar ve Kutular, Sayı Tahmin (Mastermind), Reversi.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { BounceIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import type { DotsBoxesView, MangalaView, MastermindView, ReversiView } from '@/shared/models/teneffus/games';
import { font, radius } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { PopNumber, TurnBanner, WinGlow } from './fx';
import { Hint, nameOf, PlayerPill, Row, tapLight, useBoardWidth, type BoardProps } from './kit';

const P0 = '#2563eb';
const P1 = '#dc2626';

// ---------------------------------------------------------------- Mangala

const PEBBLE_COLORS = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#eab308', '#ec4899'];

export function MangalaBoard({ view: v, myUid, players, act }: BoardProps<MangalaView>) {
  const s = useStyles();
  const width = useBoardWidth(460);
  const myIdx = v.players.indexOf(myUid ?? '');
  const myTurn = myIdx !== -1 && myIdx === v.turnIdx;
  // Oyuncu kendi kuyularını hep altta görür (sıra saat yönünün tersine akar).
  const me = myIdx === 1 ? 1 : 0;
  const bottom = me === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
  const top = me === 0 ? [12, 11, 10, 9, 8, 7] : [5, 4, 3, 2, 1, 0];
  const rightStore = me === 0 ? 6 : 13;
  const leftStore = me === 0 ? 13 : 6;
  const storeW = 46;
  const gap = 5;
  const pit = Math.floor((width - 24 - storeW * 2 - gap * 7) / 6);
  const canSow = (p: number) => {
    if (!myTurn) return false;
    const ok = myIdx === 0 ? p >= 0 && p <= 5 : p >= 7 && p <= 12;
    return ok && v.pits[p] > 0;
  };
  const sow = (p: number) => {
    if (!canSow(p)) return;
    tapLight();
    act({ kind: 'sow', pit: p });
  };
  const ownerOfStore = (store: number) => (store === 6 ? 0 : 1);
  const Store = ({ idx }: { idx: number }) => (
    <View style={[s.mgStore, { width: storeW }]}>
      <Text style={s.mgStoreName} numberOfLines={1}>
        {nameOf(players, v.players[ownerOfStore(idx)], myUid)}
      </Text>
      <PopNumber value={v.pits[idx]} style={s.mgStoreCount} />
      <Text style={s.mgStoreLbl}>HAZİNE</Text>
    </View>
  );
  const Pit = ({ p }: { p: number }) => {
    const n = v.pits[p];
    const playable = canSow(p);
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Kuyu, ${n} taş`}
        disabled={!playable}
        onPress={() => sow(p)}
        style={[
          s.mgPit,
          { width: pit, height: pit + 10, borderRadius: pit / 2 },
          playable && s.mgPitPlayable,
          v.lastPit === p && s.mgPitLast,
        ]}>
        <View style={s.mgPebbles}>
          {Array.from({ length: Math.min(12, n) }, (_, i) => (
            <View key={i} style={[s.mgPebble, { backgroundColor: PEBBLE_COLORS[(p + i) % PEBBLE_COLORS.length] }]} />
          ))}
        </View>
        <Animated.Text key={`${p}-${n}`} entering={ZoomIn.duration(220)} style={s.mgCount}>
          {n}
        </Animated.Text>
      </PressableScale>
    );
  };
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={`🪨 ${nameOf(players, v.players[0], myUid)}`}
          score={v.pits[6]}
          active={v.turnIdx === 0}
          color="#b45309"
        />
        <PlayerPill
          label={`🪨 ${nameOf(players, v.players[1], myUid)}`}
          score={v.pits[13]}
          active={v.turnIdx === 1}
          color="#b45309"
        />
      </Row>
      <View style={[s.mgBoard, { width }]}>
        <Store idx={leftStore} />
        <View style={{ flex: 1, gap: 10 }}>
          <View style={[s.mgRow, { gap }]}>
            {top.map((p) => (
              <Pit key={p} p={p} />
            ))}
          </View>
          <View style={[s.mgRow, { gap }]}>
            {bottom.map((p) => (
              <Pit key={p} p={p} />
            ))}
          </View>
        </View>
        <Store idx={rightStore} />
      </View>
      <TurnBanner
        mine={myTurn}
        color="#b45309"
        text={
          myTurn
            ? '⚡ Sıra sende! Parlayan kuyulardan birini seç.'
            : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`
        }
      />
      <Hint>Senin kuyuların altta. Taşlar saat yönünün tersine dağılır.</Hint>
    </View>
  );
}

// ---------------------------------------------------------------- Noktalar ve Kutular

export function DotsBoxesBoard({ view: v, myUid, players, act }: BoardProps<DotsBoxesView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(380);
  const n = v.size;
  const dot = 12;
  const cell = (width - dot) / n;
  const bar = 8;
  const hit = 26;
  const canPlay = v.players[v.turnIdx] === myUid;
  const pick = (orient: 'h' | 'v', index: number) => {
    if (!canPlay) return;
    tapLight();
    act({ kind: 'edge', orient, index });
  };
  const edgeColor = (o: 0 | 1 | null) => (o === 0 ? P0 : o === 1 ? P1 : null);
  const idle = t.mode === 'dark' ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.16)';
  const nodes: React.ReactElement[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const owner = v.boxes[r * n + c];
      if (owner === null) continue;
      nodes.push(
        <Animated.View
          key={`b${r}-${c}`}
          entering={ZoomIn.springify()}
          style={[
            s.dbBox,
            {
              left: c * cell + dot,
              top: r * cell + dot,
              width: cell - dot,
              height: cell - dot,
              backgroundColor: owner === 0 ? 'rgba(37,99,235,0.22)' : 'rgba(220,38,38,0.22)',
            },
          ]}>
          <Text style={{ fontSize: cell * 0.36, color: owner === 0 ? P0 : P1, fontWeight: '900' }}>
            {owner === 0 ? '★' : '◆'}
          </Text>
        </Animated.View>
      );
    }
  }
  for (let r = 0; r <= n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const col = edgeColor(v.hEdges[i]);
      nodes.push(
        <PressableScale
          key={`h${i}`}
          accessibilityRole="button"
          accessibilityLabel="Yatay çizgi"
          disabled={!canPlay || v.hEdges[i] !== null}
          onPress={() => pick('h', i)}
          style={[
            s.dbHit,
            { left: c * cell + dot, top: r * cell + dot / 2 - hit / 2, width: cell - dot, height: hit },
          ]}>
          <View
            style={{
              height: bar,
              alignSelf: 'stretch',
              borderRadius: bar / 2,
              backgroundColor: col ?? idle,
              borderWidth: col ? 0 : 1,
              borderColor: canPlay ? t.c.primary : 'transparent',
              borderStyle: 'dashed',
            }}
          />
        </PressableScale>
      );
    }
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n; c++) {
      const i = r * (n + 1) + c;
      const col = edgeColor(v.vEdges[i]);
      nodes.push(
        <PressableScale
          key={`v${i}`}
          accessibilityRole="button"
          accessibilityLabel="Dikey çizgi"
          disabled={!canPlay || v.vEdges[i] !== null}
          onPress={() => pick('v', i)}
          style={[
            s.dbHit,
            { left: c * cell + dot / 2 - hit / 2, top: r * cell + dot, width: hit, height: cell - dot },
          ]}>
          <View
            style={{
              width: bar,
              alignSelf: 'center',
              flex: 1,
              borderRadius: bar / 2,
              backgroundColor: col ?? idle,
              borderWidth: col ? 0 : 1,
              borderColor: canPlay ? t.c.primary : 'transparent',
              borderStyle: 'dashed',
            }}
          />
        </PressableScale>
      );
    }
  }
  for (let r = 0; r <= n; r++) {
    for (let c = 0; c <= n; c++) {
      nodes.push(
        <View
          key={`d${r}-${c}`}
          pointerEvents="none"
          style={[s.dbDot, { left: c * cell, top: r * cell, width: dot, height: dot, borderRadius: dot / 2 }]}
        />
      );
    }
  }
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={`🟦 ${nameOf(players, v.players[0], myUid)}`}
          score={v.scores[0]}
          active={v.turnIdx === 0}
          color={P0}
        />
        <PlayerPill
          label={`🟥 ${nameOf(players, v.players[1], myUid)}`}
          score={v.scores[1]}
          active={v.turnIdx === 1}
          color={P1}
        />
      </Row>
      <View style={[s.dbPaper, { width: width + 24 }]}>
        <View style={{ width, height: width }}>{nodes}</View>
      </View>
      <TurnBanner
        mine={canPlay}
        color={v.turnIdx === 0 ? P0 : P1}
        text={canPlay ? '⚡ Sıra sende! Bir çizgi seç.' : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`}
      />
      <Hint>Kutuyu kapatan puanı alır ve bir kez daha oynar.</Hint>
    </View>
  );
}

// ---------------------------------------------------------------- Sayı Tahmin

export function MastermindBoard({ view: v, myUid, players, act }: BoardProps<MastermindView>) {
  const t = useTheme();
  const s = useStyles();
  const [code, setCode] = useState('');
  const myTurn = v.players[v.turnIdx] === myUid;
  const press = (d: string) => {
    if (code.length >= 4 || code.includes(d) || (d === '0' && !code)) return;
    tapLight();
    setCode(code + d);
  };
  const submit = () => {
    if (code.length !== 4) return;
    tapLight();
    act({ kind: 'guess', code });
    setCode('');
  };
  const finished = v.revealedSecrets.some((x) => x !== null);
  return (
    <View style={s.wrap}>
      {v.mySecret ? (
        <View style={s.mmSecret}>
          <Ionicons name="lock-closed" size={16} color="#7c3aed" />
          <Text style={s.mmSecretText}>
            Senin gizli sayın: <Text style={{ fontWeight: '900', letterSpacing: 4 }}>{v.mySecret}</Text>
          </Text>
        </View>
      ) : null}
      {myTurn ? (
        <View style={{ gap: 10, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[s.mmSlot, code[i] ? s.mmSlotFull : null]}>
                {code[i] ? (
                  <Animated.Text entering={BounceIn} style={s.mmSlotText}>
                    {code[i]}
                  </Animated.Text>
                ) : null}
              </View>
            ))}
          </View>
          <View style={s.mmPad}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => {
              const isDel = k === '⌫';
              const isOk = k === '✓';
              const disabled = isOk
                ? code.length !== 4
                : isDel
                  ? !code
                  : code.includes(k) || code.length >= 4 || (k === '0' && !code);
              return (
                <PressableScale
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={isDel ? 'Sil' : isOk ? 'Tahmin et' : k}
                  disabled={disabled}
                  onPress={() => (isDel ? setCode(code.slice(0, -1)) : isOk ? submit() : press(k))}
                  style={[
                    s.mmKey,
                    isOk && { backgroundColor: '#7c3aed', borderBottomColor: '#5b21b6' },
                    disabled && { opacity: 0.4 },
                  ]}>
                  <Text style={[s.mmKeyText, isOk && { color: '#fff' }]}>{k}</Text>
                </PressableScale>
              );
            })}
          </View>
          <Hint>Rakamları farklı, 0 ile başlamayan 4 basamaklı sayı. ✓ ile tahmin et.</Hint>
        </View>
      ) : (
        <TurnBanner mine={false} color="#7c3aed" text={`⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`} />
      )}
      <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
        {[0, 1].map((idx) => (
          <View key={idx} style={[s.mmCol, v.turnIdx === idx && { borderColor: '#7c3aed' }]}>
            <Text style={s.mmColHead} numberOfLines={1}>
              {nameOf(players, v.players[idx], myUid)} ({v.guesses[idx].length}/{v.maxTries})
            </Text>
            {finished && v.revealedSecrets[idx] ? (
              <Text style={s.mmReveal}>Sayısı: {v.revealedSecrets[idx]}</Text>
            ) : null}
            {v.guesses[idx].length === 0 ? <Text style={s.mmEmpty}>Henüz tahmin yok</Text> : null}
            {v.guesses[idx].map((g, i) => (
              <Animated.View key={i} entering={FadeInDown} style={s.mmGuess}>
                <Text style={s.mmCode}>{g.guess}</Text>
                <View style={[s.mmBadge, { backgroundColor: t.c.successSoft }]}>
                  <Text style={[s.mmBadgeText, { color: t.c.success }]}>+{g.plus}</Text>
                </View>
                <View style={[s.mmBadge, { backgroundColor: t.c.warningSoft }]}>
                  <Text style={[s.mmBadgeText, { color: t.c.warning }]}>-{g.minus}</Text>
                </View>
              </Animated.View>
            ))}
          </View>
        ))}
      </View>
      <Hint>+ : rakam ve yeri doğru · - : rakam var, yeri yanlış</Hint>
    </View>
  );
}

// ---------------------------------------------------------------- Reversi

export function ReversiBoard({ view: v, myUid, players, act }: BoardProps<ReversiView>) {
  const s = useStyles();
  const width = useBoardWidth(400);
  const gap = 3;
  const inner = width - 16;
  const size = Math.floor((inner - gap * 7) / 8);
  const myTurn = v.players[v.turnIdx] === myUid;
  const valid = new Set(v.validMoves);
  const place = (i: number) => {
    if (!myTurn || !valid.has(i)) return;
    tapLight();
    act({ kind: 'place', cell: i });
  };
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={`⚫ ${nameOf(players, v.players[0], myUid)}`}
          score={v.counts[0]}
          active={v.turnIdx === 0}
          color="#111827"
        />
        <PlayerPill
          label={`⚪ ${nameOf(players, v.players[1], myUid)}`}
          score={v.counts[1]}
          active={v.turnIdx === 1}
          color="#64748b"
        />
      </Row>
      <View style={[s.rvFrame, { width }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, width: inner }}>
          {v.board.map((cell, i) => {
            const hint = myTurn && valid.has(i);
            return (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Kare ${i + 1}`}
                disabled={!hint}
                onPress={() => place(i)}
                style={[s.rvCell, { width: size, height: size }]}>
                {cell !== null ? (
                  <Animated.View
                    key={`${i}-${cell}`}
                    entering={ZoomIn.springify().damping(12)}
                    style={[
                      s.rvDisc,
                      {
                        width: size - 6,
                        height: size - 6,
                        borderRadius: size,
                        backgroundColor: cell === 0 ? '#111827' : '#f8fafc',
                        borderColor: cell === 0 ? '#000' : '#cbd5e1',
                      },
                    ]}
                  />
                ) : hint ? (
                  <View style={[s.rvHint, { width: size * 0.3, height: size * 0.3, borderRadius: size }]} />
                ) : null}
                {v.lastCell === i ? <WinGlow radius={4} color="#facc15" /> : null}
              </PressableScale>
            );
          })}
        </View>
      </View>
      <TurnBanner
        mine={myTurn}
        color="#15803d"
        text={
          myTurn
            ? '⚡ Sıra sende! İşaretli karelerden birine taş koy.'
            : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`
        }
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 14 },
  // Mangala
  mgBoard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
    padding: 12,
    borderRadius: 26,
    backgroundColor: '#92400e',
    borderBottomWidth: 6,
    borderBottomColor: '#78350f',
  },
  mgStore: {
    borderRadius: 22,
    backgroundColor: '#78350f',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  mgStoreName: { color: '#fde68a', fontSize: 9, fontWeight: '800', maxWidth: 42 },
  mgStoreCount: { color: '#fff', fontSize: font.h2, fontWeight: '900' },
  mgStoreLbl: { color: '#fcd34d', fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  mgRow: { flexDirection: 'row', justifyContent: 'space-between' },
  mgPit: {
    backgroundColor: '#78350f',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 4,
  },
  mgPitPlayable: { borderColor: '#fde047', backgroundColor: '#a16207' },
  mgPitLast: { borderColor: '#38bdf8' },
  mgPebbles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 1.5,
    maxWidth: '86%',
    flex: 1,
    alignContent: 'center',
  },
  mgPebble: { width: 6, height: 6, borderRadius: 3 },
  mgCount: { color: '#fff', fontWeight: '900', fontSize: font.small },
  // Noktalar
  dbPaper: {
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  dbDot: { position: 'absolute', backgroundColor: t.c.text },
  dbHit: { position: 'absolute', justifyContent: 'center' },
  dbBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  // Mastermind
  mmSecret: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: t.mode === 'dark' ? 'rgba(124,58,237,0.22)' : '#f5f3ff',
  },
  mmSecretText: { color: t.c.text, fontWeight: '700', fontSize: font.body },
  mmSlot: {
    width: 52,
    height: 60,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.c.surface,
  },
  mmSlotFull: { borderStyle: 'solid', borderColor: '#7c3aed' },
  mmSlotText: { fontSize: 28, fontWeight: '900', color: t.c.text },
  mmPad: { flexDirection: 'row', flexWrap: 'wrap', width: 3 * 72 + 2 * 8, gap: 8 },
  mmKey: {
    width: 72,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mmKeyText: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  mmCol: {
    flex: 1,
    gap: 6,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
  },
  mmColHead: { fontWeight: '900', color: t.c.text, fontSize: font.small },
  mmReveal: { fontWeight: '800', color: '#7c3aed', fontSize: font.small },
  mmEmpty: { color: t.c.textFaint, fontSize: font.small },
  mmGuess: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mmCode: { flex: 1, fontWeight: '900', letterSpacing: 3, color: t.c.text, fontSize: font.body },
  mmBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.pill },
  mmBadgeText: { fontWeight: '900', fontSize: font.small },
  // Reversi
  rvFrame: {
    padding: 8,
    borderRadius: radius.lg,
    backgroundColor: '#14532d',
    borderBottomWidth: 6,
    borderBottomColor: '#052e16',
  },
  rvCell: { backgroundColor: '#16a34a', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  rvDisc: { borderWidth: 2 },
  rvHint: { backgroundColor: 'rgba(255,255,255,0.55)' },
}));
