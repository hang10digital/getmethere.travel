import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { COMPARE_GROUPS, HOWTO_GROUPS, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/** Discover → Resources → How-tos: every travel how-to, grouped (before you go, at the airport, travelling with…, on the trip). */
export default function ResourcesHowtos() {
  usePageMeta({ title: 'Travel how-tos', description: 'Short, visual travel how-tos: insurance, passports, entry permits, delays, bags, jet lag, money abroad, driving, medicine and more.' });
  return (
    <Screen>
      <ResourcesTabs active="how-tos" intro="Short, visual guides to the travel questions everyone has." />
      <View style={{ gap: Spacing.five }}>
        {HOWTO_GROUPS.filter((g) => !COMPARE_GROUPS.includes(g.id) && g.id !== 'planes' && g.id !== 'gear').map((grp) => (
          <CitySection key={grp.id} title={grp.title} note={grp.note}>
            <LearnTiles base="/how-to" guides={TRAVEL_HOWTOS.filter((h) => h.group === grp.id)} />
          </CitySection>
        ))}
      </View>
    </Screen>
  );
}
