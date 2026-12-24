import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { accessionAge, lifespan, OUTCOME_LABEL, ottomanQuiz, quizRank, SultanPortrait } from '@/features/ottoman';
import { Chip } from '@/features/tools/kit';
import {
  CULTURE_CATEGORIES,
  filterSultans,
  getEraById,
  getSultanBySlug,
  MILESTONE_CATEGORIES,
  OTTOMAN_CULTURE_TOPICS,
  OTTOMAN_ERAS,
  OTTOMAN_MILESTONES,
  OTTOMAN_SULTANS,
  type CultureCategory,
  type MilestoneCategory,
  type OttomanEraId,
  type OttomanSultan,
} from '@/shared/core/ottoman-history';
import { QUIZ_LENGTHS, QUIZ_TOPICS, type QuizTopicId, type TaggedOttomanQuestion } from '@/shared/core/ottoman-quiz';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Appear, Button, Card, Muted, PressableScale, ProgressBar } from '@/ui';

type Mode = 'timeline' | 'milestones' | 'culture' | 'compare' | 'quiz';
const MODES: { id: Mode; label: string }[] = [
  { id: 'timeline', label: '👑 Padişahlar' },
  { id: 'milestones', label: '⚔️ Olaylar' },
  { id: 'culture', label: '🕌 Kültür' },
  { id: 'compare', label: '⚖️ Karşılaştır' },
  { id: 'quiz', label: '🏆 Yarışma' },
];
const MAX_REIGN = 46;
const PRESETS = [
  { label: 'Fatih ↔ Kanuni', left: 'fatih-sultan-mehmed', right: 'kanuni-sultan-suleyman' },
  { label: 'Osman ↔ Orhan', left: 'osman-gazi', right: 'orhan-gazi' },
  { label: 'Yavuz ↔ IV. Murad', left: 'yavuz-sultan-selim', right: 'dorduncu-murad' },
  { label: 'II. Mahmud ↔ II. Abdülhamid', left: 'ikinci-mahmud', right: 'ikinci-abdulhamid' },
  { label: 'III. Selim ↔ Abdülmecid', left: 'ucuncu-selim', right: 'abdulmecid' },
];

/** /osmanli-tarihi: 5 dönem, 36 padişah, olaylar, kültür, karşılaştırma ve yarışma (web ile aynı içerik). */
export default function OttomanHistoryScreen() {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('timeline');
  const [era, setEra] = useState<OttomanEraId | 'all'>('all');
  const [search, setSearch] = useState('');

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <View style={s.hero}>
        <Text style={s.heroKicker}>1299 – 1922</Text>
        <Text style={s.heroTitle}>Osmanlı Tarihi</Text>
        <Text style={s.heroSub}>5 dönem, 36 padişah ve hayatları. Olaylar, kültür ve bilgi yarışması.</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {MODES.map((m) => (
          <Chip key={m.id} label={m.label} on={mode === m.id} onPress={() => setMode(m.id)} />
        ))}
      </ScrollView>

      {mode === 'timeline' ? <Timeline era={era} setEra={setEra} search={search} setSearch={setSearch} /> : null}
      {mode === 'milestones' ? <Milestones search={search} setSearch={setSearch} /> : null}
      {mode === 'culture' ? <Culture /> : null}
      {mode === 'compare' ? <Compare /> : null}
      {mode === 'quiz' ? <Quiz /> : null}
    </ScrollView>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.search}>
      <Ionicons name="search" size={18} color={t.c.textFaint} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.c.textFaint}
        style={s.searchInput}
        accessibilityLabel={placeholder}
      />
      {value ? (
        <PressableScale accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={18} color={t.c.textFaint} />
        </PressableScale>
      ) : null}
    </View>
  );
}

