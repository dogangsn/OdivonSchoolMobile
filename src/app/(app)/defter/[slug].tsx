import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

import { WEB_URL } from '@/lib/config';
import { SUBJECT_ICONS, noteDetail, noteIndex, topicVideos, type NoteDetail, type NoteSummary } from '@/lib/notebook';
import { youtubeSearchUrl, type TopicVideo } from '@/shared/core/topic-videos';
import { embedUrl } from '@/shared/core/video';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale, SectionTitle } from '@/ui';

/** Defter notu (web /defter-notlari/:slug): bir tema, çizgili defter sayfası gibi. */
export default function NotebookNote() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState<NoteDetail | null | undefined>(undefined);
  const [prev, setPrev] = useState<NoteSummary | null>(null);
  const [next, setNext] = useState<NoteSummary | null>(null);
  const [solution, setSolution] = useState(false);
  const [outcomes, setOutcomes] = useState(false);
  const [videos, setVideos] = useState<TopicVideo[]>([]);
  const [playing, setPlaying] = useState<TopicVideo | null>(null);

  useEffect(() => {
    let off = false;
    setNote(undefined);
    setSolution(false);
    (async () => {
      try {
        const n = await noteDetail(slug);
        if (off) return;
        setNote(n);
        if (!n) return;
        const siblings = (await noteIndex()).filter((x) => x.grade === n.grade && x.subject === n.subject);
        const i = siblings.findIndex((x) => x.slug === slug);
        setPrev(siblings[i - 1] ?? null);
        setNext(siblings[i + 1] ?? null);
        setVideos(await topicVideos(slug).catch(() => []));
      } catch {
        if (!off) setNote(null);
      }
    })();
    return () => {
      off = true;
    };
  }, [slug]);

  if (note === undefined) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={t.c.primary} />
        <Muted>Not açılıyor...</Muted>
      </View>
    );
  }
  if (!note) {
    return (
      <View style={[s.center, { padding: space.xl }]}>
        <Text style={s.title}>Bu not bulunamadı</Text>
        <Button variant="ghost" label="Tüm notlar" onPress={() => router.back()} />
      </View>
    );
  }

  const body = note.note;
  const go = (x: NoteSummary) => router.replace({ pathname: '/defter/[slug]', params: { slug: x.slug } });

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}>
      <Stack.Screen options={{ title: note.title }} />
      <View style={s.page}>
        <View style={s.margin} />
        <Text style={s.kunye}>
          {SUBJECT_ICONS[note.subject] ?? '📘'} {note.grade}. Sınıf {note.subject} · {note.order}. Tema
          {note.hours ? ` · ${note.hours} ders saati` : ''}
        </Text>
        <Text style={s.title}>{note.title}</Text>
        {body ? (
          <>
            <Text style={s.intro}>{body.intro}</Text>
            {body.sections.map((x, i) => (
              <View key={i} style={{ gap: 6 }}>
                <Text style={s.h2}>{x.title}</Text>
                <Text style={s.p} selectable>
                  {x.text}
                </Text>
                {x.points.map((p, k) => (
                  <Text key={k} style={s.p}>
                    • {p}
                  </Text>
                ))}
              </View>
            ))}
            {body.keyTerms.length ? (
              <View style={{ gap: 6 }}>
                <Text style={s.h2}>Kavramlar</Text>
                {body.keyTerms.map((k, i) => (
                  <Text key={i} style={s.p}>
                    <Text style={{ fontWeight: '900' }}>{k.term}: </Text>
                    {k.meaning}
                  </Text>
                ))}
              </View>
            ) : null}
            {body.example ? (
              <View style={s.example}>
                <Text style={s.h2}>✏️ Çözümlü örnek</Text>
                <Text style={s.p}>{body.example.question}</Text>
                {solution ? (
                  <Text style={[s.p, { fontWeight: '700', color: t.c.success }]}>{body.example.solution}</Text>
                ) : (
                  <Button variant="ghost" label="Çözümü göster" icon="eye-outline" onPress={() => setSolution(true)} />
                )}
              </View>
            ) : null}
            {body.remember.length ? (
              <View style={s.remember}>
                <Text style={s.h2}>📌 Akılda Kalsın</Text>
                {body.remember.map((r, i) => (
                  <Text key={i} style={s.p}>
                    • {r}
                  </Text>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <>
            <Text style={s.intro}>
              Bu temanın konu anlatımlı özeti hazırlanıyor. Şimdilik temanın kavramlarına ve kazanımlarına göz
              atabilirsin.
            </Text>
            {note.keyConcepts.length ? (
              <View style={s.tags}>
                {note.keyConcepts.map((k, i) => (
                  <Text key={i} style={s.tag}>
                    {k}
                  </Text>
                ))}
              </View>
            ) : null}
          </>
        )}
        {note.outcomes.length ? (
          <View style={{ gap: 6 }}>
            <PressableScale onPress={() => setOutcomes(!outcomes)} style={s.row}>
              <Text style={[s.h2, { flex: 1, fontSize: font.body }]}>
                Bu temanın kazanımları ({note.outcomes.length})
              </Text>
              <Ionicons name={outcomes || !body ? 'chevron-up' : 'chevron-down'} size={18} color={t.c.textMuted} />
            </PressableScale>
            {outcomes || !body
              ? note.outcomes.map((o) => (
                  <Text key={o.code} style={s.small}>
                    <Text style={{ fontWeight: '900' }}>{o.code}</Text> {o.text}
                  </Text>
                ))
              : null}
          </View>
        ) : null}
        <Text style={s.foot}>
          Kaynak: MEB Türkiye Yüzyılı Maarif Modeli öğretim programı · OdivonSchool defter notu
        </Text>
      </View>

      <SectionTitle>Konu videoları</SectionTitle>
      {videos.length ? (
        videos.map((v) => (
          <PressableScale key={v.id + v.start} onPress={() => setPlaying(v)} style={s.video}>
            <Image
              source={{ uri: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg` }}
              style={s.thumb}
              contentFit="cover"
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.videoTitle} numberOfLines={2}>
                {v.title}
              </Text>
              {v.channel ? <Text style={s.small}>{v.channel}</Text> : null}
            </View>
            <Ionicons name="play-circle" size={28} color={t.c.primary} />
          </PressableScale>
        ))
      ) : (
        <PressableScale
          onPress={() => WebBrowser.openBrowserAsync(youtubeSearchUrl(note.grade, note.subject, note.title))}
          style={s.row}>
          <Ionicons name="logo-youtube" size={20} color="#ef4444" />
          <Text style={s.link}>Bu konunun videolarını YouTube’da ara</Text>
        </PressableScale>
      )}

      <Card>
        {note.categoryId ? (
          <Button
            label="Bu konudan test çöz"
            icon="create"
            onPress={() => router.push({ pathname: '/test/[id]', params: { id: note.categoryId! } })}
          />
        ) : null}
        <Button
          variant="ghost"
          label="Kendi notumu yaz"
          icon="pencil"
          onPress={() =>
            router.push({
              pathname: '/defter/notlarim/[id]',
              params: {
                id: 'yeni',
                baslik: note.title,
                ders: note.subject,
                sinif: String(note.grade),
                tema: note.slug,
              },
            })
          }
        />
        {note.sourceUrl ? (
          <PressableScale onPress={() => WebBrowser.openBrowserAsync(note.sourceUrl!)} style={s.row}>
            <Ionicons name="open-outline" size={16} color={t.c.primary} />
            <Text style={s.link}>MEB programında gör</Text>
          </PressableScale>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          {prev ? (
            <PressableScale onPress={() => go(prev)} style={s.pager}>
              <Text style={s.small}>← Önceki tema</Text>
              <Text style={s.pagerTitle} numberOfLines={2}>
                {prev.title}
              </Text>
            </PressableScale>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          {next ? (
            <PressableScale onPress={() => go(next)} style={[s.pager, { alignItems: 'flex-end' }]}>
              <Text style={s.small}>Sonraki tema →</Text>
              <Text style={[s.pagerTitle, { textAlign: 'right' }]} numberOfLines={2}>
                {next.title}
              </Text>
            </PressableScale>
          ) : null}
        </View>
      </View>

      <Modal visible={!!playing} animationType="slide" onRequestClose={() => setPlaying(null)}>
        <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top }}>
          <View style={[s.row, { padding: space.md }]}>
            <Text style={[s.videoTitle, { color: '#fff', flex: 1 }]} numberOfLines={2}>
              {playing?.title}
            </Text>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Kapat"
              onPress={() => setPlaying(null)}
              style={{ padding: 6 }}>
              <Ionicons name="close" size={26} color="#fff" />
            </PressableScale>
          </View>
          {playing ? (
            <View style={{ width: '100%', aspectRatio: 16 / 9 }}>
              <WebView
                source={{
                  html: `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#000;height:100%}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="${embedUrl(playing)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`,
                  baseUrl: WEB_URL,
                }}
                allowsFullscreenVideo
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                style={{ backgroundColor: '#000' }}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: t.c.background },
  content: { padding: space.lg, gap: space.md },
  page: {
    backgroundColor: t.mode === 'dark' ? t.c.surface : '#fffdf5',
    borderRadius: radius.lg,
    padding: space.lg,
    paddingLeft: space.lg + 14,
    gap: space.md,
    borderWidth: 1,
    borderColor: t.c.border,
    overflow: 'hidden',
  },
  margin: {
    position: 'absolute',
    left: 18,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: t.mode === 'dark' ? '#7f1d1d' : '#fca5a5',
  },
  kunye: { fontSize: 12, fontWeight: '800', color: t.c.textMuted },
  title: { fontSize: font.h2, fontWeight: '900', color: t.c.text },
  intro: { fontSize: font.body, color: t.c.text, lineHeight: 24, fontStyle: 'italic' },
  h2: { fontSize: font.h3, fontWeight: '900', color: t.mode === 'dark' ? '#93c5fd' : '#1d4ed8' },
  p: { fontSize: font.body, color: t.c.text, lineHeight: 24 },
  example: { gap: 6, backgroundColor: t.c.infoSoft, borderRadius: radius.md, padding: space.md },
  remember: { gap: 6, backgroundColor: t.c.warningSoft, borderRadius: radius.md, padding: space.md },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: t.c.primarySoft,
    color: t.c.primary,
    fontWeight: '700',
    fontSize: 12,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 },
  small: { fontSize: 12, color: t.c.textMuted, lineHeight: 18 },
  foot: { fontSize: 11, color: t.c.textFaint },
  link: { color: t.c.primary, fontWeight: '800', fontSize: font.small, flex: 1 },
  video: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: t.c.surface,
    borderRadius: radius.md,
    padding: space.sm,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  thumb: { width: 112, height: 63, borderRadius: radius.sm, backgroundColor: t.c.track },
  videoTitle: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  pager: {
    backgroundColor: t.c.surface,
    borderRadius: radius.md,
    padding: space.md,
    gap: 4,
    borderWidth: 1,
    borderColor: t.c.border,
  },
  pagerTitle: { fontSize: font.small, fontWeight: '800', color: t.c.text },
}));
