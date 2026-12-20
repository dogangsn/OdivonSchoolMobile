import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Stepper, ToolScreen, useStyles } from '@/features/tools/kit';
import { DEFAULT_DAY, buildSlots, dayStatus, formatMinutes, type DayPlan } from '@/shared/tools/lessons';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Card, Muted } from '@/ui';

const KEY = 'odivon.tools.lessons';
const PHASE: Record<string, string> = { lesson: 'Derstesin', break: 'Teneffüs', lunch: 'Öğle arası' };

/** "Öğretmenim kaç ders kaldı?" (web /araclar/kac-ders-kaldi). */
export default function LessonsLeft() {
  const t = useTheme();
  const s = useStyles();
  const [plan, setPlan] = useState<DayPlan>(DEFAULT_DAY);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        if (raw) setPlan({ ...DEFAULT_DAY, ...JSON.parse(raw) });
      } catch {
        /* yok say */
      }
    });
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  const save = (p: DayPlan) => {
    setPlan(p);
    void AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => undefined);
  };
  const st = dayStatus(plan, now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60);
  const slots = buildSlots(plan);

  return (
    <ToolScreen id="kac-ders-kaldi">
      <Card>
        <Text style={[s.big, { fontSize: 80, color: t.c.primary }]}>{st.lessonsLeft}</Text>
        <Text style={[s.cardTitle, { textAlign: 'center' }]}>
          {st.phase === 'after' ? 'Okul bitti, iyi akşamlar! 🎉' : 'ders kaldı'}
        </Text>
        {st.phase === 'before' ? (
          <Muted>İlk ders {st.minutesToStart} dakika sonra başlıyor.</Muted>
        ) : st.phase !== 'after' ? (
          <Text style={[s.small, { textAlign: 'center', fontWeight: '800' }]}>
            {PHASE[st.phase]}
            {st.phase === 'lesson' ? ` (${st.slot.index}. ders)` : ''} · bitmesine {st.minutesLeft} dk
          </Text>
        ) : null}
      </Card>
      <Card>
        {slots.map((x, i) => {
          const active = st.phase !== 'before' && st.phase !== 'after' && st.slot.startMin === x.startMin;
          return (
            <View
              key={i}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 8,
                backgroundColor: active ? t.c.primarySoft : 'transparent',
              }}>
              <Text
                style={{
                  color: x.kind === 'lesson' ? t.c.text : t.c.textMuted,
                  fontWeight: x.kind === 'lesson' ? '800' : '600',
                }}>
                {x.kind === 'lesson' ? `${x.index}. ders` : x.kind === 'lunch' ? 'Öğle arası' : 'Teneffüs'}
              </Text>
              <Text style={{ color: t.c.textMuted, fontVariant: ['tabular-nums'] }}>
                {formatMinutes(x.startMin)} – {formatMinutes(x.endMin)}
              </Text>
            </View>
          );
        })}
      </Card>
      <Card>
        <Text style={s.cardTitle}>Ders programı</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text style={[s.small, { flex: 1 }]}>İlk ders başlangıcı</Text>
          <TextInput
            value={plan.start}
            onChangeText={(v) => save({ ...plan, start: v.slice(0, 5) })}
            placeholder="08:30"
            style={[s.input, { width: 90, textAlign: 'center' }]}
          />
        </View>
        <Stepper
          label="Ders sayısı"
          value={plan.lessonCount}
          min={1}
          max={12}
          onChange={(v) => save({ ...plan, lessonCount: v })}
        />
        <Stepper
          label="Ders süresi"
          value={plan.lessonMinutes}
          min={20}
          max={60}
          step={5}
          unit="dk"
          onChange={(v) => save({ ...plan, lessonMinutes: v })}
        />
        <Stepper
          label="Teneffüs"
          value={plan.breakMinutes}
          min={0}
          max={30}
          unit="dk"
          onChange={(v) => save({ ...plan, breakMinutes: v })}
        />
        <Stepper
          label="Öğle arası şu dersten sonra"
          value={plan.lunchAfter}
          min={0}
          max={plan.lessonCount - 1}
          onChange={(v) => save({ ...plan, lunchAfter: v })}
        />
        <Stepper
          label="Öğle arası"
          value={plan.lunchMinutes}
          min={0}
          max={90}
          step={5}
          unit="dk"
          onChange={(v) => save({ ...plan, lunchMinutes: v })}
        />
      </Card>
    </ToolScreen>
  );
}