function Timeline({
  era,
  setEra,
  search,
  setSearch,
}: {
  era: OttomanEraId | 'all';
  setEra: (e: OttomanEraId | 'all') => void;
  search: string;
  setSearch: (v: string) => void;
}) {
  const s = useStyles();
  const list = useMemo(() => filterSultans(era, search), [era, search]);
  const info = era === 'all' ? null : getEraById(era);
  const groups = OTTOMAN_ERAS.map((e) => ({ era: e, sultans: list.filter((x) => x.eraId === e.id) })).filter(
    (g) => g.sultans.length
  );
  let n = 0;
  return (
    <>
      <SearchBox value={search} onChange={setSearch} placeholder="Padişah ara (ör. Fatih, Kanuni)" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip label="Tüm dönemler" on={era === 'all'} onPress={() => setEra('all')} />
        {OTTOMAN_ERAS.map((e) => (
          <Chip key={e.id} label={`${e.shortName} · ${e.years}`} on={era === e.id} onPress={() => setEra(e.id)} />
        ))}
      </ScrollView>
      {info ? (
        <View style={[s.eraCard, { backgroundColor: info.accentSoft, borderColor: info.accent }]}>
          <Text style={[s.eraName, { color: info.accent }]}>{info.name}</Text>
          <Text style={s.eraMeta}>
            {info.years} · Başkent: {info.capital}
          </Text>
          <Text style={s.eraText}>{info.summary}</Text>
          {info.highlights.map((h) => (
            <Text key={h} style={s.eraText}>
              • {h}
            </Text>
          ))}
        </View>
      ) : null}
      {groups.length === 0 ? <Muted>Aramana uyan padişah bulunamadı.</Muted> : null}
      {groups.map((g) => (
        <View key={g.era.id} style={{ gap: space.sm }}>
          <View style={s.groupHead}>
            <View style={[s.dot, { backgroundColor: g.era.accent }]} />
            <Text style={s.groupTitle}>{g.era.name}</Text>
            <Text style={s.groupYears}>{g.era.years}</Text>
          </View>
          {g.sultans.map((x) => (
            <Appear key={x.slug} index={n++}>
              <SultanRow sultan={x} />
            </Appear>
          ))}
        </View>
      ))}
    </>
  );
}

