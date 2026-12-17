import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { RewardsTabs } from '@/components/rewards-tabs';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { LEARN_SECTIONS, learnIn } from '@/lib/rewards-learn';

/**
 * Explore → Rewards → How-tos: every points how-to as a photo card, in sections like Resources → How-tos
 * (Mark, 2026-12-17): a headline and one short line per section, never text straight under the tabs.
 */
export default function LearnIndex() {
  usePageMeta({ title: 'Points and miles how-tos', description: 'Guides to points and miles: getting started, earning, moving card points, booking awards, status and lounges, hotel points and keeping points safe.' });
  return (
    <Screen>
      <RewardsTabs active="how-tos" />
      <View style={{ gap: Spacing.five }}>
        {LEARN_SECTIONS.map((s) => (
          <CitySection key={s.id} title={s.title} note={s.note}>
            <LearnTiles guides={learnIn(s.id)} />
          </CitySection>
        ))}
      </View>
    </Screen>
  );
}
