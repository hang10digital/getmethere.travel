import { useState } from 'react';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { CityTabs } from '@/components/city-tabs';
import { CitySection } from '@/components/city-ui';
import { EventCard, eventsHref } from '@/components/event-ui';
import { GuideCard, guideEntries, HomeSlider, type Slide } from '@/components/home-feed';
import { CityCard, cityHref } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { findCities, type CityHit } from '@/lib/api';
import { upcoming as upcomingEvents, useEventsFor } from '@/lib/city-events';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Explore → Cities → Home, the page Cities opens on: a slider of three popular cities on different
 * continents, then popular cities, cities for the beach and for food, events coming up, written guides and
 * a door to every way in.
 *
 * One photo, one place: each city shows once on the page (a city photo is the city's cover), so a city in
 * the slider or an earlier row is left out of the rows after it.
 */

const DOORS: ToolLink[] = [
  { href: '/cities/all', icon: 'search', title: 'All cities', note: 'Search by name, country, month or what it’s good for.' },
  { href: '/discover', icon: 'calendar', title: 'Trips', note: 'Real itineraries you can copy and make your own.' },
  { href: '/discover/lists', icon: 'bookmark', title: 'Lists', note: 'Travellers’ favourite spots in each city.' },
  { href: '/discover/days', icon: 'sun', title: 'Sample days', note: 'One real day in a place, stop by stop.' },
  { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'A whole trip drafted in a minute.' },
  { href: '/resources', icon: 'info', title: 'Travel how-tos', note: 'Passports, insurance, money abroad and more.' },
];

const SHELF = 10;

export default function CitiesHomeScreen() {
  usePageMeta({ title: 'Cities: where travellers are going', description: 'Popular cities, the best cities for beaches and food, events coming up and written guides, from real trips.' });
  const [popular, setPopular] = useState<CityHit[]>([]);
  const [beach, setBeach] = useState<CityHit[]>([]);
  const [food, setFood] = useState<CityHit[]>([]);
  useLoad(async () => {
    const [p, b, f] = await Promise.all([findCities({}, 0, 30), findCities({ style: ['Beach'] }, 0, 30), findCities({ style: ['Food'] }, 0, 30)]);
    setPopular(p.cities);
    setBeach(b.cities);
    setFood(f.cities);
  }, 'cities-home');

  // Slider: the most popular city on each of three continents.
  const slid = popular.filter((c, i) => !c.continent || popular.findIndex((o) => o.continent === c.continent) === i).slice(0, 3);
  const seen = new Set(slid.map((c) => c.key));
  const take = (list: CityHit[]) => {
    const out = list.filter((c) => !seen.has(c.key)).slice(0, SHELF);
    out.forEach((c) => seen.add(c.key));
    return out;
  };
  const popularRow = take(popular);
  const beachRow = take(beach);
  const foodRow = take(food);
  const guides = guideEntries([...seen]).filter((g) => !seen.has(g.cityKey)).slice(0, SHELF);
  const { events } = useEventsFor(popular.slice(0, 8).map((c) => c.key));
  const soon = upcomingEvents(events, SHELF);

  const slides: Slide[] = slid.map((c) => ({
    key: `city-${c.key}`,
    kicker: `Popular city${c.continent ? ` · ${c.continent}` : ''}`,
    title: c.name,
    sub: c.hits.length ? `Travellers go for ${c.hits.slice(0, 3).join(', ').toLowerCase()}.` : `See what travellers do in ${c.name}.`,
    cta: `Explore ${c.name}`,
    href: cityHref(c),
    city: `${c.name}${c.country ? `, ${c.country}` : ''}`,
  }));

  return (
    <Screen>
      <CityTabs active="home" intro="Where travellers go and what they do there, from real trips." />

      <HomeSlider slides={slides} />

      {popularRow.length > 0 && (
        <Shelf title="Popular cities" hint="Where travellers are going" more={{ href: '/cities/all', label: 'All cities' }}>
          {popularRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {beachRow.length > 0 && (
        <Shelf title="Cities for the beach" hint="Where travellers spend their days by the water" more={{ href: '/cities/all', label: 'All cities' }}>
          {beachRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {foodRow.length > 0 && (
        <Shelf title="Cities for food" hint="Where eating is half the trip" more={{ href: '/cities/all', label: 'All cities' }}>
          {foodRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {soon.length > 0 && (
        <Shelf title="Happening soon" hint="Festivals and big events in popular cities" more={{ href: eventsHref(soon[0].cityKey), label: 'All events' }}>
          {soon.map((e) => (
            <EventCard key={e.id} event={e} cityName={popular.find((c) => c.key === e.cityKey)?.name ?? e.cityKey} />
          ))}
        </Shelf>
      )}

      {guides.length > 0 && (
        <Shelf title="Travel guides" hint="Written guides to cities and neighbourhoods">
          {guides.map((g) => (
            <GuideCard key={g.key} entry={g} />
          ))}
        </Shelf>
      )}

      <CitySection title="More ways to explore" note="Every way into our city guides, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
