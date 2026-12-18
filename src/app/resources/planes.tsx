import { useState } from 'react';
import { View } from 'react-native';

import { Callout, InfoTable } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Chip, ChipRow, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { PLANE_GUIDES, PLANE_SPECS, type PlaneSpec } from '@/lib/plane-guides';

const BODIES: ('All' | PlaneSpec['body'])[] = ['All', 'Regional jet', 'Narrow-body', 'Wide-body', 'Double-decker'];

/**
 * Discover → Resources → Planes ("Know your plane"): one comparison table of the 13 jets travellers fly most
 * (layout, seat width, seats, range), filterable by size, then a guide card for each plane.
 */
export default function ResourcesPlanes() {
  usePageMeta({ title: 'Know your plane: airliners compared', description: 'The 13 planes you’ll fly most, side by side: economy layout, seat width, seats and range, from the E175 and 737 MAX to the 787, A350 and A380, with where to sit on each.' });
  const [body, setBody] = useState<(typeof BODIES)[number]>('All');
  const specs = PLANE_SPECS.filter((p) => body === 'All' || p.body === body);
  return (
    <Screen>
      <ResourcesTabs active="planes" intro="The planes you’ll fly most, side by side, and where to sit on each." />
      <View style={{ gap: Spacing.five }}>
        <CitySection title="All planes compared" note="Seats as US airlines fit them; seat width is the maker’s figure or Delta’s seat map. Read December 18, 2026.">
          <View style={{ gap: Spacing.three }}>
            <ChipRow>
              {BODIES.map((b) => (
                <Chip key={b} label={b === 'All' ? 'All sizes' : b} selected={body === b} onPress={() => setBody(b)} />
              ))}
            </ChipRow>
            <InfoTable
              head={['Plane', 'Type', 'Economy', 'Seat width', 'Seats', 'Flies up to']}
              rows={specs.map((p) => [`[${p.short}](/how-to/${p.id})`, p.body, p.layout, `${p.width} in`, p.seats, `${p.rangeMi} mi`])}
            />
            <Callout kind="tip" title="Fewer middle seats" text="The A220 (2-3), 767 (2-3-2) and A330 (2-4-2) have the fewest middle seats in economy, and the E175 and CRJ have none. On a long flight, the A350 has the widest 9-across seats." />
          </View>
        </CitySection>
        <CitySection title="A guide to each plane" note="What it’s like on board, where to sit, and who flies it.">
          <LearnTiles base="/how-to" guides={PLANE_GUIDES.filter((g) => specs.some((s) => s.id === g.id))} />
        </CitySection>
      </View>
    </Screen>
  );
}
