import { router, useLocalSearchParams } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { esc, printSheet } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { watchAssignments, watchMembers } from '@/lib/class-admin';
import { watchAllSubmissions } from '@/lib/class-records';
import { db } from '@/lib/firebase';
import { categoriesByLevel } from '@/lib/study';
import { watchClass } from '@/lib/teacher';
import { outcomeTexts, summarizeOutcomes } from '@/shared/core/learning';
import { isForStudent } from '@/shared/core/remedial';
import { buildTracking, masteryLevel } from '@/shared/core/tracking';
import type { Assignment, ClassMember, ClassProgress, Classroom, Submission } from '@/shared/models/classroom';
import { levelForGrade, type TestCategory } from '@/shared/models/test-category';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const fmt = (ms: number, long = false) =>
  new Date(ms).toLocaleDateString(
    'tr-TR',
    long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' }
  );
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
const LEVEL_COLOR = { none: '#94a3b8', low: '#ef4444', mid: '#f59e0b', high: '#10b981' } as const;

const CSS = `
@page{size:A4;margin:12mm}body{margin:0}
.rp{page-break-after:always;font-size:12px}
.hd{display:flex;justify-content:space-between;border-bottom:2px solid #4f46e5;padding-bottom:6px;margin-bottom:10px}
.br{color:#4f46e5;font-weight:800;font-size:11px}.br b{color:#0f172a}
h2{margin:2px 0;font-size:20px}.meta{color:#64748b;font-size:11px}
.st{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.st div{border:1px solid #e2e8f0;border-radius:8px;padding:6px;text-align:center}.st span{display:block;color:#64748b;font-size:10px}.st b{font-size:16px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.box{border-radius:8px;padding:8px}.good{background:#ecfdf5}.work{background:#fffbeb}
h3{font-size:13px;margin:10px 0 6px}.box h3{margin-top:0}
.tp{display:grid;grid-template-columns:1fr 90px 36px 46px;gap:6px;align-items:center;margin:3px 0}
.bar{height:7px;background:#e2e8f0;border-radius:4px;overflow:hidden}.bar span{display:block;height:7px}
.n{color:#64748b;font-size:10px}
table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #e2e8f0;padding:4px}
.late{color:#ef4444}.note{min-height:40px;border:1px solid #e2e8f0;border-radius:8px;padding:8px;white-space:pre-wrap}
.sg{display:flex;justify-content:space-between;margin-top:28px;color:#64748b}.sg span{border-top:1px solid #94a3b8;padding-top:4px;width:40%;text-align:center}`;

