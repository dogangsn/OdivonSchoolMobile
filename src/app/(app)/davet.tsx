import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, Share, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { WEB_URL } from '@/lib/config';
import { callApi } from '@/lib/duel';
import { db } from '@/lib/firebase';
import {
  CLAIM_WINDOW_DAYS,
  INVITEE_PRO_DAYS,
  INVITEE_XP,
  INVITER_XP,
  MAX_REWARDED_INVITES,
  REFERRAL_MILESTONES,
  inviteLink,
  nextMilestone,
} from '@/shared/core/referral';
import { badgeById } from '@/shared/games/scoring';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, ProgressBar, StatTile } from '@/ui';

interface Stats {
  code: string;
  count: number;
  xp: number;
  proDays: number;
}
interface Row {
  inviteeName: string;
  inviterXp: number;
  inviterProDays: number;
  createdAt: number;
}

/** Arkadaşını davet et (web /davet): kişisel link, ödül basamakları, davet edilenler. */
export default function Invite() {
  const { profile } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    callApi<Stats>('davetKodum', null)
      .then(setStats)
      .catch(() => setError('Davet linkin şu an hazırlanamadı. Biraz sonra tekrar dene.'));
    getDocs(query(collection(db, 'referrals'), where('inviterUid', '==', profile.uid), limit(100)))
      .then((snap) => setRows(snap.docs.map((d) => d.data() as Row).sort((a, b) => b.createdAt - a.createdAt)))
      .catch(() => undefined);
  }, [profile]);

  const link = stats ? inviteLink(stats.code, WEB_URL) : '';
  const message = `Odivon'da birlikte çalışalım! Bu linkle üye olursan ${INVITEE_XP} XP ve ${INVITEE_PRO_DAYS} gün Pro hediye: ${link}`;
  const next = nextMilestone(stats?.count ?? 0);
  const badge = (id: string) => {
    const b = badgeById(id);
    return b ? `${b.emoji} ${b.title}` : id;
  };

  return (
    <ScrollView style={{ backgroundColor: t.c.background }} contentContainerStyle={s.content}>
      <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', backgroundColor: t.c.primarySoft }}>
        <Text style={{ fontSize: 44 }}>💌</Text>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h2}>Arkadaşını davet et, XP kazan</Text>
          <Text style={s.small}>
            Arkadaşın linkinle üye olup e-postasını doğruladığında sen +{INVITER_XP} XP, o da +{INVITEE_XP} XP ve{' '}
            {INVITEE_PRO_DAYS} gün Pro kazanır.
          </Text>
        </View>
      </Card>
      {error ? (
        <Text style={{ color: t.c.danger }}>{error}</Text>
      ) : !stats ? (
        <Card style={{ alignItems: 'center' }}>
          <ActivityIndicator color={t.c.primary} />
          <Muted>Davet linkin hazırlanıyor…</Muted>
        </Card>
      ) : (
        <>
          <Card>
            <Text style={s.h3}>Davet linkin</Text>
            <Text selectable style={s.link}>
              {link}
            </Text>
            <Text style={s.small}>
              Davet kodun: <Text style={{ fontWeight: '900', color: t.c.text }}>{stats.code}</Text>
            </Text>
            <Button
              label="Paylaş"
              icon="share-social"
              onPress={() => void Share.share({ message, title: 'Odivon davetiyesi' }).catch(() => undefined)}
            />
            <Button
              variant="ghost"
              label="WhatsApp'ta paylaş"
              icon="logo-whatsapp"
              onPress={() =>
                void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`).catch(() => undefined)
              }
            />
          </Card>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <StatTile label="arkadaş" value={stats.count} icon="people" fg={t.c.primary} bg={t.c.primarySoft} />
            <StatTile label="XP" value={stats.xp} icon="flash" fg={t.c.warning} bg={t.c.warningSoft} />
            <StatTile label="Pro gün" value={stats.proDays} icon="star" fg={t.c.success} bg={t.c.successSoft} />
          </View>
          <Card>
            <Text style={s.h3}>Basamak ödülleri</Text>
            {next ? (
              <>
                <Text style={s.small}>
                  Sonraki ödüle <Text style={{ fontWeight: '900' }}>{next.count - stats.count}</Text> arkadaş kaldı.
                </Text>
                <ProgressBar pct={(stats.count / next.count) * 100} />
              </>
            ) : (
              <Text style={s.small}>Tüm basamakları tamamladın, teşekkürler! 🏆</Text>
            )}
            {REFERRAL_MILESTONES.map((m) => {
              const done = stats.count >= m.count;
              return (
                <View key={m.count} style={[s.step, done && { backgroundColor: t.c.successSoft }]}>
                  <Text style={{ fontWeight: '900', color: t.c.text, width: 86 }}>{m.count} arkadaş</Text>
                  <Text style={{ flex: 1, color: t.c.text }}>
                    {[m.proDays ? `${m.proDays} gün Pro` : '', m.badge ? `${badge(m.badge)} rozeti` : '']
                      .filter(Boolean)
                      .join(' + ')}
                  </Text>
                  {done ? <Text style={{ color: t.c.success, fontWeight: '900' }}>✓</Text> : null}
                </View>
              );
            })}
          </Card>
          <Card>
            <Text style={s.h3}>Davet ettiklerin</Text>
            {rows.length ? (
              rows.map((r) => (
                <View key={r.createdAt} style={s.friend}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: t.c.text }}>{r.inviteeName}</Text>
                    <Text style={s.small}>
                      {new Date(r.createdAt).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Text style={{ fontWeight: '900', color: t.c.primary }}>
                    +{r.inviterXp} XP{r.inviterProDays ? ` · ${r.inviterProDays} gün Pro` : ''}
                  </Text>
                </View>
              ))
            ) : (
              <Muted>Henüz davetinle üye olan yok. Linkini sınıf arkadaşlarınla paylaş!</Muted>
            )}
          </Card>
          <Card>
            <Text style={s.h3}>Kurallar</Text>
            {[
              'Ödül, arkadaşın linkinle üye olup e-posta adresini doğruladığında verilir.',
              `Yalnızca yeni açılan hesaplar sayılır (en fazla ${CLAIM_WINDOW_DAYS} gün önce açılmış).`,
              'Her arkadaş bir kez sayılır; kendi linkinle ikinci hesap açmak ödül vermez.',
              `İlk ${MAX_REWARDED_INVITES} davet için XP ve Pro gün yazılır.`,
              'Pro günleri aboneliğin varsa bitiş tarihine eklenir, yoksa Pro deneme olarak başlar.',
            ].map((x) => (
              <Text key={x} style={s.small}>
                • {x}
              </Text>
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
  h2: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  h3: { fontSize: font.h3, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, lineHeight: 19 },
  link: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.background,
    borderWidth: 1,
    borderColor: t.c.border,
    color: t.c.text,
    fontWeight: '700',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  friend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: t.c.border,
  },
}));
