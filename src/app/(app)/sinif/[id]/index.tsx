import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttendanceTab } from '@/features/class/yoklama';
import { CalendarTab } from '@/features/class/takvim';
import { FamilyTab } from '@/features/class/veli';
import { GradesTab } from '@/features/class/notlar';
import { MessagesTab } from '@/features/class/mesajlar';
import { AssignmentsTab } from '@/features/class/odevler';
import { StudentsTab } from '@/features/class/ogrenciler';
import { TrackingTab } from '@/features/class/takip';
import {
  archiveClass,
  ensureClassInfo,
  regenerateCode,
  renameClass,
  watchAccounts,
  watchAssignments,
  watchMembers,
  type StudentAccount,
} from '@/lib/class-admin';
import { watchClass } from '@/lib/teacher';
import { promotedClassName } from '@/shared/core/grade-promotion';
import type { Assignment, Classroom, ClassMember } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

type Tab = 'takip' | 'notlar' | 'yoklama' | 'takvim' | 'odevler' | 'ogrenciler' | 'mesajlar' | 'veli';
const TABS: { id: Tab; label: string }[] = [
  { id: 'takip', label: '📊 Takip' },
  { id: 'odevler', label: '📝 Ödevler' },
  { id: 'ogrenciler', label: '👥 Öğrenciler' },
  { id: 'mesajlar', label: '✉️ Mesajlar' },
  { id: 'notlar', label: '📒 Not defteri' },
  { id: 'yoklama', label: '🗓️ Yoklama' },
  { id: 'takvim', label: '📅 Takvim & Duyuru' },
  { id: 'veli', label: '⭐ Davranış & Veli' },
];

