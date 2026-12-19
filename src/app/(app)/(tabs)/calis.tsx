import { ScrollView } from 'react-native';

import { useAuth } from '@/lib/auth';
import { GROUP_TITLES, groupsFor, sectionsIn } from '@/lib/sections';
import { colors, space } from '@/theme';
import { SectionList } from '@/ui/section-list';

export default function StudyScreen() {
  const { profile } = useAuth();
  const groups = groupsFor(profile).filter((g) => g !== 'oyna');
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: space.lg, gap: space.xl }}>
      {groups.map((g) => (
        <SectionList key={g} title={GROUP_TITLES[g]} sections={sectionsIn(g)} />
      ))}
    </ScrollView>
  );
}
