import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ShowMore, usePhone } from '@/components/explore-ui';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { InviteBox } from '@/components/travel-friends';
import { TripCard, TripGrid } from '@/components/trip-card';
import { TripCover } from '@/components/trip-cover';
import { Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { friendPlaces, loadFriends, loadFriendTrips, type FriendPlace, type FriendSection, type FriendTripPage } from '@/lib/api';
import { curatedCover } from '@/lib/city-photos';
import { formatDay } from '@/lib/dates';
import { cityKeyOf } from '@/lib/discover';
import { usePageMeta } from '@/lib/page-meta';
import { shortName } from '@/lib/profile';
import { friendLists, selectAuthReady, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

const SECTIONS: { value: FriendSection; title: string; hint?: string }[] = [
  { value: 'now', title: 'Travelling now' },
  { value: 'soon', title: 'Coming up' },
  { value: 'back', title: 'Recently back' },
  { value: 'undated', title: 'Dreaming', hint: 'Trips with no dates yet.' },
];
const FIRST = 12;
const PAGE = 24;
const EMPTY_PAGE: FriendTripPage = { trips: [], friendsOf: new Map(), facts: new Map(), total: 0 };

/** Today as YYYY-MM-DD in the traveller's own time zone. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Travel → Friends: your travel friends' trips. Where they're going (places, most friends first), then who's
 * travelling now, coming up, recently back, and still dreaming. Each row has View all (?show=soon), a grid
 * paged from the database. Which trips show is the database's rule (friend-trips.sql): public trips, plus any
 * trip you're on. Tapping a place narrows every row to it (?place=Lisbon).
 */
export default function FriendsTripsScreen() {
  usePageMeta({ title: "Friends' trips" });
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <FriendsTrips me={user} />;
}

function FriendsTrips({ me }: { me: User }) {
  const params = useLocalSearchParams<{ show?: string; place?: string }>();
  const place = params.place?.trim() || null;
  const show = SECTIONS.find((s) => s.value === params.show) ?? null;
  const friendships = useStore(selectFriendships);
  const { friends } = friendLists(friendships, me.id);
  const today = localToday();
  const friendsLoad = useLoad(loadFriends, me.id);

  const [pages, setPages] = useState<Partial<Record<FriendSection, FriendTripPage>>>({});
  const [places, setPlaces] = useState<FriendPlace[]>([]);
  const [missing, setMissing] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const key = `${me.id}:${today}:${place ?? ''}:${friends.length}`;
  const { loading, error } = useLoad(async () => {
    const [got, where] = await Promise.all([
      Promise.all(SECTIONS.map((s) => loadFriendTrips(s.value, today, place, 0, FIRST))),
      friendPlaces(today),
    ]);
    setPages(Object.fromEntries(SECTIONS.map((s, i) => [s.value, got[i]])));
    setPlaces(where);
    setMissing(got.some((p) => p.missing));
  }, key);

  const go = (next: { show?: string; place?: string | null }) => {
    router.setParams({ show: next.show ?? '', place: next.place === undefined ? place ?? '' : next.place ?? '' });
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const total = SECTIONS.reduce((n, s) => n + (pages[s.value]?.total ?? 0), 0);
  const ready = !loading && !friendsLoad.loading;
  const noFriends = ready && friends.length === 0;
  // Phones: content first, no descriptor line under the tabs.
  const phone = usePhone();

  return (
    <Screen>
      {show ? (
        <ThemedText type="small" themeColor="textSecondary" onPress={() => go({ show: '' })} accessibilityRole="link">
          ← Friends&apos; trips
        </ThemedText>
      ) : null}
      <View style={styles.head}>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
            {show ? show.title : "Friends' trips"}
          </ThemedText>
          {phone ? null : (
            <ThemedText themeColor="textSecondary">
              {show
                ? show.hint ?? `Your travel friends' trips${place ? ` to ${place}` : ''}.`
                : 'Where your travel friends are, and where they’re going next.'}
            </ThemedText>
          )}
        </View>
        <Link href="/people?tab=friends" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {friends.length ? `Your travel friends · ${friends.length} →` : 'Find travel friends →'}
            </ThemedText>
          </Pressable>
        </Link>
      </View>

      {place ? (
        <Row>
          <Chip label={`📍 ${place}  ✕`} selected onPress={() => go({ place: null })} />
          <ThemedText type="small" themeColor="textSecondary">
            Only trips to {place}.
          </ThemedText>
        </Row>
      ) : null}

      <ErrorText message={error} />
      {missing ? (
        <ThemedText type="small" themeColor="textSecondary">
          Friends&apos; trips need a database update first: run friend-trips.sql in Supabase.
        </ThemedText>
      ) : null}

      {noFriends ? (
        <NoFriends me={me} />
      ) : show ? (
        <FullSection key={`${show.value}:${key}`} section={show.value} today={today} place={place} first={pages[show.value]} me={me} />
      ) : (
        <>
          {!place && places.length ? (
            <Shelf title="Where your friends are going" hint="Places on trips that are on now or coming up. Tap one to see just those trips." itemWidth={220}>
              {places.map((p) => (
                <PlaceTile key={p.place} place={p} today={today} onPress={() => go({ place: p.place })} />
              ))}
            </Shelf>
          ) : null}
          {SECTIONS.map((s) => {
            const page = pages[s.value] ?? EMPTY_PAGE;
            return (
              <Shelf key={s.value} title={s.title} hint={s.hint}
                onViewAll={page.total > page.trips.length ? () => go({ show: s.value }) : undefined}>
                {page.trips.map((t) => (
                  <FriendTripCard key={t.id} trip={t} page={page} today={today} me={me} />
                ))}
              </Shelf>
            );
          })}
          {ready && !missing && total === 0 ? (
            <View style={{ gap: Spacing.three }}>
              <Card>
                <ThemedText>
                  {place
                    ? `None of your friends' trips go to ${place} any more.`
                    : "Your travel friends haven't shared any trips with you yet. When they make a trip public, or add you to one, it shows up here."}
                </ThemedText>
              </Card>
              <InviteBox me={me} onError={setInviteError} />
              <ErrorText message={inviteError} />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Every trip in one section as a grid, a page at a time from the database. */
function FullSection({ section, today, place, first, me }: { section: FriendSection; today: string; place: string | null; first?: FriendTripPage; me: User }) {
  const [page, setPage] = useState<FriendTripPage>(first ?? EMPTY_PAGE);
  const [want, setWant] = useState(Math.max(PAGE, first?.trips.length ?? 0));
  const { error } = useLoad(async () => {
    if (page.trips.length >= want || (first && page.trips.length >= page.total && page.total > 0)) return;
    const more = await loadFriendTrips(section, today, place, page.trips.length, want - page.trips.length);
    setPage((p) => ({
      trips: [...p.trips, ...more.trips.filter((t) => !p.trips.some((x) => x.id === t.id))],
      friendsOf: new Map([...p.friendsOf, ...more.friendsOf]),
      facts: new Map([...p.facts, ...more.facts]),
      total: more.total,
    }));
  }, `${want}`);
  return (
    <View style={{ gap: Spacing.three }}>
      <ErrorText message={error} />
      <TripGrid>
        {page.trips.map((t) => (
          <FriendTripCard key={t.id} trip={t} page={page} today={today} me={me} />
        ))}
      </TripGrid>
      <ShowMore shown={page.trips.length} total={page.total} noun="trips" onPress={() => setWant(page.trips.length + PAGE)} />
    </View>
  );
}

/** "Jess M. & Ana R.", "Jess M. & 2 others". */
function namesOf(people: User[]) {
  const names = people.map(shortName);
  if (names.length <= 2) return names.join(' & ');
  return `${names[0]} & ${names.length - 1} others`;
}

/** Whole days from a to b (YYYY-MM-DD). */
const daysFrom = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** When, in words: "home in 3 days", "leaves in 12 days", "back 5 days ago", "Fri, Jan 9". */
function whenOf(t: Trip, today: string) {
  if (!t.startDate) return 'No dates yet';
  const end = t.endDate ?? t.startDate;
  if (t.startDate > today) {
    const d = daysFrom(today, t.startDate);
    return d === 1 ? 'Leaves tomorrow' : d <= 60 ? `Leaves in ${d} days` : `Leaves ${formatDay(t.startDate)}`;
  }
  if (end >= today) {
    const d = daysFrom(today, end);
    return d === 0 ? 'Home today' : d === 1 ? 'Home tomorrow' : `Home in ${d} days`;
  }
  const d = daysFrom(end, today);
  return d === 1 ? 'Back yesterday' : d <= 60 ? `Back ${d} days ago` : `Back since ${formatDay(end)}`;
}

function FriendTripCard({ trip, page, today, me }: { trip: Trip; page: FriendTripPage; today: string; me: User }) {
  const users = useStore((s) => s.users);
  const ids = page.friendsOf.get(trip.id) ?? [];
  const people = ids.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const onIt = trip.memberIds.includes(me.id);
  return (
    <TripCard
      trip={trip}
      facts={page.facts.get(trip.id)}
      noteNode={
        <View style={styles.note}>
          <AvatarStack people={people} size={22} />
          <ThemedText type="small" style={{ fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>
            {namesOf(people) || 'A friend'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 0 }} numberOfLines={1}>
            · {onIt ? 'You’re on it' : whenOf(trip, today)}
          </ThemedText>
        </View>
      }
    />
  );
}

function AvatarStack({ people, size }: { people: User[]; size: number }) {
  const shown = people.slice(0, 3);
  if (!shown.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexShrink: 0 }}>
      {shown.map((p, i) => (
        <View key={p.id} style={{ marginLeft: i ? -size / 3 : 0, borderRadius: size, borderWidth: 2, borderColor: '#fff' }}>
          <Avatar user={p} size={size} />
        </View>
      ))}
    </View>
  );
}

function PlaceTile({ place, today, onPress }: { place: FriendPlace; today: string; onPress: () => void }) {
  const users = useStore((s) => s.users);
  const people = place.friendIds.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const key = cityKeyOf(place.place);
  const photo = place.photo ?? (key ? curatedCover(key)?.url : undefined);
  const when = place.nextStart
    ? place.nextStart <= today
      ? 'There now'
      : `From ${formatDay(place.nextStart).replace(/^\w+, /, '')}`
    : '';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${place.place}: ${namesOf(people)}`} style={{ gap: Spacing.one }}>
      <TripCover trip={{ id: place.place, coverUrl: photo, coverEmoji: '📍' }} height={130}>
        <View style={styles.tileShade}>
          <ThemedText style={styles.tileTitle} numberOfLines={1}>
            {place.place}
          </ThemedText>
        </View>
      </TripCover>
      <View style={styles.note}>
        <AvatarStack people={people} size={20} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {people.length === 1 ? shortName(people[0]) : `${people.length} friends`}
          {when ? ` · ${when}` : ''}
        </ThemedText>
      </View>
    </Pressable>
  );
}

function NoFriends({ me }: { me: User }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: Spacing.three }}>
      <Card>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">See where your friends are going</ThemedText>
          <ThemedText themeColor="textSecondary">
            Add the people you travel with as travel friends and their trips show up here: who&apos;s away right now,
            who&apos;s leaving soon, and who just got back.
          </ThemedText>
          <Link href="/people?tab=find" asChild>
            <Pressable hitSlop={8} style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                Find people you know →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </Card>
      <InviteBox me={me} onError={setError} />
      <ErrorText message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.two },
  note: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' },
  tileShade: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.two, backgroundColor: 'rgba(0,0,0,0.35)' },
  tileTitle: { color: '#fff', fontWeight: '700', fontSize: 17 },
});
