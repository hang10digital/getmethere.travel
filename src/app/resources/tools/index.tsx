import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { TOOL_GROUPS } from '@/lib/travel-tools';

/** Discover → Resources → Tools: every interactive and live tool, grouped. */
export default function ResourcesTools() {
  usePageMeta({ title: 'Travel tools', description: 'Free travel tools: travel advisories and visa rules by country, public holidays, airport delays, delay compensation, flight distance and CO₂, world clock, jet lag and sunrise times.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" intro="Quick, free tools for planning, with live data where it matters." />
      <View style={{ gap: Spacing.five }}>
        {TOOL_GROUPS.map((g) => (
          <CitySection key={g.title} title={g.title} note={g.note}>
            <ToolCards items={g.items} />
          </CitySection>
        ))}
      </View>
    </Screen>
  );
}
