import { useState } from 'react';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { WorldTabs } from '@/components/world-tabs';
import { CitySection, DayPreview } from '@/components/city-ui';
import { CountryTile } from '@/components/country-tile';
import { ListCard } from '@/components/list-ui';
import { EventCard, eventHref } from '@/components/event-ui';
import { GuideCard, guideEntries, HomeSlider, type Slide } from '@/components/home-feed';
import { CityCard, cityHref } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { findCities, type CityHit } from '@/lib/api';
import { nextDatesLabel, nextOccurrence, upcoming as upcomingEvents, useEventsFor, useWorldEvents } from '@/lib/city-events';
import { usePageMeta } from '@/lib/page-meta';
import { useCountries } from '@/lib/country-pages';
import { searchDays, searchLists } from '@/lib/discover-search';
import { guideHref } from '@/lib/page-links';
import { countryCover } from '@/lib/country-cover';
import { countryHref } from '@/lib/country-links';
import { guideFor, readingMinutes } from '@/lib/guides';
import { hasPickedPhoto, mixSlides, turn } from '@/lib/slide-rules';
import { MONTHS } from '@/lib/where-to-go';
import type { SampleDay } from '@/lib/discover';
import type { TravelList } from '@/lib/lists';
import { LookGroup } from '@/components/look-group';

