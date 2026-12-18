import { Callout, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { TrustedPick } from '@/components/trusted-pick';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → PreCheck or Global Entry? Three questions, one program. Rules: src/lib/trusted-travel.ts. */
export default function TrustedPickTool() {
  usePageMeta({ title: 'PreCheck, Global Entry, NEXUS or SENTRI: which should I get?', description: 'Answer three questions to see which US fast-lane program fits how you travel, and what it costs.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="PreCheck or Global Entry?"
        intro="Three questions to find the fast-lane program that fits how you travel."
        notes={
          <>
            <Callout kind="tip" title="Use your card’s credit on Global Entry" text="Card credits for “Global Entry or PreCheck” cover either, and Global Entry includes PreCheck." />
            <PointList icon="link" items={['[PreCheck vs Global Entry vs CLEAR vs NEXUS](/how-to/trusted-traveller-programs)', '[How to sign up, step by step](/how-to/precheck-global-entry-clear)', '[Travel card perks compared](/how-to/travel-card-perks)']} />
          </>
        }>
        <TrustedPick />
      </ToolPage>
    </Screen>
  );
}
