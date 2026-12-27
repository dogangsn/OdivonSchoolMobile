/**
 * Teneffüs tahtalarının ortak parçaları: oyuncu rozeti, ipucu satırı,
 * yazı + gönder satırı ve kare ızgara ölçüsü.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Text, TextInput, View, useWindowDimensions, type ViewStyle } from 'react-native';

import type { TeneffusPlayerView } from '@/shared/models/teneffus/protocol';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';
import { CONTENT_MAX } from '@/ui/layout';

import { PopNumber } from './fx';

/** Her tahtanın aldığı ortak girdiler (web bileşenlerinin input/output'ları). */
export interface BoardProps<V> {
  view: V;
  myUid: string | null;
  players: TeneffusPlayerView[];
  isHost: boolean;
  isBoard: boolean;
  act: (payload: unknown) => void;
}

export function nameOf(players: TeneffusPlayerView[], uid: string | null | undefined, myUid?: string | null): string {
  if (uid && myUid && uid === myUid) return 'Sen';
  return players.find((p) => p.uid === uid)?.name ?? 'Oyuncu';
}

export const tapLight = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/** Ekrana sığan kare tahta genişliği (tablette de en çok `max`). */
export function useBoardWidth(max = 420): number {
  const { width } = useWindowDimensions();
  return Math.min(max, Math.min(width, CONTENT_MAX) - space.lg * 2 - 8);
}

export function PlayerPill({
  label,
  score,
  active,
  color,
  prefix,
}: {
  label: string;
  score?: number | string;
  active?: boolean;
  color?: string;
  prefix?: ReactNode;
}) {
  const t = useTheme();
  const s = useStyles();
  const c = color ?? t.c.primary;
  return (
    <View style={[s.pill, active && { borderColor: c, backgroundColor: t.c.primarySoft }]}>
      {prefix}
      <Text style={s.pillName} numberOfLines={1}>
        {label}
      </Text>
      {score !== undefined ? <PopNumber value={score} style={[s.pillScore, { color: c }]} /> : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          justifyContent: 'center',
          alignItems: 'center',
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Hint({ children, strong }: { children: ReactNode; strong?: boolean }) {
  const s = useStyles();
  return <Text style={[s.hint, strong && s.hintStrong]}>{children}</Text>;
}

export function Chip({ label, tone = 'muted' }: { label: string; tone?: 'muted' | 'warn' | 'ok' | 'bad' }) {
  const t = useTheme();
  const s = useStyles();
  const look = {
    muted: [t.c.track, t.c.textMuted],
    warn: [t.c.warningSoft, t.c.warning],
    ok: [t.c.successSoft, t.c.success],
    bad: [t.c.dangerSoft, t.c.danger],
  }[tone];
  return (
    <View style={[s.chip, { backgroundColor: look[0] }]}>
      <Text style={[s.chipText, { color: look[1] }]}>{label}</Text>
    </View>
  );
}

/**
 * Oyunsu 3B düğme (alt kenarı kalın). Ortak Button'dan farklı olarak esnek
 * (flex) boy almaz; ortalanmış pencerelerde de doğru yükseklikte kalır.
 */
export function GameButton({
  label,
  onPress,
  color,
  tone = 'solid',
  disabled,
  big,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  tone?: 'solid' | 'soft';
  disabled?: boolean;
  big?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  const c = color ?? t.c.primary;
  const solid = tone === 'solid';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tapLight();
        onPress();
      }}
      style={[
        s.gameBtn,
        {
          backgroundColor: solid ? c : t.mode === 'dark' ? 'rgba(148,163,184,0.16)' : t.c.track,
          borderBottomColor: solid ? shadeHex(c, -0.3) : t.c.border,
        },
        big && { paddingVertical: 16 },
        disabled && { opacity: 0.5 },
      ]}>
      <Text style={[s.gameBtnText, { color: solid ? '#fff' : t.c.text }, big && { fontSize: font.h2 }]}>{label}</Text>
    </PressableScale>
  );
}

function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  const ch = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `#${((1 << 24) | (ch((n >> 16) & 255) << 16) | (ch((n >> 8) & 255) << 8) | ch(n & 255)).toString(16).slice(1)}`;
}

/** Tek satır yazı + gönder düğmesi (tahmin, ipucu, kelime). */
export function SendRow({
  placeholder,
  maxLength = 40,
  button = 'Gönder',
  onSend,
  autoFocus,
}: {
  placeholder: string;
  maxLength?: number;
  button?: string;
  onSend: (text: string) => void;
  autoFocus?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  const [text, setText] = useState('');
  const send = () => {
    const v = text.trim();
    if (!v) return;
    onSend(v);
    setText('');
    tapLight();
  };
  return (
    <View style={s.sendRow}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={t.c.textFaint}
        maxLength={maxLength}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={send}
        style={s.input}
      />
      <PressableScale accessibilityRole="button" accessibilityLabel={button} onPress={send} style={s.sendBtn}>
        <Ionicons name="send" size={16} color="#fff" />
        <Text style={s.sendText}>{button}</Text>
      </PressableScale>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
    maxWidth: 170,
  },
  pillName: {
    color: t.c.text,
    fontWeight: '700',
    fontSize: font.small,
    flexShrink: 1,
  },
  pillScore: { fontWeight: '900', fontSize: font.h3 },
  hint: {
    color: t.c.textMuted,
    fontWeight: '700',
    fontSize: font.body,
    textAlign: 'center',
  },
  hintStrong: { color: t.c.text, fontWeight: '900' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  chipText: { fontWeight: '800', fontSize: font.small },
  sendRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    color: t.c.text,
    paddingHorizontal: 12,
    fontSize: font.body,
    fontWeight: '600',
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: t.c.primary,
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: radius.md,
  },
  gameBtn: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderBottomWidth: 4,
  },
  gameBtnText: { fontWeight: '900', fontSize: font.body, textAlign: 'center' },
  sendText: { color: '#fff', fontWeight: '800', fontSize: font.small },
}));
