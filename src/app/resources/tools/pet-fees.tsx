import { Callout, PointList } from '@/components/article-ui';
import { PetCheck } from '@/components/pet-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Pet fee checker: an airline's in-cabin pet fee and rules. Data: src/lib/pet-rules.ts. */
export default function PetFeesTool() {
  usePageMeta({ title: 'Pet fee checker: flying with a dog or cat', description: 'Pick an airline to see what it charges for a pet in the cabin, each way, and the carrier and booking rules.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Pet fee checker"
        intro="What each airline charges for a dog or cat in the cabin, and the rules."
        notes={
          <>
            <Callout kind="tip" title="Book the pet early" text="Airlines take only a few pets per flight, so call or add the pet as soon as you book your own seat." />
            <PointList icon="link" items={['[Flying with pets by airline](/how-to/pets-by-airline)', '[Carry-on sizes by airline](/how-to/carry-on-sizes)']} />
          </>
        }>
        <PetCheck />
      </ToolPage>
    </Screen>
  );
}
