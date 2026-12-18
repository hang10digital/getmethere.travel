import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Chip, ChipRow, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { comparesIn, COMPARE_TOPICS, isCompareTopic, type CompareTopic } from '@/lib/travel-howtos';

/**
 * Discover → Resources → Compare: the one home for side-by-side comparisons, in topics (Airlines, Hotels,
 * Cards & cover, Airports & lounges, On the go) picked with chips. ?topic=hotels opens on one topic, which
 * is where other tabs' "View all" links land.
 */
export default function ResourcesCompare() {
  const params = useLocalSearchParams<{ topic?: string }>();
  const topic: CompareTopic | null = isCompareTopic(params.topic) ? params.topic : null;
  usePageMeta({
    title: 'Travel comparisons',
    description: 'Side-by-side comparisons: bag fees, seats and status by airline; hotel programs, elite perks and resort fees; travel card perks and insurance; lounges, PreCheck and Global Entry; phones abroad, eSIMs, rental cars and rail passes.',
  });
  const pick = (t: CompareTopic | null) => router.setParams({ topic: t ?? undefined });
  const shown = topic ? COMPARE_TOPICS.filter((t) => t.id === topic) : COMPARE_TOPICS;
  return (
    <Screen>
      <ResourcesTabs active="compare" intro="Side by side, with the date we last checked. Fees change, so we recheck often." />
      <ChipRow>
        <Chip label="All" selected={!topic} onPress={() => pick(null)} />
        {COMPARE_TOPICS.map((t) => (
          <Chip key={t.id} label={t.chip} selected={topic === t.id} onPress={() => pick(t.id)} />
        ))}
      </ChipRow>
      <View style={{ gap: Spacing.five }}>
        {shown.map((t) => (
          <CitySection key={t.id} title={t.title} note={t.note}>
            <LearnTiles base="/how-to" guides={comparesIn(t.id)} />
            {t.id === 'cards' ? (
              <ToolCards items={[{ href: '/rewards/cards', icon: 'wallet', title: 'Compare any cards side by side', note: 'Our card tool: pick 2 to 4 cards for fees, earning, credits and lounges.' }]} max={3} />
            ) : null}
          </CitySection>
        ))}
      </View>
    </Screen>
  );
}