/** /sinif/:id/rapor[?ogrenci=uid] (web ParentReport): veliye A4 gelişim raporu, öğrenci başına bir sayfa. */
export default function ParentReport() {
  const { id, ogrenci } = useLocalSearchParams<{ id: string; ogrenci?: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [progress, setProgress] = useState<ClassProgress[]>([]);
  const [subs, setSubs] = useState<Record<string, Submission[]>>({});
  const [cats, setCats] = useState<TestCategory[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const today = Date.now();

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchAssignments(id, setAssignments), [id]);
  useEffect(() => watchAllSubmissions(id, assignments, setSubs), [id, assignments]);
  useEffect(() => {
    getDocs(collection(db, `classes/${id}/progress`))
      .then((x) => setProgress(x.docs.map((d) => d.data() as ClassProgress)))
      .catch(() => setProgress([]));
  }, [id]);
  useEffect(() => {
    if (cls?.grade)
      categoriesByLevel(levelForGrade(cls.grade))
        .then(setCats)
        .catch(() => setCats([]));
  }, [cls?.grade]);

  const tracking = buildTracking({ members, progress, assignments, submissions: subs, now: today });
  const texts = outcomeTexts(cats);
  const rows = ogrenci ? tracking.rows.filter((r) => r.uid === ogrenci) : tracking.rows;
  const reports = rows.map((row) => {
    const p = progress.find((x) => x.uid === row.uid);
    const topics = Object.entries(p?.topics ?? {})
      .filter(([, x]) => x.total > 0)
      .map(([key, x]) => ({
        key,
        label: x.label,
        subject: x.subject,
        total: x.total,
        pct: Math.round((x.correct / x.total) * 100),
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);
    const strong = topics.filter((x) => x.pct >= 75 && x.total >= 5).slice(0, 3);
    const practice = topics
      .filter((x) => x.pct < 60 && x.total >= 5)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3);
    const homework = assignments
      .filter((a) => isForStudent(a, row.uid))
      .map((a) => {
        const sub = (subs[a.id] ?? []).find((x) => x.uid === row.uid) ?? null;
        const status = sub ? 'done' : a.dueAt && a.dueAt < today ? 'overdue' : 'pending';
        return { a, sub, status };
      });
    const outcomes = summarizeOutcomes(p?.outcomes, texts, 4);
    return { row, topics, strong, practice, homework, outcomes };
  });

  const print = () => {
    const body = reports
      .map((r) => {
        const lv = (pct: number | null) => LEVEL_COLOR[masteryLevel(pct)];
        return `<article class="rp"><div class="hd"><div><div class="br">Odivon<b>School</b> · Gelişim raporu</div><h2>${esc(r.row.name)}</h2>
<div class="meta">${esc(cls?.name ?? '')}${profile?.school ? ' · ' + esc(profile.school) : ''} · Öğretmen: ${esc(profile?.displayName ?? '')}</div></div><div class="meta">${fmt(today, true)}</div></div>
<div class="st"><div><span>Çözülen soru</span><b>${r.row.answered}</b></div><div><span>Başarı</span><b style="color:${lv(r.row.successPct)}">${r.row.successPct === null ? '—' : '%' + r.row.successPct}</b></div><div><span>Ödev</span><b>${r.row.done}/${assignments.length}</b></div><div><span>Son etkinlik</span><b>${r.row.lastActiveAt ? fmt(r.row.lastActiveAt) : '—'}</b></div></div>
${
  r.strong.length || r.practice.length
    ? `<div class="two"><div class="box good"><h3>💪 Güçlü olduğu konular</h3>${r.strong.map((x) => `<p>${esc(x.label)} <small>%${x.pct}</small></p>`).join('') || '<p class="n">Henüz yeterli veri yok.</p>'}</div>
<div class="box work"><h3>📚 Tekrar etmesi iyi olacak konular</h3>${r.practice.map((x) => `<p>${esc(x.label)} <small>%${x.pct}</small></p>`).join('') || '<p class="n">Belirgin bir eksik görünmüyor.</p>'}</div></div>`
    : ''
}
<h3>Konulara göre başarı</h3>${
          r.topics
            .map(
              (x) =>
                `<div class="tp"><span>${esc(x.label)} <small class="n">${esc(x.subject)}</small></span><span class="bar"><span style="width:${x.pct}%;background:${lv(x.pct)}"></span></span><b>%${x.pct}</b><span class="n">${x.total} soru</span></div>`
            )
            .join('') || '<p class="n">Öğrenci sınıfa katıldıktan sonra henüz oyun veya test çözmedi.</p>'
        }
${
  r.outcomes.total > 0
    ? `<h3>MEB kazanımları</h3><p>Çalıştığı ${r.outcomes.total} kazanımdan <b>${r.outcomes.mastered}</b> tanesini öğrendi, <b>${r.outcomes.learning}</b> tanesini öğreniyor.</p>${
        r.outcomes.weak.length
          ? `<ul>${r.outcomes.weak.map((w) => `<li><code>${esc(w.code)}</code> ${esc(w.text)} <small>%${w.pct}</small></li>`).join('')}</ul>`
          : ''
      }`
    : ''
}
${
  r.homework.length
    ? `<h3>Ödevler</h3><table>${r.homework
        .map(
          (h) =>
            `<tr><td>${esc(h.a.title)}</td><td>${h.a.dueAt ? fmt(h.a.dueAt) : ''}</td><td>${
              h.status === 'done'
                ? `${stars(h.sub!.bestStars)} ${h.sub!.correct}/${h.sub!.total}`
                : h.status === 'overdue'
                  ? '<b class="late">Yapılmadı</b>'
                  : 'Bekliyor'
            }</td></tr>`
        )
        .join('')}</table>`
    : ''
}
<h3>Öğretmen notu</h3><div class="note">${esc(notes[r.row.uid] ?? '')}</div>
<div class="sg"><span>Öğretmen imzası</span><span>Veli imzası</span></div></article>`;
      })
      .join('');
    printSheet(`${cls?.name ?? 'Sınıf'} veli raporu`, body, CSS);
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        {ogrenci ? 'Tek öğrenci' : `${reports.length} öğrenci, her biri ayrı sayfa`}. Not alanına yazdıklarınız
        yazdırılır ama kaydedilmez. PDF için yazdırma penceresinde "PDF olarak kaydet"i seçin.
      </Muted>
      <View style={s.wrap}>
        <Button label="Yazdır / PDF" icon="print-outline" disabled={!reports.length} onPress={print} />
        {ogrenci ? (
          <Button
            label="Tüm sınıf"
            variant="ghost"
            onPress={() => router.replace({ pathname: '/sinif/[id]/rapor', params: { id } })}
          />
        ) : null}
      </View>
      {reports.map((r) => {
        const lv = (pct: number | null) => LEVEL_COLOR[masteryLevel(pct)];
        return (
          <Card key={r.row.uid}>
            <Text style={s.h3}>{r.row.name}</Text>
            <View style={s.stats}>
              {[
                { l: 'Soru', v: String(r.row.answered) },
                { l: 'Başarı', v: r.row.successPct === null ? '—' : `%${r.row.successPct}`, c: lv(r.row.successPct) },
                { l: 'Ödev', v: `${r.row.done}/${assignments.length}` },
                { l: 'Son', v: r.row.lastActiveAt ? fmt(r.row.lastActiveAt) : '—' },
              ].map((x) => (
                <View key={x.l} style={s.stat}>
                  <Text style={[s.statV, x.c ? { color: x.c } : null]}>{x.v}</Text>
                  <Text style={s.small}>{x.l}</Text>
                </View>
              ))}
            </View>
            {r.strong.length ? (
              <Text style={s.small}>💪 {r.strong.map((x) => `${x.label} %${x.pct}`).join(' · ')}</Text>
            ) : null}
            {r.practice.length ? (
              <Text style={s.small}>📚 {r.practice.map((x) => `${x.label} %${x.pct}`).join(' · ')}</Text>
            ) : null}
            {r.topics.slice(0, 6).map((x) => (
              <View key={x.key} style={s.topic}>
                <Text style={[s.small, { flex: 1, color: t.c.text }]} numberOfLines={1}>
                  {x.label}
                </Text>
                <View style={s.bar}>
                  <View style={[s.fill, { width: `${x.pct}%`, backgroundColor: lv(x.pct) }]} />
                </View>
                <Text style={[s.small, { width: 40, textAlign: 'right' }]}>%{x.pct}</Text>
              </View>
            ))}
            {!r.topics.length ? <Muted>Henüz oyun veya test çözmedi.</Muted> : null}
            <TextInput
              value={notes[r.row.uid] ?? ''}
              onChangeText={(v) => setNotes((n) => ({ ...n, [r.row.uid]: v }))}
              multiline
              placeholder="Veliye iletmek istediğiniz kısa not (isteğe bağlı)…"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
            />
          </Card>
        );
      })}
      {!reports.length ? <Muted>Rapor için öğrenci bulunamadı.</Muted> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stats: { flexDirection: 'row', gap: 6 },
  stat: { flex: 1, alignItems: 'center', padding: space.sm, borderRadius: radius.md, backgroundColor: t.c.track },
  statV: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  topic: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bar: { width: 90, height: 7, borderRadius: 4, backgroundColor: t.c.track, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4 },
  input: {
    minHeight: 64,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    padding: space.md,
    color: t.c.text,
    fontSize: font.body,
    textAlignVertical: 'top',
    backgroundColor: t.c.surface,
  },
}));
