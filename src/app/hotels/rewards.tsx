import { HotelTabs } from '@/components/hotel-tabs';
import { RewardsHub } from '@/components/rewards-hub';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Hotels → Rewards: hotel and card programs, the points tools and the how-tos, in one place. */
export default function HotelRewardsScreen() {
  usePageMeta({ title: 'Hotel rewards programs', description: 'Hotel and credit card rewards programs, points calculators and short how-tos for staying on points.' });
  return (
    <Screen>
      <HotelTabs active="rewards" intro="Rewards: how each hotel and bank points program works, what points are worth, and tools to check a redemption." />
      <RewardsHub scope="hotels" />
    </Screen>
  );
}
