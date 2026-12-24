import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { attendanceDays, classMembers, gradeColumns, watchMyClasses } from '@/lib/teacher';
import { attendanceSummary } from '@/shared/core/attendance';
import {
  DOC_TEMPLATES,
  attendanceText,
  currentYear,
  docHtml,
  successText,
  type DocContext,
  type DocField,
  type DocTemplate,
  type DocValues,
} from '@/shared/core/doc-templates';
import type { Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const PROFILE_KEY = 'odivon.docProfile';
const draftKey = (id: string) => `odivon.doc.${id}`;

/** /ogretmen/evrak-paketi: tutanaklar, rehberlik planı, BEP; yazdır / PDF ve Word. Taslaklar bu cihazda kalır. */
export default function DocPackScreen() {
  const { evrak } = useLocalSearchParams<{ evrak?: string }>();
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [tpl, setTpl] = useState<DocTemplate>(DOC_TEMPLATES.find((x) => x.id === evrak) ?? DOC_TEMPLATES[0]);
  const [values, setValues] = useState<DocValues>({});
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [classId, setClassId] = useState('');
  const [school, setSchool] = useState('');
  const [subject, setSubject] = useState('');
  const [extra, setExtra] = useState<Partial<DocContext>>({});
  const [loadingClass, setLoadingClass] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = useRef(false);

  useEffect(() => {
    if (!user?.uid) return;
    return watchMyClasses(user.uid, setClasses, () => setClasses([]));
  }, [user?.uid]);

  useEffect(() => {
    AsyncStorage.getItem(PROFILE_KEY)
      .then((raw) => {
        const p = raw ? (JSON.parse(raw) as { school?: string; subject?: string }) : {};
        setSchool(p.school ?? user?.school ?? '');
        setSubject(p.subject ?? '');
      })
      .catch(() => undefined);
  }, [user?.school]);

  const ctx: DocContext = useMemo(
    () => ({
      school,
      teacher: user?.displayName ?? '',
      year: currentYear(),
      className: '',
      grade: null,
      subject,
      students: [],
      successSummary: '',
      attendanceSummary: '',
      ...extra,
    }),
    [school, subject, user?.displayName, extra]
  );

  // Şablon değişince taslağı (yoksa şablonun varsayılanlarını) yükle.
  useEffect(() => {
    let live = true;
    ready.current = false;
    AsyncStorage.getItem(draftKey(tpl.id))
      .then((raw) => {
        if (!live) return;
        const d = raw ? (JSON.parse(raw) as DocValues) : null;
        setValues(d && typeof d === 'object' ? d : tpl.defaults(ctx));
        setSaved(false);
        ready.current = true;
      })
      .catch(() => {
        if (live) setValues(tpl.defaults(ctx));
        ready.current = true;
      });
    return () => {
      live = false;
    };
    // Bağlam değişince yazılanlar ezilmesin; yalnız şablon değişimi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tpl]);

  function persist(next: DocValues) {
    setValues(next);
    if (!ready.current) return;
    void AsyncStorage.setItem(draftKey(tpl.id), JSON.stringify(next)).then(() => setSaved(true));
  }

  function saveProfile(sc: string, sub: string) {
    void AsyncStorage.setItem(PROFILE_KEY, JSON.stringify({ school: sc, subject: sub }));
  }

  const str = (f: DocField) => {
    const v = values[f.key];
    return typeof v === 'string' ? v : Array.isArray(v) && f.kind === 'lines' ? (v as string[]).join('\n') : '';
  };
  const table = (f: DocField) => {
    const v = values[f.key];
    return Array.isArray(v) ? (v as string[][]) : [];
  };
  const setField = (f: DocField, v: string) => persist({ ...values, [f.key]: f.kind === 'lines' ? v.split('\n') : v });
  const setCell = (f: DocField, r: number, c: number, v: string) => {
    const tb = table(f).map((row) => [...row]);
    tb[r][c] = v;
    persist({ ...values, [f.key]: tb });
  };

  async function pickClass(id: string) {
    setClassId(id);
    if (!id) return setExtra({});
    setLoadingClass(true);
    try {
      const c = classes.find((x) => x.id === id);
      const [members, cols, days] = await Promise.all([
        classMembers(id),
        gradeColumns(id).catch(() => []),
        attendanceDays(id).catch(() => []),
      ]);
      const avgs = members.map((m) => {
        const v = cols.map((col) => col.scores[m.uid]).filter((x): x is number => typeof x === 'number');
        return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null;
      });
      setExtra({
        className: c?.name ?? '',
        grade: c?.grade ?? null,
        students: members.map((m) => m.displayName),
        successSummary: successText(c?.name ?? '', members.length, avgs),
        attendanceSummary: attendanceText(attendanceSummary(members, days)),
      });
    } finally {
      setLoadingClass(false);
    }
  }

  function reset() {
    showDialog('Şablonla yeniden doldur', 'Bu evraktaki yazdıklarınız silinip şablon yeniden doldurulsun mu?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Yeniden doldur', style: 'destructive', onPress: () => persist(tpl.defaults(ctx)) },
    ]);
  }

  const html = () => docHtml(tpl, values, ctx);

  async function print() {
    try {
      await Print.printAsync({ html: html() });
    } catch (e) {
      if (!/cancel/i.test(e instanceof Error ? e.message : ''))
        showDialog('Yazdırılamadı', 'Yazdırma penceresi açılamadı.', undefined, { tone: 'warning', icon: 'print' });
    }
  }

  async function word() {
    setBusy(true);
    try {
      const cls = (ctx.className || '').replace(/[^\p{L}\p{N}]+/gu, '-');
      const f = new File(Paths.cache, `${tpl.id}${cls ? '-' + cls : ''}.doc`);
      f.create({ overwrite: true });
      f.write('\ufeff' + html());
      await Sharing.shareAsync(f.uri, {
        mimeType: 'application/msword',
        dialogTitle: tpl.title,
        UTI: 'com.microsoft.word.doc',
      });
    } catch {
      showDialog('Paylaşılamadı', 'Word dosyası hazırlanamadı. Yazdır / PDF ile kaydedebilirsiniz.', undefined, {
        tone: 'warning',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Tutanakları ve planları hazır şablondan doldurun, yazdırın, PDF ya da Word olarak paylaşın. Sınıf seçerseniz
        sınıf adı, öğrenci listesi, başarı ve devamsızlık özeti kendiliğinden gelir.
      </Muted>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {DOC_TEMPLATES.map((x) => (
          <PressableScale
            key={x.id}
            accessibilityRole="button"
            accessibilityState={{ selected: tpl.id === x.id }}
            onPress={() => setTpl(x)}
            style={[s.tpl, tpl.id === x.id && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
            <Text style={s.tplEmoji}>{x.emoji}</Text>
            <Text style={s.tplTitle} numberOfLines={2}>
              {x.title}
            </Text>
          </PressableScale>
        ))}
        <PressableScale accessibilityRole="button" onPress={() => router.push('/evraklar')} style={s.tpl}>
          <Text style={s.tplEmoji}>📅</Text>
          <Text style={s.tplTitle} numberOfLines={2}>
            Yıllık plan
          </Text>
        </PressableScale>
      </ScrollView>
      <Muted>{tpl.description}</Muted>

      <Card>
        <Text style={s.label}>Sınıf (isteğe bağlı)</Text>
        <View style={s.wrap}>
          <Chip label="Sınıf seçmeden" on={!classId} onPress={() => void pickClass('')} />
          {classes
            .filter((c) => !c.archived)
            .map((c) => (
              <Chip key={c.id} label={c.name} on={classId === c.id} onPress={() => void pickClass(c.id)} />
            ))}
        </View>
        {loadingClass ? <ActivityIndicator color={t.c.primary} /> : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.label}>Okul adı</Text>
            <TextInput
              value={school}
              onChangeText={(v) => {
                setSchool(v);
                saveProfile(v, subject);
              }}
              placeholder="Atatürk Ortaokulu"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
              accessibilityLabel="Okul adı"
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.label}>Branş</Text>
            <TextInput
              value={subject}
              onChangeText={(v) => {
                setSubject(v);
                saveProfile(school, v);
              }}
              placeholder="Matematik"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
              accessibilityLabel="Branş"
            />
          </View>
        </View>
        <Button
          variant="ghost"
          label="Şablonla yeniden doldur"
          icon="refresh"
          disabled={loadingClass}
          onPress={reset}
        />
        {tpl.private ? (
          <Text style={[s.bold, { color: t.c.warning }]}>
            🔒 Bu evrak öğrenciye ait hassas bilgi içerir; hiçbir yere gönderilmez, yalnızca bu cihazda tutulur.
          </Text>
        ) : null}
      </Card>

      <Card>
        {tpl.fields.map((f) => (
          <View key={f.key} style={{ gap: 4 }}>
            <Text style={s.label}>{f.label}</Text>
            {f.kind === 'table' ? (
              <View style={{ gap: space.sm }}>
                {table(f).map((row, r) => (
                  <View key={r} style={s.tableRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                      {(f.columns ?? []).map((col, c) => (
                        <TextInput
                          key={c}
                          value={row[c] ?? ''}
                          onChangeText={(v) => setCell(f, r, c, v)}
                          placeholder={col}
                          placeholderTextColor={t.c.textFaint}
                          multiline
                          style={s.input}
                          accessibilityLabel={`${r + 1}. satır ${col}`}
                        />
                      ))}
                    </View>
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel="Satırı sil"
                      onPress={() => persist({ ...values, [f.key]: table(f).filter((_, i) => i !== r) })}
                      style={s.x}>
                      <Text style={{ color: t.c.danger, fontWeight: '900' }}>✕</Text>
                    </PressableScale>
                  </View>
                ))}
                <PressableScale
                  accessibilityRole="button"
                  onPress={() => persist({ ...values, [f.key]: [...table(f), (f.columns ?? []).map(() => '')] })}
                  style={s.small}>
                  <Text style={s.smallText}>+ Satır</Text>
                </PressableScale>
              </View>
            ) : (
              <TextInput
                value={str(f)}
                onChangeText={(v) => setField(f, v)}
                placeholder={f.hint || (f.kind === 'date' ? 'GG.AA.YYYY' : f.kind === 'time' ? 'SS:DD' : '')}
                placeholderTextColor={t.c.textFaint}
                multiline={f.kind === 'textarea' || f.kind === 'lines'}
                style={[
                  s.input,
                  (f.kind === 'textarea' || f.kind === 'lines') && { minHeight: 90, textAlignVertical: 'top' },
                ]}
                accessibilityLabel={f.label}
              />
            )}
          </View>
        ))}
        {saved ? <Text style={[s.bold, { color: t.c.success }]}>✓ Taslak bu cihaza kaydedildi</Text> : null}
      </Card>

      <Button label="Yazdır / PDF" icon="print" onPress={print} />
      <Button variant="ghost" label="Word (.doc) olarak paylaş" icon="document-outline" busy={busy} onPress={word} />
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  bold: { fontWeight: '800', fontSize: font.small },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tpl: {
    width: 112,
    height: 92,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    gap: 4,
  },
  tplEmoji: { fontSize: 24 },
  tplTitle: { fontWeight: '800', fontSize: 12, color: t.c.text },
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
  tableRow: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  x: { width: 32, alignItems: 'center', justifyContent: 'center' },
  small: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: t.c.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smallText: { fontWeight: '800', fontSize: 12, color: t.c.primary },
}));
