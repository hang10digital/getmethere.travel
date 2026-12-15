import { Link } from 'expo-router';

import { CitySection } from '@/components/city-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { LearnTiles } from '@/components/learn-tiles';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { LEARN } from '@/lib/rewards-learn';

const TIP_IDS = ['basics', 'award-seats', 'status'];

/** Explore → Flights → Tips: the short how-tos for flying better. The full points and miles guides live under Points. */
export default function FlightTipsScreen() {
  usePageMeta({ title: 'Flying tips', description: 'Short, visual how-tos for flying better: points and miles basics, finding award seats and airline status.' });
  return (
    <Screen>
      <FlightTabs active="tips" intro="Short how-tos for flying better." />
      <CitySection title="How-tos" note="Plain words, five minutes each.">
        <LearnTiles guides={LEARN.filter((g) => TIP_IDS.includes(g.id))} />
      </CitySection>
      <Link href="/flights/lounges">
        <ThemedText type="small" style={{ color: Accent }}>
          Which airport lounges your cards and status get you into →
        </ThemedText>
      </Link>
      <Link href="/flights/points">
        <ThemedText type="small" style={{ color: Accent }}>
          More points and miles guides, calculators and programs →
        </ThemedText>
      </Link>
    </Screen>
  );
}
