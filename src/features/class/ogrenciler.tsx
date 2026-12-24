import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Toggle } from '@/features/tools/kit';
import { removeMember, resetStudentPassword, setFriendsClassOnly, type StudentAccount } from '@/lib/class-admin';
import type { Classroom, ClassMember } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

import { ParentSend } from './parent-send';

const day = (ms: number) =>
  new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

interface Cred {
  uid: string;
  name: string;
  username: string;
  password: string | null;
}

/** Öğrenciler sekmesi: liste, hesap aç, şifre sıfırla / veliye gönder, mesaj, çıkar. */
export function StudentsTab({
  cls,
  members,
  accounts,
  onMessage,
}: {
  cls: Classroom;
  members: ClassMember[];
  accounts: StudentAccount[];
  onMessage: (uid: string) => void;
}) {
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const byUid = new Map(accounts.map((a) => [a.uid, a]));
  const [cred, setCred] = useState<Cred | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const reset = async () => {
    if (!cred || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await resetStudentPassword(cls.id, cred.uid);
      setCred({ ...cred, username: res.username || cred.username, password: res.password });
    } catch (e) {
      setErr((e as Error)?.message || 'Şifre sıfırlanamadı.');
    } finally {
      setBusy(false);
    }
  };

  const details = cred ? byUid.get(cred.uid)?.details : undefined;

  return (
    <View style={{ gap: space.md }}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Button
            label="👤 Öğrenci hesabı aç"
            onPress={() => router.push({ pathname: '/sinif/[id]/hesap-ac', params: { id: cls.id } })}
          />
        </View>
        {members.length ? (
          <View style={{ flex: 1 }}>
            <Button
              variant="ghost"
              label="📄 Veli raporları"
              onPress={() => router.push({ pathname: '/sinif/[id]/rapor', params: { id: cls.id } })}
            />
          </View>
        ) : null}
      </View>
      <Card>
        <Toggle
          label="Sınıf dışından arkadaşlık kapalı"
          value={!!cls.friendsClassOnly}
          onChange={(on) => void setFriendsClassOnly(cls, on)}
        />
        <Muted>Açıkken bu sınıfın öğrencileri yalnız sınıf arkadaşlarıyla arkadaş olabilir (düello).</Muted>
      </Card>
      {members.length ? (
        <Card style={{ padding: 0, gap: 0 }}>
          {members.map((m) => {
            const acc = byUid.get(m.uid);
            const d = acc?.details;
            return (
              <View key={m.uid} style={s.member}>
                <View style={s.memberTop}>
                  <Text style={s.avatar}>{(m.displayName || '?').charAt(0).toLocaleUpperCase('tr')}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{m.displayName}</Text>
                    <Muted>
                      {m.grade ? `${m.grade}. sınıf · ` : ''}Katıldı: {day(m.joinedAt)}
                      {acc ? ` · kullanıcı adı: ${acc.username}` : ''}
                      {d?.studentNo ? ` · No ${d.studentNo}` : ''}
                      {d?.parentName || d?.parentPhone ? ` · Veli: ${d?.parentName ?? ''} ${d?.parentPhone ?? ''}` : ''}
                    </Muted>
                  </View>
                </View>
                <View style={s.actions}>
                  {acc ? (
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel="Şifre sıfırla / veliye gönder"
                      onPress={() => {
                        setErr(null);
                        setCred({ uid: m.uid, name: m.displayName, username: acc.username, password: null });
                      }}
                      style={s.act}>
                      <Text style={s.actText}>🔑 Giriş</Text>
                    </PressableScale>
                  ) : null}
                  <PressableScale accessibilityRole="button" onPress={() => onMessage(m.uid)} style={s.act}>
                    <Text style={s.actText}>✉️ Mesaj</Text>
                  </PressableScale>
                  <PressableScale
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: '/sinif/[id]/rapor', params: { id: cls.id, ogrenci: m.uid } })
                    }
                    style={s.act}>
                    <Text style={s.actText}>📄 Rapor</Text>
                  </PressableScale>
                  <PressableScale
                    accessibilityRole="button"
                    onPress={() =>
                      showDialog('Öğrenci çıkarılsın mı?', `${m.displayName} sınıftan çıkarılsın mı?`, [
                        { text: 'Vazgeç', style: 'cancel' },
                        {
                          text: 'Çıkar',
                          style: 'destructive',
                          onPress: () =>
                            removeMember(cls.id, m.uid).catch((e) =>
                              showDialog('Çıkarılamadı', String((e as Error)?.message ?? e))
                            ),
                        },
                      ])
                    }
                    style={[s.act, { borderColor: t.c.danger }]}>
                    <Text style={[s.actText, { color: t.c.danger }]}>Çıkar</Text>
                  </PressableScale>
                </View>
              </View>
            );
          })}
        </Card>
      ) : (
        <Card>
          <Text style={{ fontSize: 34, textAlign: 'center' }}>👋</Text>
          <Text style={s.h3}>Sınıfta henüz öğrenci yok</Text>
          <Muted>
            Sınıf kodunu ({cls.joinCode}) öğrencilerinizle paylaşın ya da e-postası olmayan öğrencileriniz için “Öğrenci
            hesabı aç” ile kullanıcı adı ve şifre oluşturun.
          </Muted>
        </Card>
      )}

      <Modal
        visible={!!cred}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!busy) setCred(null);
        }}>
        <View style={s.backdrop}>
          <View style={[s.sheet, { paddingBottom: insets.bottom + space.lg }]}>
            {cred ? (
              <ScrollView contentContainerStyle={{ gap: space.md }}>
                <View>
                  <Text style={s.h3left}>{cred.name}</Text>
                  <Muted>
                    {details?.studentNo ? `No ${details.studentNo} · ` : ''}Giriş bilgileri ve veli bilgilendirme
                  </Muted>
                </View>
                {err ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{err}</Text> : null}
                <View style={s.credBox}>
                  <Text style={s.credLabel}>Kullanıcı adı</Text>
                  <Text style={s.code}>{cred.username}</Text>
                  <Text style={s.credLabel}>Şifre</Text>
                  <Text style={[s.code, cred.password ? { color: t.c.success } : { color: t.c.textFaint }]}>
                    {cred.password ?? '•••••• (saklanmaz)'}
                  </Text>
                </View>
                {cred.password ? (
                  <>
                    <Text style={{ color: t.c.success, fontWeight: '700' }}>
                      Yeni şifre oluşturuldu. Bu pencereyi kapatınca bir daha görünmez; veliye gönderin ya da not alın.
                    </Text>
                    <Button
                      variant="ghost"
                      label="📋 Paylaş / kopyala"
                      onPress={() =>
                        Share.share({
                          message: `${cred.name} · Kullanıcı adı: ${cred.username} · Şifre: ${cred.password}`,
                        })
                      }
                    />
                  </>
                ) : (
                  <Card>
                    <Text style={s.name}>🔑 Şifre sıfırla</Text>
                    <Muted>
                      Öğrenci şifresini unuttuysa yeni, kolay bir şifre oluşturun. Eski şifre hemen geçersiz olur ve
                      açık oturumları kapanır.
                    </Muted>
                    <Button label="Yeni şifre oluştur" busy={busy} onPress={() => void reset()} />
                  </Card>
                )}
                <Text style={s.name}>👪 Veliye gönder</Text>
                <Muted>
                  WhatsApp mesajı hazır açılır; e-posta info@odivon.com adresinden gider.
                  {!cred.password ? ' Şifre sıfırlamadan gönderirseniz mesajda yalnızca kullanıcı adı yer alır.' : ''}
                </Muted>
                {details?.parentName || details?.parentPhone || details?.parentEmail ? (
                  <Muted>
                    Veli: {details.parentName || '—'} {details.parentPhone} {details.parentEmail}
                  </Muted>
                ) : null}
                <ParentSend
                  key={cred.password ?? 'none'}
                  classId={cls.id}
                  studentUid={cred.uid}
                  studentName={cred.name}
                  username={cred.username}
                  password={cred.password}
                  details={details}
                  teacherName={cls.teacherName}
                />
                <Button variant="ghost" label="Kapat" disabled={busy} onPress={() => setCred(null)} />
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', gap: space.sm },
  member: { padding: space.md, gap: space.sm, borderBottomWidth: 1, borderBottomColor: t.c.border },
  memberTop: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    textAlign: 'center',
    lineHeight: 36,
    fontWeight: '900',
    color: t.c.primary,
    backgroundColor: t.c.primarySoft,
    overflow: 'hidden',
  },
  name: { fontWeight: '800', color: t.c.text, fontSize: font.body },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  act: {
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  actText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text, textAlign: 'center' },
  h3left: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.45)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: t.c.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: space.lg,
  },
  credBox: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    padding: space.md,
    gap: 2,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  credLabel: { fontSize: 11, fontWeight: '800', color: t.c.textMuted, textTransform: 'uppercase' },
  code: { fontSize: font.h3, fontWeight: '900', color: t.c.text, fontFamily: 'monospace', marginBottom: 6 },
}));
