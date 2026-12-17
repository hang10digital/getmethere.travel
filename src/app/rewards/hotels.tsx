import { CompareShelf } from '@/components/compare-shelf';
import { ProgramsTab } from '@/components/rewards-hub';
import { RewardsTabs } from '@/components/rewards-tabs';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Rewards → Hotels: hotel program guides and hotel cards. */
export default function HotelRewardsScreen() {
  usePageMeta({ title: 'Hotel rewards programs', description: 'Guides to hotel points programs: status tiers by nights, how far points go, free-night rules and the cards that earn them.' });
  return (
    <Screen>
      <RewardsTabs active="hotels" intro="Hotel points programs: status by nights, how far points go and the free-night rules. Tap one for its full guide." />
      <ProgramsTab kind="hotel" />
      <CompareShelf topic="hotels" title="Compare hotel programs" hint="Elite perks, free nights and resort fees, side by side" />
    </Screen>
  );
}
