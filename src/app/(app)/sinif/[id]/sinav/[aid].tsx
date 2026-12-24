import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { createAssignment, watchMembers } from '@/lib/class-admin';
import { examKey, watchAnswerSheets, watchAssignment } from '@/lib/class-records';
import { setAnalysisInput } from '@/lib/paper-draft';
import { approvedForCategory } from '@/lib/question-bank';
import { watchClass } from '@/lib/teacher';
import { scoreExam, type ExamScore } from '@/shared/core/question-criteria';
import { REMEDIAL_MAX_ITEMS, pickRemedialItems, weakAreas } from '@/shared/core/remedial';
import type { Assignment, ClassMember, Classroom } from '@/shared/models/classroom';
import type { Question } from '@/shared/models/question';
import { OPTION_LETTERS, type ExamAnswerSheet, type ExamKey } from '@/shared/models/teacher-question';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, Segmented } from '@/ui';

type ViewKind = 'ogrenci' | 'soru' | 'kazanim';
const DUE = [
  { label: 'Süresiz', days: null },
  { label: '3 gün', days: 3 },
  { label: '1 hafta', days: 7 },
  { label: '2 hafta', days: 14 },
] as const;
const minutes = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 1 ? '<1 dk' : `${m} dk`;
};
const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** /sinif/:id/sinav/:aid (web ExamReport): öğrenci, soru ve kazanım sonuçları, telafi ödevi. */
export default function ExamReport() {
  const { id, aid } = useLocalSearchParams<{ id: string; aid: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [asg, setAsg] = useState<Assignment | null | undefined>(undefined);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [sheets, setSheets] = useState<ExamAnswerSheet[]>([]);
  const [key, setKey] = useState<ExamKey | null>(null);
  const [view, setView] = useState<ViewKind>('ogrenci');
  const [openUid, setOpenUid] = useState<string | null>(null);
  // telafi
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [onlyStrugglers, setOnlyStrugglers] = useState(true);
  const [remTitle, setRemTitle] = useState('');
  const [remDue, setRemDue] = useState<number | null>(7);
  const [remBusy, setRemBusy] = useState(false);
  const [remMsg, setRemMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchAssignment(id, aid, setAsg), [id, aid]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchAnswerSheets(id, aid, setSheets), [id, aid]);
  useEffect(() => {
    examKey(id, aid)
      .then(setKey)
      .catch(() => setKey(null));
  }, [id, aid]);

  const questions = asg?.examQuestions ?? [];
  const results: { sheet: ExamAnswerSheet; score: ExamScore }[] = key
    ? sheets
        .map((sheet) => ({ sheet, score: scoreExam(sheet.answers, key) }))
        .sort((a, b) => b.score.points - a.score.points || a.sheet.displayName.localeCompare(b.sheet.displayName, 'tr'))
    : [];
  const done = new Set(sheets.map((x) => x.uid));
  const notTaken = members.filter((m) => !done.has(m.uid));
  const average = results.length ? Math.round(results.reduce((a, r) => a + r.score.points, 0) / results.length) : null;

  const qStats = questions.map((q, i) => {
    const picks = q.options.map(() => 0);
    let blank = 0;
    for (const r of results) {
      const a = r.sheet.answers[i];
      if (a >= 0 && a < picks.length) picks[a]++;
      else blank++;
    }
    const correct = key ? (picks[key.correct[i]] ?? 0) : 0;
    return { i, q, picks, blank, pct: results.length ? Math.round((correct / results.length) * 100) : null };
  });

  const outcomes = (() => {
    const by = new Map<string, { questions: number; correct: number; total: number }>();
    questions.forEach((q, i) => {
      if (!q.outcomeCode) return;
      const row = by.get(q.outcomeCode) ?? { questions: 0, correct: 0, total: 0 };
      row.questions++;
      for (const r of results) {
        row.total++;
        if (r.score.marks[i] === true) row.correct++;
      }
      by.set(q.outcomeCode, row);
    });
    return [...by.entries()]
      .map(([code, r]) => ({
        code,
        questions: r.questions,
        pct: r.total ? Math.round((r.correct / r.total) * 100) : 0,
      }))
      .sort((a, b) => a.pct - b.pct);
  })();

  const weak = weakAreas(
    questions,
    results.map((r) => ({ uid: r.sheet.uid, marks: r.score.marks }))
  );
  const chosen = picked ?? new Set(weak.map((w) => w.key));
  const chosenAreas = weak.filter((w) => chosen.has(w.key));
  const audienceIds = new Set(chosenAreas.flatMap((w) => w.strugglers));
  const audience = members.filter((m) => audienceIds.has(m.uid));

  const tone = (pct: number | null) =>
    pct === null
      ? { fg: t.c.textMuted, bg: t.c.track }
      : pct >= 70
        ? { fg: t.c.success, bg: t.c.successSoft }
        : pct >= 50
          ? { fg: t.c.warning, bg: t.c.warningSoft }
          : { fg: t.c.danger, bg: t.c.dangerSoft };

  const openAnalysis = async () => {
    if (!key || !asg) return;
    await setAnalysisInput({
      title: asg.title,
      className: cls?.name ?? '',
      subject: asg.subject,
      options: Math.max(2, ...questions.map((q) => q.options.length)),
      questions: questions.map((q, i) => ({
        label: String(i + 1),
        outcome: q.outcomeCode ?? q.topic ?? null,
        points: 1,
      })),
      key: key.correct,
      sheets: results.map((r) => ({
        name: r.sheet.displayName,
        answers: r.sheet.answers.map((x) => (x >= 0 ? x : null)),
      })),
    });
    router.push('/ogretmen/sinav-analizi');
  };

  const createRemedial = async () => {
    const areas = chosenAreas.filter((a) => a.categoryId);
    if (!asg || !areas.length || remBusy) return;
    const aud = onlyStrugglers ? audience.map((m) => m.uid) : [];
    if (onlyStrugglers && !aud.length)
      return setRemMsg({
        ok: false,
        text: 'Seçili kazanımlarda zorlanan öğrenci yok. "Tüm sınıf" seçeneğini kullanabilirsiniz.',
      });
    setRemBusy(true);
    setRemMsg(null);
    try {
      const cats = [...new Set(areas.map((a) => a.categoryId!))];
      const pools = await Promise.all(cats.map((c) => approvedForCategory(c).catch(() => [] as Question[])));
      const poolBy = Object.fromEntries(cats.map((c, i) => [c, pools[i]]));
      const used = questions.map((q) => q.poolId).filter((x): x is string => !!x);
      const quizItems = pickRemedialItems(areas, poolBy, used);
      if (quizItems.length < 3) {
        setRemMsg({
          ok: false,
          text: 'Soru havuzunda bu konular için yeterli soru yok (en az 3 gerekli). Soru bankanızdan yeni bir sınav verebilirsiniz.',
        });
        return;
      }
      const title = (remTitle.trim() || `Telafi: ${asg.title}`).slice(0, 120);
      let dueAt: number | null = null;
      if (remDue) {
        const d = new Date();
        d.setDate(d.getDate() + remDue);
        d.setHours(23, 59, 0, 0);
        dueAt = d.getTime();
      }
      await createAssignment(id, {
        kind: 'custom-quiz',
        title,
        subject: areas[0].subject,
        dueAt,
        quizItems,
        audience: aud.length ? aud : undefined,
        remedialOf: asg.id,
      });
      setRemMsg({
        ok: true,
        text: `"${title}" verildi: ${quizItems.length} soru, ${aud.length ? aud.length + ' öğrenci' : 'tüm sınıf'}.`,
      });
    } catch (err) {
      setRemMsg({ ok: false, text: `Telafi ödevi verilemedi: ${(err as Error)?.message ?? err}` });
    } finally {
      setRemBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: asg?.title || 'Sınav raporu' }} />
      {asg === null ? (
        <Muted>Bu sınav bulunamadı.</Muted>
      ) : (
        <>
          <Muted>
            {cls?.name} · {questions.length} soru · {asg?.timeLimitMin ? `${asg.timeLimitMin} dk` : 'süresiz'}
          </Muted>
          <View style={s.stats}>
            {[
              { v: `${results.length}/${members.length}`, l: 'çözdü' },
              { v: average ?? '–', l: 'ortalama' },
              { v: results.length ? results[0].score.points : '–', l: 'en yüksek' },
            ].map((x) => (
              <View key={x.l} style={s.stat}>
                <Text style={s.statV}>{x.v}</Text>
                <Text style={s.small}>{x.l}</Text>
              </View>
            ))}
          </View>
          <Button
            label="Sınav analizi (MEB)"
            icon="analytics-outline"
            variant="ghost"
            disabled={!results.length}
            onPress={openAnalysis}
          />
          {notTaken.length ? <Muted>Henüz çözmeyenler: {notTaken.map((m) => m.displayName).join(', ')}</Muted> : null}
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'ogrenci', label: 'Öğrenciler' },
              { value: 'soru', label: 'Sorular' },
              { value: 'kazanim', label: 'Kazanımlar' },
            ]}
          />

          {view === 'ogrenci' ? (
            results.length ? (
              <>
                {results.map((r, i) => {
                  const tn = tone(r.score.points);
                  const isOpen = openUid === r.sheet.uid;
                  return (
                    <Card key={r.sheet.uid}>
                      <Pressable onPress={() => setOpenUid(isOpen ? null : r.sheet.uid)} style={s.row}>
                        <Text style={s.rank}>{i + 1}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={s.name}>{r.sheet.displayName}</Text>
                          <Text style={s.small}>
                            D {r.score.correct} · Y {r.score.wrong} · B {r.score.blank} · {minutes(r.sheet.durationMs)}
                          </Text>
                        </View>
                        <Text style={[s.score, { color: tn.fg, backgroundColor: tn.bg }]}>{r.score.points}</Text>
                      </Pressable>
                      {isOpen ? (
                        <>
                          <View style={s.marks}>
                            {r.score.marks.map((m, j) => (
                              <View
                                key={j}
                                style={[
                                  s.mark,
                                  {
                                    backgroundColor:
                                      m === true ? t.c.successSoft : m === false ? t.c.dangerSoft : t.c.track,
                                  },
                                ]}>
                                <Text style={s.markN}>{j + 1}</Text>
                                <Text
                                  style={[
                                    s.markV,
                                    { color: m === true ? t.c.success : m === false ? t.c.danger : t.c.textMuted },
                                  ]}>
                                  {m === true ? '✓' : m === false ? OPTION_LETTERS[r.sheet.answers[j]] : '–'}
                                </Text>
                              </View>
                            ))}
                          </View>
                          <Text style={s.small}>Teslim: {when(r.sheet.submittedAt)}</Text>
                        </>
                      ) : null}
                    </Card>
                  );
                })}
                <Muted>Bir öğrenciye dokunun: ✓ doğru · harf: işaretlediği yanlış şık · – boş</Muted>
              </>
            ) : (
              <Muted>Henüz sınavı çözen öğrenci yok.</Muted>
            )
          ) : null}

          {view === 'soru'
            ? qStats.map((x) => {
                const tn = tone(x.pct);
                return (
                  <Card key={x.i}>
                    <View style={s.row}>
                      <Text style={s.rank}>{x.i + 1}</Text>
                      <Text style={[s.q, { flex: 1 }]}>{x.q.prompt}</Text>
                      <Text style={[s.score, { color: tn.fg, backgroundColor: tn.bg }]}>
                        {x.pct === null ? '–' : `%${x.pct}`}
                      </Text>
                    </View>
                    {x.picks.map((n, j) => {
                      const right = key?.correct?.[x.i] === j;
                      return (
                        <View key={j} style={[s.pick, right ? { backgroundColor: t.c.successSoft } : null]}>
                          <Text style={[s.pickL, right ? { color: t.c.success } : null]}>{OPTION_LETTERS[j]}</Text>
                          <Text style={[s.small, { flex: 1, color: t.c.text }]} numberOfLines={2}>
                            {x.q.options[j]}
                          </Text>
                          <Text style={s.small}>{n} kişi</Text>
                        </View>
                      );
                    })}
                    {x.blank ? <Text style={s.small}>Boş: {x.blank} kişi</Text> : null}
                    {x.q.outcomeCode ? <Text style={s.small}>Kazanım: {x.q.outcomeCode}</Text> : null}
                  </Card>
                );
              })
            : null}

          {view === 'kazanim' ? (
            <>
              {outcomes.length ? (
                <Card>
                  {outcomes.map((o) => {
                    const tn = tone(o.pct);
                    return (
                      <View key={o.code} style={{ gap: 4 }}>
                        <View style={s.row}>
                          <Text style={[s.name, { flex: 1 }]}>{o.code}</Text>
                          <Text style={[s.small, { color: tn.fg, fontWeight: '900' }]}>%{o.pct}</Text>
                          <Text style={s.small}>{o.questions} soru</Text>
                        </View>
                        <View style={s.bar}>
                          <View style={[s.fill, { width: `${o.pct}%`, backgroundColor: tn.fg }]} />
                        </View>
                      </View>
                    );
                  })}
                  <Muted>En düşük başarılı kazanımlar üstte.</Muted>
                </Card>
              ) : (
                <Muted>Bu sınavdaki sorular bir kazanıma bağlı değil; telafi konu bazında hazırlanır.</Muted>
              )}
              {weak.length ? (
                <Card>
                  <Text style={s.h3}>🎯 Telafi ödevi ver</Text>
                  <Muted>
                    Seçtiğiniz kazanımlardan havuzdaki onaylı sorularla en fazla {REMEDIAL_MAX_ITEMS} soruluk bir test
                    hazırlanır. İsterseniz yalnız zorlanan öğrencilere gider.
                  </Muted>
                  <View style={s.wrap}>
                    {weak.map((w) => (
                      <Chip
                        key={w.key}
                        label={`${w.label} · %${w.pct} · ${w.strugglers.length} öğr.`}
                        on={chosen.has(w.key)}
                        onPress={() => {
                          if (!w.categoryId) return;
                          const next = new Set(chosen);
                          if (next.has(w.key)) next.delete(w.key);
                          else next.add(w.key);
                          setPicked(next);
                        }}
                      />
                    ))}
                  </View>
                  <View style={s.wrap}>
                    <Chip
                      label={`Yalnız zorlananlar (${audience.length})`}
                      on={onlyStrugglers}
                      onPress={() => setOnlyStrugglers(true)}
                    />
                    <Chip label="Tüm sınıf" on={!onlyStrugglers} onPress={() => setOnlyStrugglers(false)} />
                  </View>
                  {onlyStrugglers && audience.length ? (
                    <Muted>{audience.map((m) => m.displayName).join(', ')}</Muted>
                  ) : null}
                  <TextInput
                    value={remTitle}
                    onChangeText={setRemTitle}
                    maxLength={120}
                    placeholder={`Telafi: ${asg?.title ?? ''}`}
                    placeholderTextColor={t.c.textFaint}
                    style={s.input}
                  />
                  <View style={s.wrap}>
                    {DUE.map((d) => (
                      <Chip key={d.label} label={d.label} on={remDue === d.days} onPress={() => setRemDue(d.days)} />
                    ))}
                  </View>
                  <Button
                    label="Telafi ödevini ver"
                    icon="send"
                    busy={remBusy}
                    disabled={!chosenAreas.length}
                    onPress={createRemedial}
                  />
                  {remMsg ? (
                    <Text style={[s.small, { color: remMsg.ok ? t.c.success : t.c.danger, fontWeight: '800' }]}>
                      {remMsg.ok ? '✓ ' : ''}
                      {remMsg.text}
                    </Text>
                  ) : null}
                </Card>
              ) : results.length ? (
                <Muted>Tüm kazanımlarda sınıf %70'in üzerinde; telafiye gerek görünmüyor. 👏</Muted>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  statV: { fontSize: 22, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  q: { fontSize: font.body, fontWeight: '700', color: t.c.text },
  rank: { width: 24, fontSize: font.small, fontWeight: '900', color: t.c.textMuted },
  score: {
    minWidth: 48,
    textAlign: 'center',
    fontWeight: '900',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  mark: { width: 34, alignItems: 'center', paddingVertical: 3, borderRadius: radius.sm },
  markN: { fontSize: 9, color: t.c.textMuted, fontWeight: '700' },
  markV: { fontSize: 13, fontWeight: '900' },
  pick: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 6, borderRadius: radius.sm },
  pickL: { width: 18, fontWeight: '900', color: t.c.textMuted },
  bar: { height: 8, borderRadius: 4, backgroundColor: t.c.track, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
