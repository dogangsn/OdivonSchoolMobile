import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTROLS, INITIAL, type Control } from '@/features/anim3d/controls';
import type { Stage } from '@/features/anim3d/stage';
import { Viewport } from '@/features/anim3d/viewport';
import { ScrollLock, Slider } from '@/features/sims/kit';
import { Chip, Toggle } from '@/features/tools/kit';
import { anim3d } from '@/shared/core/animations3d';
import { SCENES, type SceneController } from '@/shared/features/animations3d/scenes';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Card, Muted, PressableScale } from '@/ui';

type Val = number | string | boolean;

/** /canlandirma/:slug: tek bir 3B sahne (expo-gl + three.js; sahneler web ile ortak), kontroller ve görevler. */
export default function AnimScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  // Aynı ekran başka bir sahneye geçerse GL bağlamı yeniden kurulmalı.
  return <AnimBody key={String(slug)} slug={String(slug)} />;
}

function AnimBody({ slug }: { slug: string }) {
  const info = anim3d(slug);
  const factory = SCENES[slug];
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const ctrl = useRef<SceneController | null>(null);
  const [vals, setVals] = useState<Record<string, Val>>(INITIAL);
  const [panel, setPanel] = useState<{ title: string; text: string; extra: string[] } | null>(null);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const lastStatus = useRef('');

  const send = (key: string, value: Val) => ctrl.current?.set?.(key, value);
  const patch = (p: Record<string, Val>) => setVals((v) => ({ ...v, ...p }));

  if (!info || !factory) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <Muted>Bu canlandırma bulunamadı.</Muted>
      </View>
    );
  }

  const renderControl = (c: Control, i: number) => {
    switch (c.kind) {
      case 'slider':
        return (
          <Slider
            key={i}
            label={c.label(Number(vals[c.state]))}
            value={Number(vals[c.state])}
            min={c.min}
            max={c.max}
            step={c.step}
            onChange={(v) => {
              const n = Math.round(v * 1000) / 1000;
              patch({ [c.state]: n, ...Object.fromEntries(c.also ?? []) });
              send(c.key, n);
            }}
          />
        );
      case 'toggle':
        return (
          <Toggle
            key={i}
            label={c.label}
            value={!!vals[c.state]}
            onChange={(v) => {
              patch({ [c.state]: v });
              send(c.key, v);
            }}
          />
        );
      case 'choice':
        return (
          <View key={i} style={s.wrap}>
            {c.options.map((o) => (
              <Chip
                key={String(o.value)}
                label={o.label}
                on={vals[c.state] === o.value}
                onPress={() => {
                  patch({ [c.state]: o.value });
                  send(c.key, o.value);
                }}
              />
            ))}
          </View>
        );
      case 'buttons':
        return (
          <View key={i} style={s.wrap}>
            {c.items.map((b, k) => (
              <PressableScale
                key={k}
                accessibilityRole="button"
                onPress={() => {
                  const value = typeof b.value === 'function' ? b.value(vals) : b.value;
                  if (b.state)
                    patch(Object.fromEntries(b.state.map(([key, v]) => [key, typeof v === 'function' ? v(vals) : v])));
                  send(b.key, value);
                }}
                style={s.btn}>
                <Text style={s.btnText}>{b.label(vals)}</Text>
              </PressableScale>
            ))}
          </View>
        );
    }
  };

  return (
    <ScrollLock.Provider value={setLocked}>
      <ScrollView
        scrollEnabled={!locked}
        style={{ backgroundColor: t.c.background }}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <Stack.Screen options={{ title: info.title }} />
        <Text style={s.meta}>
          {info.emoji} {info.subject} · {info.grades}. sınıf
        </Text>
        {failed ? (
          <Card>
            <Muted>Bu cihazda 3B grafik başlatılamadı. Uygulamayı güncelleyip tekrar deneyin.</Muted>
          </Card>
        ) : (
          <Viewport
            onError={() => setFailed(true)}
            api={{
              setup: (stage: Stage) => {
                const c = factory(stage, {
                  info: (title, text, extra = []) => setPanel({ title, text, extra }),
                  status: (x) => {
                    if (x === lastStatus.current) return;
                    lastStatus.current = x;
                    setStatus(x);
                  },
                });
                ctrl.current = c;
                return (dt, tt) => c.update(dt, tt);
              },
              onPick: (stage, x, y) => {
                const o = stage.pick(x, y);
                if (o) ctrl.current?.pick?.(o);
              },
            }}
          />
        )}
        {status ? <Text style={s.status}>{status}</Text> : null}
        {CONTROLS[info.slug]?.length ? <Card>{CONTROLS[info.slug].map(renderControl)}</Card> : null}
        {panel ? (
          <Card>
            <Text style={s.h3}>{panel.title}</Text>
            <Text style={s.body}>{panel.text}</Text>
            {panel.extra.map((x) => (
              <Text key={x} style={s.body}>
                • {x}
              </Text>
            ))}
          </Card>
        ) : (
          <Muted>Bir nesneye dokun, burada anlatılsın.</Muted>
        )}
        <Card>
          <Text style={s.h3}>Görevler</Text>
          {info.tasks.map((x, i) => (
            <Text key={x} style={s.body}>
              {i + 1}. {x}
            </Text>
          ))}
        </Card>
      </ScrollView>
    </ScrollLock.Provider>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  meta: { fontWeight: '800', fontSize: 12, color: t.c.primary },
  status: { fontWeight: '800', fontSize: font.small, color: t.c.text, textAlign: 'center' },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  body: { fontSize: font.small, color: t.c.text, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  btn: {
    borderWidth: 1.5,
    borderColor: t.c.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  btnText: { fontWeight: '800', fontSize: 12, color: t.c.primary },
}));
