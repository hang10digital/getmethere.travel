import { FlightTabs } from '@/components/flight-tabs';
import { RewardsHub } from '@/components/rewards-hub';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Flights → Rewards: airline and card programs, the points tools and the how-tos, in one place. */
export default function FlightRewardsScreen() {
  usePageMeta({ title: 'Flight rewards programs', description: 'Airline and credit card rewards programs, points calculators and short how-tos for flying on points.' });
  return (
    <Screen>
      <FlightTabs active="rewards" intro="Every airline and card rewards program, the calculators, and short how-tos." />
      <RewardsHub scope="flights" />
    </Screen>
  );
}