/**
 * Discover → World → Home, the page World opens on: a slider that refreshes itself daily (slide-rules.ts):
 * cities that are good to go to this month, a big event starting soon, popular cities and countries taking
 * turns, and a written guide; then popular countries and country guides, popular cities, cities for the beach and for food,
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

  // Where to go this month (and next month, from the 15th): the where-to-go picks that have a city page.
  const now = new Date();
  const month = now.getMonth();
  const seasonMonths = now.getDate() >= 15 ? [month, (month + 1) % 12] : [month];
  const seasonPicks = seasonMonths.flatMap((m) => MONTHS[m].picks.map((p) => ({ ...p, month: MONTHS[m].label })));
  const seasonKeys = seasonPicks.map((p) => p.key).join('|');
  const [seasonCities, setSeasonCities] = useState<CityHit[]>([]);
  useLoad(async () => setSeasonCities((await findCities({ keys: seasonKeys.split('|') }, 0, 40)).cities), `world-season-${seasonKeys}`);

  // Slider: each kind takes turns day by day (slide-rules.ts), one slide per city.
  const seasonPool = seasonPicks.flatMap((p) => {
    const c = seasonCities.find((x) => x.key === p.key);
    return c && hasPickedPhoto(c.name) ? [{ c, why: p.why, month: p.month }] : [];
  });
  const seasonSlid = turn(seasonPool, 2, 3);
  const popularSlid = turn(popular.slice(0, 30).filter((c) => hasPickedPhoto(c.name) && !seasonSlid.some((x) => x.c.key === c.key)), 2, 7);
  const slid = [...seasonSlid.map((x) => x.c), ...popularSlid];
  const slidKeys = new Set(slid.map((c) => c.key));
  const { events: cityEvents } = useEventsFor(popular.slice(0, 8).map((c) => c.key));
  const { events: worldEvents } = useWorldEvents();
  // The world's big events first, then popular cities' own (each event once).
  // Events for the slider start within eight weeks.
  const eightWeeks = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 56).toISOString().slice(0, 10);
  const startsSoon = (e: (typeof worldEvents)[number]) => {
    const o = nextOccurrence(e);
    return !!o && o.start <= eightWeeks;
  };
  const eventPool = upcomingEvents([...worldEvents, ...cityEvents.filter((e) => e.fame >= 2 && !worldEvents.some((w) => w.id === e.id))], 12).filter((e) => !!e.photoUrl && startsSoon(e) && !slidKeys.has(e.cityKey));
  const eventSlid = turn(eventPool.slice(0, 6), 1, 11);
  const countrySlid = turn(countries.slice(0, 24).filter((c) => countryCover(c.code)), 1, 13);
  const guideSlid = turn(guideEntries().filter((g) => !g.areaKey && hasPickedPhoto(g.cityName) && !slidKeys.has(g.cityKey) && !eventSlid.some((e) => e.cityKey === g.cityKey)), 1, 17);
  const seen = new Set([...slidKeys, ...eventSlid.map((e) => e.cityKey), ...guideSlid.map((g) => g.cityKey)]);
  const take = (list: CityHit[]) => {
    const out = list.filter((c) => !seen.has(c.key)).slice(0, SHELF);
    out.forEach((c) => seen.add(c.key));
    return out;
  };
  const popularRow = take(popular);
  const beachRow = take(beach);
  const foodRow = take(food);
  const guides = guideEntries([...seen]).filter((g) => !seen.has(g.cityKey)).slice(0, SHELF);
  const soonAll = upcomingEvents([...worldEvents, ...cityEvents.filter((e) => !worldEvents.some((w) => w.id === e.id) && e.fame >= 2)], SHELF + 1);
  const soon = soonAll.filter((e) => !eventSlid.includes(e)).slice(0, SHELF);

  const citySlide = (c: CityHit, kicker: string, sub?: string): Slide => ({
    key: `city-${c.key}`,
    kicker,
    title: c.name,
    sub: sub ?? (c.hits.length ? `Travellers go for ${c.hits.slice(0, 3).join(', ').toLowerCase()}.` : `See what travellers do in ${c.name}.`),
    cta: `Explore ${c.name}`,
    href: cityHref(c),
    city: `${c.name}${c.country ? `, ${c.country}` : ''}`,
  });
  const slides: Slide[] = mixSlides([
    seasonSlid.map((x) => citySlide(x.c, `Good to go in ${x.month}${x.c.country ? ` · ${x.c.country}` : ''}`, x.why)),
    eventSlid.map((ev) => ({
      key: `event-${ev.id}`,
      kicker: `Coming up · ${nextDatesLabel(ev)}`,
      title: ev.name,
      sub: ev.summary,
      cta: 'See the event',
      href: eventHref(ev),
      photo: ev.photoUrl,
    })),
    popularSlid.map((c) => citySlide(c, `Popular city${c.continent ? ` · ${c.continent}` : ''}`)),
    countrySlid.map((c) => ({
      key: `country-${c.code}`,
      kicker: `Country to explore · ${c.continent}`,
      title: c.name,
      sub: `When to go, the cities travellers pick and what to know before you land.`,
      cta: `Explore ${c.name}`,
      href: countryHref(c.code),
      photo: countryCover(c.code)?.url,
    })),
    guideSlid.flatMap((g) => {
      const gd = guideFor(g.key, g.name);
      return gd ? [{ key: `guide-${g.key}`, kicker: `City guide · ${readingMinutes(gd.body)} min read`, title: gd.title, sub: gd.dek, cta: 'Read the guide', href: guideHref(g.cityKey, g.areaKey), city: g.cityName }] : [];
    }),
  ]);
  const slidCountries = new Set(countrySlid.map((c) => c.code));

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="home" intro="Countries and cities travellers go to, and what they do there, from real trips." />

      <HomeSlider slides={slides} />

      {countries.length > 0 && (
        <Shelf title="Popular countries" hint="Where travellers go most" more={{ href: '/world/countries', label: 'View all' }}>
          {countries.filter((c) => !slidCountries.has(c.code)).slice(0, 12).map((c) => (
            <CountryTile key={c.code} country={c} />
          ))}
        </Shelf>
      )}

      {popularRow.length > 0 && (
        <Shelf title="Popular cities" hint="Where travellers are going" more={{ href: '/world/cities', label: 'View all' }}>
          {popularRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {beachRow.length > 0 && (
        <Shelf title="Cities for the beach" hint="Where travellers spend their days by the water" more={{ href: '/world/cities', label: 'View all' }}>
          {beachRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {foodRow.length > 0 && (
        <Shelf title="Cities for food" hint="Where eating is half the trip" more={{ href: '/world/cities', label: 'View all' }}>
          {foodRow.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {soon.length > 0 && (
        <Shelf title="Happening soon" hint="The world’s biggest festivals, carnivals and seasons" more={{ href: '/world/events', label: 'View all' }}>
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
        <Shelf title="Lists travellers made" hint="Favourite spots, ranked and explained" more={{ href: '/world/lists', label: 'View all' }}>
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
      </LookGroup>
    </Screen>
  );
}
