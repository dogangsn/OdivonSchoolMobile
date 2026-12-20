import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ToolScreen, useStyles } from '@/features/tools/kit';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, tap } from '@/ui';

const KEY = 'odivon_lesson_flow';

interface Step {
  text: string;
  minutes: number;
  done: boolean;
}
interface Flow {
  title: string;
  steps: Step[];
  current: number;
}

const sample = (): Flow => ({
  title: 'Bugünkü dersimiz',
  current: 0,
  steps: [
    { text: 'Selamlaşma ve yoklama', minutes: 3, done: false },
    { text: 'Geçen dersin kısa tekrarı', minutes: 7, done: false },
    { text: 'Yeni konu anlatımı', minutes: 15, done: false },
    { text: 'Grup etkinliği', minutes: 10, done: false },
    { text: 'Değerlendirme ve ödev', minutes: 5, done: false },
  ],
});

function parse(raw: string | null): Flow {
  try {
    const f = JSON.parse(raw || 'null');
    if (f && Array.isArray(f.steps)) {
      const steps: Step[] = f.steps.slice(0, 12).map((x: Partial<Step>) => ({
        text: String(x?.text ?? '').slice(0, 80),
        minutes: Math.max(0, Math.min(120, Number(x?.minutes) || 0)),
        done: !!x?.done,
      }));
      return {
        title: String(f.title ?? 'Bugünkü dersimiz').slice(0, 60),
        steps,
        current: Math.min(Math.max(0, Number(f.current) || 0), Math.max(0, steps.length - 1)),
      };
    }
  } catch {
    /* bozuk kayıt */
  }
  return sample();
}

