import { useState } from 'react';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { CitySection, DayPreview } from '@/components/city-ui';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { ListCard } from '@/components/list-ui';
import { Shelf } from '@/components/shelf';
import { TripCard } from '@/components/trip-card';
import { TripTabs } from '@/components/trip-tabs';
import { Screen } from '@/components/ui';
import { useTripSearch } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { searchDays, searchLists } from '@/lib/discover-search';
import { EMPTY_FILTERS } from '@/lib/explore';
import type { TravelList } from '@/lib/lists';
import { usePageMeta } from '@/lib/page-meta';
import type { SampleDay } from '@/lib/discover';

/**
 * Discover → Trips → Home, the page Discover opens on: a slider of the most-loved trips (to different
 * places), then more trips, travellers' lists, sample days and a door to every way in.
 *
 * One photo, one place: a trip's cover is often its destination's photo, so each destination shows once
 * across the slider and the trips row.
 */

const DOORS: ToolLink[] = [
  { href: '/discover/trips', icon: 'calendar', title: 'All trips', note: 'Filter by place, length, month, budget and style.' },
  { href: '/discover/lists', icon: 'bookmark', title: 'Lists', note: 'Travellers’ favourite spots, ranked and explained.' },
  { href: '/discover/days', icon: 'sun', title: 'Sample days', note: 'One real day in a place, stop by stop.' },
  { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'Tell it where and when; get a whole trip in a minute.' },
  { href: '/cities', icon: 'globe', title: 'Cities', note: 'Guides, neighbourhoods and things to do.' },
  { href: '/trips', icon: 'plane', title: 'My travel', note: 'Your own trips, plans and saved places.' },
];

const SHELF = 10;
const placeOf = (t: { destination?: string; title: string }) => (t.destination ?? t.title).split(',')[0].trim().toLowerCase();
const dayKey = (d: SampleDay) => `${d.cityKey}|${d.id}`;

export default function DiscoverHomeScreen() {
  usePageMeta({ title: 'Discover trips, lists and sample days', description: 'Real trips you can copy, travellers’ favourite spots and sample days, from travellers around the world.' });
  const { trips, facts } = useTripSearch({ filters: EMPTY_FILTERS, sort: 'popular' }, 24);
  const [lists, setLists] = useState<TravelList[]>([]);
  const [days, setDays] = useState<SampleDay[]>([]);
  useLoad(async () => {
    const [l, d] = await Promise.all([
      searchLists({ to: '', kinds: [], sizes: [], makers: [], types: [], sort: 'popular' }, 0, SHELF),
      searchDays({ to: '', styles: [], paces: [], months: [], who: [], budgets: [], times: [], sort: 'popular' }, 0, SHELF),
    ]);
    setLists(l.lists);
    setDays(d.days);
  }, 'discover-home');

  // One trip per destination, so no place's photo shows twice; the first three lead the slider.
  const unique = trips.filter((t, i) => trips.findIndex((o) => placeOf(o) === placeOf(t)) === i);
  const slid = unique.slice(0, 3);
  const rest = unique.slice(3, 3 + SHELF);

  const slides: Slide[] = slid.map((t) => {
    const f = facts.get(t.id);
    return {
      key: `trip-${t.id}`,
      kicker: `Trip travellers love${f?.days ? ` · ${f.days} days` : ''}`,
      title: t.title,
      sub: f?.places.length ? `${f.places.slice(0, 4).join(' · ')}. Copy it and make it yours.` : 'Copy it and make it yours.',
      cta: 'See the trip',
      href: `/trips/${t.id}`,
      ...(t.coverUrl ? { photo: t.coverUrl } : { city: t.destination ?? t.title }),
    };
  });

  return (
    <Screen>
      <TripTabs active="home" intro="Where other travellers are going and how they plan it. Copy anything and make it yours." />

      <HomeSlider slides={slides} />

      {rest.length > 0 && (
        <Shelf title="More trips people love" hint="Copy any trip and make it yours" more={{ href: '/discover/trips', label: 'All trips' }}>
          {rest.map((trip) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={facts.get(trip.id)?.places[0] ?? ''} />
          ))}
        </Shelf>
      )}

      {lists.length > 0 && (
        <Shelf title="Lists travellers made" hint="Favourite spots, ranked and explained" more={{ href: '/discover/lists', label: 'All lists' }}>
          {lists.map((l) => (
            <ListCard key={l.id} list={l} showCity />
          ))}
        </Shelf>
      )}

      {days.length > 0 && (
        <Shelf title="Sample days" hint="One real day in a place, stop by stop" more={{ href: '/discover/days', label: 'All sample days' }}>
          {days.map((d) => (
            <DayPreview key={dayKey(d)} day={d} showCity />
          ))}
        </Shelf>
      )}

      <CitySection title="More ways to explore" note="Every way into other travellers’ plans, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
