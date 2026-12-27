/**
 * Dokunarak oynanan 1v1 tahtalar (web features/teneffus/games/*-board.ts karşılıkları):
 * XOX, SOS, Dörtlü Bağla, Hafıza Kartları, Taş-Kağıt-Makas, Amiral Battı.
 */
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { BounceIn } from 'react-native-reanimated';

import type {
  BattleshipView,
  Connect4View,
  MemoryVsView,
  RpsChoice,
  RpsView,
  SosView,
  XoxView,
} from '@/shared/models/teneffus/games';
import { font, radius } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { DropIn, FlipCard, TurnBanner, WinGlow } from './fx';
import { Chip, GameButton, Hint, nameOf, PlayerPill, Row, tapLight, useBoardWidth, type BoardProps } from './kit';

const X_COLOR = '#ef4444';
const O_COLOR = '#2563eb';

/** Kare ızgara: hücre genişliği tahta genişliğinden hesaplanır. */
function Grid({ width, gap, children }: { width: number; gap: number; children: ReactNode }) {
  return (
    <View
      style={{
        width,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap,
        alignSelf: 'center',
      }}>
      {children}
    </View>
  );
}
const cellSize = (width: number, cols: number, gap: number) => Math.floor((width - gap * (cols - 1)) / cols);

// ---------------------------------------------------------------- XOX