/** Ders akışı (web /araclar/ders-akisi): dersin adımlarını göster, sıradakine geç, süreyi takip et. */
export default function LessonFlow() {
  const t = useTheme();
  const s = useStyles();
  const [flow, setFlow] = useState<Flow>(sample);
  const [editing, setEditing] = useState(false);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [now, setNow] = useState(new Date());
  const ready = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setFlow(parse(raw)))
      .catch(() => undefined)
      .finally(() => (ready.current = true));
  }, []);
  useEffect(() => {
    if (ready.current) void AsyncStorage.setItem(KEY, JSON.stringify(flow)).catch(() => undefined);
  }, [flow]);
  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
      if (!running) return;
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          tap();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const current = flow.steps[flow.current];
  const allDone = flow.steps.length > 0 && flow.steps.every((x) => x.done);
  const total = flow.steps.reduce((a, x) => a + (x.minutes || 0), 0);
  const stopTimer = () => (setRunning(false), setRemaining(0));
  const edit = (i: number, patch: Partial<Step>) =>
    setFlow((f) => ({ ...f, steps: f.steps.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  function goTo(i: number) {
    stopTimer();
    setFlow((f) => ({ ...f, current: i, steps: f.steps.map((x, j) => (j === i ? { ...x, done: false } : x)) }));
  }
  function next() {
    stopTimer();
    if (allDone) return setFlow((f) => ({ ...f, current: 0, steps: f.steps.map((x) => ({ ...x, done: false })) }));
    tap();
    setFlow((f) => {
      const steps = f.steps.map((x, j) => (j === f.current ? { ...x, done: true } : x));
      const open = steps.findIndex((x, j) => j > f.current && !x.done);
      return { ...f, steps, current: open >= 0 ? open : f.current };
    });
  }
  function toggleTimer() {
    if (running) return setRunning(false);
    if (!current) return;
    if (remaining <= 0) setRemaining(current.minutes * 60);
    setRunning(true);
  }
  const left = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;

  return (
    <ToolScreen id="ders-akisi">
      <View style={s.between}>
        <Text style={[s.cardTitle, { flex: 1, fontSize: 22 }]}>{flow.title}</Text>
        <Text style={{ fontSize: 22, fontWeight: '900', color: t.c.primary, fontVariant: ['tabular-nums'] }}>
          {now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <Button
        variant="ghost"
        label={editing ? 'Bitti' : 'Adımları düzenle'}
        icon={editing ? 'checkmark' : 'create-outline'}
        onPress={() => setEditing(!editing)}
      />
      {editing ? (
        <Card>
          <Text style={s.small}>Başlık</Text>
          <TextInput
            value={flow.title}
            maxLength={60}
            onChangeText={(title) => setFlow((f) => ({ ...f, title }))}
            style={s.input}
          />
          {flow.steps.map((x, i) => (
            <View key={i} style={[s.between, { gap: 6 }]}>
              <Text style={{ width: 18, fontWeight: '800', color: t.c.textMuted }}>{i + 1}</Text>
              <TextInput
                value={x.text}
                maxLength={80}
                placeholder="Adım"
                placeholderTextColor={t.c.textFaint}
                onChangeText={(text) => edit(i, { text })}
                style={[s.input, { flex: 1, minWidth: 0, padding: 8 }]}
              />
              <TextInput
                value={String(x.minutes)}
                keyboardType="number-pad"
                accessibilityLabel="Dakika"
                onChangeText={(v) => edit(i, { minutes: Math.min(120, Number(v.replace(/\D/g, '')) || 0) })}
                style={[s.input, { width: 48, padding: 8, textAlign: 'center' }]}
              />
              <Pressable
                accessibilityLabel="Yukarı taşı"
                hitSlop={6}
                disabled={i === 0}
                onPress={() =>
                  setFlow((f) => {
                    const steps = [...f.steps];
                    [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]];
                    return { ...f, steps };
                  })
                }>
                <Ionicons name="arrow-up" size={18} color={i === 0 ? t.c.border : t.c.textMuted} />
              </Pressable>
              <Pressable
                accessibilityLabel="Sil"
                hitSlop={6}
                onPress={() => {
                  stopTimer();
                  setFlow((f) => {
                    const steps = f.steps.filter((_, j) => j !== i);
                    return { ...f, steps, current: Math.min(f.current, Math.max(0, steps.length - 1)) };
                  });
                }}>
                <Ionicons name="close" size={18} color={t.c.textMuted} />
              </Pressable>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                variant="ghost"
                label="Adım ekle"
                icon="add"
                disabled={flow.steps.length >= 12}
                onPress={() => setFlow((f) => ({ ...f, steps: [...f.steps, { text: '', minutes: 5, done: false }] }))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" label="Örnek akış" onPress={() => (stopTimer(), setFlow(sample()))} />
            </View>
          </View>
        </Card>
      ) : null}
      {!flow.steps.length ? <Muted>"Adımları düzenle" ile dersin akışını yazın.</Muted> : null}
      <View style={{ gap: space.sm }}>
        {flow.steps.map((x, i) => {
          const isNow = i === flow.current && !allDone;
          return (
            <Pressable
              key={i}
              onPress={() => goTo(i)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.md,
                borderRadius: radius.md,
                borderWidth: 2,
                borderColor: isNow ? t.c.primary : t.c.border,
                backgroundColor: isNow ? t.c.primarySoft : t.c.surface,
              }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: x.done ? t.c.success : isNow ? t.c.primary : t.c.border,
                }}>
                <Text style={{ color: x.done || isNow ? '#fff' : t.c.text, fontWeight: '900' }}>
                  {x.done ? '✓' : i + 1}
                </Text>
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 16,
                  fontWeight: '800',
                  color: x.done ? t.c.textFaint : t.c.text,
                  textDecorationLine: x.done ? 'line-through' : 'none',
                }}>
                {x.text}
              </Text>
              {x.minutes ? (
                <Text
                  style={{
                    color: isNow ? t.c.primary : t.c.textMuted,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                  }}>
                  {isNow && remaining > 0 ? left : `${x.minutes} dk`}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {flow.steps.length ? (
        <>
          <Button
            label={allDone ? 'Baştan' : 'Tamamlandı, sonraki'}
            icon={allDone ? 'refresh' : 'arrow-forward'}
            onPress={next}
          />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                variant="ghost"
                label="Önceki"
                icon="arrow-back"
                disabled={flow.current === 0}
                onPress={() => flow.current > 0 && goTo(flow.current - 1)}
              />
            </View>
            {current?.minutes ? (
              <View style={{ flex: 1 }}>
                <Button
                  variant="ghost"
                  label={running ? 'Durdur' : 'Süreyi başlat'}
                  icon={running ? 'pause' : 'timer-outline'}
                  onPress={toggleTimer}
                />
              </View>
            ) : null}
          </View>
          <Muted>Toplam {total} dakika</Muted>
        </>
      ) : null}
    </ToolScreen>
  );
}
