import { Link, Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { HomeTripCover, IdeaIconRow, TripIconRow } from '@/components/home-cards';
import { CityCard, PlacePhoto } from '@/components/place-card';
import { Shelf as ArrowShelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { localToday } from '@/components/today-view';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { findCities, loadHomePool, loadItemsFor, loadMyTrips, loadPeople, type CityHit } from '@/lib/api';
import { cityKeyOf } from '@/lib/discover';
import { daysUntil, formatRange } from '@/lib/dates';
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

const selectAllItems = (s: State) => s.items;
const selectAllUsers = (s: State) => s.users;
const selectAllTrips = (s: State) => s.trips;
const SHELF_MAX = 8;

/**
 * Home for signed-in travellers: the trip they're on or going on next, then public trips and cities
 * picked from their profile (where they live, where they dream of going, how they like to travel),
 * and the ideas they've saved. Signed-out visitors get Discover instead.
 */
export default function HomeScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const myTrips = useStore(selectMyTrips);
  const items = useStore(selectAllItems);
  const users = useStore(selectAllUsers);
  const allTrips = useStore(selectAllTrips);
  const followingIds = useStore(selectFollowingIds);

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

  const today = localToday();
  const facts = pool.facts;

  if (!authReady) return null;
  if (!user) return <Redirect href="/" />;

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
  const [next, ...later] = upcoming;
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

  const peopleToFollow = suggestions.length > 0 && (
    <ArrowShelf title={followed.length ? 'More travellers to follow' : 'Travellers to follow'} hint="Their trips will show up here">
      {suggestions.map(({ person, why }) => (
        <PersonCard key={person.id} person={person} why={why} onError={setFollowError} />
      ))}
    </ArrowShelf>
  );

  return (
    <Screen>
      <ThemedText type="subtitle">
        {greeting()}, {user.name.split(' ')[0]}
      </ThemedText>

      {next ? (
        <NextTrip trip={next} today={today} items={items} />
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

      {later.length > 0 && (
        <Shelf title="Also coming up" more={{ href: '/trips', label: 'All my trips' }}>
          {later.slice(0, SHELF_MAX).map((t) => (
            <SmallTrip key={t.id} trip={t} today={today} items={items} />
          ))}
        </Shelf>
      )}

      {ideas.length > 0 && (
        <Shelf title="Ideas you've saved" note="Not on a day yet">
          {ideas.map(({ item, trip }) => (
            <Idea key={item.id} item={item} trip={trip} />
          ))}
        </Shelf>
      )}

      <ErrorText message={followError} />
      {followed.length > 0 && (
        <PeopleRow title="People you follow">
          {followed.map((p) => (
            <Friend key={p.id} person={p} trips={others.filter((t) => t.ownerId === p.id).length} />
          ))}
        </PeopleRow>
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
        <Shelf title="To your dream destinations" note={dreams.join(' · ')}>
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
        <Shelf title="Trips you may like" more={{ href: '/', label: 'Discover' }}>
          {mayLike.map(({ trip, why }) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={why} />
          ))}
        </Shelf>
      )}

      {styleCities.length > 0 && (
        <Shelf title={`Cities for ${listOf(styles_.map((x) => x.toLowerCase()))}`} more={{ href: '/cities', label: 'All cities' }}>
          {styleCities.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {followed.length > 0 && peopleToFollow}

      {profileGaps && (
        <ThemedText type="small" themeColor="textSecondary">
          {!home ? 'Add your home city' : !dreams.length ? 'Add your dream destinations' : 'Add your travel styles'} to see more trips picked for you.{' '}
          <Link href="/profile/edit">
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

/** A titled row of people that scrolls sideways. */
function PeopleRow({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={s.shelfTitle}>
          {title}
        </ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary">
            {note}
          </ThemedText>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.shelf}>
        {children}
      </ScrollView>
    </View>
  );
}

const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const tripNote = (f?: TripFacts) => f?.places[0] ?? '';

/** "Today · Day 3 of 8", "Tomorrow", "In 23 days", or a prompt to add dates. */
function countdown(trip: Trip, today: string): { big: string; small: string } {
  if (!trip.startDate || !trip.endDate) return { big: 'No dates yet', small: 'Add a flight or a stay to set them' };
  const range = formatRange(trip.startDate, trip.endDate);
  if (trip.startDate <= today) {
    const total = Math.round((Date.parse(`${trip.endDate}T00:00:00Z`) - Date.parse(`${trip.startDate}T00:00:00Z`)) / 86400000) + 1;
    const day = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${trip.startDate}T00:00:00Z`)) / 86400000) + 1;
    return { big: 'Happening now', small: `Day ${day} of ${total} · ${range}` };
  }
  const n = daysUntil(trip.startDate) ?? 0;
  return { big: n === 1 ? 'Tomorrow' : `In ${n} days`, small: range };
}

/** The trip you're on or going on next, big. */
function NextTrip({ trip, today, items }: { trip: Trip; today: string; items: ItineraryItem[] }) {
  const { width } = useWindowDimensions();
  const c = countdown(trip, today);
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable accessibilityLabel={`${trip.title}, ${c.big}`} style={{ gap: Spacing.two }}>
        <HomeTripCover trip={trip} items={items} height={width >= 1080 ? 440 : width >= 720 ? 380 : 300}>
          <View style={s.heroText}>
            <ThemedText style={s.kicker} numberOfLines={1}>
              {c.big.toUpperCase()}
              <ThemedText style={s.heroSub}>{c.small ? `  ·  ${c.small}` : ''}</ThemedText>
            </ThemedText>
            <ThemedText style={s.heroTitle} numberOfLines={1}>
              {trip.title}
            </ThemedText>
          </View>
        </HomeTripCover>
        <TripIconRow trip={trip} items={items} part="rest-days" />
      </Pressable>
    </Link>
  );
}

function SmallTrip({ trip, today, items }: { trip: Trip; today: string; items: ItineraryItem[] }) {
  const c = countdown(trip, today);
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable style={{ gap: Spacing.two }}>
        <HomeTripCover trip={trip} items={items} height={160}>
          <View style={s.smallText}>
            <ThemedText style={s.smallTitle} numberOfLines={2}>
              {trip.title}
            </ThemedText>
          </View>
        </HomeTripCover>
        <View style={s.countRow}>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 0 }}>
            {c.big}
          </ThemedText>
          <TripIconRow trip={trip} items={items} part="when" />
        </View>
        <TripIconRow trip={trip} items={items} part="rest" />
      </Pressable>
    </Link>
  );
}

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

/** A titled row of cards that scrolls sideways, with an optional quiet link on the right. */
function Shelf({
  title,
  note,
  more,
  children,
}: {
  title: string;
  note?: string;
  more?: { href: '/trips' | '/cities' | '/'; label: string };
  children: React.ReactNode[];
}) {
  // Three cards across on desktop, two on tablets, and on phones one with the next peeking in.
  const [width, setWidth] = useState(0);
  const gap = Spacing.three;
  const cardWidth = width >= 760 ? (width - gap * 2) / 3 : width >= 520 ? (width - gap) / 2 : width * 0.82;
  return (
    <View style={{ gap: Spacing.two }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={s.shelfHead}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={s.shelfTitle}>
            {title}
          </ThemedText>
          {note ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {note}
            </ThemedText>
          ) : null}
        </View>
        {more ? (
          <Link href={more.href}>
            <ThemedText type="small" themeColor="textSecondary">
              {more.label} →
            </ThemedText>
          </Link>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.shelf}>
        {width > 0 && children.map((child, i) => (
          <View key={i} style={{ width: cardWidth }}>
            {child}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  empty: { borderColor: Accent, borderWidth: 1, borderStyle: 'dashed', borderRadius: 20, padding: Spacing.five, gap: Spacing.one, alignItems: 'center' },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '700', letterSpacing: 1, opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  heroSub: { color: '#ffffff', fontSize: 14, opacity: 0.9 },
  smallText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three },
  smallTitle: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700' },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  shelfHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  shelfTitle: { fontSize: 18 },
  shelf: { gap: Spacing.three },
  friend: { width: 96, alignItems: 'center', gap: 2 },
  person: { width: '100%', borderRadius: 18, paddingHorizontal: Spacing.three, paddingVertical: Spacing.four, gap: Spacing.three, alignItems: 'center' },
});
