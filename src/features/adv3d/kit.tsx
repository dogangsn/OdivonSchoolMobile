/**
 * 3B Macera ve Kahramanla Ders ekranlarının ortak parçaları: web dünyalarını
 * (src/shared/features/games/adventure3d, hero-lesson) expo-gl üzerinde
 * çalıştıran görünüm, sesli anlatım, kahraman/kostüm seçimi ve tercihler.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GLView } from 'expo-gl';
import * as Speech from 'expo-speech';
import { useEffect, useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import type { GLContext } from '@/features/anim3d/stage';
import { useAuth } from '@/lib/auth';
import { isUnlocked } from '@/shared/core/avatar';
import {
  BEST_STARS_KEY,
  COSTUME_STORAGE_KEY,
  COSTUMES,
  HERO_STORAGE_KEY,
  HEROES,
  costumeById,
  heroById,
  parseBestStars,
  type BestStars,
  type CostumeId,
  type HeroDef,
  type HeroId,
} from '@/shared/games/adventure3d';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { PressableScale } from '@/ui';

import type { StageHost } from './game-stage';

// ---------------------------------------------------------------- tercihler

export interface HeroPrefs {
  hero: HeroId;
  costume: CostumeId;
  best: BestStars;
}

export async function loadPrefs(): Promise<HeroPrefs> {
  const [h, c, b] = await Promise.all(
    [HERO_STORAGE_KEY, COSTUME_STORAGE_KEY, BEST_STARS_KEY].map((k) => AsyncStorage.getItem(k).catch(() => null))
  );
  return { hero: heroById(h).id, costume: costumeById(c).id, best: parseBestStars(b) };
}

export function savePref(key: string, value: string) {
  AsyncStorage.setItem(key, value).catch(() => undefined);
}

/** Öğretmen ve yönetici her kahramanı dener; öğrenci seviyesine göre. */
export function useUnlocked() {
  const { profile } = useAuth();
  const open = profile?.role === 'teacher' || profile?.role === 'admin';
  return (item: { level: number; premium?: boolean }) =>
    open || isUnlocked({ id: '', label: '', ...item } as Parameters<typeof isUnlocked>[0], profile);
}

// ---------------------------------------------------------------- ses

/** Web games/sound speakLine: Türkçe okur, bitince (ya da yedek süre dolunca) çözülür. */
export function speakLine(text: string, rate = 0.95): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(fallback);
      resolve();
    };
    const fallback = setTimeout(finish, 1500 + text.length * 75);
    try {
      void Speech.stop();
      Speech.speak(text.replace(/’/g, "'"), {
        language: 'tr-TR',
        rate,
        onDone: finish,
        onStopped: finish,
        onError: finish,
      });
    } catch {
      // Yedek süre bekler.
    }
  });
}

export function stopSpeaking() {
  void Speech.stop().catch(() => undefined);
}

// ---------------------------------------------------------------- 3B görünüm

export interface WorldHandle {
  dispose(): void;
}

/**
 * Bir web 3B dünyasını gösterir. create(gl, host) dünyayı kurar (web'deki
 * canvas/host yerine); dokunuş { clientX, clientY } olarak onTap'e gider
 * (dünyaların pick(ev) metodu bunu okur).
 */