function SultanRow({ sultan }: { sultan: OttomanSultan }) {
  const s = useStyles();
  const era = getEraById(sultan.eraId);
  const pct =
    sultan.reignYears <= 0 ? 4 : Math.max(6, Math.min(100, Math.round((sultan.reignYears / MAX_REIGN) * 100)));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${sultan.order}. ${sultan.name}`}
      onPress={() => router.push({ pathname: '/osmanli-tarihi/[slug]', params: { slug: sultan.slug } })}
      style={s.row}>
      <SultanPortrait sultan={sultan} size={58} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.rowTitle} numberOfLines={1}>
          {sultan.order}. {sultan.name}
        </Text>
        <Text style={s.rowSub} numberOfLines={1}>
          {sultan.epithet} · {sultan.reignLabel}
        </Text>
        <ProgressBar pct={pct} color={era.accent} height={6} />
        <Text style={s.rowMeta}>{sultan.reignYears} yıl saltanat</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={era.accent} />
    </PressableScale>
  );
}

function Milestones({ search, setSearch }: { search: string; setSearch: (v: string) => void }) {
  const s = useStyles();
  const [cat, setCat] = useState<MilestoneCategory | 'all'>('all');
  const q = search.trim().toLocaleLowerCase('tr');
  const list = OTTOMAN_MILESTONES.filter(
    (m) =>
      (cat === 'all' || m.category === cat) &&
      (!q || `${m.year} ${m.title} ${m.sultanName} ${m.summary} ${m.significance}`.toLocaleLowerCase('tr').includes(q))
  );
  return (
    <>
      <SearchBox value={search} onChange={setSearch} placeholder="Olay ara (ör. Mohaç, Lale Devri)" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {MILESTONE_CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} on={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>
      {list.length === 0 ? <Muted>Bu filtrede olay yok.</Muted> : null}
      {list.map((m, i) => {
        const era = getEraById(m.eraId);
        return (
          <Appear key={m.id} index={i}>
            <View style={[s.event, { borderLeftColor: era.accent }]}>
              <View style={s.eventHead}>
                <Text style={[s.eventYear, { color: era.accent }]}>{m.year}</Text>
                <Text style={[s.badge, { color: era.accent, backgroundColor: era.accentSoft }]}>
                  {OUTCOME_LABEL[m.outcome]}
                </Text>
              </View>
              <Text style={s.rowTitle}>{m.title}</Text>
              <PressableScale
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/osmanli-tarihi/[slug]', params: { slug: m.sultanSlug } })}>
                <Text style={[s.rowSub, { color: era.accent }]}>👑 {m.sultanName}</Text>
              </PressableScale>
              <Text style={s.body}>{m.summary}</Text>
              <Text style={s.note}>Önemi: {m.significance}</Text>
            </View>
          </Appear>
        );
      })}
    </>
  );
}

function Culture() {
  const s = useStyles();
  const [cat, setCat] = useState<CultureCategory | 'all'>('all');
  const list = cat === 'all' ? OTTOMAN_CULTURE_TOPICS : OTTOMAN_CULTURE_TOPICS.filter((x) => x.category === cat);
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {CULTURE_CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} on={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>
      {list.map((c, i) => (
        <Card key={c.id} index={i}>
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <Text style={{ fontSize: 34 }}>{c.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{c.title}</Text>
              <Text style={s.rowSub}>
                {c.subtitle} · {c.period}
              </Text>
            </View>
          </View>
          <Text style={s.body}>{c.summary}</Text>
          {c.keyPoints.map((k) => (
            <Text key={k} style={s.body}>
              • {k}
            </Text>
          ))}
        </Card>
      ))}
    </>
  );
}

function Compare() {
  const s = useStyles();
  const [left, setLeft] = useState('fatih-sultan-mehmed');
  const [right, setRight] = useState('kanuni-sultan-suleyman');
  const [picking, setPicking] = useState<'left' | 'right' | null>(null);
  const a = getSultanBySlug(left) ?? OTTOMAN_SULTANS[6]!;
  const b = getSultanBySlug(right) ?? OTTOMAN_SULTANS[9]!;
  const diff = Math.abs(a.reignYears - b.reignYears);
  const longer =
    a.reignYears === b.reignYears
      ? 'Eşit saltanat süresi'
      : `${a.reignYears > b.reignYears ? a.name : b.name} (+${diff} yıl daha uzun)`;
  const sameEra = a.eraId === b.eraId;
  const rows: [string, string, string][] = [
    ['Sıra', `${a.order}.`, `${b.order}.`],
    ['Saltanat', a.reignLabel, b.reignLabel],
    ['Süre', `${a.reignYears} yıl`, `${b.reignYears} yıl`],
    ['Tahta çıkış', accessionAge(a), accessionAge(b)],
    ['Ömür', lifespan(a), lifespan(b)],
    ['Doğum yeri', a.birthPlace, b.birthPlace],
    ['Başkent', a.capital, b.capital],
    ['Dönem', getEraById(a.eraId).shortName, getEraById(b.eraId).shortName],
  ];
  const renderSide = (who: typeof a, side: 'left' | 'right') => (
    <View style={{ flex: 1 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${who.name}, değiştir`}
        onPress={() => setPicking(picking === side ? null : side)}
        style={[s.vsSide, picking === side && s.vsPicking]}>
        <SultanPortrait sultan={who} size={72} />
        <Text style={s.vsName} numberOfLines={2}>
          {who.name}
        </Text>
        <Text style={s.rowMeta}>Değiştir ▾</Text>
      </PressableScale>
    </View>
  );

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {PRESETS.map((p) => (
          <Chip
            key={p.label}
            label={p.label}
            on={p.left === left && p.right === right}
            onPress={() => {
              setLeft(p.left);
              setRight(p.right);
              setPicking(null);
            }}
          />
        ))}
      </ScrollView>
      <View style={s.vs}>
        {renderSide(a, 'left')}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Yer değiştir"
          onPress={() => {
            setLeft(right);
            setRight(left);
          }}
          style={s.swap}>
          <Ionicons name="swap-horizontal" size={20} color="#fff" />
        </PressableScale>
        {renderSide(b, 'right')}
      </View>
      {picking ? (
        <Card>
          <Text style={s.rowTitle}>{picking === 'left' ? 'Soldaki' : 'Sağdaki'} padişahı seç</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {OTTOMAN_SULTANS.map((x) => (
              <Chip
                key={x.slug}
                label={`${x.order}. ${x.name}`}
                on={(picking === 'left' ? left : right) === x.slug}
                onPress={() => {
                  if (picking === 'left') setLeft(x.slug);
                  else setRight(x.slug);
                  setPicking(null);
                }}
              />
            ))}
          </View>
        </Card>
      ) : null}
      <Card>
        {rows.map(([k, l, r]) => (
          <View key={k} style={s.cmpRow}>
            <Text style={[s.cmpCell, { textAlign: 'right' }]}>{l}</Text>
            <Text style={s.cmpKey}>{k}</Text>
            <Text style={s.cmpCell}>{r}</Text>
          </View>
        ))}
      </Card>
      <Card>
        <Text style={s.body}>⏳ {longer}</Text>
        <Text style={s.body}>
          🧭{' '}
          {sameEra
            ? `İkisi de ${getEraById(a.eraId).name} padişahıdır`
            : `${getEraById(a.eraId).shortName} ↔ ${getEraById(b.eraId).shortName} dönemleri`}
        </Text>
        <Text style={s.body}>
          📏{' '}
          {a.order === b.order
            ? 'Aynı padişah seçili'
            : `Aralarında ${Math.abs(a.order - b.order)} sıra ve ${Math.abs(a.reignStart - b.reignStart)} yıl var`}
        </Text>
      </Card>
    </>
  );
}