export function XoxBoard({ view: v, myUid, players, act }: BoardProps<XoxView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(360);
  const gap = v.size === 3 ? 10 : 6;
  const size = cellSize(width, v.size, gap);
  const canPlay = v.roundWinner === null && v.players[v.turnIdx] === myUid;
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={nameOf(players, v.players[0], myUid)}
          score={v.scores[0]}
          active={v.turnIdx === 0}
          color={X_COLOR}
          prefix={<Text style={[s.mark, { color: X_COLOR }]}>X</Text>}
        />
        <Chip label={`Tur ${v.round}/${v.maxRounds}`} />
        <PlayerPill
          label={nameOf(players, v.players[1], myUid)}
          score={v.scores[1]}
          active={v.turnIdx === 1}
          color={O_COLOR}
          prefix={<Text style={[s.mark, { color: O_COLOR }]}>O</Text>}
        />
      </Row>
      <Grid width={width} gap={gap}>
        {v.board.map((cell, i) => {
          const win = v.winLine?.includes(i);
          return (
            <PressableScale
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Kare ${i + 1}${cell === 0 ? ' X' : cell === 1 ? ' O' : ''}`}
              disabled={!canPlay || cell !== null}
              onPress={() => {
                tapLight();
                act({ kind: 'place', cell: i });
              }}
              style={[
                s.cell,
                { width: size, height: size },
                win && {
                  backgroundColor: t.c.successSoft,
                  borderColor: t.c.success,
                },
                canPlay &&
                  cell === null && {
                    borderColor: t.c.primary,
                    borderStyle: 'dashed',
                  },
              ]}>
              {win ? <WinGlow radius={radius.md} /> : null}
              {cell !== null ? (
                <Animated.Text
                  entering={BounceIn.duration(450)}
                  style={{
                    fontSize: size * 0.55,
                    fontWeight: '900',
                    color: cell === 0 ? X_COLOR : O_COLOR,
                  }}>
                  {cell === 0 ? 'X' : 'O'}
                </Animated.Text>
              ) : null}
            </PressableScale>
          );
        })}
      </Grid>
      <TurnBanner
        mine={canPlay || (v.roundWinner !== null && v.roundWinner !== 'draw' && v.players[v.roundWinner] === myUid)}
        color={v.roundWinner !== null ? '#16a34a' : t.c.primary}
        text={
          v.roundWinner !== null
            ? v.roundWinner === 'draw'
              ? '🤝 Berabere!'
              : `🎉 ${nameOf(players, v.players[v.roundWinner], myUid)} turu kazandı!`
            : canPlay
              ? '👉 Sıra sende! Bir kare seç.'
              : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------- SOS

export function SosBoard({ view: v, myUid, players, act }: BoardProps<SosView>) {
  const t = useTheme();
  const s = useStyles();
  const [letter, setLetter] = useState<'S' | 'O'>('S');
  const width = useBoardWidth(400);
  const gap = 5;
  const size = cellSize(width, v.size, gap);
  const canPlay = v.players[v.turnIdx] === myUid;
  const owner = (i: number) => v.lines.find((l) => l.cells.includes(i))?.by ?? null;
  const tints = [
    { bg: t.c.warningSoft, fg: '#b45309', border: '#f59e0b' },
    { bg: t.c.infoSoft, fg: '#1d4ed8', border: O_COLOR },
  ];
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={nameOf(players, v.players[0], myUid)}
          score={v.scores[0]}
          active={v.turnIdx === 0}
          color="#f59e0b"
        />
        <PlayerPill
          label={nameOf(players, v.players[1], myUid)}
          score={v.scores[1]}
          active={v.turnIdx === 1}
          color={O_COLOR}
        />
      </Row>
      <View style={s.letterPicker}>
        {(['S', 'O'] as const).map((l) => (
          <PressableScale
            key={l}
            accessibilityRole="radio"
            accessibilityState={{ checked: letter === l }}
            accessibilityLabel={`Harf ${l}`}
            onPress={() => setLetter(l)}
            style={[s.letterBtn, letter === l && { backgroundColor: t.c.text }]}>
            <Text style={[s.letterText, letter === l && { color: t.c.background }]}>{l}</Text>
          </PressableScale>
        ))}
      </View>
      <Grid width={width} gap={gap}>
        {v.board.map((cell, i) => {
          const o = owner(i);
          const tint = o === null ? null : tints[o];
          return (
            <PressableScale
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Kare ${i + 1}${cell ? ` ${cell}` : ''}`}
              disabled={!canPlay || cell !== null}
              onPress={() => {
                tapLight();
                act({ kind: 'place', cell: i, letter });
              }}
              style={[
                s.cell,
                { width: size, height: size, borderRadius: radius.sm },
                tint && { backgroundColor: tint.bg, borderColor: tint.border },
              ]}>
              {cell ? (
                <Animated.Text
                  entering={BounceIn.duration(400)}
                  style={{
                    fontSize: size * 0.5,
                    fontWeight: '900',
                    color: tint?.fg ?? t.c.text,
                  }}>
                  {cell}
                </Animated.Text>
              ) : null}
            </PressableScale>
          );
        })}
      </Grid>
      <TurnBanner
        mine={canPlay}
        color="#f59e0b"
        text={canPlay ? `👉 Sıra sende! Harf: ${letter}` : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`}
      />
      {canPlay ? <Hint>SOS yapınca bir hamle daha kazanırsın.</Hint> : null}
    </View>
  );
}

// ---------------------------------------------------------------- Dörtlü Bağla

export function Connect4Board({ view: v, myUid, players, act }: BoardProps<Connect4View>) {
  const s = useStyles();
  const width = useBoardWidth(420);
  const gap = 6;
  const inner = width - 20;
  const size = cellSize(inner, v.cols, gap);
  const canPlay = !v.winLine && v.players[v.turnIdx] === myUid;
  const drop = (col: number) => {
    if (!canPlay) return;
    tapLight();
    act({ kind: 'drop', col });
  };
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill label={`🔴 ${nameOf(players, v.players[0], myUid)}`} active={v.turnIdx === 0} color={X_COLOR} />
        <PlayerPill label={`🟡 ${nameOf(players, v.players[1], myUid)}`} active={v.turnIdx === 1} color="#ca8a04" />
      </Row>
      <View style={[s.c4Board, { width }]}>
        <View style={{ flexDirection: 'row', gap }}>
          {Array.from({ length: v.cols }, (_, col) => (
            <View key={col} style={{ gap }}>
              {Array.from({ length: v.rows }, (_, row) => {
                const i = row * v.cols + col;
                const cell = v.board[i];
                const win = v.winLine?.includes(i);
                return (
                  <PressableScale
                    key={row}
                    accessibilityRole="button"
                    accessibilityLabel={`Sütun ${col + 1}`}
                    disabled={!canPlay}
                    onPress={() => drop(col)}
                    style={{
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: '#1e3a8a',
                    }}>
                    {cell !== null ? (
                      <DropIn key={`${i}-${cell}`} from={(row + 1) * (size + gap)}>
                        <View
                          style={{
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            backgroundColor: cell === 0 ? X_COLOR : '#facc15',
                            borderWidth: 4,
                            borderColor: cell === 0 ? '#b91c1c' : '#ca8a04',
                          }}
                        />
                      </DropIn>
                    ) : null}
                    {win ? <WinGlow radius={size / 2} color="#4ade80" /> : null}
                  </PressableScale>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <TurnBanner
        mine={canPlay}
        color={v.turnIdx === 0 ? X_COLOR : '#ca8a04'}
        text={canPlay ? '👉 Sıra sende! Bir sütuna dokun.' : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Hafıza

export function MemoryVsBoard({ view: v, myUid, players, act }: BoardProps<MemoryVsView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(420);
  const gap = 8;
  const size = cellSize(width, v.cols, gap);
  const canFlip = v.players[v.turnIdx] === myUid;
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={nameOf(players, v.players[0], myUid)}
          score={v.scores[0]}
          active={v.turnIdx === 0}
          color="#ec4899"
        />
        <PlayerPill
          label={nameOf(players, v.players[1], myUid)}
          score={v.scores[1]}
          active={v.turnIdx === 1}
          color="#8b5cf6"
        />
      </Row>
      <Grid width={width} gap={gap}>
        {v.cards.map((card) => (
          <PressableScale
            key={card.index}
            accessibilityRole="button"
            accessibilityLabel={card.revealed ? `Kart ${card.emoji ?? ''}` : 'Kapalı kart'}
            disabled={!canFlip || card.revealed}
            onPress={() => {
              tapLight();
              act({ kind: 'flip', index: card.index });
            }}>
            <FlipCard
              open={card.revealed}
              size={size}
              back={
                <View
                  style={[
                    s.memFace,
                    {
                      width: size,
                      height: size,
                      backgroundColor: '#a855f7',
                      borderColor: '#ec4899',
                    },
                  ]}>
                  <Text
                    style={{
                      fontSize: size * 0.38,
                      color: '#fff',
                      fontWeight: '900',
                    }}>
                    ?
                  </Text>
                </View>
              }
              front={
                <View
                  style={[
                    s.memFace,
                    {
                      width: size,
                      height: size,
                      backgroundColor: t.c.surface,
                      borderColor: '#ec4899',
                    },
                    card.matched && {
                      backgroundColor: t.c.successSoft,
                      borderColor: t.c.success,
                    },
                  ]}>
                  <Text style={{ fontSize: size * 0.5 }}>{card.emoji}</Text>
                </View>
              }
            />
          </PressableScale>
        ))}
      </Grid>
      <TurnBanner
        mine={canFlip}
        color="#ec4899"
        text={canFlip ? '👉 Sıra sende! 2 kart aç.' : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Taş-Kağıt-Makas

const RPS: { id: RpsChoice; emoji: string; label: string }[] = [
  { id: 'rock', emoji: '✊', label: 'Taş' },
  { id: 'paper', emoji: '✋', label: 'Kağıt' },
  { id: 'scissors', emoji: '✌️', label: 'Makas' },
];
const rpsLabel = (c: RpsChoice | null) => {
  const x = RPS.find((r) => r.id === c);
  return x ? `${x.emoji} ${x.label}` : '—';
};

export function RpsBoard({ view: v, myUid, players, act }: BoardProps<RpsView>) {
  const t = useTheme();
  const s = useStyles();
  const canChoose = v.phase === 'choosing' && v.players.includes(myUid ?? '') && !v.myChoice;
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={`${nameOf(players, v.players[0], myUid)} ${v.picked[0] ? '✅' : '⏳'}`}
          score={v.scores[0]}
        />
        <Chip label={`Tur ${v.round}/${v.maxRounds}`} tone="warn" />
        <PlayerPill
          label={`${nameOf(players, v.players[1], myUid)} ${v.picked[1] ? '✅' : '⏳'}`}
          score={v.scores[1]}
        />
      </Row>
      {v.phase === 'choosing' ? (
        <>
          <Row style={{ gap: 12 }}>
            {RPS.map((r) => {
              const picked = v.myChoice === r.id;
              return (
                <PressableScale
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={r.label}
                  disabled={!canChoose}
                  onPress={() => {
                    tapLight();
                    act({ kind: 'choose', choice: r.id });
                  }}
                  style={[
                    s.rpsBtn,
                    picked && {
                      borderColor: '#eab308',
                      backgroundColor: t.c.warningSoft,
                      transform: [{ scale: 1.05 }],
                    },
                    !canChoose && !picked && { opacity: 0.6 },
                  ]}>
                  <Text style={{ fontSize: 40 }}>{r.emoji}</Text>
                  <Text style={s.rpsLabel}>{r.label}</Text>
                </PressableScale>
              );
            })}
          </Row>
          <Hint strong={!v.myChoice}>
            {v.myChoice ? 'Seçimin kilitlendi, rakip bekleniyor…' : 'Gizli seçimini yap!'}
          </Hint>
        </>
      ) : v.lastRound ? (
        <Animated.View key={v.lastRound.round} entering={BounceIn.duration(600)} style={s.reveal}>
          <Text style={s.revealText}>
            {nameOf(players, v.players[0], myUid)}: {rpsLabel(v.lastRound.choices[0])}
          </Text>
          <Text style={s.vs}>VS</Text>
          <Text style={s.revealText}>
            {nameOf(players, v.players[1], myUid)}: {rpsLabel(v.lastRound.choices[1])}
          </Text>
          <Text style={[s.revealText, { color: t.c.primary }]}>
            {v.lastRound.winner === 'draw'
              ? 'Berabere!'
              : `${nameOf(players, v.players[v.lastRound.winner], myUid)} kazandı!`}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- Amiral Battı

export function BattleshipBoard({ view: v, myUid, players, act }: BoardProps<BattleshipView>) {
  const t = useTheme();
  const s = useStyles();
  const width = useBoardWidth(380);
  const gap = 2;
  const size = cellSize(width, v.size, gap);
  const myIndex = v.players.indexOf(myUid ?? '');
  const canFire = v.phase === 'battle' && v.players[v.turnIdx] === myUid;
  const cells = Array.from({ length: v.size * v.size }, (_, i) => i);
  const myShip = (i: number) => v.myShips.some((sh) => sh.cells.includes(i));
  const enemySunk = (i: number) => v.enemySunkShips.some((sh) => sh.cells.includes(i));
  const dark = t.mode === 'dark';
  const sea = dark ? '#1e3a5f' : '#dbeafe';
  const missC = dark ? '#334e7a' : '#bfdbfe';
  const hitC = dark ? '#7f1d1d' : '#fecaca';
  const shipC = dark ? '#64748b' : '#94a3b8';
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill
          label={`🚢 ${nameOf(players, v.players[0], myUid)}`}
          score={v.shipsLeft[0]}
          active={v.turnIdx === 0}
        />
        <PlayerPill
          label={`🚢 ${nameOf(players, v.players[1], myUid)}`}
          score={v.shipsLeft[1]}
          active={v.turnIdx === 1}
        />
      </Row>
      <TurnBanner
        mine={canFire}
        color="#0ea5e9"
        text={
          v.phase === 'placement'
            ? '⚓ Filo yerleştirme'
            : canFire
              ? '🎯 Sıra sende, ateş et!'
              : `⏳ Sıra: ${nameOf(players, v.players[v.turnIdx], myUid)}`
        }
      />

      {v.phase === 'placement' && myIndex !== -1 ? (
        <View style={s.panel}>
          <Hint>Filon otomatik yerleşti. İstersen yeniden karıştır, sonra hazır ol!</Hint>
          {v.ready[myIndex] ? (
            <Hint strong>✅ Filon hazır, rakip bekleniyor…</Hint>
          ) : (
            <GameButton
              color="#0ea5e9"
              label="🎲 Rastgele yerleştir ve hazırım"
              onPress={() => act({ kind: 'auto_place' })}
            />
          )}
        </View>
      ) : null}

      {v.phase !== 'placement' ? (
        <>
          <Text style={s.gridTitle}>🎯 Rakip radarı</Text>
          <Grid width={width} gap={gap}>
            {cells.map((i) => {
              const shot = v.outgoingShots[i];
              const sunk = enemySunk(i);
              return (
                <PressableScale
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={`Hedef ${i + 1}`}
                  disabled={!canFire || !!shot}
                  onPress={() => {
                    tapLight();
                    act({ kind: 'fire', cell: i });
                  }}
                  style={[
                    s.sea,
                    { width: size, height: size, backgroundColor: sea },
                    shot === 'hit' && { backgroundColor: hitC },
                    shot === 'miss' && { backgroundColor: missC },
                    sunk && { backgroundColor: '#475569' },
                  ]}>
                  {shot || sunk ? (
                    <Animated.Text entering={BounceIn.duration(500)} style={{ fontSize: size * 0.5 }}>
                      {sunk ? '☠️' : shot === 'hit' ? '🔥' : '•'}
                    </Animated.Text>
                  ) : null}
                </PressableScale>
              );
            })}
          </Grid>
        </>
      ) : null}

      <Text style={s.gridTitle}>🛡️ Senin filon</Text>
      <Grid width={v.phase === 'placement' ? width : Math.round(width * 0.7)} gap={gap}>
        {cells.map((i) => {
          const shot = v.incomingShots[i];
          const own = myShip(i);
          const sz = cellSize(v.phase === 'placement' ? width : Math.round(width * 0.7), v.size, gap);
          return (
            <View
              key={i}
              style={[
                s.sea,
                { width: sz, height: sz, backgroundColor: sea },
                own && { backgroundColor: shipC },
                shot === 'hit' && { backgroundColor: dark ? '#b91c1c' : '#f87171' },
                shot === 'miss' && { backgroundColor: missC },
              ]}>
              <Text style={{ fontSize: sz * 0.45, color: t.c.text }}>
                {shot === 'hit' ? '💥' : shot === 'miss' ? '•' : ''}
              </Text>
            </View>
          );
        })}
      </Grid>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 14 },
  mark: { fontWeight: '900', fontSize: font.h3 },
  cell: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterPicker: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: t.c.track,
    padding: 4,
    borderRadius: radius.md,
  },
  letterBtn: {
    width: 56,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '900', fontSize: font.h2, color: t.c.text },
  c4Board: {
    backgroundColor: '#2563eb',
    padding: 10,
    borderRadius: radius.lg,
    alignItems: 'center',
    overflow: 'hidden',
    borderBottomWidth: 8,
    borderBottomColor: '#1e40af',
  },
  rpsBtn: {
    width: 100,
    height: 108,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  rpsLabel: { fontWeight: '800', color: t.c.text, fontSize: font.small },
  reveal: {
    gap: 6,
    alignItems: 'center',
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: t.c.border,
    padding: 18,
  },
  revealText: { fontWeight: '800', color: t.c.text, fontSize: font.h3 },
  vs: { fontWeight: '900', color: '#6366f1', fontSize: font.h2 },
  panel: { gap: 10, alignSelf: 'stretch' },
  gridTitle: {
    fontWeight: '900',
    color: t.c.text,
    fontSize: font.body,
    alignSelf: 'flex-start',
  },
  sea: { alignItems: 'center', justifyContent: 'center', borderRadius: 3 },
  memFace: {
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
