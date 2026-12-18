import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { AmazonNote } from '@/components/gear-picks';
import { LearnTiles } from '@/components/learn-tiles';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/**
 * Discover → Resources → Gear: buying guides for the travel kit worth owning (adapters, power banks, carry-ons,
 * trackers, sleep kits, packing cubes). Every pick links an independent review; Amazon links carry our tag.
 * New guides go in src/lib/gear-guides.ts (see the note at the top of that file) and show here on their own.
 */
export default function ResourcesGear() {
  usePageMeta({ title: 'Travel gear guides', description: 'The travel gear we’d actually pack: adapters, power banks for flying, carry-on luggage, luggage trackers, a long-haul sleep kit and packing cubes, each with independent reviews.' });
  const guides = TRAVEL_HOWTOS.filter((g) => g.group === 'gear');
  return (
    <Screen>
      <ResourcesTabs active="gear" />
      <View style={{ gap: Spacing.three }}>
        <CitySection title="Travel gear guides" note="What we’d pack, why, and the airline rules that decide it. Every pick has an independent review.">
          <LearnTiles base="/how-to" guides={guides} />
        </CitySection>
        <AmazonNote />
      </View>
    </Screen>
  );
}
