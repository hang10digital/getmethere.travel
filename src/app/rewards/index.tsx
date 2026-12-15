import { ProgramsTab } from '@/components/rewards-hub';
import { RewardsTabs } from '@/components/rewards-tabs';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Rewards → Airlines, the tab Rewards opens on: airline program guides and airline cards. */
export default function RewardsScreen() {
  usePageMeta({ title: 'Airline rewards programs', description: 'Guides to airline miles programs: how to earn, what status brings, the best ways to spend miles, and the cards that earn them.' });
  return (
    <Screen>
      <RewardsTabs active="airlines" intro="Airline miles programs: how you earn, what status brings and the good ways to spend them. Tap one for its full guide." />
      <ProgramsTab kind="airline" />
    </Screen>
  );
}
