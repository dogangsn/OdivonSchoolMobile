import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { daysLeft, effectivePlan, hasSchoolLicense } from '@/shared/models/subscription';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, Card, Muted, PressableScale, Segmented } from '@/ui';

interface Plan {
  id: 'free' | 'pro' | 'vip';
  name: string;
  badge?: string;
  desc: string;
  monthly: number;
  yearly: number;
  features: string[];
  soon?: string[];
}

// Web features/pricing/pricing.ts ile aynı paketler.
const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Ücretsiz Deneme',
    desc: 'OdivonSchool sistemini keşfetmek ve soru kalitesini görmek isteyen öğrenciler için.',
    monthly: 0,
    yearly: 0,
    features: [
      'Misafir olarak 5 deneme testi',
      'Üye olunca günde 3 konu testi',
      'Günde 10 akıllı tekrar sorusu',
      'Eğitici oyunlar, sesli okuma ve kütüphane',
      'Veli Paneli: haftalık özet',
      'Haftalık deneme sınavı, net ve sıralama numarası',
      'Günlük hedef, seri ve 1 seri koruma hakkı',
      'Bugünkü kişisel çalışma görevlerin',
      'Öğretmenin verdiği ödev ve sınavlar her zaman ücretsiz',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Öğrenci',
    badge: 'En Popüler 🌟',
    desc: 'Düzenli pratik yapmak, konu eksiklerini kapatmak ve netlerini hızla artırmak isteyenler için.',
    monthly: 99,
    yearly: 790,
    features: [
      'Sınırsız konu testi (tüm dersler ve konular)',
      'Sınırsız akıllı tekrar ve kazanım haritası',
      'Detaylı zayıf konu ve başarı analizi',
      'Veli Paneli: zorlanılan kazanımlar ayrıntılı',
      '3 seri koruma hakkı biriktirme',
      'Tüm test geçmişini kalıcı kaydetme',
      'Reklamsız çalışma',
    ],
    soon: [
      'Haftalık veli rapor e-postası',
      'Odi yapay zekâ öğretmen: günde 60 soru',
      'Fotoğrafını çek, soruyu çözsün: günde 30 soru',
    ],
  },
  {
    id: 'vip',
    name: 'VIP Sınav Hazırlık',
    badge: 'Derece Hedefleyenler 👑',
    desc: 'LGS, YKS veya KPSS sınavlarında yüksek derece ve hedefine kesin ulaşmak isteyenler için.',
    monthly: 199,
    yearly: 1490,
    features: [
      'Pro paketteki tüm özellikler',
      'Haftalık denemede ilk 20 listesi ve ders ders analiz',
      'Kişisel haftalık çalışma programı',
      'Öncelikli destek',
    ],
  },
];

const FAQS = [
  {
    q: 'Ücretsiz deneme için kredi kartı gerekiyor mu?',
    a: 'Hayır, gerekmez. Kayıt olmadan 5 deneme testi çözebilir, ücretsiz hesapla her gün 3 konu testi ve 10 akıllı tekrar sorusu kullanabilirsiniz.',
  },
  {
    q: 'Üyeliğim otomatik yenilenir mi?',
    a: 'Hayır. Ödemeler tek seferliktir ve kartınızdan tekrar çekim yapılmaz. Süreniz bitince dilediğiniz paketi yeniden alabilirsiniz; süre bitmeden alırsanız yeni süre kalan sürenizin üzerine eklenir.',
  },
  {
    q: 'Sorular güncel MEB ve ÖSYM müfredatına uygun mu?',
    a: 'Evet. Soru havuzumuz düzenli olarak alanında uzman öğretmenler ve yapay zekâ destekli soru inceleme paneliyle güncel müfredata göre denetlenir.',
  },
  {
    q: 'Birden fazla kademedeki testleri çözebilir miyim?',
    a: 'Evet. Pro veya VIP üyelikle İlkokul, Ortaokul, Lise ve KPSS testlerinin tamamına sınırsız erişebilirsiniz.',
  },
];

