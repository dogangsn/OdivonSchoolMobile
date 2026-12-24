import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SchoolUpload } from '@/features/school-upload';
import { Chip, esc, printSheet } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import {
  applySchool,
  createTeacherCode,
  emptyApplication,
  joinSchool,
  leaveSchool,
  removeSeat,
  removeStaff,
  seatClass,
  updateSchoolProfile,
  watchInvoices,
  watchSchool,
  watchSeats,
  watchStaff,
  type SchoolApplication,
  type SeatRow,
} from '@/lib/school';
import { classMembers, watchMyClasses } from '@/lib/teacher';
import type { Classroom } from '@/shared/models/classroom';
import {
  SCHOOL_STATUS_LABEL,
  schoolActive,
  proformaTotals,
  type School,
  type SchoolInvoice,
  type SchoolStaff,
} from '@/shared/models/school';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Tab = 'genel' | 'siniflar' | 'yukle' | 'fatura';
const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** /okul: okul lisansı başvurusu, öğretmen kodu, sınıflara lisans, faturalar (web SchoolPage). */
export default function SchoolScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const schoolId = user?.schoolId || '';
  const [school, setSchool] = useState<School | null | undefined>(undefined);
  const [staff, setStaff] = useState<SchoolStaff[]>([]);
  const [seats, setSeats] = useState<SeatRow[]>([]);
  const [invoices, setInvoices] = useState<SchoolInvoice[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [tab, setTab] = useState<Tab>('genel');
  const [form, setForm] = useState<SchoolApplication>(emptyApplication());
  const [joinCode, setJoinCode] = useState('');
  const [teacherCode, setTeacherCode] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!schoolId) return setSchool(null);
    const a = watchSchool(schoolId, setSchool);
    const b = watchStaff(schoolId, setStaff);
    const c = watchSeats(schoolId, setSeats);
    return () => {
      a();
      b();
      c();
    };
  }, [schoolId]);

  useEffect(() => {
    if (!user?.uid) return;
    return watchMyClasses(user.uid, setClasses, () => setClasses([]));
  }, [user?.uid]);

  const isAdmin = !!user && !!school?.adminUids.includes(user.uid);
  useEffect(() => {
    if (!isAdmin || !school?.id) return setInvoices([]);
    return watchInvoices(school.id, setInvoices);
  }, [isAdmin, school?.id]);

  const active = schoolActive(school);
  const seatSet = new Set(seats.map((x) => x.uid));
  const freeSeats = Math.max(0, (school?.seats ?? 0) - seats.length);
  const daysLeft = school?.expiresAt ? Math.ceil((school.expiresAt - Date.now()) / 864e5) : null;
  const myClasses = classes.filter((c) => !c.archived);

  async function run(
    fn: () => Promise<unknown>,
    fallback = 'İşlem yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.'
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      const m = (e as Error)?.message;
      setError(m && !m.includes('permission') ? m : fallback);
    } finally {
      setBusy(false);
    }
  }

  const patch = (p: Partial<SchoolApplication>) => setForm((f) => ({ ...f, ...p }));
  const patchBilling = (p: Partial<SchoolApplication['billing']>) =>
    setForm((f) => ({ ...f, billing: { ...f.billing, ...p } }));

  function apply() {
    if (!user) return;
    if (form.name.trim().length < 2 || !form.city.trim() || !form.contactName.trim() || !form.contactPhone.trim()) {
      setError('Okul adı, il, yetkili adı ve telefon gerekli.');
      return;
    }
    void run(async () => {
      await applySchool(user, form);
      setNotice(
        'Başvurunuz alındı. Lisansınız onaylanınca bu sayfada aktif görünür; size telefonla da dönüş yapacağız.'
      );
    });
  }

  function join() {
    if (!user || !joinCode.trim()) return;
    void run(async () => {
      const name = await joinSchool(user, joinCode);
      setNotice(`${name} okuluna katıldınız.`);
      setJoinCode('');
    }, 'Kod geçersiz ya da süresi dolmuş.');
  }

  function leave() {
    if (!user || !school || isAdmin) return;
    showDialog('Okuldan ayrıl', `${school.name} okulundan ayrılmak istiyor musunuz?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ayrıl', style: 'destructive', onPress: () => void run(() => leaveSchool(user, school.id)) },
    ]);
  }

  function startEdit() {
    if (!school) return;
    setForm({
      name: school.name,
      city: school.city,
      district: school.district,
      studentCount: school.studentCount,
      contactName: school.contactName,
      contactPhone: school.contactPhone,
      billing: { ...school.billing },
    });
    setEditing(true);
  }

  function seat(c: Classroom) {
    if (!school || !user || !active) return;
    void run(async () => {
      const members = await classMembers(c.id);
      const n = await seatClass(school, c, members, user.uid, seatSet, freeSeats);
      const left = members.filter((m) => !seatSet.has(m.uid)).length - n;
      setNotice(
        `${c.name}: ${n} öğrenciye lisans tanımlandı.` + (left > 0 ? ` ${left} öğrenci için koltuk kalmadı.` : '')
      );
    });
  }

  const formFields = (
    <>
      <Field label="Okul adı" value={form.name} onChange={(v) => patch({ name: v })} max={120} />
      <View style={s.row2}>
        <Field label="İl" value={form.city} onChange={(v) => patch({ city: v })} max={40} />
        <Field label="İlçe" value={form.district} onChange={(v) => patch({ district: v })} max={60} />
      </View>
      <Field
        label="Tahmini öğrenci sayısı"
        value={form.studentCount ? String(form.studentCount) : ''}
        onChange={(v) => patch({ studentCount: Number(v.replace(/\D/g, '')) || 0 })}
        numeric
      />
      <View style={s.row2}>
        <Field label="Yetkili adı" value={form.contactName} onChange={(v) => patch({ contactName: v })} max={80} />
        <Field label="Telefon" value={form.contactPhone} onChange={(v) => patch({ contactPhone: v })} max={30} phone />
      </View>
      <Text style={s.h3}>Fatura bilgileri</Text>
      <Field
        label="Unvan"
        value={form.billing.title}
        onChange={(v) => patchBilling({ title: v })}
        max={200}
        placeholder="ör. Atatürk İlkokulu Müdürlüğü"
      />
      <View style={s.row2}>
        <Field
          label="Vergi dairesi"
          value={form.billing.taxOffice}
          onChange={(v) => patchBilling({ taxOffice: v })}
          max={80}
        />
        <Field
          label="VKN / TCKN"
          value={form.billing.taxNo}
          onChange={(v) => patchBilling({ taxNo: v })}
          max={11}
          numeric
        />
      </View>
      <Field
        label="Adres"
        value={form.billing.address}
        onChange={(v) => patchBilling({ address: v })}
        max={400}
        multiline
      />
      <Field
        label="Fatura e-postası"
        value={form.billing.email}
        onChange={(v) => patchBilling({ email: v })}
        max={120}
        email
      />
    </>
  );

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}
      keyboardShouldPersistTaps="handled">
      <View style={s.content}>
        <View style={[s.hero, { backgroundColor: t.c.primary }]}>
          <Text style={s.heroBadge}>🏫 OKUL LİSANSI</Text>
          <Text style={s.heroTitle}>{school?.name || 'Okulunuz için OdivonSchool'}</Text>
          <Text style={s.heroText}>
            Okuldaki tüm öğrencilere Pro: sınırsız test ve tekrar, kazanım analizleri, veli paneli. Kurum adına fatura.
          </Text>
        </View>
        {notice ? (
          <Text style={[s.alert, { color: t.c.success, backgroundColor: t.c.successSoft }]}>✓ {notice}</Text>
        ) : null}
        {error ? <Text style={[s.alert, { color: t.c.danger, backgroundColor: t.c.dangerSoft }]}>{error}</Text> : null}

        {school === undefined ? null : !school ? (
          <>
            <Card>
              <Text style={s.h3}>Okulunuz zaten kayıtlı mı?</Text>
              <Muted>
                Okul yöneticinizden 8 haneli öğretmen kodunu alın. Katıldıktan sonra kendi sınıflarınızdaki öğrencilere
                okul lisansını tanımlayabilirsiniz.
              </Muted>
              <TextInput
                value={joinCode}
                onChangeText={(v) => setJoinCode(v.toUpperCase())}
                maxLength={10}
                placeholder="ör. K7M3TP2A"
                placeholderTextColor={t.c.textFaint}
                autoCapitalize="characters"
                autoCorrect={false}
                style={[s.input, s.codeInput]}
                accessibilityLabel="Okul kodu"
              />
              <Button label="Okula katıl" icon="enter-outline" busy={busy} onPress={join} />
            </Card>
            <Card>
              <Text style={s.h3}>Okul lisansı başvurusu</Text>
              <Muted>
                Okul yöneticisi (müdür, müdür yardımcısı ya da sorumlu öğretmen) olarak başvurun. Onaydan sonra öğrenci
                sayısı ve süre tanımlanır.
              </Muted>
              {formFields}
              <Button label="Başvuruyu gönder" icon="send" busy={busy} onPress={apply} />
            </Card>
          </>
        ) : (
          <>
            <Card>
              <View style={s.wrap}>
                <Text
                  style={[
                    s.pill,
                    active
                      ? { color: t.c.success, backgroundColor: t.c.successSoft }
                      : school.status === 'pending'
                        ? { color: t.c.warning, backgroundColor: t.c.warningSoft }
                        : { color: t.c.danger, backgroundColor: t.c.dangerSoft },
                  ]}>
                  {active ? 'Aktif' : SCHOOL_STATUS_LABEL[school.status]}
                </Text>
                {active ? (
                  <Text style={s.bold}>
                    {seats.length} / {school.seats} öğrenci lisanslı
                  </Text>
                ) : null}
              </View>
              {active ? (
                <>
                  <ProgressBar pct={school.seats ? (seats.length / school.seats) * 100 : 0} />
                  <Muted>
                    Bitiş: {fmtDate(school.expiresAt)} ({daysLeft} gün)
                  </Muted>
                </>
              ) : school.status === 'pending' ? (
                <Muted>Başvurunuz inceleniyor. Onaylanınca öğrenci sayısı ve süre burada görünür.</Muted>
              ) : school.status === 'active' ? (
                <Muted>
                  Lisans süresi doldu. Öğrenciler ücretsiz pakete döndü; yenilemek için bizimle iletişime geçin.
                </Muted>
              ) : null}
            </Card>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              <Chip label="Genel" on={tab === 'genel'} onPress={() => setTab('genel')} />
              <Chip label="Sınıflar ve lisans" on={tab === 'siniflar'} onPress={() => setTab('siniflar')} />
              <Chip label="📥 Toplu yükleme" on={tab === 'yukle'} onPress={() => setTab('yukle')} />
              {isAdmin ? <Chip label="🧾 Fatura" on={tab === 'fatura'} onPress={() => setTab('fatura')} /> : null}
            </ScrollView>

            {tab === 'genel' ? (
              <>
                <Card>
                  <Text style={s.h3}>Öğretmenler ({staff.length + school.adminUids.length})</Text>
                  {isAdmin ? (
                    <>
                      <Muted>Okulunuzdaki öğretmenler bu kodla katılır (Okulum → “Okula katıl”).</Muted>
                      {teacherCode ? (
                        <PressableScale
                          accessibilityRole="button"
                          accessibilityLabel={`Öğretmen kodu ${teacherCode}, paylaş`}
                          onPress={() =>
                            void Share.share({
                              message: `${school.name} okuluna OdivonSchool'da katılmak için Okulum sayfasında bu kodu girin: ${teacherCode}`,
                            })
                          }
                          style={s.codeBox}>
                          <Text style={s.code}>{teacherCode}</Text>
                          <Text style={s.tiny}>Öğretmenlere göndermek için dokunun</Text>
                        </PressableScale>
                      ) : (
                        <Button
                          label="Öğretmen kodu oluştur"
                          icon="key-outline"
                          busy={busy}
                          onPress={() =>
                            void run(async () => {
                              if (user) setTeacherCode(await createTeacherCode(school.id, user));
                            })
                          }
                        />
                      )}
                    </>
                  ) : null}
                  <View style={s.listRow}>
                    <Text style={s.bold}>👑 Okul yöneticisi{school.adminUids.length > 1 ? 'leri' : ''}</Text>
                    <Text style={s.tiny}>{school.contactName}</Text>
                  </View>
                  {staff.map((x) => (
                    <View key={x.uid} style={s.listRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.bold}>{x.name}</Text>
                        <Text style={s.tiny}>{x.email}</Text>
                      </View>
                      {isAdmin ? (
                        <SmallBtn
                          label="Çıkar"
                          danger
                          onPress={() =>
                            showDialog('Öğretmeni çıkar', `${x.name} okuldan çıkarılsın mı?`, [
                              { text: 'Vazgeç', style: 'cancel' },
                              {
                                text: 'Çıkar',
                                style: 'destructive',
                                onPress: () => void run(() => removeStaff(school.id, x.uid)),
                              },
                            ])
                          }
                        />
                      ) : null}
                    </View>
                  ))}
                  {!isAdmin ? (
                    <Button variant="ghost" label="Okuldan ayrıl" icon="exit-outline" onPress={leave} />
                  ) : null}
                </Card>
                <Card>
                  <Text style={s.h3}>Okul bilgileri</Text>
                  {editing ? (
                    <>
                      {formFields}
                      <Button
                        label="Kaydet"
                        icon="save-outline"
                        busy={busy}
                        onPress={() =>
                          void run(async () => {
                            await updateSchoolProfile(school.id, form);
                            setEditing(false);
                            setNotice('Okul ve fatura bilgileri kaydedildi.');
                          })
                        }
                      />
                      <Button variant="ghost" label="Vazgeç" onPress={() => setEditing(false)} />
                    </>
                  ) : (
                    <>
                      <KV k="Okul" v={school.name} />
                      <KV k="İl / ilçe" v={`${school.city} / ${school.district || '—'}`} />
                      <KV k="Yetkili" v={`${school.contactName} · ${school.contactPhone}`} />
                      <KV k="Fatura unvanı" v={school.billing.title || '—'} />
                      {isAdmin ? (
                        <Button variant="ghost" label="Düzenle" icon="create-outline" onPress={startEdit} />
                      ) : null}
                    </>
                  )}
                </Card>
              </>
            ) : null}

            {tab === 'siniflar' ? (
              <Card>
                <Text style={s.h3}>Sınıflarıma lisans tanımla</Text>
                <Muted>
                  {active
                    ? `Boş koltuk: ${freeSeats}. Her öğretmen kendi sınıflarındaki öğrencileri lisanslar.`
                    : 'Lisans aktif olunca sınıflarınızdaki öğrencilere tek dokunuşla Pro tanımlayabilirsiniz.'}
                </Muted>
                {!myClasses.length ? (
                  <Muted>Henüz sınıfınız yok. Öğretmen panelinden sınıf açabilirsiniz.</Muted>
                ) : null}
                {myClasses.map((c) => (
                  <View key={c.id} style={s.listRow}>
                    <PressableScale
                      accessibilityRole="link"
                      onPress={() => router.push({ pathname: '/sinif/[id]', params: { id: c.id } })}
                      style={{ flex: 1 }}>
                      <Text style={[s.bold, { color: t.c.primary }]}>{c.name}</Text>
                    </PressableScale>
                    <SmallBtn label="Lisans tanımla" disabled={busy || !active || !freeSeats} onPress={() => seat(c)} />
                  </View>
                ))}
                {isAdmin && seats.length ? (
                  <>
                    <Text style={s.h3}>Lisanslı öğrenciler ({seats.length})</Text>
                    <Muted>Ayrılan bir öğrencinin koltuğunu boşaltabilirsiniz.</Muted>
                    {seats.slice(0, 300).map((x) => (
                      <View key={x.uid} style={s.listRow}>
                        <Text style={[s.tiny, { flex: 1, textAlign: 'left' }]}>
                          {x.uid.slice(0, 8)}… · {new Date(x.createdAt).toLocaleDateString('tr-TR')}
                        </Text>
                        <SmallBtn label="Koltuğu boşalt" danger onPress={() => void run(() => removeSeat(x.uid))} />
                      </View>
                    ))}
                  </>
                ) : null}
              </Card>
            ) : null}

            {tab === 'yukle' ? (
              <Card>
                <Text style={s.h3}>Toplu öğrenci yükleme</Text>
                {user ? (
                  <SchoolUpload
                    user={user}
                    school={school ?? null}
                    active={active}
                    classes={classes}
                    seatUids={new Set(seats.map((x) => x.uid))}
                    freeSeats={freeSeats}
                  />
                ) : null}
              </Card>
            ) : null}

            {tab === 'fatura' && isAdmin ? (
              <Card>
                <Text style={s.h3}>Faturalar</Text>
                {!invoices.length ? (
                  <Muted>Henüz kesilmiş fatura yok. Ödeme sonrası e-Arşiv/e-Fatura burada listelenir.</Muted>
                ) : null}
                {invoices.map((i) => (
                  <View key={i.id} style={s.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.bold}>{i.number}</Text>
                      <Text style={s.tiny}>
                        {new Date(i.issuedAt).toLocaleDateString('tr-TR')} · {i.seats} öğrenci ·{' '}
                        {i.total.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                      </Text>
                    </View>
                    <Text
                      style={[
                        s.pill,
                        i.status === 'paid'
                          ? { color: t.c.success, backgroundColor: t.c.successSoft }
                          : { color: t.c.textMuted, backgroundColor: t.c.border },
                      ]}>
                      {i.status === 'paid' ? 'Ödendi' : i.status === 'issued' ? 'Kesildi' : 'Taslak'}
                    </Text>
                    {i.pdfUrl ? (
                      <SmallBtn label="PDF" onPress={() => void WebBrowser.openBrowserAsync(i.pdfUrl!)} />
                    ) : null}
                  </View>
                ))}
                <Text style={s.h3}>Proforma fatura</Text>
                {school.unitPrice ? (
                  <>
                    <Muted>Satın alma onayı için yazdırın ya da PDF olarak kaydedin.</Muted>
                    <Button
                      label="Proforma yazdır"
                      icon="print-outline"
                      variant="ghost"
                      onPress={() => printProforma(school)}
                    />
                  </>
                ) : (
                  <Muted>Öğrenci başı fiyat lisans onayında belirlenir; sonra proforma buradan yazdırılır.</Muted>
                )}
              </Card>
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Field({
  label,
  value,
  onChange,
  max,
  placeholder,
  numeric,
  phone,
  email,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
  placeholder?: string;
  numeric?: boolean;
  phone?: boolean;
  email?: boolean;
  multiline?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        maxLength={max}
        placeholder={placeholder}
        placeholderTextColor={t.c.textFaint}
        keyboardType={numeric ? 'number-pad' : phone ? 'phone-pad' : email ? 'email-address' : 'default'}
        autoCapitalize={email ? 'none' : 'sentences'}
        multiline={multiline}
        style={[s.input, multiline && { minHeight: 64, textAlignVertical: 'top' }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  const s = useStyles();
  return (
    <View style={s.kv}>
      <Text style={s.kvKey}>{k}</Text>
      <Text style={[s.bold, { flex: 1 }]}>{v}</Text>
    </View>
  );
}

function SmallBtn({
  label,
  onPress,
  danger,
  disabled,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  const t = useTheme();
  const s = useStyles();
  const color = danger ? t.c.danger : t.c.primary;
  return (
    <PressableScale
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[s.small, { borderColor: color, opacity: disabled ? 0.45 : 1 }]}>
      <Text style={[s.smallText, { color }]}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  hero: { borderRadius: radius.xl, padding: space.lg, gap: 6 },
  heroBadge: { color: '#fde68a', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  heroTitle: { color: '#fff', fontWeight: '900', fontSize: font.title },
  heroText: { color: 'rgba(255,255,255,0.9)', fontWeight: '600', fontSize: font.small, lineHeight: 19 },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  bold: { fontWeight: '700', fontSize: font.small, color: t.c.text, lineHeight: 20 },
  tiny: { fontWeight: '600', fontSize: 11, color: t.c.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  row2: { flexDirection: 'row', gap: space.sm },
  alert: { fontWeight: '800', fontSize: font.small, padding: space.md, borderRadius: radius.md, overflow: 'hidden' },
  pill: {
    fontWeight: '900',
    fontSize: 12,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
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
  codeInput: { fontSize: font.h2, fontWeight: '900', letterSpacing: 4, textAlign: 'center' },
  codeBox: {
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: t.c.primary,
    backgroundColor: t.c.primarySoft,
  },
  code: { fontSize: 30, fontWeight: '900', letterSpacing: 6, color: t.c.primary },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  kv: { flexDirection: 'row', gap: space.sm, paddingVertical: 4 },
  kvKey: { width: 100, fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  small: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  smallText: { fontWeight: '800', fontSize: 12 },
}));

const money = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Web SchoolPage proforma bölümünün yazdırma karşılığı. */
function printProforma(school: School) {
  const seats = school.seats || school.studentCount || 0;
  const p = proformaTotals(seats, school.unitPrice ?? 0);
  const b = school.billing;
  const body = `<h1>PROFORMA FATURA</h1><p class="name">Tarih: ${esc(
    new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  )}</p>
<div class="grid"><div><h3>Satıcı</h3><p>OdivonSchool<br/>odivonschool.com</p></div><div><h3>Alıcı</h3><p>${esc(
    b.title || school.name
  )}<br/>${esc(b.address)}<br/>V.D.: ${esc(b.taxOffice)} · VKN/TCKN: ${esc(b.taxNo)}</p></div></div>
<table><thead><tr><th>Açıklama</th><th>Miktar</th><th>Birim fiyat</th><th>Tutar</th></tr></thead><tbody>
<tr><td>OdivonSchool Okul Lisansı (Pro), 12 ay</td><td>${seats} öğrenci</td><td>${money(school.unitPrice ?? 0)} ₺</td><td>${money(p.net)} ₺</td></tr></tbody>
<tfoot><tr><td colspan="3">KDV (%20)</td><td>${money(p.vat)} ₺</td></tr><tr><td colspan="3"><b>Genel toplam</b></td><td><b>${money(
    p.total
  )} ₺</b></td></tr></tfoot></table>
<p class="small">Bu belge bilgi amaçlıdır, mali değeri yoktur. Resmî fatura ödeme sonrası e-Arşiv/e-Fatura olarak düzenlenir.</p>`;
  return printSheet(
    'Proforma fatura',
    body,
    `.grid{display:flex;gap:24px;margin:16px 0}.grid div{flex:1}h3{margin:0 0 4px;font-size:13px;color:#475569}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}
tfoot td{font-weight:600}.small{font-size:11px;color:#64748b;margin-top:16px}`
  );
}