/** /sinif/:id (web /ogretmen/sinif/:classId): öğretmenin sınıf sayfası, sekmeli. */
export default function ClassScreen() {
  const { id, name, sekme } = useLocalSearchParams<{ id: string; name?: string; sekme?: string }>();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [accounts, setAccounts] = useState<StudentAccount[]>([]);
  const [tab, setTab] = useState<Tab>(TABS.find((x) => x.id === sekme)?.id ?? 'takip');
  const [msgTo, setMsgTo] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchMembers(id, setMembers), [id]);
  useEffect(() => watchAssignments(id, setAssignments), [id]);
  useEffect(() => watchAccounts(id, setAccounts), [id]);
  useEffect(() => {
    if (cls) void ensureClassInfo(cls);
  }, [cls]);

  const fail = (title: string) => (e: unknown) => showDialog(title, String((e as Error)?.message ?? e));

  const newCode = (c: Classroom) =>
    showDialog('Yeni kod oluşturulsun mu?', 'Eski kod artık çalışmaz; sınıftaki öğrenciler yerinde kalır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Yenile',
        onPress: () =>
          regenerateCode(c)
            .then((code) => showDialog('Yeni sınıf kodu', code, undefined, { tone: 'success', icon: 'key' }))
            .catch(fail('Kod yenilenemedi')),
      },
    ]);

  const promote = (c: Classroom) => {
    const to = c.grade + 1;
    const nm = promotedClassName(c.name, c.grade, to);
    showDialog(
      'Yeni ders yılına taşı',
      `"${c.name}" sınıfı ${to}. sınıf düzeyine taşınsın mı?` +
        (nm !== c.name ? ` Sınıfın adı "${nm}" olur.` : '') +
        ` Öğrenciler, ödev geçmişi ve notlar yerinde kalır; yeni ödevler ve havuz soruları ${to}. sınıfa göre gelir.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Taşı',
          onPress: () =>
            renameClass(c, nm, to)
              .then(() => showDialog(`Sınıf ${to}. sınıf düzeyine taşındı.`, undefined, undefined, { tone: 'success' }))
              .catch(fail('Taşınamadı')),
        },
      ]
    );
  };

  const go = (pathname: string, extra: Record<string, string> = {}) =>
    router.push({ pathname: pathname as never, params: { id, ...extra } });

  const actions: { label: string; onPress: () => void; primary?: boolean }[] = [
    { label: '+ Ödev ver', onPress: () => go('/sinif/[id]/odev-ver'), primary: true },
    { label: '⚡ Canlı yarışma', onPress: () => go('/sinif/[id]/canli') },
    { label: '⚔️ Düello odası', onPress: () => router.push({ pathname: '/duello', params: { sinif: id } }) },
    {
      label: '📝 Sınav oluştur',
      onPress: () => router.push({ pathname: '/ogretmen/sinav/yeni', params: { sinif: id } }),
    },
    { label: '🃏 Kartla cevap', onPress: () => go('/sinif/[id]/kart-tara') },
    { label: '📊 Bireysel analiz', onPress: () => go('/sinif/[id]/analiz') },
    { label: '📝 Karne görüşü', onPress: () => go('/sinif/[id]/karne-gorusu') },
    { label: '🪪 Giriş kartları', onPress: () => go('/sinif/[id]/kartlar') },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          tintColor={t.c.primary}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            setReload((n) => n + 1);
            setTimeout(() => setRefreshing(false), 800);
          }}
        />
      }>
      <Stack.Screen options={{ title: cls?.name ?? name ?? 'Sınıf' }} />
      {cls ? (
        <>
          <Muted>
            {cls.preschool ? 'Okul öncesi' : cls.grade ? `${cls.grade}. sınıf` : 'Karma sınıf'} · {members.length}{' '}
            öğrenci
            {cls.archived ? ' · arşivde' : ''}
          </Muted>
          <Card style={s.codeCard}>
            <Text style={s.codeLabel}>SINIF KODU</Text>
            <Text style={s.code} selectable>
              {cls.joinCode}
            </Text>
            <Muted>Öğrenciler panellerindeki “Sınıfa katıl” kutusuna bu kodu yazar.</Muted>
            <View style={s.wrap}>
              <Chipish
                label="📤 Paylaş"
                onPress={() =>
                  Share.share({
                    message: `${cls.name} sınıfına katılmak için Odivon School'da bu kodu gir: ${cls.joinCode}`,
                  })
                }
              />
              <Chipish label="🔄 Kodu yenile" onPress={() => newCode(cls)} />
              {cls.grade < 12 && (cls.grade >= 1 || cls.preschool) ? (
                <Chipish label="🎓 Yeni ders yılına taşı" onPress={() => promote(cls)} />
              ) : null}
              <Chipish
                label={cls.archived ? '📂 Arşivden çıkar' : '🗄️ Arşivle'}
                onPress={() => void archiveClass(cls, !cls.archived)}
              />
            </View>
          </Card>
          <View style={s.grid}>
            {actions.map((a) => (
              <View key={a.label} style={s.cell}>
                <PressableScale
                  accessibilityRole="button"
                  onPress={a.onPress}
                  style={[s.action, a.primary && { backgroundColor: t.c.primary, borderColor: t.c.primary }]}>
                  <Text style={[s.actionText, a.primary && { color: '#fff' }]} numberOfLines={2}>
                    {a.label}
                  </Text>
                </PressableScale>
              </View>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {TABS.map((x) => (
              <PressableScale
                key={x.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === x.id }}
                onPress={() => setTab(x.id)}
                style={[s.tab, tab === x.id && s.tabOn]}>
                <Text style={[s.tabText, tab === x.id && { color: '#fff' }]}>
                  {x.label}
                  {x.id === 'odevler' && assignments.length ? ` (${assignments.length})` : ''}
                  {x.id === 'ogrenciler' && members.length ? ` (${members.length})` : ''}
                </Text>
              </PressableScale>
            ))}
          </ScrollView>
          {tab === 'takip' ? <TrackingTab id={id} reload={reload} /> : null}
          {tab === 'odevler' ? <AssignmentsTab classId={id} assignments={assignments} members={members} /> : null}
          {tab === 'ogrenciler' ? (
            <StudentsTab
              cls={cls}
              members={members}
              accounts={accounts}
              onMessage={(uid) => {
                setMsgTo(uid);
                setTab('mesajlar');
              }}
            />
          ) : null}
          {tab === 'mesajlar' ? (
            <MessagesTab key={msgTo ?? 'all'} classId={id} members={members} preselect={msgTo} />
          ) : null}
          {tab === 'notlar' ? <GradesTab cls={cls} members={members} assignments={assignments} /> : null}
          {tab === 'yoklama' ? <AttendanceTab cls={cls} members={members} /> : null}
          {tab === 'takvim' ? <CalendarTab cls={cls} members={members} assignments={assignments} /> : null}
          {tab === 'veli' ? <FamilyTab cls={cls} members={members} /> : null}
        </>
      ) : (
        <Card>
          <Text style={s.h3}>🔎 Sınıf yükleniyor ya da bulunamadı</Text>
          <Button variant="ghost" label="Sınıflarıma dön" onPress={() => router.back()} />
        </Card>
      )}
    </ScrollView>
  );
}

function Chipish({ label, onPress }: { label: string; onPress: () => void }) {
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={s.chip}>
      <Text style={s.chipText}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 820, alignSelf: 'center' },
  codeCard: { gap: 4 },
  codeLabel: { fontSize: 11, fontWeight: '900', color: t.c.textMuted, letterSpacing: 1 },
  code: { fontSize: 30, fontWeight: '900', color: t.c.primary, letterSpacing: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  chip: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
  cell: { width: '48.5%' },
  action: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  actionText: { fontWeight: '800', fontSize: 13, color: t.c.text, textAlign: 'center' },
  tab: {
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  tabOn: { backgroundColor: t.c.primary, borderColor: t.c.primary },
  tabText: { fontWeight: '800', fontSize: 13, color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
}));
