import { Callout, PointList } from '@/components/article-ui';
import { BumpPayCheck } from '@/components/bump-pay-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Bumped from a flight: what a US airline owes you. Rules: src/lib/passenger-rights.ts. */
export default function BumpedTool() {
  usePageMeta({ title: 'Bumped from a flight: denied boarding compensation calculator', description: 'Type your one-way fare and how late the new flight lands to see the cash a US airline owes you for bumping you: 200% or 400% of the fare, up to $2,150.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Bumped from a flight: what you’re owed"
        intro="The cash a US airline owes you for an oversold flight."
        notes={
          <>
            <Callout kind="tip" title="Ask for cash" text="If you were bumped against your will, you can insist on cash or a check, paid the same day. Take a voucher only if it’s worth more to you." />
            <PointList icon="link" items={['[Bumped from a flight: your rights](/how-to/bumped-from-a-flight)', '[Delay compensation checker](/resources/tools/compensation)']} />
          </>
        }>
        <BumpPayCheck />
      </ToolPage>
    </Screen>
  );
}
