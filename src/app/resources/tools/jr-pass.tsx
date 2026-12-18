import { Callout, PointList } from '@/components/article-ui';
import { JrPassCheck } from '@/components/jr-pass-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Japan Rail Pass check: bullet train rides as single tickets against the pass. Data: src/lib/rail-passes.ts. */
export default function JrPassTool() {
  usePageMeta({ title: 'Is the Japan Rail Pass worth it? JR Pass calculator', description: 'Count your bullet train rides to see what they cost as single tickets against the 7-, 14- and 21-day Japan Rail Pass.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Japan Rail Pass check"
        intro="Your bullet train rides as single tickets, against the pass."
        notes={
          <>
            <Callout kind="tip" title="Buy on the official site" text="The pass costs ¥3,000–5,000 less on japanrailpass.net than through travel agents, for as long as the old prices last there." />
            <PointList icon="link" items={['[Rail passes vs single tickets](/how-to/rail-passes)', '[Airport to city](/resources/tools/airport-to-city)']} />
          </>
        }>
        <JrPassCheck />
      </ToolPage>
    </Screen>
  );
}
