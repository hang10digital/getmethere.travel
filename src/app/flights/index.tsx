import type { Href } from 'expo-router';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { FlightTabs } from '@/components/flight-tabs';
import { AirlineTile, AirportTile } from '@/components/guide-tiles';
import { HomeSlider, HowtoCard, type Slide } from '@/components/home-feed';
import { NewsTiles, newsCoverUrl } from '@/components/news-ui';
import { Shelf } from '@/components/shelf';
import { Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { airlineInfo } from '@/lib/airline-guide';
import { airportInfo } from '@/lib/airport-guide';
import { cityOf, isDream, money, SAMPLE_FLIGHT_DEALS } from '@/lib/deals';
import { originCode, useLiveFares } from '@/lib/fares';
import { NEWS, newsDate, newsPath } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { learnCover } from '@/lib/rewards-learn';
import { selectCurrentUser, useStore } from '@/lib/store';
import { howtoById, howtoPath, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/**
 * Explore → Flights → Home, the page Flights opens on: a slider (the best fares from home, a comparison,
 * the latest airline news), then rows for more deals, airline comparisons, airline and airport news,
 * flying how-tos, popular airports and airlines, and a door to every Flights tab.
 *
 * One photo, one place: whatever the slider shows is left out of the rows below it.
 */

const DOORS: ToolLink[] = [
  { href: '/flights/deals', icon: 'trending', title: 'Flight deals', note: 'Cheap fares from your home airport.' },
  { href: '/flights/search', icon: 'search', title: 'Search flights', note: 'Every flight on a route and date.' },
  { href: '/flights/points', icon: 'gift', title: 'Flights on points', note: 'Award trips where points go furthest.' },
  { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Which lounges your cards and status open.' },
  { href: '/flights/airports', icon: 'globe', title: 'Airport guides', note: 'Terminals, security and getting into town.' },
  { href: '/flights/airlines', icon: 'plane', title: 'Airline guides', note: 'Cabins, bags, Wi-Fi and loyalty, airline by airline.' },
];

const SLIDE_GUIDE = 'sports-gear-by-airline';
const FLYING = ['carry-on-rules', 'flight-delays-and-cancellations', 'lost-luggage', 'precheck-global-entry-clear', 'jet-lag'];
const AIRPORTS = ['LAX', 'JFK', 'SFO', 'ORD', 'ATL', 'SAN'];
const AIRLINES = ['AA', 'UA', 'DL', 'WN', 'AS', 'B6'];

export default function FlightsHomeScreen() {
  usePageMeta({ title: 'Flights: deals, airline comparisons and news', description: 'Cheap fares from your home airport, airline bag fees and legroom compared, flying news, and guides to airports, airlines and lounges.' });
  const user = useStore(selectCurrentUser);
  const fares = useLiveFares(originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? '');
  const live = fares.available && fares.deals.length > 0;
  const deals = (live ? fares.deals : SAMPLE_FLIGHT_DEALS).slice(0, 12);
  const from = live ? fares.originCity?.split(',')[0] : undefined;
  const dreams = user?.dreamDestinations ?? [];

  // Slider: two deals to different cities; the row has one deal per other city, so no city photo shows twice.
  const picked = deals.filter((d, i) => deals.findIndex((o) => cityOf(o) === cityOf(d)) === i).slice(0, 2);
  const rest = deals.filter((d, i) => deals.findIndex((o) => cityOf(o) === cityOf(d)) === i && !picked.includes(d));
  const guide = howtoById(SLIDE_GUIDE);
  const news = NEWS.filter((n) => n.tags.some((t) => t === 'airlines' || t === 'airports' || t === 'rules'));
  const compare = TRAVEL_HOWTOS.filter((h) => h.group === 'compare' && h.id !== SLIDE_GUIDE);
  const flying = FLYING.map((id) => howtoById(id)).filter((h) => !!h);

  const slides: Slide[] = [
    ...picked.map(
      (d): Slide => ({
        key: `deal-${d.id}`,
        kicker: `Flight deal from ${d.fromCity}`,
        title: `${cityOf(d)} from ${money(d.price)}`,
        sub: `${d.stops === 0 ? 'Nonstop' : d.stops === 1 ? 'One stop' : `${d.stops} stops`} on ${d.airline}, ${d.return ? 'round trip' : 'one way'}.`,
        cta: 'See flight deals',
        href: '/flights/deals',
        city: `${cityOf(d)}, ${d.country}`,
      }),
    ),
    ...(guide
      ? [{ key: `guide-${guide.id}`, kicker: 'Compare airlines', title: guide.title, sub: guide.blurb, cta: 'Read the comparison', href: howtoPath(guide) as Href, photo: learnCover(guide, 1280) }]
      : []),
    ...news.slice(0, 1).map((n): Slide => ({ key: `news-${n.id}`, kicker: `Flying news · ${newsDate(n)}`, title: n.title, sub: n.summary, cta: 'Read more', href: newsPath(n) as Href, photo: newsCoverUrl(n, 1280) })),
  ];

  const airports = AIRPORTS.map((c) => airportInfo(c)).filter((a) => !!a);
  const airlines = AIRLINES.map((c) => airlineInfo(c)).filter((a) => !!a);

  return (
    <Screen>
      <FlightTabs active="home" intro="The best fares from home, airlines compared and what’s new in flying." />

      <HomeSlider slides={slides} />

      {rest.length ? (
        <Shelf title={from ? `More deals from ${from}` : 'More flight deals'} hint={live ? undefined : 'Sample fares for now'} more={{ href: '/flights/deals', label: 'All deals' }}>
          {rest.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} />
          ))}
        </Shelf>
      ) : null}

      <Shelf title="Compare airlines" hint="Bag fees, legroom, basic fares and more, side by side" more={{ href: '/resources?show=compare', label: 'All comparisons' }}>
        {compare.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      {news.length > 1 ? (
        <CitySection title="Airline and airport news" note="Rule changes and airline news, with what to do about them." more={{ href: '/resources?show=news', label: 'All travel news' }}>
          <NewsTiles posts={news.slice(1)} max={3} />
        </CitySection>
      ) : null}

      <Shelf title="Before you fly" hint="Carry-on rules, delays, lost bags and jet lag" more={{ href: '/resources?show=howtos', label: 'All how-tos' }}>
        {flying.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      <CitySection title="Popular airports" note="Terminals, security, lounges and getting into town." more={{ href: '/flights/airports', label: 'All airports' }}>
        <Grid minWidth={260} max={3} rowGap={Spacing.three}>
          {airports.map((a) => (
            <AirportTile key={a.code} a={a} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Airline guides" note="Cabins, bags, Wi-Fi and loyalty for each airline." more={{ href: '/flights/airlines', label: 'All airlines' }}>
        <Grid minWidth={260} max={3} rowGap={Spacing.three}>
          {airlines.map((a) => (
            <AirlineTile key={a.code} a={a} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Explore flights" note="Every Flights tab, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
