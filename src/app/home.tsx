import { Link, Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CityCard, Photo } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { TripCover } from '@/components/trip-cover';
import { localToday } from '@/components/today-view';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { loadItemsFor, loadMyTrips } from '@/lib/api';
import { cityKeyOf } from '@/lib/discover';
import { daysBetween, daysUntil, formatRange } from '@/lib/dates';
import { tripFacts, type TripFacts } from '@/lib/explore';
import {
  citiesForStyles,
  exploreStyles,
  greeting,
  homeOf,
  savedIdeas,
  tripsFromHome,
  tripsToDreams,
  upcomingTrips,
} from '@/lib/home';
import { subtypeOf } from '@/lib/item-types';
import { selectAuthReady, selectCurrentUser, selectMyTrips, selectPublicTrips, useStore, type State } from '@/lib/store';
import type { ItineraryItem, Trip } from '@/lib/types';

const selectAllItems = (s: State) => s.items;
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
  const publicTrips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const { cities } = useCities();
  useLoad(loadMyTrips, user?.id ?? '');
  const myIds = myTrips.map((t) => t.id).join(',');
  useLoad(() => loadItemsFor(myTrips.map((t) => t.id)), user ? myIds : '');

  const today = localToday();
  const facts = useMemo(
    () => new Map<string, TripFacts>(publicTrips.map((t) => [t.id, tripFacts(t, items.filter((i) => i.tripId === t.id))])),
    [publicTrips, items],
  );

  if (!authReady) return null;
  if (!user) return <Redirect href="/" />;

  const mine = new Set(myTrips.map((t) => t.id));
  // Other people's trips only, and not ones you've already copied.
  const copied = new Set(myTrips.map((t) => t.copiedFromId).filter(Boolean));
  const others = publicTrips.filter((t) => !mine.has(t.id) && !copied.has(t.id));

  const upcoming = upcomingTrips(myTrips, today);
  const [next, ...later] = upcoming;

  const dreams = user.dreamDestinations ?? [];
  const dreamTrips = dreams.length ? tripsToDreams(dreams, others, facts) : [];
  const home = homeOf(user);
  const fromHome = home ? tripsFromHome(home, others, facts) : null;

  // Cities you're already going to don't need suggesting.
  const going = new Set(
    items
      .filter((i) => mine.has(i.tripId))
      .map((i) => cityKeyOf(i.category === 'travel' ? i.details.to : i.details.location))
      .filter((k): k is string => !!k),
  );
  const styles_ = exploreStyles(user.travelStyles);
  const styleCities = citiesForStyles(styles_, cities, going).slice(0, SHELF_MAX);
  const ideas = savedIdeas(upcoming, items).slice(0, SHELF_MAX);
  const profileGaps = !dreams.length || !home || !styles_.length;

  return (
    <Screen wide>
      <ThemedText type="subtitle">
        {greeting()}, {user.name.split(' ')[0]}
      </ThemedText>

      {next ? (
        <NextTrip trip={next} today={today} />
      ) : (
        <Link href="/trips/new" asChild>
          <Pressable style={[s.empty, { borderColor: Accent }]}>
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
            <SmallTrip key={t.id} trip={t} today={today} />
          ))}
        </Shelf>
      )}

      {dreamTrips.length > 0 && (
        <Shelf title="To your dream destinations" note={dreams.join(' · ')}>
          {dreamTrips.slice(0, SHELF_MAX).map(({ trip, dream }) => (
            <TripCard key={trip.id} trip={trip} note={`${dream} · ${facts.get(trip.id)?.days ?? '?'} days`} />
          ))}
        </Shelf>
      )}

      {fromHome && fromHome.trips.length > 0 && (
        <Shelf title={fromHome.title}>
          {fromHome.trips.slice(0, SHELF_MAX).map((trip) => (
            <TripCard key={trip.id} trip={trip} note={tripNote(facts.get(trip.id))} />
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

      {styleCities.length > 0 && (
        <Shelf title={`Cities for ${listOf(styles_.map((x) => x.toLowerCase()))}`} more={{ href: '/cities', label: 'All cities' }}>
          {styleCities.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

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

      <Link href="/">
        <ThemedText type="small" style={{ color: Accent }}>
          Discover more trips →
        </ThemedText>
      </Link>
    </Screen>
  );
}

const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const tripNote = (f?: TripFacts) => [f?.places[0], f?.days ? `${f.days} days` : ''].filter(Boolean).join(' · ');

/** "Today · Day 3 of 8", "Tomorrow", "In 23 days", or a prompt to add dates. */
function countdown(trip: Trip, today: string): { big: string; small: string } {
  if (!trip.startDate || !trip.endDate) return { big: 'No dates yet', small: 'Add a flight or a stay to set them' };
  const range = formatRange(trip.startDate, trip.endDate);
  if (trip.startDate <= today) {
    const days = daysBetween(trip.startDate, trip.endDate);
    return { big: 'Happening now', small: `Day ${days.indexOf(today) + 1} of ${days.length} · ${range}` };
  }
  const n = daysUntil(trip.startDate) ?? 0;
  return { big: n === 1 ? 'Tomorrow' : `In ${n} days`, small: range };
}

/** The trip you're on or going on next, big. */
function NextTrip({ trip, today }: { trip: Trip; today: string }) {
  const { width } = useWindowDimensions();
  const c = countdown(trip, today);
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable accessibilityLabel={`${trip.title}, ${c.big}`}>
        <TripCover trip={trip} height={width >= 1080 ? 440 : width >= 720 ? 380 : 300}>
          <View style={s.heroText}>
            <ThemedText style={s.kicker}>{c.big.toUpperCase()}</ThemedText>
            <ThemedText style={s.heroTitle}>{trip.title}</ThemedText>
            <ThemedText style={s.heroSub}>{c.small}</ThemedText>
          </View>
        </TripCover>
      </Pressable>
    </Link>
  );
}

function SmallTrip({ trip, today }: { trip: Trip; today: string }) {
  const c = countdown(trip, today);
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable style={{ gap: Spacing.two }}>
        <TripCover trip={trip} height={160}>
          <View style={s.smallText}>
            <ThemedText style={s.smallTitle} numberOfLines={2}>
              {trip.title}
            </ThemedText>
          </View>
        </TripCover>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {c.big}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A saved idea: its photo and name, and which trip it's in. */
function Idea({ item, trip }: { item: ItineraryItem; trip: Trip }) {
  const where = item.details.location ?? item.details.to;
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable style={{ gap: Spacing.two }}>
        <View>
          <Photo id={item.id} url={item.details.photoUrl} icon={subtypeOf(item.category, item.subtype).icon} height={160} />
          <View style={s.smallText}>
            <ThemedText style={s.smallTitle} numberOfLines={2}>
              {item.title}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[where, trip.title].filter(Boolean).join(' · ')}
        </ThemedText>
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
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 20, padding: Spacing.five, gap: Spacing.one, alignItems: 'center' },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '700', letterSpacing: 1, opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  heroSub: { color: '#ffffff', fontSize: 14, opacity: 0.9 },
  smallText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three },
  smallTitle: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700' },
  shelfHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  shelfTitle: { fontSize: 18 },
  shelf: { gap: Spacing.three },
});
