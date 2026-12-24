import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ParentSend } from '@/features/class/parent-send';
import { Chip, Toggle } from '@/features/tools/kit';
import { createAccounts, sendToParent, type AccountResult } from '@/lib/class-admin';
import { fileSafe, shareCsv } from '@/lib/class-records';
import { setFreshPasswords } from '@/lib/drafts';
import { watchClass } from '@/lib/teacher';
import {
  MAX_ACCOUNTS_PER_BATCH,
  formatPhone,
  parseBirthDate,
  parseStudentTable,
  titleCaseTr,
  usernameBase,
  type StudentGender,
  type StudentInput,
} from '@/shared/core/student-accounts';
import type { Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, ProgressBar, Segmented } from '@/ui';

interface Row {
  id: number;
  firstName: string;
  lastName: string;
  studentNo: string;
  gender: StudentGender;
  birthDate: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  open: boolean;
}
let seq = 0;
const newRow = (): Row => ({
  id: ++seq,
  firstName: '',
  lastName: '',
  studentNo: '',
  gender: '',
  birthDate: '',
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  open: false,
});
const rowToInput = (r: Row): StudentInput => ({
  name: [titleCaseTr(r.firstName), titleCaseTr(r.lastName)].filter(Boolean).join(' '),
  details: {
    firstName: titleCaseTr(r.firstName),
    lastName: titleCaseTr(r.lastName),
    studentNo: r.studentNo,
    gender: r.gender,
    birthDate: parseBirthDate(r.birthDate),
    parentName: titleCaseTr(r.parentName),
    parentPhone: formatPhone(r.parentPhone),
    parentEmail: r.parentEmail.trim().toLowerCase(),
  },
});

