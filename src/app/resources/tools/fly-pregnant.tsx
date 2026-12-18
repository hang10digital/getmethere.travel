import { Callout, PointList } from '@/components/article-ui';
import { PregnancyFlyCheck } from '@/components/pregnancy-fly-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Can I fly pregnant?: each airline's week limits and paperwork. Rules: src/lib/pregnancy-rules.ts. */
export default function FlyPregnantTool() {
  usePageMeta({ title: 'Can I fly pregnant? Airline week limits checker', description: 'Type how many weeks pregnant you’ll be on your flight home to see what Delta, American, Southwest, Air Canada, British Airways, Emirates and Qatar Airways allow, and when you need a doctor’s letter.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Can I fly pregnant?"
        intro="Week limits and paperwork, airline by airline."
        notes={
          <>
            <Callout kind="tip" title="Count the flight home" text="Airlines go by how far along you are on each flight, so the return is the one that matters. A letter usually has to be dated close to travel." />
            <PointList icon="link" items={['[Flying while pregnant: the full guide](/how-to/pregnant-travel)', '[Travel insurance: is it worth it?](/how-to/travel-insurance)']} />
          </>
        }>
        <PregnancyFlyCheck />
      </ToolPage>
    </Screen>
  );
}
