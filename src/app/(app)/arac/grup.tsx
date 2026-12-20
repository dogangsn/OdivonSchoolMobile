import { useState } from 'react';
import { Text, View } from 'react-native';

import { ClassListEditor, Stepper, ToolScreen, useClassList, useStyles } from '@/features/tools/kit';
import { makeGroups } from '@/shared/tools/class-list';
import { space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Appear, Button, Card } from '@/ui';

const TEAMS = [
  'Kartallar',
  'Aslanlar',
  'Yıldızlar',
  'Roketler',
  'Şimşekler',
  'Kaplanlar',
  'Yunuslar',
  'Ejderler',
  'Atmacalar',
  'Pandalar',
];
const COLORS = [
  '#ef4444',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#6366f1',
  '#84cc16',
];

/** Grup oluşturucu (web /araclar/grup): listeyi eşit gruplara böl. */
export default function GroupMaker() {
  const t = useTheme();
  const s = useStyles();
  const [names, setNames] = useClassList();
  const [count, setCount] = useState(4);
  const [groups, setGroups] = useState<string[][]>([]);
  return (
    <ToolScreen id="grup">
      <ClassListEditor names={names} onChange={setNames} />
      <Card>
        <Stepper
          label="Grup sayısı"
          value={count}
          min={2}
          max={Math.max(2, Math.min(10, names.length))}
          onChange={setCount}
        />
        <Text style={s.small}>Her grupta yaklaşık {names.length ? Math.ceil(names.length / count) : 0} kişi.</Text>
      </Card>
      <Button
        label={groups.length ? 'Yeniden karıştır' : 'Grupları oluştur'}
        icon="people"
        disabled={names.length < 2}
        onPress={() => setGroups(makeGroups(names, count))}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {groups.map((g, i) => (
          <Appear key={`${i}-${g.join()}`} index={i} style={{ flexBasis: '47%', flexGrow: 1 }}>
            <View
              style={{
                borderRadius: 14,
                borderWidth: 2,
                borderColor: COLORS[i % COLORS.length],
                backgroundColor: t.c.surface,
                padding: space.md,
                gap: 4,
              }}>
              <Text style={{ fontWeight: '900', color: COLORS[i % COLORS.length] }}>
                {i + 1}. {TEAMS[i % TEAMS.length]}
              </Text>
              {g.map((n) => (
                <Text key={n} style={{ color: t.c.text }}>
                  {n}
                </Text>
              ))}
            </View>
          </Appear>
        ))}
      </View>
    </ToolScreen>
  );
}
