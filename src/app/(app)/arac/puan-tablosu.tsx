import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Stepper, ToolScreen } from '@/features/tools/kit';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, PressableScale, tap } from '@/ui';

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
const KEY = 'odivon.tools.scoreboard';
interface Team {
  name: string;
  score: number;
}
const defaults = (n: number): Team[] => Array.from({ length: n }, (_, i) => ({ name: `${i + 1}. Takım`, score: 0 }));

/** Puan tablosu (web /araclar/puan-tablosu): 2-8 takım. */
export default function Scoreboard() {
  const t = useTheme();
  const [teams, setTeams] = useState<Team[]>(defaults(2));
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        const l = raw ? (JSON.parse(raw) as Team[]) : null;
        if (Array.isArray(l) && l.length >= 2) setTeams(l);
      } catch {
        /* yok say */
      }
    });
  }, []);
  const save = (l: Team[]) => {
    setTeams(l);
    void AsyncStorage.setItem(KEY, JSON.stringify(l)).catch(() => undefined);
  };
  const add = (i: number, d: number) => {
    tap();
    save(teams.map((x, k) => (k === i ? { ...x, score: Math.max(0, x.score + d) } : x)));
  };
  const top = Math.max(...teams.map((x) => x.score));

  return (
    <ToolScreen id="puan-tablosu">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {teams.map((x, i) => {
          const c = COLORS[i % COLORS.length];
          return (
            <View
              key={i}
              style={{
                flexBasis: '47%',
                flexGrow: 1,
                borderRadius: radius.lg,
                backgroundColor: c,
                padding: space.md,
                gap: 6,
              }}>
              <TextInput
                value={x.name}
                onChangeText={(v) => save(teams.map((y, k) => (k === i ? { ...y, name: v.slice(0, 24) } : y)))}
                style={{ color: '#fff', fontWeight: '900', fontSize: 16, padding: 0 }}
              />
              <Text
                style={{
                  color: '#fff',
                  fontWeight: '900',
                  fontSize: 56,
                  textAlign: 'center',
                  fontVariant: ['tabular-nums'],
                }}>
                {x.score}
                {top > 0 && x.score === top ? ' 👑' : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[-1, 1, 5].map((d) => (
                  <PressableScale
                    key={d}
                    accessibilityLabel={`${x.name} ${d > 0 ? '+' : ''}${d}`}
                    onPress={() => add(i, d)}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderRadius: radius.md,
                      backgroundColor: 'rgba(255,255,255,0.25)',
                    }}>
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>{d > 0 ? `+${d}` : d}</Text>
                  </PressableScale>
                ))}
              </View>
            </View>
          );
        })}
      </View>
      <Card>
        <Stepper
          label="Takım sayısı"
          value={teams.length}
          min={2}
          max={8}
          onChange={(n) => save(n > teams.length ? [...teams, ...defaults(n).slice(teams.length)] : teams.slice(0, n))}
        />
      </Card>
      <Button
        variant="ghost"
        label="Puanları sıfırla"
        icon="refresh"
        onPress={() => save(teams.map((x) => ({ ...x, score: 0 })))}
      />
      <View style={{ alignItems: 'center' }}>
        <Ionicons name="trophy" size={20} color={t.c.textFaint} />
      </View>
    </ToolScreen>
  );
}
