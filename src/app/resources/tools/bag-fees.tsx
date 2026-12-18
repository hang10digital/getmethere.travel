import { Callout, PointList } from '@/components/article-ui';
import { BagFeeCalc } from '@/components/bag-fee-calc';
import { GearPicks } from '@/components/gear-picks';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Resources → Tools → Bag fee calculator: what checked bags add to a US domestic trip on the big airlines, for
 * everyone and both ways, next to the ways to pay nothing (status, co-brand cards, fares that include bags).
 */
export default function BagFeeTool() {
  usePageMeta({ title: 'Checked bag fee calculator', description: 'Work out what checked bags will cost on American, United, Delta, Southwest, Alaska and JetBlue for your whole group, both ways.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Bag fee calculator"
        intro="What checked bags add to a US flight, for everyone, both ways."
        notes={
          <>
            <Callout kind="tip" title="Ways to pay nothing" text="Most airline credit cards give the cardholder (and often a few companions on the same booking) a free first bag. Elite status, first class and some fares include bags too." />
            <GearPicks pageKey="/resources/tools/bag-fees" />
            <PointList icon="link" items={['[Checked bag fees by airline](/how-to/checked-bag-fees)', '[Carry-on sizes by airline](/how-to/carry-on-sizes)', '[Airline credit cards](/rewards/cards)']} />
            <ThemedText type="small" themeColor="textSecondary">
              US domestic economy, checked 18 December 2026. Basic Economy and some routes cost a little more; overweight bags (over 50 lb) cost extra.
            </ThemedText>
          </>
        }>
        <BagFeeCalc />
      </ToolPage>
    </Screen>
  );
}
