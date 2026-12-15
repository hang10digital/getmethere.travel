import { HotelTabs } from '@/components/hotel-tabs';
import { RewardsHub } from '@/components/rewards-hub';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Hotels → Rewards: hotel and card programs, the points tools and the how-tos, in one place. */
export default function HotelRewardsScreen() {
  usePageMeta({ title: 'Hotel rewards programs', description: 'Hotel and credit card rewards programs, points calculators and short how-tos for staying on points.' });
  return (
    <Screen>
      <HotelTabs active="rewards" intro="Every hotel and card rewards program, the calculators, and short how-tos." />
      <RewardsHub scope="hotels" />
    </Screen>
  );
}
