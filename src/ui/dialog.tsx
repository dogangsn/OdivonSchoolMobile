import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, BackHandler, Modal, Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';

import { Button } from './index';

type IonName = ComponentProps<typeof Ionicons>['name'];

/** React Native Alert.alert ile aynı düğme biçimi. */
export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => unknown;
}

export interface DialogOptions {
  icon?: IonName;
  tone?: 'primary' | 'danger' | 'success' | 'warning' | 'info';
}

interface DialogState {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
  options: DialogOptions;
}

let seq = 0;
let current: DialogState | null = null;
const queue: DialogState[] = [];
const listeners = new Set<(d: DialogState | null) => void>();

function emit() {
  for (const l of listeners) l(current);
}

function next() {
  current = queue.shift() ?? null;
  emit();
}

/**
 * Uygulamanın kendi uyarı penceresi (sistem Alert'i yerine). Alert.alert ile
 * aynı imza: showDialog(başlık, mesaj, düğmeler). Düğme verilmezse "Tamam".
 */
export function showDialog(title: string, message?: string, buttons?: DialogButton[], options: DialogOptions = {}) {
  const d: DialogState = {
    id: ++seq,
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'Tamam' }],
    options,
  };
  if (current) queue.push(d);
  else {
    current = d;
    emit();
  }
}

/** Kök yerleşimde bir kez bulunur; sıradaki diyaloğu gösterir. */
export function DialogHost() {
  const [d, setD] = useState<DialogState | null>(current);
  useEffect(() => {
    listeners.add(setD);
    return () => {
      listeners.delete(setD);
    };
  }, []);
  if (!d) return null;
  return <DialogView key={d.id} d={d} />;
}

const TONE_ICON: Record<NonNullable<DialogOptions['tone']>, IonName> = {
  primary: 'help-circle',
  danger: 'trash',
  success: 'checkmark-circle',
  warning: 'alert-circle',
  info: 'information-circle',
};

function DialogView({ d }: { d: DialogState }) {
  const t = useTheme();
  const s = useStyles();
  const [busy, setBusy] = useState<number | null>(null);
  const destructive = d.buttons.some((b) => b.style === 'destructive');
  const tone = d.options.tone ?? (destructive ? 'danger' : d.buttons.length > 1 ? 'primary' : 'info');
  const fg = { primary: t.c.primary, danger: t.c.danger, success: t.c.success, warning: t.c.warning, info: t.c.info }[
    tone
  ];
  const bg = {
    primary: t.c.primarySoft,
    danger: t.c.dangerSoft,
    success: t.c.successSoft,
    warning: t.c.warningSoft,
    info: t.c.infoSoft,
  }[tone];
  const icon = d.options.icon ?? TONE_ICON[tone];
  const cancel = d.buttons.find((b) => b.style === 'cancel');
  // İptal en altta/solda, ana eylem en sağda/üstte (Material ve iOS düzeni).
  const ordered = [...d.buttons.filter((b) => b.style === 'cancel'), ...d.buttons.filter((b) => b.style !== 'cancel')];
  const row = ordered.length === 2 && ordered.every((b) => b.text.length <= 14);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(
        destructive ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success
      ).catch(() => undefined);
    }
  }, [destructive]);

  const press = async (b: DialogButton, i: number) => {
    if (busy !== null) return;
    if (b.onPress) {
      const r = b.onPress();
      if (r instanceof Promise) {
        setBusy(i);
        await r.catch(() => undefined);
      }
    }
    next();
  };

  const dismiss = () => {
    if (busy !== null) return;
    if (cancel) void press(cancel, ordered.indexOf(cancel));
    else if (d.buttons.length === 1) void press(d.buttons[0], 0);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  });

  const buttons = (row ? ordered : [...ordered].reverse()).map((b) => {
    const i = ordered.indexOf(b);
    return (
      <View key={b.text} style={row ? { flex: 1 } : undefined}>
        {b.style === 'destructive' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={b.text}
            disabled={busy !== null}
            onPress={() => void press(b, i)}
            style={({ pressed }) => [s.solidDanger, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
            {busy === i ? <ActivityIndicator color="#fff" /> : <Text style={s.solidDangerText}>{b.text}</Text>}
          </Pressable>
        ) : (
          <Button
            label={b.text}
            variant={b.style === 'cancel' ? 'ghost' : 'primary'}
            busy={busy === i}
            disabled={busy !== null && busy !== i}
            onPress={() => void press(b, i)}
          />
        )}
      </View>
    );
  });

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={dismiss}>
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={s.scrim}>
        <Pressable
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          onPress={dismiss}
          accessibilityLabel="Kapat"
        />
        <Animated.View
          entering={ZoomIn.springify().damping(16).stiffness(220)}
          style={s.card}
          accessibilityViewIsModal
          accessibilityRole="alert">
          <View style={[s.iconRing, { backgroundColor: bg }]}>
            <Ionicons name={icon} size={30} color={fg} />
          </View>
          <Text style={s.title}>{d.title}</Text>
          {d.message ? <Text style={s.message}>{d.message}</Text> : null}
          <View style={[s.buttons, row && { flexDirection: 'row' }]}>{buttons}</View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  scrim: {
    flex: 1,
    backgroundColor: t.mode === 'dark' ? 'rgba(2,6,23,0.72)' : 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: t.c.surface,
    borderRadius: radius.xl,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    paddingBottom: space.lg,
    alignItems: 'center',
    gap: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  title: { fontSize: font.h2, fontWeight: '900', color: t.c.text, textAlign: 'center', letterSpacing: -0.3 },
  message: { fontSize: font.body, color: t.c.textMuted, textAlign: 'center', lineHeight: 22 },
  buttons: { alignSelf: 'stretch', gap: space.sm, marginTop: space.md },
  solidDanger: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: t.c.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  solidDangerText: { color: '#fff', fontSize: font.body, fontWeight: '800' },
}));
