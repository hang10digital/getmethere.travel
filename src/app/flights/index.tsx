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
import { airlineHref, airlineInfo, airlinePhoto, allianceLabel } from '@/lib/airline-guide';
import { AIRLINE_FULL } from '@/lib/airline-guide-full';
import { airportHref, airportInfo, airportPhoto, commonsUrl, guideCodes } from '@/lib/airport-guide';
import { cityOf, isDream, money, SAMPLE_FLIGHT_DEALS } from '@/lib/deals';
import { originCode, useLiveFares } from '@/lib/fares';
import { NEWS, newsDate, newsPath } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { learnCover } from '@/lib/rewards-learn';
import { freshNews, mixSlides, sharpFirst, turn } from '@/lib/slide-rules';
import { selectCurrentUser, useStore } from '@/lib/store';
import { howtoById, howtoPath, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/**
 * Explore → Flights → Home, the page Flights opens on: a slider that refreshes itself daily (slide-rules.ts):
 * fares from home, an airline comparison, recent flying news, and a full airport and airline guide taking
 * turns; then rows for more deals, airline comparisons, airline and airport news,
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

const FLYING = ['carry-on-rules', 'flight-delays-and-cancellations', 'lost-luggage', 'precheck-global-entry-clear', 'jet-lag'];
// A spare at the end of each list fills in when the slider is showing one of the six.
const AIRPORTS = ['LAX', 'JFK', 'SFO', 'ORD', 'ATL', 'SAN', 'SEA'];
const AIRLINES = ['AA', 'UA', 'DL', 'WN', 'AS', 'B6', 'HA'];

export default function FlightsHomeScreen() {
  usePageMeta({ title: 'Flights: deals, airline comparisons and news', description: 'Cheap fares from your home airport, airline bag fees and legroom compared, flying news, and guides to airports, airlines and lounges.' });
  const user = useStore(selectCurrentUser);
  const fares = useLiveFares(originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? '');
  const live = fares.available && fares.deals.length > 0;
  const deals = (live ? fares.deals : SAMPLE_FLIGHT_DEALS).slice(0, 12);
  const from = live ? fares.originCity?.split(',')[0] : undefined;
  const dreams = user?.dreamDestinations ?? [];

  // Slider: every kind takes turns day by day (slide-rules.ts). Whatever it shows is left out of the rows.
  const oneEach = deals.filter((d, i) => deals.findIndex((o) => cityOf(o) === cityOf(d)) === i);
  const picked = turn(sharpFirst(oneEach, cityOf, 2).slice(0, 8), 2, 1);
  const rest = oneEach.filter((d) => !picked.includes(d));
  const news = NEWS.filter((n) => n.tags.some((t) => t === 'airlines' || t === 'airports' || t === 'rules'));
  const newsSlid = freshNews(news, 30).slice(0, 1);
  const compareAll = TRAVEL_HOWTOS.filter((h) => h.group === 'compare');
  const guideSlid = turn(compareAll, 1, 5);
  const compare = compareAll.filter((h) => !guideSlid.includes(h));
  const flying = FLYING.map((id) => howtoById(id)).filter((h) => !!h);
  const airportSlid = turn(guideCodes().filter((c) => airportInfo(c)?.fullGuide && airportPhoto(c)), 1, 9);
  const airlineSlid = turn(Object.keys(AIRLINE_FULL).filter((c) => airlineInfo(c) && airlinePhoto(c)), 1, 15);

  const slides: Slide[] = mixSlides([
    picked.map(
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
    guideSlid.map((g): Slide => ({ key: `guide-${g.id}`, kicker: 'Compare airlines', title: g.title, sub: g.blurb, cta: 'Read the comparison', href: howtoPath(g) as Href, photo: learnCover(g, 1280) })),
    newsSlid.map((n): Slide => ({ key: `news-${n.id}`, kicker: `Flying news · ${newsDate(n)}`, title: n.title, sub: n.summary, cta: 'Read more', href: newsPath(n) as Href, photo: newsCoverUrl(n, 1280) })),
    airportSlid.flatMap((c): Slide[] => {
      const a = airportInfo(c)!;
      const ph = airportPhoto(c)!;
      return [{ key: `airport-${c}`, kicker: `Airport guide · ${c}`, title: a.name, sub: a.summary ?? `Terminals, security, lounges and getting into ${a.city}.`, cta: 'Read the guide', href: airportHref(c), photo: commonsUrl(ph, 1280) }];
    }),
    airlineSlid.flatMap((c): Slide[] => {
      const a = airlineInfo(c)!;
      return [{ key: `airline-${c}`, kicker: `Airline guide${a.alliance ? ` · ${allianceLabel(a.alliance)}` : ''}`, title: a.name, sub: a.summary ?? 'Cabins, bags, Wi-Fi and loyalty, all in one place.', cta: 'Read the guide', href: airlineHref(c), photo: airlinePhoto(c)!.url }];
    }),
  ]);

  const airports = AIRPORTS.filter((c) => !airportSlid.includes(c)).map((c) => airportInfo(c)).filter((a) => !!a).slice(0, 6);
  const airlines = AIRLINES.filter((c) => !airlineSlid.includes(c)).map((c) => airlineInfo(c)).filter((a) => !!a).slice(0, 6);

  return (
    <Screen>
      <FlightTabs active="home" intro="The best fares from home, airlines compared and what’s new in flying." />

      <HomeSlider slides={slides} />

      {rest.length ? (
        <Shelf title={from ? `More deals from ${from}` : 'More flight deals'} more={{ href: '/flights/deals', label: 'View all' }}>
          {rest.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} />
          ))}
        </Shelf>
      ) : null}

      <Shelf title="Compare airlines" hint="Bag fees, legroom, basic fares and more, side by side" more={{ href: '/resources/compare', label: 'View all' }}>
        {compare.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      {news.filter((n) => !newsSlid.includes(n)).length ? (
        <CitySection title="Airline and airport news" note="Rule changes and airline news, with what to do about them." more={{ href: '/resources/news', label: 'All travel news' }}>
          <NewsTiles posts={news.filter((n) => !newsSlid.includes(n))} max={3} />
        </CitySection>
      ) : null}

      <Shelf title="Before you fly" hint="Carry-on rules, delays, lost bags and jet lag" more={{ href: '/resources/how-tos', label: 'All how-tos' }}>
        {flying.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      <CitySection title="Popular airports" note="Terminals, security, lounges and getting into town." more={{ href: '/flights/airports', label: 'View all' }}>
        <Grid minWidth={260} max={3} rowGap={Spacing.three}>
          {airports.map((a) => (
            <AirportTile key={a.code} a={a} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Airline guides" note="Cabins, bags, Wi-Fi and loyalty for each airline." more={{ href: '/flights/airlines', label: 'View all' }}>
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
