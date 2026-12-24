import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import {
  deleteRecord,
  deleteReport,
  newRecordId,
  newReportId,
  saveRecord,
  saveReport,
  SECTION_TITLE,
  watchRecords,
  watchReports,
  watchTemplates,
} from '@/lib/analysis';
import { useAuth } from '@/lib/auth';
import { watchMembers } from '@/lib/class-admin';
import { watchClass } from '@/lib/teacher';
import {
  KIND_ICON,
  KIND_LABEL,
  entryComplete,
  presetTemplates,
  recordFromTemplate,
  templateSummary,
  type AnalysisKind,
  type AnalysisRecord,
  type AnalysisReport,
  type AnalysisTemplate,
} from '@/shared/core/analysis-report';
import { termId, termLabel } from '@/shared/core/report-comment';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const KINDS: AnalysisKind[] = ['dy', 'deneme', 'puan'];
const PRESETS = presetTemplates();

/** /sinif/:id/analiz (web AnalysisHub): şablon → sonuç girişi → tek A4 bireysel analiz raporu. */
export default function AnalysisHub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuth();
  const uid = firebaseUser?.uid ?? '';
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [own, setOwn] = useState<AnalysisTemplate[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [title, setTitle] = useState('');
  const [week, setWeek] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchRecords(id, setRecords), [id]);
  useEffect(() => watchReports(id, setReports), [id]);
  useEffect(() => watchTemplates(uid, setOwn), [uid]);

  const all = [...own, ...PRESETS];
  const chosen = all.find((t) => t.id === templateId) ?? null;

  const pick = (tid: string) => {
    setTemplateId(tid);
    const t = all.find((x) => x.id === tid);
    if (!t) return;
    const same = records.filter((r) => r.templateId === tid);
    if (t.kind === 'dy') {
      const next = same.reduce((m, r) => Math.max(m, r.week ?? 0), 0) + 1;
      setWeek(same.length ? String(next) : '');
      setTitle(same.length ? `${next}. Hafta Değerlendirmesi` : '');
    } else if (t.kind === 'deneme') setTitle(`${same.length + 1}. Deneme`);
    else setTitle(`${same.length + 1}. Set`);
  };

  const create = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      const rid = newRecordId(id);
      const rec = recordFromTemplate(chosen, rid, title.trim() || chosen.name);
      const w = parseInt(week, 10);
      rec.week = w > 0 ? w : null;
      await saveRecord(id, rec);
      setTemplateId('');
      router.push({ pathname: '/sinif/[id]/analiz/kayit/[rid]', params: { id, rid } });
    } catch {
      showDialog('Kayıt oluşturulamadı', 'Tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const filled = (r: AnalysisRecord) => ({
    n: members.filter((m) => entryComplete(r, r.results[m.uid])).length,
    absent: members.filter((m) => r.results[m.uid] === null).length,
  });

  const duplicate = async (r: AnalysisRecord) => {
    const rid = newRecordId(id);
    await saveRecord(id, {
      ...JSON.parse(JSON.stringify(r)),
      id: rid,
      title: `${r.title} (kopya)`.slice(0, 80),
      results: {},
      createdAt: Date.now(),
    });
    router.push({ pathname: '/sinif/[id]/analiz/kayit/[rid]', params: { id, rid } });
  };

  const removeRecord = (r: AnalysisRecord) =>
    showDialog(`“${r.title}” silinsin mi?`, 'Girilen tüm sonuçlar da silinir. Bu geri alınamaz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => deleteRecord(id, r.id) },
    ]);

  const createReport = async () => {
    setBusy(true);
    try {
      const rid = newReportId(id);
      const now = Date.now();
      const sections = KINDS.map((k) => ({ k, recs: records.filter((r) => r.kind === k) }))
        .filter((x) => x.recs.length)
        .map((x, i) => ({
          id: `b${i + 1}`,
          title: SECTION_TITLE[x.k],
          kind: x.k,
          recordIds: (x.k === 'dy' ? x.recs.slice(-5) : x.recs.slice(-2)).map((r) => r.id),
        }));
      await saveReport(id, {
        id: rid,
        title: `${(cls?.name ?? '').toLocaleUpperCase('tr')} SINIFI ÖĞRENCİ BİREYSEL ANALİZ FORMU`.trim().slice(0, 120),
        term: termId(),
        schoolName: (profile?.school || profile?.schoolLicense?.schoolName || '').slice(0, 120),
        teacherName: (cls?.teacherName || profile?.displayName || '').slice(0, 80),
        logo: '',
        sections,
        comments: {},
        nicknames: {},
        createdAt: now,
        updatedAt: now,
      });
      router.push({ pathname: '/sinif/[id]/analiz/rapor/[rid]', params: { id, rid } });
    } catch {
      showDialog('Rapor oluşturulamadı', 'Tekrar deneyin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const removeReport = (r: AnalysisReport) =>
    showDialog(`“${r.title}” silinsin mi?`, 'Rapor ve içindeki öğretmen görüşleri silinir, sonuçlar kalır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => deleteReport(id, r.id) },
    ]);

  return (
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xl }]}>
      <Card>
        <Text style={s.h}>📊 Bireysel Analiz Formu</Text>
        <Muted>
          Haftalık kazanım testlerini, denemeleri ve kitap setlerini öğrenci öğrenci girin; her öğrenci için tek
          sayfalık rapor ve öğretmen görüşü hazırlansın.
        </Muted>
        <Button
          label="Şablonlarım"
          icon="extension-puzzle-outline"
          variant="ghost"
          onPress={() => router.push({ pathname: '/ogretmen/analiz-sablonlari', params: { sinif: id } })}
        />
      </Card>

      <Card>
        <Text style={s.h2}>➕ Yeni sonuç girişi</Text>
        <Muted>Bir şablon seçin.</Muted>
        <View style={s.wrap}>
          {all.map((t) => (
            <Chip
              key={t.id}
              label={`${KIND_ICON[t.kind]} ${t.name}`}
              on={templateId === t.id}
              onPress={() => pick(t.id)}
            />
          ))}
        </View>
        {chosen ? (
          <View style={{ gap: space.sm }}>
            <Text style={s.small}>{templateSummary(chosen)}</Text>
            <TextInput
              style={s.input}
              value={title}
              onChangeText={(v) => setTitle(v.slice(0, 80))}
              placeholder="Başlık (ör. 3. Hafta Değerlendirmesi)"
              placeholderTextColor="#94a3b8"
            />
            {chosen.kind === 'dy' ? (
              <TextInput
                style={s.input}
                value={week}
                onChangeText={(v) => setWeek(v.replace(/\D/g, '').slice(0, 2))}
                keyboardType="number-pad"
                placeholder="Hafta no (isteğe bağlı)"
                placeholderTextColor="#94a3b8"
              />
            ) : null}
            <Button label="Oluştur ve sonuçları gir" icon="create-outline" onPress={create} busy={busy} />
          </View>
        ) : null}
      </Card>

      {KINDS.map((k) => {
        const list = records.filter((r) => r.kind === k);
        if (!list.length) return null;
        return (
          <Card key={k}>
            <Text style={s.h2}>
              {KIND_ICON[k]} {KIND_LABEL[k]}
            </Text>
            {list.map((r) => {
              const f = filled(r);
              return (
                <View key={r.id} style={s.row}>
                  <View style={{ flex: 1 }}>
                    <PressableScale
                      onPress={() =>
                        router.push({ pathname: '/sinif/[id]/analiz/kayit/[rid]', params: { id, rid: r.id } })
                      }>
                      <Text style={s.name}>{r.title}</Text>
                      <Text style={s.small}>
                        {f.n}/{members.length} öğrenci girildi{f.absent ? ` · ${f.absent} katılmadı` : ''}
                      </Text>
                    </PressableScale>
                  </View>
                  <Chip label="⧉" on={false} onPress={() => duplicate(r)} />
                  <Chip label="🗑" on={false} onPress={() => removeRecord(r)} />
                </View>
              );
            })}
          </Card>
        );
      })}

      <Card>
        <Text style={s.h2}>🖨️ Raporlar</Text>
        <Muted>Rapor her öğrenci için tek A4 sayfadır; görüşleri yazıp yazdırabilir ya da PDF paylaşabilirsiniz.</Muted>
        {reports.map((r) => (
          <View key={r.id} style={s.row}>
            <View style={{ flex: 1 }}>
              <PressableScale
                onPress={() => router.push({ pathname: '/sinif/[id]/analiz/rapor/[rid]', params: { id, rid: r.id } })}>
                <Text style={s.name}>{r.title}</Text>
                <Text style={s.small}>
                  {termLabel(r.term)} · {Object.values(r.comments ?? {}).filter((v) => v.trim()).length} görüş
                </Text>
              </PressableScale>
            </View>
            <Chip label="🗑" on={false} onPress={() => removeReport(r)} />
          </View>
        ))}
        <Button
          label="Yeni rapor oluştur"
          icon="document-text-outline"
          variant={reports.length ? 'ghost' : 'primary'}
          onPress={createReport}
          busy={busy}
          disabled={!records.length}
        />
        {!records.length ? <Muted>Önce en az bir değerlendirmenin sonuçlarını girin.</Muted> : null}
      </Card>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h2: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderTopColor: t.c.border,
  },
  input: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    color: t.c.text,
    fontSize: font.body,
    backgroundColor: t.c.surface,
  },
}));