function Quiz() {
  const t = useTheme();
  const s = useStyles();
  const [topic, setTopic] = useState<QuizTopicId>('all');
  const [len, setLen] = useState(10);
  const [qs, setQs] = useState<TaggedOttomanQuestion[] | null>(null);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    setQs(null);
    setI(0);
    setChosen(null);
    setScore(0);
    setStreak(0);
    setBest(0);
    ottomanQuiz(len, topic).then((l) => live && setQs(l));
    return () => {
      live = false;
    };
  }, [topic, len, round]);

  const q = qs?.[i] ?? null;
  const finished = !!qs && i >= qs.length;

  function answer(k: number) {
    if (chosen !== null || !q) return;
    setChosen(k);
    if (k === q.correctIndex) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setScore((v) => v + 1);
      setStreak((v) => {
        setBest((b) => Math.max(b, v + 1));
        return v + 1;
      });
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setStreak(0);
    }
  }

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {QUIZ_TOPICS.map((x) => (
          <Chip key={x.id} label={`${x.icon} ${x.label}`} on={topic === x.id} onPress={() => setTopic(x.id)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {QUIZ_LENGTHS.map((n) => (
          <Chip key={n} label={`${n} soru`} on={len === n} onPress={() => setLen(n)} />
        ))}
      </View>
      {!qs ? (
        <ActivityIndicator color={t.c.primary} style={{ marginTop: space.xl }} />
      ) : qs.length === 0 ? (
        <Muted>Bu konuda soru bulunamadı.</Muted>
      ) : finished ? (
        (() => {
          const r = quizRank(score, qs.length);
          return (
            <Card>
              <Text style={{ fontSize: 56, textAlign: 'center' }}>{r.badge}</Text>
              <Text style={[s.rowTitle, { textAlign: 'center', fontSize: font.h2 }]}>{r.title}</Text>
              <Text style={[s.body, { textAlign: 'center' }]}>
                {score}/{qs.length} doğru · en uzun seri {best}
              </Text>
              <Muted>{r.note}</Muted>
              <Button label="Yeniden oyna" icon="refresh" onPress={() => setRound((n) => n + 1)} />
            </Card>
          );
        })()
      ) : q ? (
        <>
          <View style={s.quizHead}>
            <Text style={s.rowSub}>
              Soru {i + 1}/{qs.length}
            </Text>
            <Text style={s.rowSub}>
              ✓ {score} {streak > 1 ? `· 🔥 ${streak}` : ''}
            </Text>
          </View>
          <ProgressBar pct={Math.round((i / qs.length) * 100)} height={6} />
          <Card>
            <Text style={s.prompt}>{q.prompt}</Text>
          </Card>
          {q.options.map((o, k) => {
            const right = chosen !== null && k === q.correctIndex;
            const wrong = chosen === k && k !== q.correctIndex;
            return (
              <PressableScale
                key={k}
                accessibilityRole="button"
                accessibilityLabel={`${'ABCDE'[k]} şıkkı: ${o}`}
                disabled={chosen !== null}
                onPress={() => answer(k)}
                style={[
                  s.option,
                  right && { borderColor: t.c.success, backgroundColor: t.c.successSoft },
                  wrong && { borderColor: t.c.danger, backgroundColor: t.c.dangerSoft },
                ]}>
                <Text style={s.optLetter}>{'ABCDE'[k]}</Text>
                <Text style={s.optText}>{o}</Text>
              </PressableScale>
            );
          })}
          {chosen !== null ? (
            <>
              {q.explanation ? (
                <Card>
                  <Text style={s.body}>{q.explanation}</Text>
                </Card>
              ) : null}
              <Button
                label={i + 1 >= qs.length ? 'Sonucu gör' : 'Sonraki soru'}
                icon="arrow-forward"
                onPress={() => {
                  setI(i + 1);
                  setChosen(null);
                }}
              />
            </>
          ) : null}
        </>
      ) : null}
    </>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: { backgroundColor: '#7f1d1d', borderRadius: radius.xl, padding: space.lg, gap: 4 },
  heroKicker: { color: '#fcd34d', fontWeight: '900', letterSpacing: 2, fontSize: 12 },
  heroTitle: { color: '#fff', fontWeight: '900', fontSize: font.title },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontWeight: '600', fontSize: font.small },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: t.c.surface,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 10, fontSize: font.body, color: t.c.text },
  eraCard: { borderRadius: radius.lg, borderWidth: 1.5, padding: space.md, gap: 4 },
  eraName: { fontWeight: '900', fontSize: font.h3 },
  eraMeta: { fontWeight: '700', fontSize: font.small, color: t.c.textMuted },
  eraText: { fontSize: font.small, color: t.c.text, lineHeight: 19 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  groupTitle: { flex: 1, fontWeight: '900', fontSize: font.h3, color: t.c.text },
  groupYears: { fontWeight: '700', fontSize: font.small, color: t.c.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
  },
  rowTitle: { fontWeight: '800', fontSize: font.body, color: t.c.text },
  rowSub: { fontWeight: '700', fontSize: 12, color: t.c.textMuted },
  rowMeta: { fontWeight: '700', fontSize: 11, color: t.c.textFaint },
  event: {
    padding: space.md,
    gap: 4,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderLeftWidth: 5,
  },
  eventHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eventYear: { fontWeight: '900', fontSize: font.h3 },
  badge: {
    fontSize: 11,
    fontWeight: '900',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  body: { fontSize: font.small, color: t.c.text, lineHeight: 20 },
  note: { fontSize: 12, color: t.c.textMuted, lineHeight: 18, fontStyle: 'italic' },
  vs: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  vsSide: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  vsPicking: { borderColor: t.c.primary },
  vsName: { fontWeight: '900', fontSize: font.small, color: t.c.text, textAlign: 'center' },
  swap: {
    position: 'absolute',
    left: '50%',
    top: 40,
    marginLeft: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cmpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: t.c.border,
  },
  cmpCell: { flex: 1, fontWeight: '700', fontSize: font.small, color: t.c.text },
  cmpKey: { width: 86, textAlign: 'center', fontWeight: '900', fontSize: 11, color: t.c.textMuted },
  quizHead: { flexDirection: 'row', justifyContent: 'space-between' },
  prompt: { fontWeight: '800', fontSize: font.h3, color: t.c.text, lineHeight: 24 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
  },
  optLetter: { width: 24, fontWeight: '900', color: t.c.primary },
  optText: { flex: 1, fontWeight: '600', fontSize: font.body, color: t.c.text },
}));
