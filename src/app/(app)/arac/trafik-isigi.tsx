import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ToolScreen, useStyles } from '@/features/tools/kit';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card, PressableScale } from '@/ui';

const KEY = 'odivon_traffic_labels';
const DEFAULTS = ['Sessiz çalışma', 'Fısıldayarak konuşabilirsin', 'Grup çalışması, konuşabilirsin'];
const COLORS = ['#ef4444', '#f59e0b', '#22c55e'];
const EMOJI = ['🤫', '🗣️', '👥'];

/** Trafik ışığı (web /araclar/trafik-isigi): sınıfın o anki çalışma kuralı. */
export default function TrafficLight() {
  const t = useTheme();
  const s = useStyles();
  const [on, setOn] = useState(0);
  const [labels, setLabels] = useState(DEFAULTS);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        const l = raw ? JSON.parse(raw) : null;
        if (Array.isArray(l) && l.length === 3) setLabels(l);
      } catch {
        /* yok say */
      }
    });
  }, []);
  const setLabel = (i: number, v: string) => {
    const l = labels.map((x, k) => (k === i ? v.slice(0, 60) : x));
    setLabels(l);
    void AsyncStorage.setItem(KEY, JSON.stringify(l)).catch(() => undefined);
  };
  return (
    <ToolScreen id="trafik-isigi">
      <View
        style={{ alignSelf: 'center', backgroundColor: '#1f2937', borderRadius: 40, padding: space.md, gap: space.md }}>
        {COLORS.map((c, i) => (
          <PressableScale
            key={c}
            accessibilityRole="button"
            accessibilityLabel={labels[i]}
            accessibilityState={{ selected: on === i }}
            onPress={() => setOn(i)}
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              backgroundColor: c,
              opacity: on === i ? 1 : 0.18,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: c,
              shadowOpacity: on === i ? 0.9 : 0,
              shadowRadius: 20,
              elevation: on === i ? 12 : 0,
            }}>
            <Text style={{ fontSize: 44 }}>{EMOJI[i]}</Text>
          </PressableScale>
        ))}
      </View>
      <Animated.Text key={on} entering={FadeIn} style={[s.big, { fontSize: 30, color: COLORS[on] }]}>
        {labels[on]}
      </Animated.Text>
      <Card>
        <Text style={s.small}>Kuralları düzenle</Text>
        {labels.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: COLORS[i] }} />
            <TextInput
              value={l}
              onChangeText={(v) => setLabel(i, v)}
              style={[s.input, { flex: 1, paddingVertical: 8 }]}
              placeholderTextColor={t.c.textFaint}
            />
          </View>
        ))}
      </Card>
    </ToolScreen>
  );
}
