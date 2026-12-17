import { LearnTiles } from '@/components/learn-tiles';
import { CitySection } from '@/components/city-ui';
import { RewardsTabs } from '@/components/rewards-tabs';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';
import { LEARN } from '@/lib/rewards-learn';

/** Explore → Rewards → How-tos: every points how-to as a photo card. */
export default function LearnIndex() {
  usePageMeta({ title: 'Points and miles how-tos', description: 'Short, visual guides to points and miles: the basics, transfers, finding award seats, status, hotel points and more.' });
  return (
    <Screen>
      <RewardsTabs active="how-tos" intro="Short, visual guides to getting more from your points." />
      <CitySection title="Points and miles how-tos" note="Short, visual guides to getting more from your points.">
        <LearnTiles guides={LEARN} />
      </CitySection>
    </Screen>
  );
}
