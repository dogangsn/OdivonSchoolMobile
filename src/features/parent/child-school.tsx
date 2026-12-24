import { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FamilyChat } from '@/features/class/family-chat';
import { watchEvents, watchStudentBehavior, watchThread } from '@/lib/class-records';
import { watchClassInfo } from '@/lib/parent';
import { behaviorTotals, isUnread, startOfWeek, topSkills } from '@/shared/core/behavior';
import { KIND_EMOJI, calItems, localDay, upcoming, type ClassEvent } from '@/shared/core/calendar';
import type { BehaviorEvent, ClassInfo, FamilyThread } from '@/shared/models/family';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { Button, Card, Muted } from '@/ui';

const dayLabel = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });

/** Veli paneli → çocuğun okul kartı (web ChildSchool): yaklaşanlar, davranış puanı, öğretmenle yazışma. */
export function ChildSchool({
  childUid,
  childName,
  classIds,
}: {
  childUid: string;
  childName: string;
  classIds: string[];
}) {
  if (!classIds.length) return null;
  return (
    <View style={{ gap: space.md }}>
      {classIds.slice(0, 10).map((id) => (
        <SchoolCard key={id} classId={id} childUid={childUid} childName={childName} />
      ))}
    </View>
  );
}

function SchoolCard({ classId, childUid, childName }: { classId: string; childUid: string; childName: string }) {
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState<ClassInfo | null>(null);
  const [events, setEvents] = useState<BehaviorEvent[]>([]);
  const [cal, setCal] = useState<ClassEvent[]>([]);
  const [thread, setThread] = useState<FamilyThread | null>(null);
  const [chat, setChat] = useState(false);
  const [weekStart] = useState(() => startOfWeek());
  const [today] = useState(() => localDay(new Date()));

  useEffect(() => watchClassInfo(classId, setInfo), [classId]);
  useEffect(() => watchStudentBehavior(classId, childUid, setEvents), [classId, childUid]);
  useEffect(() => watchEvents(classId, setCal), [classId]);
  useEffect(() => watchThread(classId, childUid, setThread), [classId, childUid]);

  const week = events.filter((e) => e.createdAt >= weekStart);
  const totals = behaviorTotals(week);
  const top = topSkills(week);
  const next = upcoming(calItems(cal, [], classId), today, 30).slice(0, 5);
  const unread = isUnread(thread, 'parent');

  return (
    <Card>
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>🏫 {info?.name || 'Sınıf'}</Text>
          {info?.teacherName ? <Muted>{info.teacherName}</Muted> : null}
        </View>
        <View>
          <Button label="Öğretmene yaz" icon="chatbubbles-outline" variant="ghost" onPress={() => setChat(true)} />
          {unread ? <View style={s.dot} /> : null}
        </View>
      </View>
      {next.length ? (
        <View style={s.up}>
          <Text style={s.label}>📅 Yaklaşanlar</Text>
          {next.map((i) => (
            <Text key={i.id} style={s.small}>
              {KIND_EMOJI[i.kind] ?? '📌'} {dayLabel(i.date)}
              {i.time ? ` ${i.time}` : ''} · <Text style={{ color: t.c.text, fontWeight: '700' }}>{i.title}</Text>
            </Text>
          ))}
        </View>
      ) : null}
      <View style={s.row}>
        <Text style={[s.kpi, { color: t.c.success, backgroundColor: t.c.successSoft }]}>+{totals.plus}</Text>
        <Text style={[s.kpi, { color: t.c.danger, backgroundColor: t.c.dangerSoft }]}>−{totals.minus}</Text>
        <Muted>bu hafta davranış puanı</Muted>
      </View>
      {top.length ? (
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {top.map((k) => (
            <Text
              key={k.label}
              style={[s.chip, { backgroundColor: k.positive ? t.c.successSoft : t.c.dangerSoft, color: t.c.text }]}>
              {k.emoji} {k.label} ×{k.count}
            </Text>
          ))}
        </View>
      ) : null}
      {events
        .slice(0, 4)
        .filter((e) => e.note)
        .map((e) => (
          <Text key={e.id} style={s.note}>
            {e.emoji} „{e.note}"{' '}
            <Text style={s.small}>
              {new Date(e.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
            </Text>
          </Text>
        ))}

      <Modal visible={chat} animationType="slide" transparent onRequestClose={() => setChat(false)}>
        <View style={s.backdrop}>
          <View style={[s.sheet, { paddingBottom: insets.bottom + space.md }]}>
            <View style={s.head}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{info?.teacherName || 'Öğretmen'}</Text>
                <Muted>
                  {info?.name || 'Sınıf'} · {childName}
                </Muted>
              </View>
              <Button label="Kapat" variant="ghost" onPress={() => setChat(false)} />
            </View>
            <FamilyChat classId={classId} student={{ uid: childUid, name: childName }} me="parent" />
          </View>
        </View>
      </Modal>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { fontSize: font.h3, fontWeight: '900', color: t.c.text },
  label: { fontSize: font.small, fontWeight: '800', color: t.c.text },
  small: { fontSize: font.small, color: t.c.textMuted, fontWeight: '600' },
  note: { fontSize: font.body, color: t.c.text },
  up: { gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: t.c.primarySoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  kpi: { fontWeight: '900', paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  chip: {
    fontSize: font.small,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  dot: { position: 'absolute', top: 4, right: 4, width: 10, height: 10, borderRadius: 5, backgroundColor: t.c.danger },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: t.c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
  },
}));
