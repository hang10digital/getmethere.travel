import { Link, Redirect, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { EventCard, eventHref, eventsHref } from '@/components/event-ui';
import { guideHref } from '@/components/guide-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { IdeaIconRow } from '@/components/home-cards';
import { AskBox } from '@/components/ask-box';
import { GuideCard, guideEntries, HomeSlider, HowtoCard, NewsCard, QuickDoors, TripStrip, type Slide } from '@/components/home-feed';
import { CityCard, PlacePhoto } from '@/components/place-card';
import { PublicHome } from '@/components/home-public';
import { BonusCard } from '@/components/bonus-card';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { WelcomeCard } from '@/components/welcome-ui';
import { localToday } from '@/components/today-view';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { findCities, loadHomePool, loadItemsFor, loadMyTrips, loadPeople, type CityHit } from '@/lib/api';
import { cityKeyOf } from '@/lib/discover';
import { nextDatesLabel, upcoming as upcomingEvents, useEventsFor } from '@/lib/city-events';
import { cityOf, fromNearHome, isDream, money, percentOff, SAMPLE_FLIGHT_DEALS } from '@/lib/deals';
import { curatedCover } from '@/lib/city-photos';
import { originCode, useLiveFares } from '@/lib/fares';
import { guideFor, readingMinutes } from '@/lib/guides';
import { tripStage, type TripStage } from '@/lib/trip-stage';
import type { TripFacts } from '@/lib/explore';
import {
  citiesForStyles,
  dreamWords,
  exploreStyles,
  greeting,
  homeOf,
  savedIdeas,
  suggestPeople,
  tripsFromHome,
  tripsToDreams,
  tripsYouMayLike,
  upcomingTrips,
} from '@/lib/home';
import {
  selectAuthReady,
  selectCurrentUser,
  selectFollowingIds,
  selectMyTrips,
  useStore,
  type State,
} from '@/lib/store';
import type { ItineraryItem, Trip, User } from '@/lib/types';
import { usePageMeta } from '@/lib/page-meta';
import { NEWS } from '@/lib/news-data';
import { liveBonuses } from '@/lib/transfer-bonuses';
import { TRAVEL_HOWTOS } from '@/lib/travel-howtos';

const selectAllItems = (s: State) => s.items;
const selectAllUsers = (s: State) => s.users;
const selectAllTrips = (s: State) => s.trips;
const SHELF_MAX = 8;

/** A seeded shuffle (same seed, same order): Home gets a fresh order each visit, steady while the page is open. */
function shuffled<T>(list: T[], seed: number): T[] {
  let x = Math.floor(seed * 2147483646) + 1;
  const rand = () => ((x = (x * 48271) % 2147483647) - 1) / 2147483646;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Home for signed-in travellers: the trip they're on or going on next, then public trips and cities
 * picked from their profile (where they live, where they dream of going, how they like to travel),
 * and the ideas they've saved. Signed-out visitors get PublicHome (no personal rows).
 */
export default function HomeScreen() {
  usePageMeta({ title: 'Plan trips, copy real itineraries, find flight deals', description: 'A free trip planner: city guides, places to see and eat, real itineraries from travellers you can copy, flight deals and hotel prices. Plan with friends and keep every booking in one place.' });
  const params = useLocalSearchParams<{ view?: string }>();
  const phoneHome = useWindowDimensions().width < 640;
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const myTrips = useStore(selectMyTrips);
  const items = useStore(selectAllItems);
  const users = useStore(selectAllUsers);
  const allTrips = useStore(selectAllTrips);
  const followingIds = useStore(selectFollowingIds);
  // A new pick on each visit; the same one while the page stays open.
  const [seed] = useState(() => Math.random());

  // The public trips and cities Home picks from, found by Explore's search (not every public trip).
  const [pool, setPool] = useState<{ ids: string[]; facts: Map<string, TripFacts> }>({ ids: [], facts: new Map() });
  const [cities, setCities] = useState<CityHit[]>([]);
  const poolKey = user ? JSON.stringify([user.id, followingIds, user.homeCity, user.homeAirport, user.dreamDestinations, user.travelStyles]) : '';
  useLoad(async () => {
    if (!user) return;
    const styles = exploreStyles(user.travelStyles);
    const [p, c] = await Promise.all([
      loadHomePool(user, followingIds, homeOf(user), (user.dreamDestinations ?? []).flatMap(dreamWords), styles),
      styles.length ? findCities({ style: styles }, 0, 40) : Promise.resolve({ cities: [] as CityHit[], total: 0 }),
    ]);
    setPool({ ids: p.trips.map((t) => t.id), facts: p.facts });
    setCities(c.cities);
  }, poolKey);
  const publicTrips = useMemo(() => {
    const byId = new Map(allTrips.map((t) => [t.id, t]));
    return pool.ids.map((id) => byId.get(id)).filter((t): t is Trip => !!t && t.visibility === 'public');
  }, [allTrips, pool]);
  useLoad(loadMyTrips, user?.id ?? '');
  const myIds = myTrips.map((t) => t.id).join(',');
  useLoad(() => loadItemsFor(myTrips.map((t) => t.id)), user ? myIds : '');
  // Full profiles of everyone with a public trip (and everyone you follow), for "travellers to follow".
  const peopleIds = [...new Set([...publicTrips.map((t) => t.ownerId), ...followingIds])].sort();
  useLoad(() => loadPeople(peopleIds), user ? peopleIds.join(',') : '');
  const [followError, setFollowError] = useState<string | null>(null);

  // Fares from home (the server picks the nearest airport when there's no home set).
  const fares = useLiveFares(originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? '');
  // Events near home and in the places your trips go.
  const homeKey = cityKeyOf(user?.homeCity);
  const tripCityKeys = myTrips.map((t) => cityKeyOf(t.destination)).filter((k): k is string => !!k);
  const eventCityKeys = [...new Set([homeKey, ...tripCityKeys].filter((k): k is string => !!k))];
  const { events } = useEventsFor(eventCityKeys);

  const today = localToday();
  const facts = pool.facts;

  if (!authReady) return null;
  // Old Discover links (/?view=places) go to Discover. Signed-out visitors get the public front page.
  if (params.view) return <Redirect href={{ pathname: '/world/trips', params: { view: params.view } }} />;
  if (!user)
    return (
      <Screen>
        <PublicHome />
      </Screen>
    );

  const mine = new Set(myTrips.map((t) => t.id));
  // Other people's trips only, and not ones you've already copied.
  const copied = new Set(myTrips.map((t) => t.copiedFromId).filter(Boolean));
  const others = publicTrips.filter((t) => !mine.has(t.id) && !copied.has(t.id));
  // Each trip shows in one row only: the first one it fits.
  const shown = new Set<string>();
  const take = <T,>(list: T[], id: (x: T) => string) => {
    const out = list.filter((x) => !shown.has(id(x))).slice(0, SHELF_MAX);
    out.forEach((x) => shown.add(id(x)));
    return out;
  };

  const upcoming = upcomingTrips(myTrips, today);
  const stages = new Map<string, TripStage>(myTrips.map((t) => [t.id, tripStage(t, items, today)]));
  const ideas = savedIdeas(upcoming, items).slice(0, SHELF_MAX);

  const followed = followingIds.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const friendsTrips = take(
    others.filter((t) => followingIds.includes(t.ownerId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    (t) => t.id,
  );

  const dreams = user.dreamDestinations ?? [];
  const dreamTrips = take(dreams.length ? tripsToDreams(dreams, others, facts) : [], (x) => x.trip.id);
  const home = homeOf(user);
  const fromHome = home ? tripsFromHome(home, others, facts) : null;
  const homeTrips = fromHome ? take(fromHome.trips, (t) => t.id) : [];
  const mayLike = take(tripsYouMayLike(user, others, facts, followingIds), (x) => x.trip.id);

  const publicOwners = new Set(publicTrips.map((t) => t.ownerId));
  const suggestions = suggestPeople(user, users.filter((u) => publicOwners.has(u.id)), followingIds, home).slice(0, SHELF_MAX);

  // Cities you're already going to don't need suggesting.
  const going = new Set(
    items
      .filter((i) => mine.has(i.tripId))
      .map((i) => cityKeyOf(i.category === 'travel' ? i.details.to : i.details.location))
      .filter((k): k is string => !!k),
  );
  const styles_ = exploreStyles(user.travelStyles);
  const styleCities = citiesForStyles(styles_, cities, going).slice(0, SHELF_MAX);
  const profileGaps = !dreams.length || !home || !styles_.length;

  // Fares: real ones from home when the server has them, else the sample deals that leave from near home.
  const nearHome = SAMPLE_FLIGHT_DEALS.filter((d) => fromNearHome(user, d));
  const dealPool = fares.available && fares.deals.length ? fares.deals : nearHome.length ? nearHome : SAMPLE_FLIGHT_DEALS;
  const dealsRanked = [...dealPool]
    .sort(
      (a, b) =>
        Number(isDream(dreams, b.toCity, b.country)) - Number(isDream(dreams, a.toCity, a.country)) ||
        percentOff(b.price, b.usual) - percentOff(a.price, a.usual) ||
        a.price - b.price,
    )
    .slice(0, SHELF_MAX * 2);
  // Keep the best-fitting half guaranteed in the pool, but show a different mix each visit.
  const deals = shuffled(dealsRanked, seed + 0.11).slice(0, SHELF_MAX);
  const dealsFrom = fares.available && fares.deals.length ? fares.originCity : home?.label;
  const soonPool = upcomingEvents(events, SHELF_MAX * 2);
  // The nearest few always show; the rest of the row is a different pick each visit.
  const soon = [...soonPool.slice(0, 3), ...shuffled(soonPool.slice(3), seed + 0.22)].slice(0, SHELF_MAX);
  const eventPlaces = [...new Set(soon.map((e) => titleCase(e.cityKey)))];
  // Guides for your cities lead; the rest rotate.
  const guidePool = guideEntries(eventCityKeys);
  const yours = guidePool.filter((g) => eventCityKeys.includes(g.cityKey));
  const guides = [...shuffled(yours, seed + 0.33), ...shuffled(guidePool.filter((g) => !eventCityKeys.includes(g.cityKey)), seed + 0.44)].slice(0, SHELF_MAX);
  const howtos = shuffled(TRAVEL_HOWTOS, seed + 0.99).slice(0, SHELF_MAX);

  // The slider: one of each kind of thing worth a look, so it reads like a front page and not like My travel.
  // Candidates of each kind; one or two of each are picked fresh on every visit, never the same city twice.
  const guideSlides: Slide[] = shuffled(guides, seed + 0.55).slice(0, 3).flatMap((g) => {
    const gd = guideFor(g.key, g.name);
    return gd
      ? [{
          key: `guide-${g.key}`,
          kicker: `${g.areaKey ? 'Neighbourhood guide' : 'City guide'} · ${readingMinutes(gd.body)} min read`,
          title: gd.title,
          sub: gd.dek,
          cta: 'Read the guide',
          href: guideHref(g.cityKey, g.areaKey),
          city: g.cityName,
        } as Slide]
      : [];
  });
  const eventSlides: Slide[] = shuffled(soonPool.slice(0, 8), seed + 0.66).slice(0, 2).map((ev) => ({
    key: `event-${ev.id}`,
    kicker: `Happening soon in ${titleCase(ev.cityKey)} · ${nextDatesLabel(ev)}`,
    title: ev.name,
    sub: ev.summary,
    cta: 'See the event',
    href: eventHref(ev),
    photo: ev.photoUrl,
    city: titleCase(ev.cityKey),
  }));
  const dealSlides: Slide[] = shuffled(dealsRanked.slice(0, 8), seed + 0.77).slice(0, 2).map((deal) => {
    const off = percentOff(deal.price, deal.usual);
    return {
      key: `deal-${deal.id}`,
      kicker: `Flight deal from ${deal.fromCity}${off ? ` · ${off}% off` : ''}`,
      title: `${cityOf(deal)} from ${money(deal.price)}`,
      sub: `${deal.stops === 0 ? 'Nonstop' : deal.stops === 1 ? 'One stop' : `${deal.stops} stops`} on ${deal.airline}, ${deal.return ? 'round trip' : 'one way'}. Fares like this don't last long.`,
      cta: 'See flight deals',
      href: '/flights/deals' as const,
      city: `${cityOf(deal)}, ${deal.country}`,
    };
  });
  const likedPool = [
    ...mayLike.map((x) => ({ trip: x.trip, note: `Trip you may like · ${x.why}` })),
    ...dreamTrips.map((x) => ({ trip: x.trip, note: `To your dream list · ${x.dream}` })),
  ];
  const tripSlides: Slide[] = shuffled(likedPool, seed + 0.88).slice(0, 2).map((liked) => {
    const f = facts.get(liked.trip.id);
    return {
      key: `trip-${liked.trip.id}`,
      kicker: liked.note,
      title: liked.trip.title,
      sub: f?.places.length ? `Through ${listOf(f.places.slice(0, 4))}. Copy it and make it yours.` : 'Copy it and make it yours.',
      cta: 'See the trip',
      href: `/trips/${liked.trip.id}` as const,
      photo: liked.trip.coverUrl,
      city: liked.trip.destination || f?.places[0],
    };
  });
  const aiSlide: Slide = {
    key: 'ai',
    kicker: 'AI Planner',
    title: 'Say where. Get a whole trip.',
    sub: 'Tell it the place, the dates and what you like. You get days, stays and things to do you can change, then save as a trip.',
    cta: 'Plan with AI',
    href: '/trips/ai',
    photo: curatedCover(['kyoto', 'lisbon', 'san-diego', 'paris'].find((k) => curatedCover(k)) ?? 'kyoto')?.url,
  };
  // Interleave the kinds (first of each, then the seconds), mix the order, and keep one slide per city.
  const firsts = shuffled([guideSlides[0], eventSlides[0], dealSlides[0], tripSlides[0]].filter((x): x is Slide => !!x), seed + 0.99);
  const seconds = shuffled([guideSlides[1], eventSlides[1], dealSlides[1], tripSlides[1], guideSlides[2]].filter((x): x is Slide => !!x), seed + 0.123);
  const seenCity = new Set<string>();
  const slides: Slide[] = [...firsts, aiSlide, ...seconds]
    .filter((sl) => {
      const k = cityKeyOf(sl.city?.split(',')[0]) ?? sl.key;
      if (seenCity.has(k)) return false;
      seenCity.add(k);
      return true;
    })
    .slice(0, 6);

  const peopleToFollow = suggestions.length > 0 && (
    <Shelf title={followed.length ? 'More travellers to follow' : 'Travellers to follow'} hint="Their trips will show up here">
      {suggestions.map(({ person, why }) => (
        <PersonCard key={person.id} person={person} why={why} onError={setFollowError} />
      ))}
    </Shelf>
  );

  return (
    <Screen>
      {/* Phones: no greeting or date, so the slider starts right under the header. */}
      {phoneHome ? null : (
        <View style={s.hello}>
          <ThemedText type="subtitle" style={{ fontSize: 26, lineHeight: 32 }}>
            {greeting()}, {user.name.split(' ')[0]}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {todayLabel(today)}
          </ThemedText>
        </View>
      )}

      {/* Phones: the slider runs up to the header, so Finish setting up goes under it. */}
      {phoneHome ? null : <WelcomeCard />}

      <HomeSlider slides={slides} bleedTop={phoneHome} />

      {phoneHome ? <WelcomeCard /> : null}

      <QuickDoors />

      <AskBox />

      <View style={{ gap: Spacing.three }}>
        <View style={s.headRow}>
          <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
            Your trips
          </ThemedText>
          <Link href="/trips">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              My travel →
            </ThemedText>
          </Link>
        </View>
        {upcoming.length ? (
          <TripStrip trips={upcoming} items={items} today={today} stages={stages} />
        ) : (
          <Link href="/trips/new" asChild>
            <Pressable style={s.empty}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                + Plan your next trip
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Or copy one of the trips below and make it yours.
              </ThemedText>
            </Pressable>
          </Link>
        )}
      </View>

      {deals.length > 0 && (
        <Shelf title={dealsFrom ? `Flight deals from ${dealsFrom.split(',')[0]}` : 'Flight deals'} more={{ href: '/flights/deals', label: 'View all' }}>
          {deals.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} />
          ))}
        </Shelf>
      )}

      {soon.length > 0 && (
        <Shelf title="Happening soon" hint={eventPlaces.join(' · ')} more={{ href: eventsHref(soon[0].cityKey), label: 'View all' }}>
          {soon.map((e) => (
            <EventCard key={e.id} event={e} cityName={titleCase(e.cityKey)} />
          ))}
        </Shelf>
      )}

      {ideas.length > 0 && (
        <Shelf title="Ideas you've saved" hint="Not on a day yet">
          {ideas.map(({ item, trip }) => (
            <Idea key={item.id} item={item} trip={trip} />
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

      <Shelf title="Travel how-tos" hint="Insurance, passports, bag fees, money abroad and more" more={{ href: '/resources', label: 'View all' }}>
        {howtos.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      <Shelf title="Travel news" hint="Rule changes, airline news and points moves, with sources" more={{ href: '/resources/news', label: 'View all' }}>
        {NEWS.slice(0, 6).map((n) => (
          <NewsCard key={n.id} post={n} />
        ))}
      </Shelf>

      {liveBonuses().length > 0 && (
        <Shelf title="Points bonuses right now" hint="Extra points for moving card points to an airline or hotel" more={{ href: '/rewards', label: 'Rewards' }}>
          {liveBonuses().map((b) => (
            <BonusCard key={`${b.from}-${b.to}`} b={b} />
          ))}
        </Shelf>
      )}

      <ErrorText message={followError} />
      {followed.length > 0 && (
        <Shelf title="People you follow" itemWidth={96}>
          {followed.map((p) => (
            <Friend key={p.id} person={p} trips={others.filter((t) => t.ownerId === p.id).length} />
          ))}
        </Shelf>
      )}

      {friendsTrips.length > 0 && (
        <Shelf title="From people you follow">
          {friendsTrips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </Shelf>
      )}

      {!followed.length && peopleToFollow}

      {dreamTrips.length > 0 && (
        <Shelf title="To your dream destinations" hint={dreams.join(' · ')}>
          {dreamTrips.map(({ trip, dream }) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={dream} />
          ))}
        </Shelf>
      )}

      {fromHome && homeTrips.length > 0 && (
        <Shelf title={fromHome.title}>
          {homeTrips.map((trip) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={tripNote(facts.get(trip.id))} />
          ))}
        </Shelf>
      )}

      {mayLike.length > 0 && (
        <Shelf title="Trips you may like" more={{ href: '/world/trips', label: 'View all' }}>
          {mayLike.map(({ trip, why }) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={why} />
          ))}
        </Shelf>
      )}

      {styleCities.length > 0 && (
        <Shelf title={`Cities for ${listOf(styles_.map((x) => x.toLowerCase()))}`} more={{ href: '/world/cities', label: 'View all' }}>
          {styleCities.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {followed.length > 0 && peopleToFollow}

      {profileGaps && (
        <ThemedText type="small" themeColor="textSecondary">
          {!home ? 'Add your home city' : !dreams.length ? 'Add your dream destinations' : 'Add your travel styles'} to see more trips picked for you.{' '}
          <Link href="/settings/profile">
            <ThemedText type="small" style={{ color: Accent }}>
              Edit profile
            </ThemedText>
          </Link>
        </ThemedText>
      )}
    </Screen>
  );
}

/** Someone you follow: their photo and first name. */
function Friend({ person, trips }: { person: User; trips: number }) {
  return (
    <Link href={`/people/${person.id}`} asChild>
      <Pressable style={s.friend} accessibilityLabel={person.name}>
        <Avatar user={person} size={72} />
        <ThemedText type="smallBold" numberOfLines={1}>
          {person.name.split(' ')[0]}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {trips} {trips === 1 ? 'trip' : 'trips'}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A traveller you might follow: photo, name, why, and a Follow button. */
function PersonCard({ person, why, onError }: { person: User; why: string; onError: (m: string) => void }) {
  const theme = useTheme();
  return (
    <View style={[s.person, { backgroundColor: theme.backgroundElement }]}>
      <Link href={`/people/${person.id}`} asChild>
        <Pressable style={{ alignItems: 'center', gap: Spacing.one, width: '100%' }}>
          <Avatar user={person} size={64} />
          <ThemedText type="smallBold" numberOfLines={1}>
            {person.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {why}
          </ThemedText>
        </Pressable>
      </Link>
      <View style={{ alignItems: 'center' }}>
        <FollowButton userId={person.id} onError={onError} variant="quiet" />
      </View>
    </View>
  );
}

const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const tripNote = (f?: TripFacts) => f?.places[0] ?? '';

const titleCase = (x: string) => x.replace(/\b\w/g, (c) => c.toUpperCase());

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "Monday, December 14" */
const todayLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${WEEKDAY_NAMES[d.getUTCDay()]}, ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

/** A saved idea: its photo and name, and which trip it's in. */
function Idea({ item, trip }: { item: ItineraryItem; trip: Trip }) {
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable style={{ gap: Spacing.two }}>
        <View>
          <PlacePhoto place={item} id={item.id} height={160} />
          <View style={s.smallText}>
            <ThemedText style={s.smallTitle} numberOfLines={2}>
              {item.title}
            </ThemedText>
          </View>
        </View>
        <IdeaIconRow item={item} trip={trip} />
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  hello: { gap: 2 },
  headRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  empty: { borderColor: Accent, borderWidth: 1, borderStyle: 'dashed', borderRadius: 20, padding: Spacing.five, gap: Spacing.one, alignItems: 'center' },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '700', letterSpacing: 1, opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  heroSub: { color: '#ffffff', fontSize: 14, opacity: 0.9 },
  smallText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three },
  smallTitle: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700' },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  friend: { width: 96, alignItems: 'center', gap: 2 },
  person: { width: '100%', borderRadius: 18, paddingHorizontal: Spacing.three, paddingVertical: Spacing.four, gap: Spacing.three, alignItems: 'center' },
});
