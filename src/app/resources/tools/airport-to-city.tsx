import { Callout, PointList } from '@/components/article-ui';
import { AirportToCity } from '@/components/airport-to-city';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Airport to city: every way into town from 28 big airports. Data: src/lib/airport-to-city.ts. */
export default function AirportToCityTool() {
  usePageMeta({ title: 'Airport to city: train, bus or taxi from 28 big airports', description: 'Pick an airport to see every way into town, with journey times and fares: the 17 busiest US airports, Heathrow, Paris CDG, Schiphol, Rome, Tokyo, Hong Kong, Singapore, Sydney and Dubai.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Airport to city"
        intro="Every way into town from 28 big airports, with times and fares."
        notes={
          <>
            <Callout kind="tip" title="Use the official rank" text="Take taxis from the marked rank or the rideshare zone, not from anyone offering a ride inside the terminal." />
            <PointList icon="link" items={['[Airport to city: the full guide](/how-to/airport-to-city)', '[Airport guides](/airports)']} />
          </>
        }>
        <AirportToCity />
      </ToolPage>
    </Screen>
  );
}
