import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Screen } from '@/components/ui';
import { WhereCards } from '@/components/where-cards';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { COLLECTIONS, MONTHS, wherePath } from '@/lib/where-to-go';

/**
 * Discover → Resources → Where to go: this month's picks up top, then a page for every month of the year and
 * the collections (long weekends from your airport, honeymoons, families, budget trips).
 */
export default function WhereToGo() {
  usePageMeta({ title: 'Where to go, month by month', description: 'The best places to travel in every month of the year, plus long weekends from your airport, honeymoon ideas, family-friendly cities and trips on a budget.' });
  const now = MONTHS[new Date().getMonth()];
  const next = MONTHS[(new Date().getMonth() + 1) % 12];
  return (
    <Screen>
      <ResourcesTabs active="where" intro="Where’s good right now, month by month, and ideas for every kind of trip." />
      <View style={{ gap: Spacing.five }}>
        <CitySection title={now.title} note={now.intro} more={{ href: wherePath(now), label: 'See the list' }}>
          <WhereCards picks={now.picks.slice(0, 6)} />
        </CitySection>
        <CitySection title="Every month" note="Weather, seasons and the big yearly events.">
          <ToolCards max={4} items={MONTHS.map((m) => ({ href: wherePath(m), icon: 'calendar', title: m.label, note: m.month === next.month ? `Next month · ${m.picks.length} places` : `${m.picks.length} places` }))} />
        </CitySection>
        <CitySection title="Ideas for every kind of trip">
          <ToolCards
            items={[
              { href: '/resources/where-to-go/long-weekends', icon: 'plane', title: 'Long weekends', note: 'Cities a short flight from your airport.' },
              ...COLLECTIONS.map((c) => ({ href: wherePath(c), icon: c.slug === 'honeymoon' ? ('heart' as const) : c.slug === 'family' ? ('users' as const) : ('banknote' as const), title: c.title, note: c.intro.split('.')[0] + '.' })),
            ]}
            max={4}
          />
        </CitySection>
      </View>
    </Screen>
  );
}
