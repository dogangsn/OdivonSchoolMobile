import { ScrollView } from 'react-native';

import { GROUP_TITLES, sectionsIn } from '@/lib/sections';
import { colors, space } from '@/theme';
import { SectionList } from '@/ui/section-list';

export default function PlayScreen() {
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: space.lg, gap: space.xl }}>
      <SectionList title={GROUP_TITLES.oyna} sections={sectionsIn('oyna')} />
    </ScrollView>
  );
}
