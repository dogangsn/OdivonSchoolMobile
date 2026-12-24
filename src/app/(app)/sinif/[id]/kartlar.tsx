import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Toggle, esc, printSheet } from '@/features/tools/kit';
import { watchAccounts, type StudentAccount } from '@/lib/class-admin';
import { freshPasswords } from '@/lib/drafts';
import { watchClass } from '@/lib/teacher';
import type { Classroom } from '@/shared/models/classroom';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const SITE = 'school.odivon.com';
const CSS = `
@page{size:A4;margin:10mm}body{margin:0}
.sheet{display:grid;grid-template-columns:1fr 1fr;gap:6mm;page-break-after:always}
.card{border:1.5px dashed #94a3b8;border-radius:10px;padding:5mm;height:62mm;box-sizing:border-box;display:flex;flex-direction:column;gap:2mm;break-inside:avoid}
.head{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#475569}
.brand{font-weight:800;color:#4f46e5;font-size:13px}.brand b{color:#0f172a}
.nm{font-size:16px;font-weight:800}
.row{display:flex;justify-content:space-between;font-size:12px;border-bottom:1px solid #e2e8f0;padding-bottom:1mm}
.row span{color:#64748b}.mono{font-family:monospace;font-size:13px}
.blank{display:inline-block;width:32mm;border-bottom:1px solid #0f172a}
.note{font-size:9px;color:#64748b;margin:auto 0 0;line-height:1.35}`;

/** /sinif/:id/kartlar (web LoginCards): öğretmenin açtığı hesaplar için yazdırılabilir giriş kartları. */
export default function LoginCards() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [cls, setCls] = useState<Classroom | null>(null);
  const [accounts, setAccounts] = useState<StudentAccount[]>([]);
  const fresh = freshPasswords(id);
  const [onlyFresh, setOnlyFresh] = useState(fresh.size > 0);

  useEffect(() => watchClass(id, setCls), [id]);
  useEffect(() => watchAccounts(id, setAccounts), [id]);

  const cards = accounts
    .map((a) => ({ name: a.name, username: a.username, password: fresh.get(a.uid) ?? null }))
    .filter((c) => !onlyFresh || c.password)
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));

  const print = () => {
    const pages: string[] = [];
    for (let i = 0; i < cards.length; i += 8) {
      const html = cards
        .slice(i, i + 8)
        .map(
          (
            c
          ) => `<div class="card"><div class="head"><span class="brand">Odivon<b>School</b></span><span>${esc(cls?.name ?? '')}</span></div>
<div class="nm">${esc(c.name)}</div>
<div class="row"><span>Adres</span><b>${SITE}</b></div>
<div class="row"><span>Kullanıcı adı</span><b class="mono">${esc(c.username)}</b></div>
<div class="row"><span>Şifre</span>${c.password ? `<b class="mono">${esc(c.password)}</b>` : '<b class="blank"></b>'}</div>
<p class="note">Sayın veli, çocuğunuz öğretmeni tarafından OdivonSchool'a eklendi. Hesapta e-posta yoktur; yalnızca ad ve sınıf bilgisi tutulur. Giriş ekranında "E-posta veya kullanıcı adı" kutusuna kullanıcı adını yazın.</p></div>`
        )
        .join('');
      pages.push(`<div class="sheet">${html}</div>`);
    }
    printSheet(`${cls?.name ?? 'Sınıf'} giriş kartları`, pages.join(''), CSS);
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Muted>
        {fresh.size
          ? 'Yeni açılan hesapların şifreleri yalnız bu oturumda görünür; kapatmadan yazdırın.'
          : 'Şifreler güvenlik için saklanmaz. Kartlarda şifre yeri boş kalır; elle yazabilirsiniz ya da öğrencinin şifresini sıfırlayabilirsiniz.'}
      </Muted>
      {fresh.size ? <Toggle label="Yalnız yeni açılanlar" value={onlyFresh} onChange={setOnlyFresh} /> : null}
      <Button
        label={`Yazdır / PDF (${cards.length} kart)`}
        icon="print-outline"
        disabled={!cards.length}
        onPress={print}
      />
      {cards.length ? (
        cards.map((c) => (
          <Card key={c.username} style={s.card}>
            <View style={s.head}>
              <Text style={s.brand}>
                Odivon<Text style={{ color: t.c.text }}>School</Text>
              </Text>
              <Text style={s.small}>{cls?.name}</Text>
            </View>
            <Text style={s.name}>{c.name}</Text>
            <View style={s.row}>
              <Text style={s.small}>Kullanıcı adı</Text>
              <Text style={s.mono} selectable>
                {c.username}
              </Text>
            </View>
            <View style={s.row}>
              <Text style={s.small}>Şifre</Text>
              <Text style={s.mono} selectable>
                {c.password ?? '__________'}
              </Text>
            </View>
          </Card>
        ))
      ) : (
        <Muted>Henüz öğretmen tarafından açılmış hesap yok.</Muted>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md },
  card: { borderStyle: 'dashed', borderWidth: 1.5, borderColor: t.c.border, borderRadius: radius.lg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontWeight: '900', color: t.c.primary },
  name: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mono: { fontFamily: 'monospace', fontWeight: '900', color: t.c.text, fontSize: font.body },
}));
