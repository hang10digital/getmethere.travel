import { useState } from 'react';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { WorldTabs } from '@/components/world-tabs';
import { CitySection, DayPreview } from '@/components/city-ui';
import { CountryTile } from '@/components/country-tile';
import { ListCard } from '@/components/list-ui';
import { EventCard } from '@/components/event-ui';
import { GuideCard, guideEntries, HomeSlider, type Slide } from '@/components/home-feed';
import { CityCard, cityHref } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { findCities, type CityHit } from '@/lib/api';
import { upcoming as upcomingEvents, useEventsFor, useWorldEvents } from '@/lib/city-events';
import { usePageMeta } from '@/lib/page-meta';
import { useCountries } from '@/lib/country-pages';
import { searchDays, searchLists } from '@/lib/discover-search';
import type { SampleDay } from '@/lib/discover';
import type { TravelList } from '@/lib/lists';

/**
 * Discover → World → Home, the page World opens on: a slider of three popular cities on different
 * continents, then popular countries and country guides, popular cities, cities for the beach and for food,
 * events coming up, written guides, travellers' lists and sample days, and a door to every way in.
 *
 * One photo, one place: each city shows once on the page (a city photo is the city's cover), so a city in
 * the slider or an earlier row is left out of the rows after it.
 */

const DOORS: ToolLink[] = [
  { href: '/world/countries', icon: 'globe', title: 'Countries', note: 'When to go, cities, entry rules and money, country by country.' },
  { href: '/world/cities', icon: 'search', title: 'All cities', note: 'Search by name, country, month or what it’s good for.' },
  { href: '/world/events', icon: 'calendar', title: 'Events', note: 'The world’s biggest festivals and carnivals, with their next dates.' },
  { href: '/world/trips', icon: 'calendar', title: 'Trips', note: 'Real itineraries you can copy and make your own.' },
  { href: '/world/lists', icon: 'bookmark', title: 'Lists', note: 'Travellers’ favourite spots in each city.' },
  { href: '/world/days', icon: 'sun', title: 'Sample days', note: 'One real day in a place, stop by stop.' },
  { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'A whole trip drafted in a minute.' },
  { href: '/resources', icon: 'info', title: 'Travel how-tos', note: 'Passports, insurance, money abroad and more.' },
];

const SHELF = 10;

export default function CitiesHomeScreen() {
  usePageMeta({ title: 'Explore countries, cities and trips', description: 'Popular countries and cities, the best cities for beaches and food, events coming up, written guides, lists and sample days, from real trips.' });
  const { countries } = useCountries();
  const [lists, setLists] = useState<TravelList[]>([]);
  const [days, setDays] = useState<SampleDay[]>([]);
  useLoad(async () => {
    const [l, d] = await Promise.all([
      searchLists({ to: '', kinds: [], sizes: [], makers: [], types: [], sort: 'popular' }, 0, SHELF),
      searchDays({ to: '', styles: [], paces: [], months: [], who: [], budgets: [], times: [], sort: 'popular' }, 0, SHELF),
    ]);
    setLists(l.lists);
    setDays(d.days);
  }, 'world-home-library');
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
  const { events: cityEvents } = useEventsFor(popular.slice(0, 8).map((c) => c.key));
  const { events: worldEvents } = useWorldEvents();
  // The world's big events first, then popular cities' own (each event once).
  const soon = upcomingEvents([...worldEvents, ...cityEvents.filter((e) => !worldEvents.some((w) => w.id === e.id) && e.fame >= 2)], SHELF);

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
      <WorldTabs active="home" intro="Countries and cities travellers go to, and what they do there, from real trips." />

      <HomeSlider slides={slides} />

      {countries.length > 0 && (
        <Shelf title="Popular countries" hint="Where travellers go most" more={{ href: '/world/countries', label: 'All countries' }}>
          {countries.slice(0, 12).map((c) => (
            <CountryTile key={c.code} country={c} />
          ))}
        </Shelf>
      )}

      {popularRow.length > 0 && (
        <Shelf title="Popular cities" hint="Where travellers are going" more={{ href: '/world/cities', label: 'All cities' }}>
          {popularRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {beachRow.length > 0 && (
        <Shelf title="Cities for the beach" hint="Where travellers spend their days by the water" more={{ href: '/world/cities', label: 'All cities' }}>
          {beachRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {foodRow.length > 0 && (
        <Shelf title="Cities for food" hint="Where eating is half the trip" more={{ href: '/world/cities', label: 'All cities' }}>
          {foodRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {soon.length > 0 && (
        <Shelf title="Happening soon" hint="The world’s biggest festivals, carnivals and seasons" more={{ href: '/world/events', label: 'All events' }}>
          {soon.map((e) => (
            <EventCard key={e.id} event={e} cityName={popular.find((c) => c.key === e.cityKey)?.name ?? e.cityName} showPlace />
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

      {lists.length > 0 && (
        <Shelf title="Lists travellers made" hint="Favourite spots, ranked and explained" more={{ href: '/world/lists', label: 'All lists' }}>
          {lists.map((l) => (
            <ListCard key={l.id} list={l} showCity />
          ))}
        </Shelf>
      )}

      {days.length > 0 && (
        <Shelf title="Sample days" hint="One real day in a place, stop by stop" more={{ href: '/world/days', label: 'All sample days' }}>
          {days.map((d) => (
            <DayPreview key={`${d.cityKey}|${d.id}`} day={d} showCity />
          ))}
        </Shelf>
      )}

      <CitySection title="More ways to explore" note="Every way into our country and city guides, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
