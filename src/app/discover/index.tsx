import { ToolCards, type ToolLink } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { Shelf } from '@/components/shelf';
import { TripCard } from '@/components/trip-card';
import { TripTabs } from '@/components/trip-tabs';
import { Screen } from '@/components/ui';
import { useTripSearch } from '@/hooks/use-cities';
import { EMPTY_FILTERS } from '@/lib/explore';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Discover → Trips → Home, the page Discover opens on: a slider of the most-loved trips (to different
 * places), then more trips and a door to every way in (lists and sample days live under World).
 *
 * One photo, one place: a trip's cover is often its destination's photo, so each destination shows once
 * across the slider and the trips row.
 */

const DOORS: ToolLink[] = [
  { href: '/discover/trips', icon: 'calendar', title: 'All trips', note: 'Filter by place, length, month, budget and style.' },
  { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'Tell it where and when; get a whole trip in a minute.' },
  { href: '/world', icon: 'globe', title: 'World', note: 'Countries, cities, lists and sample days.' },
  { href: '/world/lists', icon: 'bookmark', title: 'Lists', note: 'Travellers’ favourite spots, now under World.' },
  { href: '/trips', icon: 'plane', title: 'My travel', note: 'Your own trips, plans and saved places.' },
];

const SHELF = 10;
const placeOf = (t: { destination?: string; title: string }) => (t.destination ?? t.title).split(',')[0].trim().toLowerCase();

export default function DiscoverHomeScreen() {
  usePageMeta({ title: 'Discover trips', description: 'Real trips you can copy and make your own, from travellers around the world.' });
  const { trips, facts } = useTripSearch({ filters: EMPTY_FILTERS, sort: 'popular' }, 24);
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

      <CitySection title="More ways to explore" note="Every way into other travellers’ plans, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
