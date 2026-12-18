import { Callout, PointList } from '@/components/article-ui';
import { InsuranceCostCheck } from '@/components/insurance-cost-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Travel insurance cost estimator. Figures: src/lib/insurance-costs.ts. */
export default function InsuranceCostTool() {
  usePageMeta({ title: 'Travel insurance cost estimator', description: 'Put in your prepaid trip cost and trip length to see what medical-only, comprehensive and cancel-for-any-reason travel insurance typically costs.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Travel insurance cost estimator"
        intro="What medical-only, comprehensive and cancel-for-any-reason plans typically cost for your trip."
        notes={
          <>
            <Callout kind="tip" title="Only insure what you can’t get back" text="Cancellation cover is priced on your prepaid, non-refundable costs. Leave out anything you could cancel for free." />
            <PointList icon="link" items={['[Types of travel insurance compared](/how-to/travel-insurance-types)', '[Travel insurance companies compared](/how-to/travel-insurance-providers)', '[Trip cover from your card](/how-to/card-trip-protection)']} />
          </>
        }>
        <InsuranceCostCheck />
      </ToolPage>
    </Screen>
  );
}