export function WorldView({
  create,
  onTap,
  style,
  children,
  label,
}: {
  create: (gl: GLContext, host: StageHost) => WorldHandle | null;
  onTap?: (ev: MouseEvent) => void;
  style?: ViewStyle;
  children?: ReactNode;
  label: string;
}) {
  const host = useRef<StageHost>({ clientWidth: 1, clientHeight: 1 });
  const world = useRef<WorldHandle | null>(null);
  const fns = useRef({ create, onTap });
  fns.current = { create, onTap };
  useEffect(
    () => () => {
      world.current?.dispose();
      world.current = null;
    },
    []
  );
  return (
    <View
      style={[styles.stage, style]}
      onLayout={(e) => {
        host.current.clientWidth = e.nativeEvent.layout.width;
        host.current.clientHeight = e.nativeEvent.layout.height;
      }}>
      <GLView
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityLabel={label}
        onTouchEnd={(e) => {
          const { locationX, locationY } = e.nativeEvent;
          fns.current.onTap?.({ clientX: locationX, clientY: locationY } as MouseEvent);
        }}
        onContextCreate={(gl) => {
          world.current?.dispose();
          try {
            world.current = fns.current.create(gl as unknown as GLContext, host.current);
          } catch {
            world.current = null;
          }
        }}
      />
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: '100%', borderRadius: 22, overflow: 'hidden', backgroundColor: '#bae6fd' },
});

// ---------------------------------------------------------------- seçiciler

export function HeroPicker({
  value,
  onPick,
  unlocked,
}: {
  value: HeroId;
  onPick: (h: HeroDef) => void;
  unlocked: (h: HeroDef) => boolean;
}) {
  const s = useKit();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {HEROES.map((h) => {
        const open = unlocked(h);
        return (
          <PressableScale
            key={h.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === h.id }}
            onPress={() => onPick(h)}
            style={[s.hero, value === h.id && s.on, !open && { opacity: 0.55 }]}>
            <Text style={s.heroEmoji}>{h.emoji}</Text>
            <Text style={s.heroName}>{h.name}</Text>
            <Text style={s.heroSub} numberOfLines={2}>
              {open ? h.tagline : `🔒 ${h.level}. seviye`}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

export function CostumePicker({
  value,
  onPick,
  unlocked,
}: {
  value: CostumeId;
  onPick: (id: CostumeId) => void;
  unlocked: (c: { level: number; premium?: boolean }) => boolean;
}) {
  const s = useKit();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {COSTUMES.map((c) => {
        const open = unlocked(c);
        return (
          <PressableScale
            key={c.id}
            accessibilityRole="radio"
            accessibilityLabel={c.label}
            accessibilityState={{ checked: value === c.id }}
            onPress={() => onPick(c.id)}
            style={[s.costume, value === c.id && s.on]}>
            <Text style={{ fontSize: 24 }}>{open ? c.emoji : '🔒'}</Text>
            <Text style={s.heroSub} numberOfLines={1}>
              {c.label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

/** Sahnenin üstündeki hap biçimli bilgi (puan, seri…). */
export function Pill({ children }: { children: ReactNode }) {
  const s = useKit();
  return <Text style={s.pill}>{children}</Text>;
}

/** Kahramanın konuşma balonu. */
export function Bubble({ who, text }: { who: string; text: string }) {
  const s = useKit();
  return (
    <View style={s.bubble} accessibilityLiveRegion="polite">
      <Text style={s.bubbleWho}>{who}</Text>
      <Text style={s.bubbleText}>{text}</Text>
    </View>
  );
}

export const useKit = makeStyles((t) => ({
  row: { gap: space.sm, paddingVertical: 2 },
  hero: {
    width: 116,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    gap: 2,
  },
  costume: {
    width: 84,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    gap: 2,
  },
  on: { borderColor: t.c.primary, backgroundColor: t.c.primarySoft },
  heroEmoji: { fontSize: 30 },
  heroName: { fontWeight: '900', color: t.c.text, fontSize: font.small },
  heroSub: { color: t.c.textMuted, fontSize: 11, textAlign: 'center' },
  pill: {
    backgroundColor: 'rgba(15,23,42,0.72)',
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  bubble: {
    position: 'absolute',
    left: space.sm,
    right: space.sm,
    bottom: space.sm,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: space.sm,
    gap: 2,
  },
  bubbleWho: { fontWeight: '900', fontSize: 12, color: '#4f46e5' },
  bubbleText: { fontWeight: '700', fontSize: font.small, color: '#0f172a', lineHeight: 20 },
}));
