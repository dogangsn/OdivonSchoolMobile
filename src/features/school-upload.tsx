import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { createClass } from '@/lib/account';
import { createAccounts } from '@/lib/class-admin';
import { setFreshPasswords } from '@/lib/drafts';
import { db } from '@/lib/firebase';
import { seatClass } from '@/lib/school';
import { readSpreadsheetBytes } from '@/lib/xlsx';
import { parseRoster, type Roster } from '@/shared/core/school-roster';
import type { Classroom } from '@/shared/models/classroom';
import type { School } from '@/shared/models/school';
import type { AppUser } from '@/shared/models/user';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Muted, ProgressBar } from '@/ui';

interface UploadResult {
  className: string;
  classId: string;
  created: number;
  failed: number;
  seated: number;
}

/** Okulum → Toplu öğrenci yükleme (web SchoolPage.upload): e-Okul Excel'inden sınıflar ve öğrenci hesapları. */
export function SchoolUpload({
  user,
  school,
  active,
  classes,
  seatUids,
  freeSeats,
}: {
  user: AppUser;
  school: School | null;
  active: boolean;
  classes: Classroom[];
  seatUids: Set<string>;
  freeSeats: number;
}) {
  const s = useStyles();
  const t = useTheme();
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<string[][]>([]);
  const [fallback, setFallback] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; label: string } | null>(null);
  const [results, setResults] = useState<UploadResult[]>([]);

  const roster: Roster | null = rows.length ? parseRoster(rows, fallback) : null;
  const needsFallback = !!roster && !roster.columns.className;

  const pick = async () => {
    setError(null);
    setResults([]);
    const res = await DocumentPicker.getDocumentAsync({
      type: [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
        'text/comma-separated-values',
        'text/plain',
        'application/vnd.ms-excel',
      ],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setFileName(a.name);
    try {
      const bytes = await new File(a.uri).bytes();
      const r = readSpreadsheetBytes(a.name, bytes);
      setRows(r);
      if (!parseRoster(r, '').students.length)
        setError(
          'Dosyada öğrenci adı bulunamadı. İlk satırda "Adı", "Soyadı" (veya "Adı Soyadı") ve "Sınıfı/Şubesi" sütunları olmalı.'
        );
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : 'Dosya okunamadı.');
    }
  };

  const upload = async () => {
    if (!roster || !roster.students.length) return;
    if (roster.classes.some((c) => !c.className)) {
      setError('Sınıf sütunu yok. Tüm öğrenciler için bir sınıf adı yazın (ör. 3-A).');
      return;
    }
    setBusy(true);
    setError(null);
    const out: UploadResult[] = [];
    const seated = new Set(seatUids);
    let free = freeSeats;
    try {
      let done = 0;
      const total = roster.students.length;
      for (const rc of roster.classes) {
        setProgress({ done, total, label: `${rc.className} sınıfı hazırlanıyor…` });
        let cls: Classroom | null =
          classes.find((c) => c.name.trim().toLocaleLowerCase('tr') === rc.className.toLocaleLowerCase('tr')) ?? null;
        if (!cls) {
          const id = await createClass(user, rc.className, rc.grade ?? 0);
          const snap = await getDoc(doc(db, `classes/${id}`));
          cls = snap.exists() ? ({ ...(snap.data() as Classroom), id } as Classroom) : null;
        }
        if (!cls) throw new Error(`${rc.className} oluşturulamadı.`);
        const res = await createAccounts(
          cls,
          rc.students.map((x) => ({ name: x.name })),
          (d) => setProgress({ done: done + d, total, label: `${rc.className}: ${d}/${rc.students.length} hesap` })
        );
        done += rc.students.length;
        const created = res.filter((x) => x.account);
        setFreshPasswords(
          cls.id,
          created.map((x) => ({ uid: x.account!.uid, password: x.password ?? '' }))
        );
        let n = 0;
        if (school && active && created.length) {
          n = await seatClass(
            school,
            cls,
            created.map((x) => ({ uid: x.account!.uid })),
            user.uid,
            seated,
            free
          );
          free = Math.max(0, free - n);
          created.forEach((x) => seated.add(x.account!.uid));
        }
        out.push({
          className: rc.className,
          classId: cls.id,
          created: created.length,
          failed: res.length - created.length,
          seated: n,
        });
        setResults([...out]);
      }
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : 'Yükleme yarıda kaldı. Açılan hesaplar sınıflarda duruyor; kalanları tekrar yükleyebilirsiniz.'
      );
    } finally {
      setProgress(null);
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <Text style={s.step}>
        1. e-Okul → Öğrenci İşlemleri → Sınıf Listesi’ni <Text style={s.bold}>Excel (.xlsx)</Text> olarak indirin (ya da
        kendi listenizi hazırlayın).{'\n'}2. Sütunlar: <Text style={s.bold}>Adı</Text>,{' '}
        <Text style={s.bold}>Soyadı</Text> (veya Adı Soyadı), <Text style={s.bold}>Sınıfı/Şubesi</Text>, isteğe bağlı
        Öğrenci No.{'\n'}3. Dosyayı seçin, önizlemeyi kontrol edin ve hesapları oluşturun. Her sınıf sizin adınıza
        açılır
        {active ? ', öğrencilere okul lisansı tanımlanır' : ''}.
      </Text>
      <Button
        label={fileName || 'Excel / CSV dosyası seç'}
        icon="document-attach-outline"
        variant="ghost"
        onPress={pick}
        disabled={busy}
      />
      {roster ? (
        <>
          {needsFallback ? (
            <View style={{ gap: 6 }}>
              <Text style={s.bold}>Dosyada sınıf sütunu yok. Tüm öğrenciler hangi sınıfa?</Text>
              <TextInput
                style={s.input}
                value={fallback}
                onChangeText={(v) => setFallback(v.slice(0, 20))}
                placeholder="ör. 3-A"
                placeholderTextColor="#94a3b8"
              />
            </View>
          ) : null}
          <Text style={s.text}>
            <Text style={s.bold}>{roster.students.length}</Text> öğrenci,{' '}
            <Text style={s.bold}>{roster.classes.length}</Text> sınıf bulundu
            {roster.skipped ? ` (${roster.skipped} satır atlandı)` : ''}.
          </Text>
          {roster.classes.map((c) => (
            <View key={c.className || '-'} style={s.row}>
              <Text style={[s.bold, { width: 64 }]}>{c.className || '—'}</Text>
              <Text style={[s.small, { flex: 1 }]} numberOfLines={1}>
                {c.students.length} öğrenci ·{' '}
                {c.students
                  .slice(0, 4)
                  .map((x) => x.name)
                  .join(', ')}
                {c.students.length > 4 ? '…' : ''}
              </Text>
            </View>
          ))}
          {active && roster.students.length > freeSeats ? (
            <Text style={[s.small, { color: t.c.warning }]}>
              Boş koltuk {freeSeats}; fazlası için hesap açılır ama lisans tanımlanmaz.
            </Text>
          ) : null}
          <Button
            label={busy ? 'Oluşturuluyor…' : `${roster.students.length} hesabı oluştur`}
            icon="people-outline"
            onPress={upload}
            busy={busy}
            disabled={!roster.students.length}
          />
        </>
      ) : null}
      {progress ? (
        <View style={{ gap: 6 }}>
          <Text style={s.small}>{progress.label}</Text>
          <ProgressBar pct={Math.round((progress.done / Math.max(1, progress.total)) * 100)} />
        </View>
      ) : null}
      {error ? <Text style={[s.small, { color: t.c.danger }]}>{error}</Text> : null}
      {results.length ? (
        <View style={{ gap: space.sm }}>
          <Text style={[s.text, { color: t.c.success, fontWeight: '800' }]}>
            {results.reduce((a, x) => a + x.created, 0)} öğrenci hesabı açıldı. Giriş kartlarını sınıf sınıf yazdırın:
            şifreler yalnız bu oturumda görünür.
          </Text>
          {results.map((r) => (
            <View key={r.classId} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.bold}>{r.className}</Text>
                <Muted>
                  {r.created} hesap{r.failed ? ` · ${r.failed} açılamadı` : ''}
                  {r.seated ? ` · ${r.seated} lisans` : ''}
                </Muted>
              </View>
              <Button
                label="Giriş kartları"
                icon="print-outline"
                variant="ghost"
                onPress={() => router.push({ pathname: '/sinif/[id]/kartlar', params: { id: r.classId } })}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  step: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
  text: { fontSize: font.body, color: t.c.text },
  bold: { fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 6,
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
