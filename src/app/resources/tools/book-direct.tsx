import { Callout, PointList } from '@/components/article-ui';
import { BookDirectCheck } from '@/components/book-direct-check';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Book direct or a booking site: hotel points against Genius and One Key. Data: src/lib/hotel-booking-sites.ts. */
export default function BookDirectTool() {
  usePageMeta({ title: 'Book a hotel direct or on Booking.com or Expedia?', description: 'Type the room rate and nights to compare what Marriott, Hilton, Hyatt or IHG points are worth against a Booking.com Genius discount and Expedia OneKeyCash.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Book direct or a booking site?"
        intro="What hotel points are worth against Genius discounts and OneKeyCash, for your stay."
        notes={
          <>
            <Callout kind="tip" title="Status needs a direct booking" text="Marriott gives no points or elite benefits on stays booked through travel sites." />
            <PointList icon="link" items={['[Hotel booking sites compared](/how-to/hotel-booking-sites)', '[Hotel programs compared](/how-to/hotel-programs-compared)']} />
          </>
        }>
        <BookDirectCheck />
      </ToolPage>
    </Screen>
  );
}