/** /fiyatlandirma (web Pricing): paketler ve SSS. Ödeme mağaza kuralları gereği uygulamada yapılmaz. */
export default function PricingScreen() {
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuth();
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [open, setOpen] = useState<number | null>(null);
  const current = profile ? effectivePlan(profile) : null;
  const left = profile ? daysLeft(profile) : null;

  return (
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xl }]}>
      <LinearGradient colors={[t.c.primary, '#7c3aed']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <Text style={s.heroTag}>💎 Şeffaf ve uygun fiyatlandırma</Text>
        <Text style={s.heroTitle}>Geleceğine yatırım yap, sınavlarda fark yarat</Text>
        <Text style={s.heroSub}>
          İster temelini güçlendir, ister LGS, YKS ve KPSS sınavlarında derece hedefle. Sana en uygun paketi seç.
        </Text>
      </LinearGradient>

      {current && current !== 'free' ? (
        <Card>
          <Text style={s.name}>
            ✓ Paketin: {current === 'vip' ? 'VIP' : 'Pro'}
            {profile && hasSchoolLicense(profile) ? ' (okul lisansı)' : ''}
          </Text>
          {left !== null ? <Muted>{left} gün kaldı.</Muted> : null}
        </Card>
      ) : null}

      <Segmented
        value={cycle}
        options={[
          { value: 'monthly', label: 'Aylık' },
          { value: 'yearly', label: 'Yıllık · %35 tasarruf' },
        ]}
        onChange={(v) => setCycle(v as 'monthly' | 'yearly')}
      />

      {PLANS.map((p, i) => {
        const price = cycle === 'yearly' && p.yearly ? Math.round(p.yearly / 12) : p.monthly;
        const popular = p.id === 'pro';
        const mine = current === p.id;
        return (
          <Appear key={p.id} index={i}>
            <View style={[s.plan, popular && { borderColor: t.c.primary, borderWidth: 2 }]}>
              {p.badge ? (
                <Text style={[s.badge, popular && { backgroundColor: t.c.primary, color: '#fff' }]}>{p.badge}</Text>
              ) : null}
              <Text style={s.planName}>{p.name}</Text>
              <Muted>{p.desc}</Muted>
              <View style={s.priceRow}>
                <Text style={s.price}>₺{price}</Text>
                <Text style={s.per}>/ ay</Text>
              </View>
              <Text style={s.billed}>
                {p.monthly === 0
                  ? 'Kredi kartı gerekmez'
                  : cycle === 'yearly'
                    ? `Yıllık ₺${p.yearly} olarak faturalandırılır`
                    : '1 aylık erişim, otomatik yenilenmez'}
              </Text>
              <View style={{ gap: 6 }}>
                {p.features.map((f) => (
                  <Text key={f} style={s.feature}>
                    <Text style={{ color: t.c.success, fontWeight: '900' }}>✓ </Text>
                    {f}
                  </Text>
                ))}
                {p.soon?.map((f) => (
                  <Text key={f} style={[s.feature, { color: t.c.textMuted }]}>
                    <Text style={{ color: t.c.warning, fontWeight: '900' }}>◷ </Text>
                    {f} <Text style={s.soon}>Yakında</Text>
                  </Text>
                ))}
              </View>
              {mine ? (
                <Text style={[s.note, { color: t.c.success }]}>✓ Şu anki paketin</Text>
              ) : p.monthly === 0 ? (
                <Button
                  label={firebaseUser ? 'Çalışmaya devam et' : 'Hemen ücretsiz başla'}
                  icon="rocket-outline"
                  variant="ghost"
                  onPress={() => (firebaseUser ? router.replace('/') : router.push('/kayit'))}
                />
              ) : (
                <Text style={s.note}>
                  Paket işlemleri bu uygulamada yapılamaz. Hesabındaki paket burada da geçerlidir.
                </Text>
              )}
            </View>
          </Appear>
        );
      })}

      <Card>
        <Text style={s.tag}>🏫 Okullar için</Text>
        <Text style={s.planName}>Okul Lisansı</Text>
        <Muted>
          Okuldaki tüm öğrencilere Pro. Okul yöneticisi paneli, e-Okul Excel listesinden toplu öğrenci yükleme, öğretmen
          daveti ve kurum adına fatura. Fiyat öğrenci sayısına göre öğrenci başı yıllık belirlenir.
        </Muted>
        {[
          'Excel’den tek seferde sınıflar ve öğrenci hesapları',
          'Öğretmenler kendi sınıflarına lisans tanımlar',
          'Proforma ve e-Arşiv/e-Fatura',
        ].map((x) => (
          <Text key={x} style={s.feature}>
            <Text style={{ color: t.c.success, fontWeight: '900' }}>✓ </Text>
            {x}
          </Text>
        ))}
        <Button label="Okul başvurusu yap" icon="school-outline" onPress={() => router.push('/okul')} />
      </Card>

      <Text style={s.h2}>Sıkça sorulan sorular</Text>
      {FAQS.map((f, i) => (
        <PressableScale key={f.q} onPress={() => setOpen(open === i ? null : i)}>
          <View style={s.faq}>
            <View style={s.faqHead}>
              <Text style={[s.name, { flex: 1 }]}>{f.q}</Text>
              <Text style={s.chev}>{open === i ? '−' : '+'}</Text>
            </View>
            {open === i ? <Text style={s.feature}>{f.a}</Text> : null}
          </View>
        </PressableScale>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  hero: { borderRadius: radius.xl, padding: space.xl, gap: space.sm },
  heroTag: { color: '#fff', opacity: 0.9, fontWeight: '800', fontSize: font.small },
  heroTitle: { color: '#fff', fontSize: font.h2, fontWeight: '900' },
  heroSub: { color: '#fff', opacity: 0.92, fontSize: font.body, lineHeight: 22 },
  h2: { fontSize: font.h3, fontWeight: '900', color: t.c.text, marginTop: space.sm },
  name: { fontSize: font.body, fontWeight: '800', color: t.c.text },
  tag: { fontSize: font.small, fontWeight: '900', color: t.c.primary },
  plan: {
    backgroundColor: t.c.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.lg,
    gap: space.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    fontSize: font.small,
    fontWeight: '900',
    color: t.c.primary,
    backgroundColor: t.c.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  planName: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  price: { fontSize: font.big, fontWeight: '900', color: t.c.text },
  per: { fontSize: font.body, fontWeight: '700', color: t.c.textMuted, marginBottom: 6 },
  billed: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  feature: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
  soon: { fontSize: font.tiny, fontWeight: '900', color: t.c.warning },
  note: { fontSize: font.small, fontWeight: '700', color: t.c.textMuted, textAlign: 'center', marginTop: space.sm },
  faq: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
    gap: space.sm,
  },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chev: { fontSize: font.h2, fontWeight: '900', color: t.c.primary },
}));
