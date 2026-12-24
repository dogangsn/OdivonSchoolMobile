import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/features/tools/kit';
import { useAuth } from '@/lib/auth';
import { setWrittenDraft } from '@/lib/drafts';
import { callApi } from '@/lib/duel';
import { saveDeck } from '@/lib/presentation';
import { aiErrorMessage } from '@/shared/core/ai-errors';
import { SUBJECTS } from '@/shared/models/classroom';
import type { Slide } from '@/shared/models/presentation';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted, PressableScale } from '@/ui';

type Task = 'plan' | 'written' | 'deck' | 'parent' | 'rubric' | 'activity' | 'chat';
interface Reply {
  task: Task;
  text?: string;
  written?: { prompt: string; points: number; answer: string }[];
  deck?: { title: string; slides: Slide[] };
  used: number;
  limit: number;
}

const TASKS: { task: Task; icon: string; label: string; hint: string; detailsLabel: string; placeholder: string }[] = [
  {
    task: 'plan',
    icon: '🗒️',
    label: 'Ders planı',
    hint: 'Süreleriyle adım adım',
    detailsLabel: 'İsteğiniz (isteğe bağlı)',
    placeholder: 'Örn. grup çalışması ve kısa bir deney olsun.',
  },
  {
    task: 'written',
    icon: '✍️',
    label: 'Yazılı soruları',
    hint: 'Açık uçlu, puanlı',
    detailsLabel: 'İsteğiniz (isteğe bağlı)',
    placeholder: 'Örn. bir soru yorum gerektirsin.',
  },
  {
    task: 'deck',
    icon: '🖥️',
    label: 'Ders sunumu',
    hint: 'Soru ve anketli slaytlar',
    detailsLabel: 'İsteğiniz (isteğe bağlı)',
    placeholder: 'Örn. günlük hayattan örnekler.',
  },
  {
    task: 'parent',
    icon: '💌',
    label: 'Veli mesajı',
    hint: 'Saygılı, yapıcı taslak',
    detailsLabel: 'Durum',
    placeholder: 'Örn. son iki haftadır ödevlerini getirmiyor ama derste ilgili.',
  },
  {
    task: 'rubric',
    icon: '📏',
    label: 'Rubrik',
    hint: 'Performans/proje puanlama',
    detailsLabel: 'Görev',
    placeholder: 'Örn. "Geri dönüşüm" konulu afiş hazırlama.',
  },
  {
    task: 'activity',
    icon: '🎲',
    label: 'Etkinlik fikri',
    hint: 'Az malzemeli oyunlar',
    detailsLabel: 'İsteğiniz (isteğe bağlı)',
    placeholder: 'Örn. 30 kişilik sınıf, ders sonu 10 dakika.',
  },
  {
    task: 'chat',
    icon: '💬',
    label: 'Serbest soru',
    hint: 'Her türlü öğretmenlik sorusu',
    detailsLabel: 'Sorunuz',
    placeholder: 'Örn. Kesirlerde zorlanan öğrenciye nasıl yaklaşmalıyım?',
  },
];
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** /ogretmen/asistan: Worker /api/teacherAssistant ile ders planı, yazılı, sunum, veli mesajı… (web TeacherAssistant). */
export default function TeacherAssistantScreen() {
  const { profile: user } = useAuth();
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [task, setTask] = useState<Task>('plan');
  const [grade, setGrade] = useState(4);
  const [subject, setSubject] = useState('Matematik');
  const [topic, setTopic] = useState('');
  const [details, setDetails] = useState('');
  const [minutes, setMinutes] = useState('40');
  const [count, setCount] = useState('5');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const info = TASKS.find((x) => x.task === task)!;
  const needsTopic = task !== 'parent' && task !== 'chat';

  async function run() {
    if (busy) return;
    if (needsTopic && !topic.trim()) return setError('Konuyu yazın.');
    if ((task === 'chat' || task === 'parent' || task === 'rubric') && !details.trim())
      return setError(`${info.detailsLabel} alanını doldurun.`);
    setBusy(true);
    setError(null);
    setReply(null);
    try {
      setReply(
        await callApi<Reply>('teacherAssistant', {
          task,
          grade,
          subject,
          topic,
          details,
          minutes: Math.max(10, Math.min(240, Number(minutes) || 40)),
          count: Math.max(1, Math.min(10, Number(count) || 5)),
        })
      );
    } catch (err) {
      setError(aiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const writtenText = (r: Reply) =>
    (r.written ?? []).map((q, i) => `${i + 1}. ${q.prompt} (${q.points} puan)\nCevap: ${q.answer}`).join('\n\n');

  async function keepDeck(r: Reply) {
    if (!user || !r.deck?.slides.length) return;
    setBusy(true);
    try {
      const id = await saveDeck(user.uid, { title: r.deck.title, subject, grade, slides: r.deck.slides });
      router.push({ pathname: '/ogretmen/sunum/[id]', params: { id } });
    } catch (err) {
      setError(`Sunum kaydedilemedi: ${(err as Error)?.message ?? err}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Muted>
        Ders planı, yazılı soruları, sunum, veli mesajı, rubrik ve etkinlik fikirleri için yapay zekâ desteği. Çıktıyı
        mutlaka kontrol edip kendinize göre düzenleyin.
      </Muted>
      <View style={s.tasks}>
        {TASKS.map((x) => (
          <View key={x.task} style={{ width: '31.5%' }}>
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ selected: task === x.task }}
              onPress={() => {
                setTask(x.task);
                setReply(null);
                setError(null);
              }}
              style={[s.task, task === x.task && { borderColor: t.c.primary, backgroundColor: t.c.primarySoft }]}>
              <Text style={s.taskIcon}>{x.icon}</Text>
              <Text style={s.taskLabel} numberOfLines={2}>
                {x.label}
              </Text>
              <Text style={s.taskHint} numberOfLines={1}>
                {x.hint}
              </Text>
            </PressableScale>
          </View>
        ))}
      </View>

      <Card>
        <Text style={s.label}>Sınıf</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {GRADES.map((g) => (
            <Chip key={g} label={`${g}`} on={grade === g} onPress={() => setGrade(g)} />
          ))}
        </ScrollView>
        <Text style={s.label}>Ders</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {SUBJECTS.map((x) => (
            <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} />
          ))}
        </ScrollView>
        {needsTopic ? (
          <>
            <Text style={s.label}>Konu / kazanım</Text>
            <TextInput
              value={topic}
              onChangeText={setTopic}
              maxLength={200}
              placeholder="Örn. Kesirlerde toplama"
              placeholderTextColor={t.c.textFaint}
              style={s.input}
              accessibilityLabel="Konu"
            />
          </>
        ) : null}
        {task === 'plan' || task === 'written' || task === 'activity' ? (
          <>
            <Text style={s.label}>{task === 'plan' ? 'Süre (dk)' : 'Adet'}</Text>
            <TextInput
              value={task === 'plan' ? minutes : count}
              onChangeText={(v) => (task === 'plan' ? setMinutes : setCount)(v.replace(/\D/g, '').slice(0, 3))}
              keyboardType="number-pad"
              style={[s.input, { width: 100 }]}
              accessibilityLabel={task === 'plan' ? 'Süre' : 'Adet'}
            />
          </>
        ) : null}
        <Text style={s.label}>{info.detailsLabel}</Text>
        <TextInput
          value={details}
          onChangeText={setDetails}
          maxLength={2000}
          multiline
          placeholder={info.placeholder}
          placeholderTextColor={t.c.textFaint}
          style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
          accessibilityLabel={info.detailsLabel}
        />
        <Button label={busy ? 'Hazırlanıyor…' : 'Hazırla'} icon="sparkles" busy={busy} onPress={run} />
        {reply ? (
          <Muted>
            Bugün {reply.used}/{reply.limit} kullanım
          </Muted>
        ) : null}
        {error ? <Text style={[s.bold, { color: t.c.danger }]}>{error}</Text> : null}
      </Card>

      {reply?.text ? (
        <Card>
          <View style={s.rowBetween}>
            <Text style={s.h3}>
              {info.icon} {info.label}
            </Text>
            <SmallBtn label="Paylaş / kopyala" onPress={() => void Share.share({ message: reply.text! })} />
          </View>
          <Text selectable style={s.out}>
            {reply.text}
          </Text>
        </Card>
      ) : null}
      {reply?.written ? (
        <Card>
          <View style={s.rowBetween}>
            <Text style={s.h3}>✍️ Yazılı soruları</Text>
            <SmallBtn label="Paylaş / kopyala" onPress={() => void Share.share({ message: writtenText(reply) })} />
          </View>
          {reply.written.map((q, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Text selectable style={s.bold}>
                {i + 1}. {q.prompt} <Text style={s.meta}>({q.points} puan)</Text>
              </Text>
              <Text selectable style={s.meta}>
                Cevap: {q.answer}
              </Text>
            </View>
          ))}
          <Button
            variant="ghost"
            label="Yazılı ödev olarak ver"
            icon="send-outline"
            onPress={() => {
              setWrittenDraft({
                title: topic,
                subject,
                prompts: (reply.written ?? []).map((q) => ({ prompt: q.prompt, points: q.points })),
              });
              router.push({ pathname: '/ogretmen/odev/yeni', params: { tur: 'yazili', taslak: '1' } });
            }}
          />
        </Card>
      ) : null}
      {reply?.deck ? (
        <Card>
          <Text style={s.h3}>🖥️ {reply.deck.title}</Text>
          {reply.deck.slides.map((x, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Text style={s.bold}>
                {i + 1}. {x.title}
              </Text>
              {x.body ? <Text style={s.meta}>{x.body}</Text> : null}
              {x.options?.length ? (
                <Text style={s.meta}>
                  {x.options
                    .map((o, k) => `${'ABCDEF'[k]}) ${o}${x.type === 'quiz' && x.correctIndex === k ? ' ✓' : ''}`)
                    .join('   ')}
                </Text>
              ) : null}
            </View>
          ))}
          <Button
            label="Sunumlarıma kaydet ve düzenle"
            icon="arrow-forward"
            busy={busy}
            disabled={!reply.deck.slides.length}
            onPress={() => keepDeck(reply)}
          />
        </Card>
      ) : null}
    </ScrollView>
  );
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const s = useStyles();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={s.small}>
      <Text style={s.smallText}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  tasks: { flexDirection: 'row', flexWrap: 'wrap', gap: '2.75%', rowGap: space.sm },
  task: {
    height: 108,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    gap: 2,
  },
  taskIcon: { fontSize: 22 },
  taskLabel: { fontWeight: '900', fontSize: 12, lineHeight: 15, color: t.c.text },
  taskHint: { fontWeight: '600', fontSize: 11, color: t.c.textMuted },
  label: { fontWeight: '900', fontSize: 12, color: t.c.textMuted, letterSpacing: 0.5 },
  bold: { fontWeight: '800', fontSize: font.small, color: t.c.text },
  meta: { fontWeight: '600', fontSize: 12, color: t.c.textMuted },
  h3: { fontWeight: '900', fontSize: font.h3, color: t.c.text, flexShrink: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  out: { fontSize: font.body, color: t.c.text, lineHeight: 22 },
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
  small: {
    borderWidth: 1.5,
    borderColor: t.c.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallText: { fontWeight: '800', fontSize: 12, color: t.c.primary },
}));
