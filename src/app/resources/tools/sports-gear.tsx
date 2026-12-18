import { Callout, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { SportsGearCheck } from '@/components/sports-gear-check';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Surfboard, ski and golf bag check. Data: src/lib/sports-gear.ts and bag-fees.ts. */
export default function SportsGearTool() {
  usePageMeta({ title: 'Surfboard, ski and golf bag check: will it fly and what does it cost?', description: 'Type your board bag, ski bag or golf bag size and weight to see which US airlines take it and the one-way price with overweight fees.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Surfboard, ski and golf bag check"
        intro="Which airlines take your bag, and the price one way."
        notes={
          <>
            <Callout kind="tip" title="Stay at 50 lb" text="At 50 lb or less a sports bag costs the normal bag fee on every airline here. Alaska waives the overweight fee for sports gear." />
            <PointList icon="link" items={['[Surfboards, skis and golf clubs by airline](/how-to/sports-gear-by-airline)', '[Checked bag fees by airline](/how-to/checked-bag-fees)']} />
          </>
        }>
        <SportsGearCheck />
      </ToolPage>
    </Screen>
  );
}
