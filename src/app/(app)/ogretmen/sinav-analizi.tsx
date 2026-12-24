import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { esc, printSheet } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { getAnalysisInput } from '@/lib/paper-draft';
import { analyze, type AnalysisInput } from '@/shared/core/item-analysis';
import { schoolYear } from '@/shared/core/paper-exam';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const BANDS = ['0-49 (1)', '50-59 (2)', '60-69 (3)', '70-84 (4)', '85-100 (5)'];

/** /ogretmen/sinav-analizi: MEB biçiminde yazdırılabilir sınav (madde) analizi. Veri optik formdan gelir. */
export default function ExamAnalysisScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState<AnalysisInput | null | undefined>(undefined);
  const [school, setSchool] = useState(user?.school ?? user?.schoolLicense?.schoolName ?? '');
  const [principal, setPrincipal] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    getAnalysisInput().then(setInput);
  }, []);

  const r = useMemo(() => (input && input.sheets.length ? analyze(input) : null), [input]);
  const maxBand = Math.max(1, ...(r?.bands ?? [1]));
  const year = schoolYear();
  const date = new Date().toLocaleDateString('tr-TR');

  function suggest() {
    if (!r) return;
    const weak = r.outcomes.filter((o) => o.pct < 50).map((o) => o.outcome);
    const bad = r.questions.filter((q) => q.quality === 'çıkarılmalı').map((q) => q.label);
    const parts = [`Sınıf ortalaması ${r.mean}, başarı oranı %${r.successRate}.`];
    if (weak.length)
      parts.push(
        `Başarının %50'nin altında kaldığı kazanımlar (${weak.join(', ')}) için telafi çalışması planlanacaktır.`
      );
    if (bad.length) parts.push(`Ayırt ediciliği düşük sorular (${bad.join(', ')}) gözden geçirilecektir.`);
    setNotes(parts.join(' '));
  }

  function print() {
    if (!r || !input) return;
    const opts = LETTERS.slice(0, input.options);
    const qRows = r.questions
      .map(
        (q, i) =>
          `<tr${q.quality === 'çıkarılmalı' ? ' class="bad"' : ''}><td>${q.label}</td><td>${esc(q.outcome || '–')}</td>${q.counts
            .map((c, k) => `<td${input.key[i] === k ? ' class="key"' : ''}>${c}</td>`)
            .join(
              ''
            )}<td>${q.blank + q.multi}</td><td>${q.p} <small>(${q.difficulty})</small></td><td>${q.d}</td><td>${q.quality}</td></tr>`
      )
      .join('');
    const outcomes = r.outcomes.length
      ? `<h3>Kazanım başarısı</h3><table><thead><tr><th>Kazanım</th><th>Sorular</th><th>Başarı</th></tr></thead><tbody>${r.outcomes
          .map(
            (o) =>
              `<tr${o.pct < 50 ? ' class="bad"' : ''}><td>${esc(o.outcome)}</td><td>${o.questions.join(', ')}</td><td>%${o.pct}</td></tr>`
          )
          .join('')}</tbody></table>`
      : '';
    const students = r.students
      .map(
        (x, i) =>
          `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td>${x.correct}</td><td>${x.wrong}</td><td>${x.blank}</td><td><b>${x.score}</b></td><td>${x.band}</td></tr>`
      )
      .join('');
    const body = `<header><h1>${esc(school || '……………… Okulu')}</h1>
<h2>${year} Eğitim-Öğretim Yılı · ${esc(input.subject)} Dersi Sınav Analizi</h2>
<p>${esc(input.title)} · ${esc(input.className)} · ${input.questions.length} soru · ${r.n} öğrenci · ${date}</p></header>
<section class="sum"><div><b>${r.mean}</b><span>Ortalama</span></div><div><b>${r.median}</b><span>Ortanca</span></div><div><b>${r.sd}</b><span>Std. sapma</span></div><div><b>${r.min} / ${r.max}</b><span>En düşük / yüksek</span></div><div><b>%${r.successRate}</b><span>Başarı (≥50)</span></div><div><b>${r.kr20 ?? '–'}</b><span>Güvenirlik (KR-20)</span></div></section>
<h3>Puan dağılımı</h3><div class="bands">${r.bands
      .map(
        (b, i) =>
          `<div class="band"><span class="bar" style="height:${(b / maxBand) * 100}%"></span><b>${b}</b><small>${BANDS[i]}</small></div>`
      )
      .join('')}</div>
<h3>Soru (madde) analizi</h3><table><thead><tr><th>Soru</th><th>Kazanım</th>${opts.map((l) => `<th>${l}</th>`).join('')}<th>Boş / çift</th><th>Güçlük (p)</th><th>Ayırt edicilik (D)</th><th>Yorum</th></tr></thead><tbody>${qRows}</tbody></table>
<p class="legend">Kalın hücre doğru cevaptır. Ayırt edicilik üst ve alt %27'lik gruplara göre hesaplanmıştır: 0,40 ve üzeri çok iyi; 0,30-0,39 iyi; 0,20-0,29 düzeltilmeli; 0,20 altı çıkarılmalı.</p>
${outcomes}<h3>Öğrenci sonuçları</h3><table><thead><tr><th>#</th><th>Adı Soyadı</th><th>D</th><th>Y</th><th>B</th><th>Puan</th><th>Not</th></tr></thead><tbody>${students}</tbody></table>
<h3>Değerlendirme ve alınacak önlemler</h3><p>${esc(notes || '……………………………………………………………………………………')}</p>
<footer><div><span>${esc(user?.displayName ?? '')}</span><small>Ders Öğretmeni</small></div><div><span>${esc(principal || '…………………')}</span><small>Okul Müdürü</small></div></footer>`;
    void printSheet(
      'Sınav analizi',
      body,
      `header{text-align:center}header h1{font-size:18px;margin:0}header h2{font-size:14px;margin:4px 0}header p{font-size:12px;color:#475569;margin:0}
      .sum{display:flex;gap:6px;margin:12px 0}.sum div{flex:1;border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center}.sum b{display:block;font-size:16px}.sum span{font-size:10px;color:#475569}
      h3{font-size:13px;margin:14px 0 6px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cbd5e1;padding:3px 5px;text-align:center}
      td.key{font-weight:900;background:#e2e8f0}tr.bad td{background:#fee2e2}.legend{font-size:10px;color:#475569}
      .bands{display:flex;gap:10px;height:110px;align-items:flex-end}.band{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px}
      .bar{width:60%;background:#6366f1;border-radius:4px 4px 0 0;min-height:2px}.band small{font-size:9px;color:#475569}
      footer{display:flex;justify-content:space-around;margin-top:36px}footer div{display:flex;flex-direction:column;align-items:center;font-size:12px}footer small{color:#475569}`
    );
  }

  if (input === undefined) {
    return (
      <View style={[s.center, { backgroundColor: t.c.background }]}>
        <ActivityIndicator color={t.c.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      {!r || !input ? (
        <Card>
          <Text style={s.h3}>Analiz için veri yok</Text>
          <Muted>Optik form sayfasında formları okuttuktan sonra “Sınav analizi” düğmesine basın.</Muted>
          <Button label="Optik forma git" icon="scan-outline" onPress={() => router.push('/ogretmen/optik')} />
        </Card>
      ) : (
        <>
          <Card>
            <Text style={s.h3}>{input.title}</Text>
            <Muted>
              {input.className || 'Sınıf'} · {input.questions.length} soru · {r.n} öğrenci
            </Muted>
            <View style={s.sum}>
              <Stat value={String(r.mean)} label="Ortalama" />
              <Stat value={String(r.median)} label="Ortanca" />
              <Stat value={String(r.sd)} label="Std. sapma" />
            </View>
            <View style={s.sum}>
              <Stat value={`${r.min} / ${r.max}`} label="En düşük / yüksek" />
              <Stat value={`%${r.successRate}`} label="Başarı (≥50)" />
              <Stat value={String(r.kr20 ?? '–')} label="Güvenirlik" />
            </View>
          </Card>

          <Card>
            <Text style={s.h3}>Puan dağılımı</Text>
            <View style={s.bands}>
              {r.bands.map((b, i) => (
                <View key={i} style={s.band}>
                  <Text style={s.bold}>{b}</Text>
                  <View
                    style={[s.bar, { height: `${Math.max(2, (b / maxBand) * 100)}%`, backgroundColor: t.c.primary }]}
                  />
                  <Text style={s.tiny}>{BANDS[i]}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <Text style={s.h3}>Soru analizi</Text>
            {r.questions.map((q, i) => {
              const bad = q.quality === 'çıkarılmalı';
              return (
                <View key={q.label} style={[s.qRow, bad && { backgroundColor: t.c.dangerSoft }]}>
                  <Text style={s.qNo}>{q.label}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.bold}>
                      p {q.p} ({q.difficulty}) · D {q.d} · {q.quality}
                    </Text>
                    <Text style={s.tiny}>
                      {q.counts.map((c, k) => `${LETTERS[k]}${input.key[i] === k ? '✓' : ''} ${c}`).join('  ·  ')}
                      {'  ·  '}Boş/çift {q.blank + q.multi}
                    </Text>
                    {q.outcome ? <Text style={s.tiny}>{q.outcome}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Card>

          {r.outcomes.length ? (
            <Card>
              <Text style={s.h3}>Kazanım başarısı</Text>
              {r.outcomes.map((o) => (
                <View key={o.outcome} style={s.rowBetween}>
                  <Text style={[s.bold, { flex: 1 }]} numberOfLines={2}>
                    {o.outcome}
                  </Text>
                  <Text style={[s.bold, { color: o.pct < 50 ? t.c.danger : t.c.success }]}>%{o.pct}</Text>
                </View>
              ))}
            </Card>
          ) : null}

          <Card>
            <Text style={s.h3}>Öğrenci sonuçları</Text>
            {r.students.map((x, i) => (
              <View key={i} style={s.rowBetween}>
                <Text style={[s.bold, { flex: 1 }]} numberOfLines={1}>
                  {i + 1}. {x.name}
                </Text>
                <Text style={s.tiny}>
                  {x.correct}D {x.wrong}Y {x.blank}B
                </Text>
                <Text style={[s.bold, { width: 56, textAlign: 'right' }]}>
                  {x.score} ({x.band})
                </Text>
              </View>
            ))}
          </Card>

          <Card>
            <Text style={s.label}>Okul adı</Text>
            <TextInput value={school} onChangeText={setSchool} style={s.input} accessibilityLabel="Okul adı" />
            <Text style={s.label}>Okul müdürü</Text>
            <TextInput value={principal} onChangeText={setPrincipal} style={s.input} accessibilityLabel="Okul müdürü" />
            <Text style={s.label}>Değerlendirme ve alınacak önlemler</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
              accessibilityLabel="Değerlendirme"
            />
            <Button variant="ghost" label="Değerlendirme önerisi yaz" icon="sparkles-outline" onPress={suggest} />
          </Card>
          <Button label="Yazdır / PDF" icon="print" onPress={print} />
        </>
      )}
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const s = useStyles();
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.tiny}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  bold: { fontWeight: '800', fontSize: font.small, color: t.c.text },
  tiny: { fontWeight: '600', fontSize: 11, color: t.c.textMuted, textAlign: 'center' },
  sum: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, alignItems: 'center', padding: space.sm, borderRadius: radius.md, backgroundColor: t.c.primarySoft },
  statValue: { fontWeight: '900', fontSize: font.h3, color: t.c.primary },
  bands: { flexDirection: 'row', gap: space.sm, height: 150, alignItems: 'flex-end' },
  band: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 },
  bar: { width: '70%', borderTopLeftRadius: 6, borderTopRightRadius: 6, maxHeight: '70%' },
  qRow: { flexDirection: 'row', gap: space.sm, padding: 6, borderRadius: radius.sm, alignItems: 'flex-start' },
  qNo: { width: 26, fontWeight: '900', color: t.c.primary, fontSize: font.body },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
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
}));
