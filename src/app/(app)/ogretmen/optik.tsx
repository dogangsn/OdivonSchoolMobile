import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, esc, printSheet } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { readOmrPhoto } from '@/lib/omr-read';
import { getPaperDraft, setAnalysisInput, type PaperDraft } from '@/lib/paper-draft';
import { addGradeColumn, classMembers, watchMyClasses } from '@/lib/teacher';
import type { AnalysisInput } from '@/shared/core/item-analysis';
import {
  BUBBLE_R,
  MARK,
  OMR_LETTERS,
  OMR_MAX_QUESTIONS,
  formLayout,
  keyText,
  parseKey,
  scoreSheet,
  type FormLayout,
  type OmrRead,
} from '@/shared/core/omr';
import { buildGroup } from '@/shared/core/paper-exam';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

interface Setup {
  classId: string;
  title: string;
  questions: number;
  options: number;
  keyA: string;
  keyB: string;
}
interface Scan {
  id: number;
  uri: string;
  read: OmrRead;
  uid: string;
  group: 'A' | 'B';
}

const STORE = 'odivon.optik.v1';
const BASE: Setup = { classId: '', title: '1. Yazılı', questions: 20, options: 4, keyA: '', keyB: '' };

/** /ogretmen/optik: optik form yazdır, kamerayla oku, not defterine aktar (web OmrPage). */
export default function OmrScreen() {
  const { sinif } = useLocalSearchParams<{ sinif?: string }>();
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [setup, setSetup] = useState<Setup>(BASE);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<'hazirla' | 'oku'>('hazirla');
  const [printMode, setPrintMode] = useState<'adli' | 'bos'>('adli');
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [paper, setPaper] = useState<PaperDraft | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    AsyncStorage.getItem(STORE)
      .then((raw) => {
        const saved = raw ? { ...BASE, ...(JSON.parse(raw) as Partial<Setup>) } : BASE;
        setSetup(sinif ? { ...saved, classId: String(sinif) } : saved);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
    getPaperDraft().then(setPaper);
  }, [sinif]);

  useEffect(() => {
    if (loaded) void AsyncStorage.setItem(STORE, JSON.stringify(setup)).catch(() => undefined);
  }, [setup, loaded]);

  useEffect(() => {
    if (!user?.uid) return;
    return watchMyClasses(user.uid, setClasses, () => setClasses([]));
  }, [user?.uid]);

  useEffect(() => {
    if (!setup.classId) return setMembers([]);
    classMembers(setup.classId)
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [setup.classId]);

  const patch = (p: Partial<Setup>) => setSetup((cur) => ({ ...cur, ...p }));
  const active = classes.filter((c) => !c.archived);
  const className = classes.find((c) => c.id === setup.classId)?.name ?? '';
  const roster = useMemo(
    () => [...members].sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'tr')),
    [members]
  );
  const layout = useMemo(() => formLayout(setup.questions, setup.options), [setup.questions, setup.options]);
  const keyA = parseKey(setup.keyA, setup.options).slice(0, layout.questions);
  const keyB = parseKey(setup.keyB, setup.options).slice(0, layout.questions);
  const keyProblems: string[] = [];
  if (keyA.length < layout.questions || keyA.includes(-1))
    keyProblems.push(
      `A grubu anahtarında ${layout.questions} geçerli harf olmalı (şu an ${keyA.filter((x) => x >= 0).length}).`
    );
  if (setup.keyB.trim() && (keyB.length < layout.questions || keyB.includes(-1)))
    keyProblems.push('B grubu anahtarı eksik ya da hatalı.');

  const keyFor = (sc: Scan) => (sc.group === 'B' && keyB.length ? keyB : keyA);
  const score = (sc: Scan) => scoreSheet(sc.read.answers, keyFor(sc));
  const nameOf = (uid: string) => members.find((m) => m.uid === uid)?.displayName ?? '';
  const dupCount = new Map<string, number>();
  for (const sc of scans) if (sc.uid) dupCount.set(sc.uid, (dupCount.get(sc.uid) ?? 0) + 1);
  const isDup = (uid: string) => (dupCount.get(uid) ?? 0) > 1;
  const ready = scans.filter((sc) => sc.read.ok && sc.uid);
  const average = ready.length ? Math.round(ready.reduce((a, sc) => a + score(sc).points, 0) / ready.length) : null;

  function fromPaper() {
    if (!paper?.items.length) return;
    const seed = paper.seed ?? 'odivon';
    const a = buildGroup(paper.items, 'A', seed).map((q) => q.correct);
    const b = buildGroup(paper.items, 'B', seed).map((q) => q.correct);
    patch({
      title: paper.title || setup.title,
      questions: Math.min(OMR_MAX_QUESTIONS, paper.items.length),
      options: Math.min(5, Math.max(2, ...paper.items.map((i) => i.options.length))),
      keyA: keyText(a),
      keyB: keyText(b),
    });
    setNotice('Cevap anahtarı son hazırladığınız yazılıdan alındı (A ve B grubu).');
  }

  function print() {
    const sheets =
      printMode === 'bos' || !roster.length
        ? [{ name: '', no: null as number | null }]
        : roster.map((m, i) => ({ name: m.displayName, no: i + 1 }));
    const body = sheets.map((sh) => formSvg(layout, setup.title, className, sh.name, sh.no)).join('');
    void printSheet(
      'Optik form',
      body,
      'body{margin:0}svg{display:block;width:100%;height:auto;page-break-after:always}svg:last-child{page-break-after:auto}@page{size:A4;margin:0}'
    );
  }

  async function take(camera: boolean) {
    setError(null);
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Kamera izni verilmedi. Telefon ayarlarından izin verebilir ya da galeriden seçebilirsiniz.');
          return;
        }
      }
      const res = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            quality: 1,
          });
      if (res.canceled) return;
      setReading(true);
      for (const a of res.assets) {
        try {
          const read = await readOmrPhoto(a.uri, a.width, a.height, layout);
          const member = read.studentNo ? roster[read.studentNo - 1] : undefined;
          setScans((l) => [
            { id: nextId.current++, uri: a.uri, read, uid: member?.uid ?? '', group: read.group ?? 'A' },
            ...l,
          ]);
        } catch {
          setError('Bir fotoğraf okunamadı. Formu düz zeminde, tam karşıdan çekip tekrar deneyin.');
        }
      }
    } finally {
      setReading(false);
    }
  }

  const setScan = (id: number, p: Partial<Scan>) => setScans((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const setAnswer = (id: number, q: number, v: number | null) =>
    setScans((l) =>
      l.map((x) =>
        x.id === id ? { ...x, read: { ...x.read, answers: x.read.answers.map((a, i) => (i === q ? v : a)) } } : x
      )
    );

  function pickStudent(sc: Scan) {
    if (!roster.length) {
      setError('Öğrenci listesi için önce Hazırla adımında sınıf seçin.');
      return;
    }
    setPicking(picking === sc.id ? null : sc.id);
  }

  async function openAnalysis() {
    if (!ready.length) return;
    const n = layout.questions;
    const topics = paper?.items?.map((i) => i.topic ?? null) ?? [];
    let mapB: ((answers: (number | null)[]) => (number | null)[]) | null = null;
    if (paper?.items?.length && keyB.length) {
      const seed = paper.seed ?? 'odivon';
      const a = buildGroup(paper.items, 'A', seed);
      const b = buildGroup(paper.items, 'B', seed);
      const qIndex = b.map((q) => a.findIndex((x) => x.prompt === q.prompt));
      const optMap = b.map((q, j) => q.options.map((o) => a[qIndex[j]]?.options.indexOf(o) ?? -1));
      mapB = (answers) => {
        const out: (number | null)[] = Array.from({ length: n }, () => null);
        answers.forEach((ans, j) => {
          const i = qIndex[j];
          if (i < 0 || i >= n) return;
          out[i] = ans === null || ans < 0 ? ans : (optMap[j][ans] ?? -1);
        });
        return out;
      };
    }
    const sheets = ready.map((sc) => {
      let answers = sc.read.answers.slice(0, n);
      if (sc.group === 'B' && keyB.length) {
        if (mapB) answers = mapB(answers);
        else answers = answers.map((x, i) => (x === null ? null : x === keyB[i] ? keyA[i] : -1));
      }
      return { name: nameOf(sc.uid), answers };
    });
    const input: AnalysisInput = {
      title: setup.title,
      className,
      subject: paper?.subject || '',
      options: setup.options,
      questions: Array.from({ length: n }, (_, i) => ({ label: String(i + 1), outcome: topics[i] ?? null, points: 1 })),
      key: keyA,
      sheets,
    };
    await setAnalysisInput(input);
    router.push('/ogretmen/sinav-analizi');
  }

  async function exportToGradebook() {
    if (!setup.classId || !ready.length) return;
    if (ready.some((sc) => isDup(sc.uid))) {
      setError('Aynı öğrenci için birden fazla form var. Önce düzeltin.');
      return;
    }
    setReading(true);
    try {
      const scores = Object.fromEntries(ready.map((sc) => [sc.uid, score(sc).points]));
      await addGradeColumn(setup.classId, setup.title || 'Optik sınav', 'yazili', scores);
      setNotice(`${ready.length} öğrencinin puanı not defterine “${setup.title}” sütunu olarak eklendi.`);
    } catch (err) {
      setError(`Not defterine aktarılamadı: ${(err as Error)?.message ?? err}`);
    } finally {
      setReading(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Optik formu yazdırın, öğrenciler kurşun kalemle işaretlesin. Sonra formların fotoğrafını çekin; puanlar okunur
        ve not defterine geçer.
      </Muted>
      <View style={s.wrap}>
        <Chip label="1. Hazırla ve yazdır" on={step === 'hazirla'} onPress={() => setStep('hazirla')} />
        <Chip label={`2. Fotoğrafla oku (${scans.length})`} on={step === 'oku'} onPress={() => setStep('oku')} />
      </View>
      {error ? <Text style={[s.alert, { color: t.c.danger, backgroundColor: t.c.dangerSoft }]}>{error}</Text> : null}
      {notice ? (
        <Text style={[s.alert, { color: t.c.success, backgroundColor: t.c.successSoft }]}>✓ {notice}</Text>
      ) : null}

      {step === 'hazirla' ? (
        <>
          <Card>
            <Text style={s.label}>Sınıf</Text>
            <View style={s.wrap}>
              {active.map((c) => (
                <Chip key={c.id} label={c.name} on={setup.classId === c.id} onPress={() => patch({ classId: c.id })} />
              ))}
              {!active.length ? <Muted>Sınıfınız yok; boş form yazdırabilirsiniz.</Muted> : null}
            </View>
            <Text style={s.label}>Sınav adı</Text>
            <TextInput
              value={setup.title}
              onChangeText={(v) => patch({ title: v })}
              maxLength={60}
              style={s.input}
              accessibilityLabel="Sınav adı"
            />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.label}>Soru sayısı (en çok {OMR_MAX_QUESTIONS})</Text>
                <TextInput
                  value={String(setup.questions)}
                  onChangeText={(v) =>
                    patch({ questions: Math.max(1, Math.min(OMR_MAX_QUESTIONS, Number(v.replace(/\D/g, '')) || 1)) })
                  }
                  keyboardType="number-pad"
                  style={s.input}
                  accessibilityLabel="Soru sayısı"
                />
              </View>
              <View style={{ gap: 4 }}>
                <Text style={s.label}>Şık</Text>
                <View style={s.wrap}>
                  <Chip label="A-D" on={setup.options === 4} onPress={() => patch({ options: 4 })} />
                  <Chip label="A-E" on={setup.options === 5} onPress={() => patch({ options: 5 })} />
                </View>
              </View>
            </View>
          </Card>

          <Card>
            <View style={s.rowBetween}>
              <Text style={s.h3}>Cevap anahtarı</Text>
              {paper?.items?.length ? (
                <PressableScale accessibilityRole="button" onPress={fromPaper} style={s.small}>
                  <Text style={s.smallText}>📝 Son yazılıdan al</Text>
                </PressableScale>
              ) : null}
            </View>
            <Text style={s.label}>A grubu</Text>
            <TextInput
              value={setup.keyA}
              onChangeText={(v) => patch({ keyA: v })}
              autoCapitalize="characters"
              placeholder="ör. ABDCA BCDDA … ya da 1-A 2-B …"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
              accessibilityLabel="A grubu cevap anahtarı"
            />
            <Text style={s.label}>B grubu (isteğe bağlı)</Text>
            <TextInput
              value={setup.keyB}
              onChangeText={(v) => patch({ keyB: v })}
              autoCapitalize="characters"
              placeholder="Boş bırakırsanız herkes A grubu sayılır"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
              accessibilityLabel="B grubu cevap anahtarı"
            />
            <Muted>
              Okunan: A = {keyA.length} harf{keyB.length ? ` · B = ${keyB.length} harf` : ''}
            </Muted>
            {keyProblems.map((p) => (
              <Text key={p} style={[s.bold, { color: t.c.warning }]}>
                ⚠️ {p}
              </Text>
            ))}
          </Card>

          <Card>
            <View style={s.wrap}>
              <Chip
                label={`👤 Adlı form (${roster.length} sayfa)`}
                on={printMode === 'adli' && roster.length > 0}
                onPress={() => roster.length && setPrintMode('adli')}
              />
              <Chip
                label="📄 Boş form"
                on={printMode === 'bos' || !roster.length}
                onPress={() => setPrintMode('bos')}
              />
            </View>
            <Muted>
              Adlı formlarda öğrencinin sıra numarası önceden işaretlidir. Boş formda öğrenci sıra numarasını kendisi
              işaretler (not defterindeki sıra).
            </Muted>
            <Button label="Formları yazdır" icon="print" onPress={print} />
          </Card>
        </>
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button label="Fotoğraf çek" icon="camera" busy={reading} onPress={() => void take(true)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button variant="ghost" label="Galeriden" icon="images-outline" onPress={() => void take(false)} />
              </View>
            </View>
            <Muted>
              Formu düz bir zemine koyup tam karşıdan, dört köşedeki siyah kareler görünecek şekilde çekin. Galeriden
              birden fazla fotoğraf seçebilirsiniz.
            </Muted>
            {ready.length ? (
              <>
                <Text style={s.h3}>
                  {ready.length} form hazır · ortalama {average}
                </Text>
                <Button label="Not defterine aktar" icon="book-outline" busy={reading} onPress={exportToGradebook} />
                <Button variant="ghost" label="Sınav analizi" icon="stats-chart-outline" onPress={openAnalysis} />
              </>
            ) : null}
          </Card>

          {scans.map((sc) => {
            const key = keyFor(sc);
            const sco = sc.read.ok ? score(sc) : null;
            return (
              <Card key={sc.id}>
                <View style={{ flexDirection: 'row', gap: space.md }}>
                  <Image source={{ uri: sc.uri }} style={s.thumb} contentFit="cover" />
                  <View style={{ flex: 1, gap: 6 }}>
                    {!sc.read.ok ? (
                      <Text style={[s.bold, { color: t.c.danger }]}>{sc.read.error ?? 'Form okunamadı.'}</Text>
                    ) : (
                      <>
                        <PressableScale
                          accessibilityRole="button"
                          onPress={() => pickStudent(sc)}
                          style={[s.select, (!sc.uid || isDup(sc.uid)) && { borderColor: t.c.warning }]}>
                          <Text style={s.bold} numberOfLines={1}>
                            {sc.uid
                              ? nameOf(sc.uid)
                              : `Öğrenci seçin${sc.read.studentNo ? ` (no ${sc.read.studentNo})` : ''}`}
                          </Text>
                          <Ionicons name="chevron-down" size={14} color={t.c.textMuted} />
                        </PressableScale>
                        <View style={s.wrap}>
                          <Chip label="A grubu" on={sc.group === 'A'} onPress={() => setScan(sc.id, { group: 'A' })} />
                          <Chip label="B grubu" on={sc.group === 'B'} onPress={() => setScan(sc.id, { group: 'B' })} />
                        </View>
                        {sco ? (
                          <Text style={s.meta}>
                            <Text style={[s.h3, { color: t.c.primary }]}>{sco.points}</Text> puan · {sco.correct}D{' '}
                            {sco.wrong}Y {sco.blank}B
                          </Text>
                        ) : null}
                        {isDup(sc.uid) ? (
                          <Text style={[s.bold, { color: t.c.warning }]}>Bu öğrenci için başka bir form da var.</Text>
                        ) : null}
                      </>
                    )}
                  </View>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Kaldır"
                    onPress={() => setScans((l) => l.filter((x) => x.id !== sc.id))}>
                    <Ionicons name="trash-outline" size={20} color={t.c.danger} />
                  </PressableScale>
                </View>
                {picking === sc.id ? (
                  <View style={s.wrap}>
                    {roster.map((m, i) => (
                      <Chip
                        key={m.uid}
                        label={`${i + 1}. ${m.displayName}`}
                        on={sc.uid === m.uid}
                        onPress={() => {
                          setScan(sc.id, { uid: m.uid });
                          setPicking(null);
                        }}
                      />
                    ))}
                  </View>
                ) : null}
                {sc.read.ok ? (
                  <>
                    <View style={s.answers}>
                      {sc.read.answers.slice(0, layout.questions).map((a, q) => {
                        const ok = a !== null && a === key[q];
                        const no = a !== null && a !== key[q];
                        return (
                          <PressableScale
                            key={q}
                            accessibilityRole="button"
                            accessibilityLabel={`${q + 1}. soru cevabı ${a === null ? 'boş' : a === -1 ? 'çift' : OMR_LETTERS[a]}`}
                            onPress={() => setEditing(editing === sc.id * 100 + q ? null : sc.id * 100 + q)}
                            style={[
                              s.ans,
                              ok && { backgroundColor: t.c.successSoft, borderColor: t.c.success },
                              no && { backgroundColor: t.c.dangerSoft, borderColor: t.c.danger },
                            ]}>
                            <Text style={s.ansNo}>{q + 1}</Text>
                            <Text style={s.ansVal}>{a === null ? '–' : a === -1 ? 'Ç' : OMR_LETTERS[a]}</Text>
                          </PressableScale>
                        );
                      })}
                    </View>
                    {editing !== null && Math.floor(editing / 100) === sc.id ? (
                      <View style={s.wrap}>
                        <Text style={s.bold}>{(editing % 100) + 1}. soru:</Text>
                        {[null, -1, ...OMR_LETTERS.slice(0, setup.options).map((_, k) => k)].map((v) => (
                          <Chip
                            key={String(v)}
                            label={v === null ? 'Boş' : v === -1 ? 'Çift' : OMR_LETTERS[v]}
                            on={sc.read.answers[editing % 100] === v}
                            onPress={() => {
                              setAnswer(sc.id, editing % 100, v);
                              setEditing(null);
                            }}
                          />
                        ))}
                      </View>
                    ) : (
                      <Muted>Yanlış okunan bir cevabı düzeltmek için üstüne dokunun.</Muted>
                    )}
                  </>
                ) : null}
              </Card>
            );
          })}
          {reading ? <ActivityIndicator color={t.c.primary} /> : null}
        </>
      )}
    </ScrollView>
  );
}

/** Web omr-page.html'deki yazdırılan formun aynısı (mm cinsinden, A4). */
function formSvg(layout: FormLayout, title: string, className: string, name: string, no: number | null): string {
  const R = BUBBLE_R;
  const M = MARK;
  const c = (x: number, y: number, label: string, filled = false) =>
    `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#9ca3af" stroke-width="0.3"/>` +
    `<text x="${x}" y="${y + 1}" text-anchor="middle" font-size="2.6" fill="#c4c4c4">${label}</text>` +
    (filled ? `<circle cx="${x}" cy="${y}" r="${R * 0.9}" fill="#111"/>` : '');
  const digits = layout.studentNo
    .map((col, ci) =>
      col
        .map((p, d) => c(p.x, p.y, String(d), no !== null && (ci === 0 ? Math.floor(no / 10) : no % 10) === d))
        .join('')
    )
    .join('');
  const group = layout.group.map((p, gi) => c(p.x, p.y, gi === 0 ? 'A' : 'B')).join('');
  const answers = layout.answers
    .map(
      (row, q) =>
        `<text x="${layout.labels[q].x + 4}" y="${layout.labels[q].y + 1.2}" text-anchor="end" font-size="3.2" font-weight="700" fill="#111">${q + 1}</text>` +
        row.map((p, k) => c(p.x, p.y, OMR_LETTERS[k])).join('')
    )
    .join('');
  return `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="210" height="297" fill="#fff"/>
<rect x="8" y="8" width="${M}" height="${M}" fill="#000"/><rect x="${210 - 8 - M}" y="8" width="${M}" height="${M}" fill="#000"/>
<rect x="8" y="${297 - 8 - M}" width="${M}" height="${M}" fill="#000"/><rect x="${210 - 8 - M}" y="${297 - 8 - M}" width="${M}" height="${M}" fill="#000"/>
<text x="105" y="16" text-anchor="middle" font-size="5" font-weight="700" fill="#111">OPTİK CEVAP FORMU</text>
<text x="105" y="23" text-anchor="middle" font-size="3.6" fill="#333">${esc(title)}${className ? ' · ' + esc(className) : ''}</text>
<text x="22" y="36" font-size="3.6" fill="#111">Adı Soyadı:</text><line x1="44" y1="37" x2="186" y2="37" stroke="#999" stroke-width="0.3"/>
${name ? `<text x="46" y="35.6" font-size="4.2" font-weight="700" fill="#111">${esc(name)}</text>` : ''}
<text x="22" y="46" font-size="2.8" fill="#555">Yuvarlakları kurşun kalemle tam doldurun. Sıra no = not defterindeki sıranız.</text>
<text x="28" y="58" text-anchor="middle" font-size="3.2" font-weight="700" fill="#111">SIRA NO</text>${digits}
<text x="28" y="144" text-anchor="middle" font-size="3.2" font-weight="700" fill="#111">GRUP</text>${group}${answers}
<text x="105" y="282" text-anchor="middle" font-size="2.6" fill="#777">OdivonSchool · school.odivon.com</text></svg>`;
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  bold: { fontWeight: '800', fontSize: font.small, color: t.c.text },
  meta: { fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  alert: { fontWeight: '800', fontSize: font.small, padding: space.md, borderRadius: radius.md, overflow: 'hidden' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  input: {
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: font.body,
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  small: {
    borderWidth: 1.5,
    borderColor: t.c.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallText: { fontWeight: '800', fontSize: 12, color: t.c.primary },
  thumb: { width: 72, height: 100, borderRadius: radius.sm, backgroundColor: t.c.border },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ans: {
    width: 44,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  ansNo: { fontSize: 10, fontWeight: '700', color: t.c.textMuted },
  ansVal: { fontSize: font.body, fontWeight: '900', color: t.c.text },
}));
