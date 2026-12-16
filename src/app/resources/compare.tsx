import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { COMPARE_GROUPS, HOWTO_GROUPS, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/** Discover → Resources → Compare: airline-by-airline tables, then travel services (eSIMs, insurance, booking sites…). */
export default function ResourcesCompare() {
  usePageMeta({ title: 'Travel comparisons', description: 'Side-by-side comparisons: bag fees, seats, pets, babies and status by airline, plus eSIMs, travel insurance, hotel booking sites, rental cars, rail passes and lounge passes.' });
  return (
    <Screen>
      <ResourcesTabs active="compare" intro="Side by side, with the date we last checked. Fees change, so we recheck often." />
      <View style={{ gap: Spacing.five }}>
        {HOWTO_GROUPS.filter((g) => COMPARE_GROUPS.includes(g.id)).map((grp) => (
          <CitySection key={grp.id} title={grp.title} note={grp.note}>
            <LearnTiles base="/how-to" guides={TRAVEL_HOWTOS.filter((h) => h.group === grp.id)} />
          </CitySection>
        ))}
      </View>
    </Screen>
  );
}