/** /sinif/:id/hesap-ac (web "Öğrenci hesabı aç" çekmecesi): e-postası olmayan öğrencilere kullanıcı adı ve şifre. */
export default function OpenAccounts() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [mode, setMode] = useState<'form' | 'paste'>('form');
  const [rows, setRows] = useState<Row[]>(() => [newRow(), newRow(), newRow()]);
  const [paste, setPaste] = useState('');
  const [notify, setNotify] = useState(true);
  const [parentAccounts, setParentAccounts] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<AccountResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, string>>({});

  useEffect(() => watchClass(id, setCls), [id]);

  const preview = parseStudentTable(paste);
  const pending = mode === 'paste' ? preview : rows.filter((r) => r.firstName.trim()).map(rowToInput);
  const emailCount = pending.filter((p) => /@/.test(p.details?.parentEmail ?? '')).length;
  const ok = (results ?? []).filter((r) => r.account);
  const failed = (results ?? []).filter((r) => r.error);

  const patch = (rid: number, p: Partial<Row>) => setRows((l) => l.map((r) => (r.id === rid ? { ...r, ...p } : r)));

  const pasteToForm = () => {
    const list = preview.slice(0, MAX_ACCOUNTS_PER_BATCH).map((p) => ({
      ...newRow(),
      firstName: p.details?.firstName ?? p.name,
      lastName: p.details?.lastName ?? '',
      studentNo: p.details?.studentNo ?? '',
      gender: p.details?.gender ?? '',
      birthDate: p.details?.birthDate ?? '',
      parentName: p.details?.parentName ?? '',
      parentPhone: p.details?.parentPhone ?? '',
      parentEmail: p.details?.parentEmail ?? '',
    }));
    if (list.length) setRows(list);
    setMode('form');
  };

  const mailParents = async (list: AccountResult[]) => {
    for (const r of list) {
      const email = r.account?.details?.parentEmail;
      if (!r.account || !email) continue;
      const uid = r.account.uid;
      const set = (text: string) => setStatus((m) => ({ ...m, [uid]: text }));
      set('Veliye gönderiliyor…');
      try {
        const res = await sendToParent({
          classId: id,
          studentUid: uid,
          parentEmail: email,
          parentName: r.account.details?.parentName,
          password: r.password,
          createAccount: parentAccounts,
        });
        const acc =
          res.parentAccount === 'created'
            ? ' · veli hesabı açıldı'
            : res.parentAccount === 'linked'
              ? ' · veli hesabına bağlandı'
              : '';
        set(
          res.mailed ? `✓ Veliye e-posta gitti${acc}` : `E-posta gitmedi (WhatsApp/E-posta düğmesini kullanın)${acc}`
        );
      } catch (err) {
        set(`Veliye gönderilemedi: ${(err as Error)?.message ?? err}`);
      }
    }
  };

  const create = async () => {
    if (!cls || !pending.length || progress) return;
    if (pending.length > MAX_ACCOUNTS_PER_BATCH)
      return setError(`Bir seferde en fazla ${MAX_ACCOUNTS_PER_BATCH} hesap açılabilir.`);
    setError(null);
    setProgress({ done: 0, total: pending.length });
    try {
      const res = await createAccounts(cls, pending, (done, total) => setProgress({ done, total }));
      setResults(res);
      setFreshPasswords(
        id,
        res.filter((r) => r.account && r.password).map((r) => ({ uid: r.account!.uid, password: r.password! }))
      );
      if (notify) void mailParents(res);
    } catch (err) {
      setError(`Hesaplar açılamadı: ${(err as Error)?.message ?? err}`);
    } finally {
      setProgress(null);
    }
  };

  const shareAll = () =>
    Share.share({
      message:
        'Giriş: school.odivon.com\n' +
        ok.map((r) => `${r.name} · Kullanıcı adı: ${r.account!.username} · Şifre: ${r.password}`).join('\n'),
    });
  const csv = () => {
    const esc = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Ad Soyad', 'Okul No', 'Kullanıcı adı', 'Şifre', 'Veli', 'Veli telefonu'];
    const lines = ok.map((r) =>
      [
        r.name,
        r.account!.details?.studentNo ?? '',
        r.account!.username,
        r.password ?? '',
        r.account!.details?.parentName ?? '',
        r.account!.details?.parentPhone ?? '',
      ]
        .map(esc)
        .join(';')
    );
    shareCsv(
      `${fileSafe(cls?.name ?? '', 'sinif')}-ogrenci-hesaplari.csv`,
      [head.map(esc).join(';'), ...lines].join('\r\n')
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        {cls?.name}
        {cls?.grade ? ` · ${cls.grade}. sınıf` : ''} · e-postası olmayan öğrencilere kullanıcı adı ve şifre verin.
      </Muted>
      <View style={s.steps}>
        {['Öğrenci bilgileri', 'Hesaplar açılıyor', 'Giriş bilgileri'].map((x, i) => {
          const step = results ? 3 : progress ? 2 : 1;
          const on = step === i + 1;
          const done = step > i + 1;
          return (
            <View key={x} style={s.step}>
              <View style={[s.stepN, on || done ? { backgroundColor: t.c.primary, borderColor: t.c.primary } : null]}>
                <Text style={[s.stepNT, on || done ? { color: '#fff' } : null]}>{done ? '✓' : i + 1}</Text>
              </View>
              <Text style={[s.small, on ? { color: t.c.text, fontWeight: '800' } : null]} numberOfLines={2}>
                {x}
              </Text>
            </View>
          );
        })}
      </View>
      {error ? <Text style={s.err}>{error}</Text> : null}

      {results ? (
        <>
          {ok.length ? (
            <>
              <Card style={{ backgroundColor: t.c.successSoft }}>
                <Text style={s.h3}>✓ {ok.length} hesap açıldı ve sınıfa eklendi</Text>
                <Muted>
                  Şifreler güvenlik için hiçbir yerde saklanmaz. Bu ekrandan çıkmadan listeyi paylaşın ya da veliye
                  gönderin.
                </Muted>
                <View style={s.wrap}>
                  <Button label="Tümünü paylaş" icon="share-outline" variant="ghost" onPress={shareAll} />
                  <Button label="Excel (CSV)" icon="download-outline" variant="ghost" onPress={csv} />
                  <Button
                    label="Giriş kartları"
                    icon="print-outline"
                    variant="ghost"
                    onPress={() => router.push({ pathname: '/sinif/[id]/kartlar', params: { id } })}
                  />
                </View>
              </Card>
              {ok.map((r) => (
                <Card key={r.account!.uid}>
                  <Text style={s.name}>{r.name}</Text>
                  {r.account!.details?.studentNo || r.account!.details?.parentName ? (
                    <Text style={s.small}>
                      {r.account!.details?.studentNo ? `No ${r.account!.details.studentNo}` : ''}
                      {r.account!.details?.parentName ? ` · Veli: ${r.account!.details.parentName}` : ''}
                    </Text>
                  ) : null}
                  <View style={s.creds}>
                    <View style={s.cred}>
                      <Text style={s.small}>Kullanıcı adı</Text>
                      <Text style={s.code} selectable>
                        {r.account!.username}
                      </Text>
                    </View>
                    <View style={s.cred}>
                      <Text style={s.small}>Şifre</Text>
                      <Text style={s.code} selectable>
                        {r.password}
                      </Text>
                    </View>
                  </View>
                  <ParentSend
                    classId={id}
                    studentUid={r.account!.uid}
                    studentName={r.name}
                    username={r.account!.username}
                    password={r.password}
                    details={r.account!.details}
                    teacherName={cls?.teacherName ?? ''}
                  />
                  {status[r.account!.uid] ? <Text style={s.small}>{status[r.account!.uid]}</Text> : null}
                </Card>
              ))}
            </>
          ) : null}
          {failed.length ? (
            <Card style={{ backgroundColor: t.c.dangerSoft }}>
              <Text style={s.name}>{failed.length} hesap açılamadı</Text>
              {failed.map((r, i) => (
                <Text key={i} style={s.small}>
                  {r.name}: {r.error}
                </Text>
              ))}
            </Card>
          ) : null}
          <Button
            label="Başka öğrenci ekle"
            variant="ghost"
            onPress={() => {
              setResults(null);
              setRows([newRow(), newRow(), newRow()]);
              setPaste('');
              setStatus({});
            }}
          />
        </>
      ) : progress ? (
        <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
          <Text style={s.big}>
            {progress.done}/{progress.total}
          </Text>
          <Text style={s.h3}>Hesaplar açılıyor…</Text>
          <Muted>Her öğrenci için kullanıcı adı ve şifre oluşturulup sınıfa ekleniyor. Bu ekrandan çıkmayın.</Muted>
          <View style={{ alignSelf: 'stretch' }}>
            <ProgressBar pct={(progress.done / progress.total) * 100} />
          </View>
        </Card>
      ) : (
        <>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'form', label: '✍️ Tek tek ekle' },
              { value: 'paste', label: '📄 Listeden yapıştır' },
            ]}
          />
          {mode === 'form' ? (
            <>
              {rows.map((r, i) => (
                <Card key={r.id}>
                  <View style={s.rowHead}>
                    <View
                      style={[
                        s.avatar,
                        r.gender === 'kiz'
                          ? { backgroundColor: '#fce7f3' }
                          : r.gender === 'erkek'
                            ? { backgroundColor: '#dbeafe' }
                            : null,
                      ]}>
                      <Text style={s.avatarT}>
                        {r.firstName.trim()
                          ? (r.firstName.trim()[0] + (r.lastName.trim()[0] ?? '')).toLocaleUpperCase('tr')
                          : i + 1}
                      </Text>
                    </View>
                    <Text style={[s.small, { flex: 1 }]}>
                      {r.firstName.trim() ? `👤 ${usernameBase(r.firstName)}.····` : 'Yeni öğrenci'}
                    </Text>
                    <PressableScale
                      onPress={() => setRows(rows.filter((x) => x.id !== r.id))}
                      accessibilityLabel="Satırı sil">
                      <Ionicons name="close" size={20} color={t.c.textMuted} />
                    </PressableScale>
                  </View>
                  <View style={s.pair}>
                    <TextInput
                      value={r.firstName}
                      onChangeText={(v) => patch(r.id, { firstName: v })}
                      maxLength={40}
                      placeholder="Ad *"
                      placeholderTextColor={t.c.textFaint}
                      style={[s.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={r.lastName}
                      onChangeText={(v) => patch(r.id, { lastName: v })}
                      maxLength={40}
                      placeholder="Soyad"
                      placeholderTextColor={t.c.textFaint}
                      style={[s.input, { flex: 1 }]}
                    />
                  </View>
                  <View style={s.pair}>
                    <TextInput
                      value={r.studentNo}
                      onChangeText={(v) => patch(r.id, { studentNo: v })}
                      maxLength={12}
                      keyboardType="number-pad"
                      placeholder="Okul no"
                      placeholderTextColor={t.c.textFaint}
                      style={[s.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={r.birthDate}
                      onChangeText={(v) => patch(r.id, { birthDate: v })}
                      maxLength={10}
                      keyboardType="numbers-and-punctuation"
                      placeholder="Doğum (GG.AA.YYYY)"
                      placeholderTextColor={t.c.textFaint}
                      style={[s.input, { flex: 1.3 }]}
                    />
                  </View>
                  <View style={s.wrap}>
                    <Chip
                      label="Kız"
                      on={r.gender === 'kiz'}
                      onPress={() => patch(r.id, { gender: r.gender === 'kiz' ? '' : 'kiz' })}
                    />
                    <Chip
                      label="Erkek"
                      on={r.gender === 'erkek'}
                      onPress={() => patch(r.id, { gender: r.gender === 'erkek' ? '' : 'erkek' })}
                    />
                    <Pressable onPress={() => patch(r.id, { open: !r.open })} style={{ justifyContent: 'center' }}>
                      <Text style={s.link}>
                        {r.open
                          ? '− Veli bilgisini gizle'
                          : r.parentName || r.parentPhone
                            ? `✓ Veli: ${r.parentName || r.parentPhone}`
                            : '+ Veli bilgisi'}
                      </Text>
                    </Pressable>
                  </View>
                  {r.open ? (
                    <View style={{ gap: space.sm }}>
                      <TextInput
                        value={r.parentName}
                        onChangeText={(v) => patch(r.id, { parentName: v })}
                        maxLength={60}
                        placeholder="Veli adı soyadı"
                        placeholderTextColor={t.c.textFaint}
                        style={s.input}
                      />
                      <TextInput
                        value={r.parentPhone}
                        onChangeText={(v) => patch(r.id, { parentPhone: v })}
                        maxLength={20}
                        keyboardType="phone-pad"
                        placeholder="Veli telefonu"
                        placeholderTextColor={t.c.textFaint}
                        style={s.input}
                      />
                      <TextInput
                        value={r.parentEmail}
                        onChangeText={(v) => patch(r.id, { parentEmail: v })}
                        maxLength={120}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        placeholder="Veli e-postası"
                        placeholderTextColor={t.c.textFaint}
                        style={s.input}
                      />
                    </View>
                  ) : null}
                </Card>
              ))}
              <Button
                label="Öğrenci ekle"
                icon="add"
                variant="ghost"
                disabled={rows.length >= MAX_ACCOUNTS_PER_BATCH}
                onPress={() => setRows([...rows, newRow()])}
              />
            </>
          ) : (
            <Card>
              <Muted>
                Excel ya da e-Okul listesinden satırları kopyalayıp yapıştırın. Sütunlar: Okul no, Ad, Soyad, Cinsiyet,
                Doğum tarihi, Veli adı, Veli telefonu, Veli e-postası (yalnız Ad zorunlu).
              </Muted>
              <TextInput
                value={paste}
                onChangeText={setPaste}
                multiline
                placeholder={'123\tAyşe\tYılmaz\tKız\n124\tMehmet\tKaya\tErkek'}
                placeholderTextColor={t.c.textFaint}
                style={[s.input, { minHeight: 160, textAlignVertical: 'top', fontFamily: 'monospace' }]}
              />
              {preview.length ? (
                <>
                  <Text style={s.name}>{preview.length} öğrenci bulundu</Text>
                  <Muted>
                    {preview
                      .slice(0, 8)
                      .map((p) => p.name)
                      .join(', ')}
                    {preview.length > 8 ? ` +${preview.length - 8}` : ''}
                  </Muted>
                  <Button label="Forma aktar ve düzenle" variant="ghost" onPress={pasteToForm} />
                </>
              ) : null}
            </Card>
          )}

          {emailCount ? (
            <Card>
              <Toggle
                label={`Giriş bilgisini ${emailCount} veliye e-postayla gönder`}
                value={notify}
                onChange={setNotify}
              />
              {notify ? (
                <Toggle label="Velilere veli hesabı da aç" value={parentAccounts} onChange={setParentAccounts} />
              ) : null}
            </Card>
          ) : null}
          <Button
            label={pending.length ? `${pending.length} hesap aç` : 'Hesap aç'}
            icon="person-add"
            disabled={!pending.length || !cls}
            onPress={create}
          />
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  big: { fontSize: 36, fontWeight: '900', color: t.c.primary },
  name: { fontSize: font.body, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  err: { fontSize: font.small, color: t.c.danger, fontWeight: '700' },
  link: { fontSize: font.small, color: t.c.primary, fontWeight: '800' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pair: { flexDirection: 'row', gap: space.sm },
  steps: { flexDirection: 'row', gap: space.sm },
  step: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepN: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNT: { fontSize: 12, fontWeight: '900', color: t.c.textMuted },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: t.c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarT: { fontWeight: '900', color: t.c.text },
  creds: { flexDirection: 'row', gap: space.sm },
  cred: { flex: 1, padding: space.sm, borderRadius: radius.md, backgroundColor: t.c.track, gap: 2 },
  code: { fontFamily: 'monospace', fontSize: font.body, fontWeight: '900', color: t.c.text },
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
