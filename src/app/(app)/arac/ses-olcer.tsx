import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Chip, Chips, Stepper, Toggle, ToolScreen, useStyles } from '@/features/tools/kit';
import { noiseZone, smooth } from '@/shared/tools/classroom';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Card, Muted, tap } from '@/ui';

const KEY = 'odivon_noise_limit';
const STAR_EVERY = 60;
const SENS = [
  { v: 0.7, label: 'Düşük' },
  { v: 1, label: 'Normal' },
  { v: 1.4, label: 'Yüksek' },
];
const ZONE = {
  sessiz: { face: '😊', label: 'Harika, sessiz çalışıyoruz', color: '#16a34a' },
  normal: { face: '😐', label: 'Biraz sesimizi kısalım', color: '#f59e0b' },
  yuksek: { face: '😱', label: 'Çok gürültülü!', color: '#dc2626' },
};

/** Mikrofon düzeyi (dBFS, yaklaşık -60 sessiz … 0 çok yüksek) → 0-100. */
const toLevel = (db: number | undefined, sens: number) =>
  db === undefined ? 0 : Math.max(0, Math.min(100, ((db + 60) / 55) * 100 * sens));

/** Ses ölçer (web /araclar/ses-olcer): sınıfın ses düzeyi, sınır uyarısı, sessiz dakikaya yıldız. */
export default function NoiseMeter() {
  const t = useTheme();
  const s = useStyles();
  const recorder = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true });
  const state = useAudioRecorderState(recorder, 120);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(65);
  const [sens, setSens] = useState(1);
  const [warn, setWarn] = useState(true);
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [quiet, setQuiet] = useState(0);
  const [stars, setStars] = useState(0);
  const [overs, setOvers] = useState(0);
  const tick = useRef({ last: 0, overSince: 0, lastWarn: 0 });

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const n = Number(v);
        if (n >= 20 && n <= 95) setLimit(n);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!running) return;
    const now = Date.now();
    const k = tick.current;
    const dt = k.last ? (now - k.last) / 1000 : 0;
    k.last = now;
    const l = smooth(level, toLevel(state.metering, sens));
    setLevel(l);
    if (l > peak) setPeak(Math.round(l));
    if (l >= limit) {
      setQuiet(0);
      if (!k.overSince) k.overSince = now;
      if (now - k.overSince > 1500 && now - k.lastWarn > 4000) {
        k.lastWarn = now;
        setOvers((n) => n + 1);
        if (warn) tap();
      }
    } else {
      k.overSince = 0;
      setQuiet((q) => {
        const next = q + dt;
        if (Math.floor(next / STAR_EVERY) > Math.floor(q / STAR_EVERY)) setStars((x) => x + 1);
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.metering, state.durationMillis]);

  useEffect(
    () => () => {
      if (recorder.isRecording) void recorder.stop().catch(() => undefined);
    },
    [recorder]
  );

  async function start() {
    setError(null);
    const perm = await requestRecordingPermissionsAsync().catch(() => null);
    if (!perm?.granted) {
      setError('Mikrofon izni verilmedi. Telefonun Ayarlar > Uygulamalar > Odivon > İzinler bölümünden açabilirsin.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      tick.current = { last: 0, overSince: 0, lastWarn: 0 };
      setRunning(true);
    } catch {
      setError('Mikrofon açılamadı.');
    }
  }
  async function stop() {
    setRunning(false);
    setLevel(0);
    await recorder.stop().catch(() => undefined);
  }

  const zone = ZONE[noiseZone(level, limit)];
  const q = Math.floor(quiet);

  return (
    <ToolScreen id="ses-olcer">
      <Card
        style={{ alignItems: 'center', gap: space.sm, borderWidth: 2, borderColor: running ? zone.color : t.c.border }}>
        {!running ? (
          <>
            <Text style={{ fontSize: 64 }}>🤫</Text>
            <Muted>
              Mikrofonu aç: sınıfın ses düzeyi canlı görünsün. Sınır aşılınca uyarır, sessiz geçen her dakika bir yıldız
              kazandırır.
            </Muted>
            <View style={{ alignSelf: 'stretch' }}>
              <Button label="Mikrofonu aç" icon="mic" onPress={start} />
            </View>
            {error ? <Text style={{ color: t.c.danger, textAlign: 'center' }}>{error}</Text> : null}
            <Text style={[s.small, { textAlign: 'center' }]}>
              Ses kaydedilmez, hiçbir yere gönderilmez; yalnızca anlık düzey ölçülür.
            </Text>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 96 }}>{zone.face}</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: zone.color, textAlign: 'center' }}>
              {zone.label}
            </Text>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Ses düzeyi"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(level) }}
              style={{
                alignSelf: 'stretch',
                height: 28,
                borderRadius: radius.pill,
                backgroundColor: t.c.border,
                overflow: 'hidden',
              }}>
              <View style={{ width: `${level}%`, height: '100%', backgroundColor: zone.color }} />
              <View
                style={{
                  position: 'absolute',
                  left: `${limit}%`,
                  top: 0,
                  bottom: 0,
                  width: 3,
                  backgroundColor: t.c.text,
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: space.lg }}>
              <Text style={{ color: t.c.text, fontWeight: '800' }}>⭐ {stars}</Text>
              <Text style={{ color: t.c.text, fontWeight: '800' }}>
                🤫 {Math.floor(q / 60)}:{String(q % 60).padStart(2, '0')}
              </Text>
              <Text style={{ color: t.c.text, fontWeight: '800' }}>⚠️ {overs}</Text>
            </View>
            <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: t.c.border }}>
              <View
                style={{
                  width: `${((quiet % STAR_EVERY) / STAR_EVERY) * 100}%`,
                  height: '100%',
                  borderRadius: 3,
                  backgroundColor: '#facc15',
                }}
              />
            </View>
            <Text style={s.small}>Bir sonraki yıldıza · en yüksek {peak}</Text>
          </>
        )}
      </Card>
      <Card>
        <Stepper
          label="Sınır"
          value={limit}
          min={20}
          max={95}
          step={5}
          onChange={(v) => {
            setLimit(v);
            void AsyncStorage.setItem(KEY, String(v)).catch(() => undefined);
          }}
        />
        <Text style={s.small}>Hassasiyet</Text>
        <Chips>
          {SENS.map((x) => (
            <Chip key={x.v} label={x.label} on={sens === x.v} onPress={() => setSens(x.v)} />
          ))}
        </Chips>
        <Toggle label="Sınır aşılınca titreşimle uyar" value={warn} onChange={setWarn} />
      </Card>
      <Button
        variant="ghost"
        label="Yıldızları sıfırla"
        icon="refresh"
        onPress={() => (setStars(0), setQuiet(0), setPeak(0), setOvers(0))}
      />
      {running ? <Button variant="danger" label="Mikrofonu kapat" icon="stop" onPress={stop} /> : null}
    </ToolScreen>
  );
}
