import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FamilyChat } from '@/features/class/family-chat';
import { useAuth } from '@/lib/auth';
import { ensureClassInfo } from '@/lib/class-admin';
import { giveBehavior, removeBehavior, watchBehavior, watchThreads } from '@/lib/class-records';
import {
  BEHAVIOR_NOTE_MAX,
  BEHAVIOR_SKILLS,
  isUnread,
  startOfWeek,
  totalsByStudent,
  type BehaviorSkill,
} from '@/shared/core/behavior';
import type { ClassMember, Classroom } from '@/shared/models/classroom';
import type { BehaviorEvent, FamilyThread } from '@/shared/models/family';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Card, Muted, PressableScale } from '@/ui';
import { showDialog } from '@/ui/dialog';

const POSITIVE = BEHAVIOR_SKILLS.filter((x) => x.points > 0);
const NEGATIVE = BEHAVIOR_SKILLS.filter((x) => x.points < 0);

/** Davranış ve veli: öğrencilere olumlu/geliştirilecek puan, her öğrencinin velisiyle ayrı yazışma. */
export function FamilyTab({ cls, members }: { cls: Classroom; members: ClassMember[] }) {
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [events, setEvents] = useState<BehaviorEvent[]>([]);
  const [threads, setThreads] = useState<FamilyThread[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [chatWith, setChatWith] = useState<ClassMember | null>(null);

  useEffect(() => watchBehavior(cls.id, setEvents), [cls.id]);
  useEffect(() => watchThreads(cls.id, setThreads), [cls.id]);
  useEffect(() => {
    ensureClassInfo(cls);
  }, [cls]);

  const week = totalsByStudent(events, startOfWeek());
  const all = totalsByStudent(events);
  const threadBy = new Map(threads.map((x) => [x.studentUid, x]));
  const sorted = [...members].sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'tr'));

  const toggle = (uid: string) =>
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(uid)) n.delete(uid);
      else n.add(uid);
      return n;
    });

  const give = async (skill: BehaviorSkill) => {
    const picked = members.filter((m) => selected.has(m.uid));
    if (!profile || !picked.length) return;
    setBusy(true);
    try {
      await giveBehavior(cls, profile, picked, skill, note);
      setNotice(
        `${skill.emoji} ${skill.label} (${skill.points > 0 ? '+' : ''}${skill.points}) → ${picked.length} öğrenci`
      );
      setNote('');
      setSelected(new Set());
      setTimeout(() => setNotice(null), 3000);
    } catch {
      showDialog('Puan verilemedi', 'Bağlantınızı kontrol edin.', undefined, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const skillBtn = (sk: BehaviorSkill) => {
    const plus = sk.points > 0;
    const dis = busy || !selected.size;
    return (
      <View key={sk.id} style={{ width: '48%' }}>
        <PressableScale
          onPress={() => give(sk)}
          disabled={dis}
          style={[s.skill, { backgroundColor: plus ? t.c.successSoft : t.c.dangerSoft, opacity: dis ? 0.5 : 1 }]}>
          <Text style={s.skillEmoji}>{sk.emoji}</Text>
          <Text style={s.skillLabel} numberOfLines={1}>
            {sk.label}
          </Text>
          <Text style={[s.skillPts, { color: plus ? t.c.success : t.c.danger }]}>{plus ? '+1' : '−1'}</Text>
        </PressableScale>
      </View>
    );
  };

  if (!members.length) return <Muted>Sınıfta henüz öğrenci yok.</Muted>;

  return (
    <View style={{ gap: space.md }}>
      <Muted>
        Öğrencilere olumlu ya da geliştirilecek davranış puanı verin. Öğrenci kendi puanlarını, velisi Veli Paneli'nde
        haftalık özeti görür. Velilerle her öğrenci için ayrı yazışma da buradan yapılır.
      </Muted>
      <Card>
        <View style={s.headRow}>
          <Text style={[s.h3, { flex: 1 }]}>⭐ Puan ver ({selected.size} seçili)</Text>
          <Pressable
            onPress={() =>
              setSelected(selected.size === members.length ? new Set() : new Set(members.map((m) => m.uid)))
            }>
            <Text style={s.link}>{selected.size === members.length ? 'Seçimi kaldır' : 'Tümünü seç'}</Text>
          </Pressable>
        </View>
        {!selected.size ? <Muted>Önce aşağıdan öğrenci seçin.</Muted> : null}
        <View style={s.grid}>{POSITIVE.map(skillBtn)}</View>
        <View style={s.grid}>{NEGATIVE.map(skillBtn)}</View>
        <TextInput
          value={note}
          onChangeText={setNote}
          maxLength={BEHAVIOR_NOTE_MAX}
          placeholder="İsteğe bağlı not (veli de görür)"
          placeholderTextColor={t.c.textFaint}
          style={s.input}
        />
        {notice ? <Text style={[s.notice, { color: t.c.success }]}>✓ {notice}</Text> : null}
      </Card>

      {sorted.map((m) => {
        const on = selected.has(m.uid);
        const w = week[m.uid];
        const net = w?.net ?? 0;
        const recent = events.filter((e) => e.studentUid === m.uid).slice(0, 5);
        const unread = isUnread(threadBy.get(m.uid), 'teacher');
        return (
          <Card key={m.uid} style={on ? { borderColor: t.c.primary, borderWidth: 2 } : null}>
            <Pressable onPress={() => toggle(m.uid)} style={s.stHead} accessibilityState={{ checked: on }}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? t.c.primary : t.c.textMuted} />
              <Text style={s.name} numberOfLines={1}>
                {m.displayName}
              </Text>
              <Text
                style={[
                  s.pts,
                  net < 0
                    ? { color: t.c.danger, backgroundColor: t.c.dangerSoft }
                    : { color: t.c.success, backgroundColor: t.c.successSoft },
                ]}>
                {net > 0 ? '+' : ''}
                {net}
              </Text>
            </Pressable>
            <Muted>
              Bu hafta +{w?.plus ?? 0} / −{w?.minus ?? 0} · Toplam {all[m.uid]?.net ?? 0}
            </Muted>
            {recent.length ? (
              <View style={s.recent}>
                {recent.map((e) => (
                  <Pressable
                    key={e.id}
                    onPress={() =>
                      showDialog(`${e.emoji} ${e.label}`, e.note || 'Bu puan geri alınsın mı?', [
                        { text: 'Kapat', style: 'cancel' },
                        {
                          text: 'Geri al',
                          style: 'destructive',
                          onPress: () => removeBehavior(cls.id, e.id).catch(() => {}),
                        },
                      ])
                    }
                    style={[s.chip, { backgroundColor: e.points < 0 ? t.c.dangerSoft : t.c.successSoft }]}>
                    <Text style={s.chipText}>
                      {e.emoji} {e.points > 0 ? '+' : ''}
                      {e.points}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Pressable onPress={() => setChatWith(m)} style={s.chatBtn}>
              <Ionicons name="chatbubbles-outline" size={18} color={t.c.primary} />
              <Text style={s.link}>Veliye yaz</Text>
              {unread ? <View style={[s.dot, { backgroundColor: t.c.danger }]} /> : null}
            </Pressable>
          </Card>
        );
      })}

      <Modal visible={!!chatWith} animationType="slide" transparent onRequestClose={() => setChatWith(null)}>
        <View style={s.backdrop}>
          <View style={[s.sheet, { paddingBottom: space.lg + insets.bottom }]}>
            <View style={s.headRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{chatWith?.displayName} · Veli</Text>
                <Muted>Veli bağlı değilse mesaj, veli çocuğunun hesabını bağladığında görünür.</Muted>
              </View>
              <PressableScale onPress={() => setChatWith(null)} accessibilityLabel="Kapat">
                <Ionicons name="close" size={24} color={t.c.text} />
              </PressableScale>
            </View>
            {chatWith ? (
              <FamilyChat classId={cls.id} student={{ uid: chatWith.uid, name: chatWith.displayName }} me="teacher" />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  h3: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  link: { fontSize: font.small, fontWeight: '800', color: t.c.primary },
  notice: { fontSize: font.small, fontWeight: '800' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  skill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.md,
  },
  skillEmoji: { fontSize: 18 },
  skillLabel: { flex: 1, fontSize: 13, fontWeight: '800', color: t.c.text },
  skillPts: { fontSize: 13, fontWeight: '900' },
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
  stHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flex: 1, fontSize: font.body, fontWeight: '800', color: t.c.text },
  pts: {
    minWidth: 40,
    textAlign: 'center',
    fontWeight: '900',
    fontSize: font.small,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  recent: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  chipText: { fontSize: 12, fontWeight: '800', color: t.c.text },
  chatBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: t.c.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    maxHeight: '90%',
  },
}));
