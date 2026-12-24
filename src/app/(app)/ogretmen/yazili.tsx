import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, esc, printSheet, Toggle } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { getPaperDraft, type PaperDraft } from '@/lib/paper-draft';
import { answerKey, buildGroup, schoolYear, type PaperQuestion } from '@/shared/core/paper-exam';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** /ogretmen/yazili: sınav oluşturucudaki sorulardan A/B gruplu yazılı kağıdı + cevap anahtarı. */
export default function PaperExamScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<PaperDraft | null | undefined>(undefined);
  const [school, setSchool] = useState(user?.school ?? user?.schoolLicense?.schoolName ?? '');
  const [term, setTerm] = useState(`${schoolYear()} Eğitim-Öğretim Yılı 1. Dönem 1. Yazılı Sınavı`);
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [minutes, setMinutes] = useState('40');
  const [groups, setGroups] = useState<'A' | 'AB'>('AB');
  const [withKey, setWithKey] = useState(true);
  const [twoCol, setTwoCol] = useState(true);
  const [showTopic, setShowTopic] = useState(false);

  useEffect(() => {
    getPaperDraft().then((d) => {
      setDraft(d);
      if (d) {
        setSubject(d.subject && d.subject !== 'Karma' ? d.subject : '');
        setClassName(d.grade ? `${d.grade}. Sınıf` : '');
      }
    });
  }, []);

  const seed = draft?.seed ?? 'odivon';
  const sheets = useMemo(() => {
    const items = draft?.items ?? [];
    const list: { group: 'A' | 'B'; questions: PaperQuestion[] }[] = [
      { group: 'A', questions: buildGroup(items, 'A', seed) },
    ];
    if (groups === 'AB') list.push({ group: 'B', questions: buildGroup(items, 'B', seed) });
    return list;
  }, [draft, groups, seed]);

  function print() {
    const head = (g: string) => `
      <header class="hd"><div class="ttl"><b>${esc(school || '................................ Okulu')}</b>
      <span>${esc(term)}</span><span>${esc(subject || '............')} Dersi · ${esc(className || '......')}</span></div>
      ${groups === 'AB' ? `<div class="grp">${g}<small>GRUBU</small></div>` : ''}</header>
      <div class="stu"><span>Adı Soyadı: ..............................................</span><span>No: ..........</span><span>Puan: ..........</span></div>
      <p class="info">Süre ${esc(minutes)} dakikadır. Her sorunun puanı yanında yazılıdır. Doğru cevabı işaretleyiniz.</p>`;
    const body = sheets
      .map(
        (sh) =>
          `<article class="sheet">${head(sh.group)}<ol class="qs${twoCol ? ' two' : ''}">${sh.questions
            .map(
              (q, i) =>
                `<li><div class="q"><b>${i + 1}.</b> ${esc(q.prompt)} <i>(${q.points} p)</i></div>${
                  showTopic && q.topic ? `<div class="tp">${esc(q.topic)}</div>` : ''
                }<ul>${q.options.map((o, k) => `<li><b>${LETTERS[k]})</b> ${esc(o)}</li>`).join('')}</ul></li>`
            )
            .join('')}</ol><footer>Başarılar dilerim. ${esc(user?.displayName ?? '')}</footer></article>`
      )
      .join('');
    const key = withKey
      ? `<article class="sheet"><h2>Cevap anahtarı · ${esc(subject)} ${esc(className)}</h2>${sheets
          .map(
            (sh) =>
              `<h3>${groups === 'AB' ? sh.group + ' grubu' : 'Cevaplar'}</h3><div class="key">${answerKey(
                sh.questions,
                LETTERS
              )
                .map((x) => `<span>${x}</span>`)
                .join('')}</div>`
          )
          .join('')}</article>`
      : '';
    void printSheet(
      draft?.title || 'Yazılı sınav',
      body + key,
      `body{margin:0}.sheet{page-break-after:always;padding:8px 4px}.sheet:last-child{page-break-after:auto}
      .hd{display:flex;align-items:center;gap:12px;border:2px solid #0f172a;border-radius:8px;padding:8px 12px}
      .ttl{flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;font-size:13px;gap:2px}.ttl b{font-size:15px}
      .grp{border:2px solid #0f172a;border-radius:8px;padding:4px 10px;font-size:26px;font-weight:900;text-align:center;line-height:1}
      .grp small{display:block;font-size:9px;letter-spacing:1px}
      .stu{display:flex;justify-content:space-between;font-size:12px;margin:10px 0 4px}.info{font-size:11px;color:#475569;margin:0 0 10px}
      .qs{list-style:none;padding:0;margin:0}.qs.two{column-count:2;column-gap:24px;column-rule:1px solid #cbd5e1}
      .qs>li{break-inside:avoid;margin-bottom:14px;font-size:13px}.q i{color:#64748b;font-size:11px}
      .tp{font-size:10px;color:#64748b}.qs ul{list-style:none;padding:0 0 0 14px;margin:4px 0 0}.qs ul li{margin:2px 0}
      footer{text-align:right;font-size:12px;margin-top:12px;font-style:italic}
      .key{display:flex;flex-wrap:wrap;gap:6px}.key span{border:1px solid #cbd5e1;border-radius:6px;padding:3px 8px;font-weight:700;font-size:13px}`
    );
  }

  if (draft === undefined) {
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
      {!draft?.items?.length ? (
        <Card>
          <Text style={s.h3}>Henüz kağıda dökülecek soru yok</Text>
          <Muted>Önce sınav oluşturucuda soruları seçin, sonra “Kağıt olarak yazdır”a basın.</Muted>
          <Button
            label="Sınav oluşturucuya git"
            icon="create-outline"
            onPress={() => router.push('/ogretmen/sinav/yeni')}
          />
        </Card>
      ) : (
        <>
          <Muted>
            Bilgileri doldurun, “Yazdır / PDF” ile basın. B grubunda sorular ve şıklar karışık sıradadır, puanlar
            aynıdır.
          </Muted>
          <Card>
            <Field label="Okul adı" value={school} onChange={setSchool} placeholder="ör. Atatürk Ortaokulu" />
            <Field label="Başlık" value={term} onChange={setTerm} />
            <Field label="Ders" value={subject} onChange={setSubject} placeholder="ör. Matematik" />
            <Field label="Sınıf" value={className} onChange={setClassName} placeholder="ör. 6/A" />
            <Field
              label="Süre (dk)"
              value={minutes}
              onChange={(v) => setMinutes(v.replace(/\D/g, '').slice(0, 3))}
              numeric
            />
            <View style={s.wrap}>
              <Chip label="A ve B grubu" on={groups === 'AB'} onPress={() => setGroups('AB')} />
              <Chip label="Tek grup" on={groups === 'A'} onPress={() => setGroups('A')} />
            </View>
            <Toggle label="Cevap anahtarı sayfası" value={withKey} onChange={setWithKey} />
            <Toggle label="İki sütun" value={twoCol} onChange={setTwoCol} />
            <Toggle label="Konuyu yaz" value={showTopic} onChange={setShowTopic} />
          </Card>

          <Button label="Yazdır / PDF" icon="print" onPress={print} />
          <Button
            variant="ghost"
            label="Optik form ile oku"
            icon="scan-outline"
            onPress={() => router.push('/ogretmen/optik')}
          />

          {sheets.map((sh) => (
            <View key={sh.group} style={s.paper}>
              <View style={s.paperHead}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={s.pBold}>{school || '........ Okulu'}</Text>
                  <Text style={s.pText}>{term}</Text>
                  <Text style={s.pText}>
                    {subject || '......'} Dersi · {className || '......'}
                  </Text>
                </View>
                {groups === 'AB' ? <Text style={s.group}>{sh.group}</Text> : null}
              </View>
              {sh.questions.map((q, i) => (
                <View key={i} style={{ gap: 2 }}>
                  <Text style={s.pText}>
                    <Text style={s.pBold}>{i + 1}. </Text>
                    {q.prompt} <Text style={s.pts}>({q.points} p)</Text>
                  </Text>
                  {showTopic && q.topic ? <Text style={s.pts}>{q.topic}</Text> : null}
                  {q.options.map((o, k) => (
                    <Text key={k} style={[s.pText, { paddingLeft: 12 }]}>
                      <Text style={s.pBold}>{LETTERS[k]}) </Text>
                      {o}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          ))}
          {withKey ? (
            <Card>
              <Text style={s.h3}>Cevap anahtarı</Text>
              {sheets.map((sh) => (
                <View key={sh.group} style={{ gap: 6 }}>
                  <Text style={s.label}>{groups === 'AB' ? `${sh.group} grubu` : 'Cevaplar'}</Text>
                  <View style={s.wrap}>
                    {answerKey(sh.questions, LETTERS).map((x) => (
                      <Text key={x} style={s.keyCell}>
                        {x}
                      </Text>
                    ))}
                  </View>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  numeric,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  numeric?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.c.textFaint}
        keyboardType={numeric ? 'number-pad' : 'default'}
        style={s.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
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
  paper: {
    backgroundColor: '#fff',
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  paperHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 2,
    borderColor: '#0f172a',
    borderRadius: 8,
    padding: space.sm,
  },
  group: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0f172a',
    borderWidth: 2,
    borderColor: '#0f172a',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  pText: { color: '#0f172a', fontSize: 13, lineHeight: 19 },
  pBold: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  pts: { color: '#64748b', fontSize: 11 },
  keyCell: {
    borderWidth: 1,
    borderColor: t.c.border,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '800',
    color: t.c.text,
  },
}));
