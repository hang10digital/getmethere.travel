import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Children, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { FriendButton } from '@/components/friend-button';
import { PersonRow } from '@/components/person-row';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllFollows, loadAllPeople, loadFriends, searchPublicTrips } from '@/lib/api';
import { cityKeyOf } from '@/lib/discover';
import { EMPTY_FILTERS } from '@/lib/explore';
import { homeOf } from '@/lib/home';
import { personMatches, sharedDreams, sharedStyles, travelStats } from '@/lib/profile';
import {
  followGraph,
  friendLists,
  selectCurrentUser,
  selectFollowEdges,
  selectFollowingIds,
  selectFriendships,
  selectMyHearts,
  selectMyTrips,
  selectPublicTrips,
  useStore,
  type State,
} from '@/lib/store';
import type { Trip, User } from '@/lib/types';

const selectUsers = (s: State) => s.users;

type Suggestion = { person: User; why: string };
type PersonStats = { followers: number; following: number; followedBy: User[] };
type Tab = 'suggested' | 'following' | 'followers' | 'friends';

/**
 * People: who you follow, who follows you, your travel friends (request + accept; following each other
 * is not the same thing), and suggestions of who to follow next. Signed out, it's suggestions only.
 * Search covers everyone: names, home cities, styles and dreams.
 */
export default function PeopleScreen() {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const users = useStore(selectUsers);
  const publicTrips = useStore(selectPublicTrips);
  const followingIds = useStore(selectFollowingIds);
  const edges = useStore(selectFollowEdges);
  const friendships = useStore(selectFriendships);
  const myTrips = useStore(selectMyTrips);
  const hearts = useStore(selectMyHearts);
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  // The most popular public trips (not all of them), for travellers' cards and who's popular.
  const { error } = useLoad(
    () => Promise.all([loadAllPeople(), searchPublicTrips({ filters: EMPTY_FILTERS }, 0, 200), loadAllFollows(), me ? loadFriends() : undefined]),
    me?.id ?? 'guest',
  );
  const [query, setQuery] = useState('');
  const [followError, setFollowError] = useState<string | null>(null);

  const tripsBy = new Map<string, Trip[]>();
  for (const t of publicTrips) tripsBy.set(t.ownerId, [...(tripsBy.get(t.ownerId) ?? []), t]);
  const popularity = (u: User) => (tripsBy.get(u.id) ?? []).reduce((n, t) => n + t.likes + t.copies * 3, 0);
  const others = users.filter((u) => u.id !== me?.id && u.name);

  // Follower counts, and which of the people I follow also follow each traveller.
  const byId = new Map(users.map((u) => [u.id, u]));
  const followersOf = new Map<string, Set<string>>();
  const followingOf = new Map<string, Set<string>>();
  for (const e of edges) {
    if (!followersOf.has(e.followee)) followersOf.set(e.followee, new Set());
    followersOf.get(e.followee)!.add(e.follower);
    if (!followingOf.has(e.follower)) followingOf.set(e.follower, new Set());
    followingOf.get(e.follower)!.add(e.followee);
  }
  const statsOf = (u: User): PersonStats => {
    const followers = followersOf.get(u.id) ?? new Set<string>();
    return {
      followers: followers.size,
      following: followingOf.get(u.id)?.size ?? 0,
      followedBy: followingIds.filter((id) => followers.has(id)).map((id) => byId.get(id)).filter((p): p is User => !!p?.name),
    };
  };
  const card = (person: User, why: string) => (
    <PersonCard key={person.id} person={person} why={why} trips={tripsBy.get(person.id) ?? []} stats={statsOf(person)} onError={setFollowError} />
  );

  const graph = me ? followGraph(edges, me.id) : { followers: [], following: [], friends: [] };
  const { friends, incoming, outgoing } = friendLists(friendships, me?.id ?? null);
  const tab: Tab = me && (tabParam === 'following' || tabParam === 'followers' || tabParam === 'friends') ? tabParam : 'suggested';
  const tabs: { value: Tab; label: string; dot?: boolean }[] = [
    { value: 'suggested', label: 'Suggested' },
    { value: 'following', label: count('Following', graph.following.length) },
    { value: 'followers', label: count('Followers', graph.followers.length) },
    { value: 'friends', label: count('Travel friends', friends.length), dot: incoming.length > 0 },
  ];

  const head = (
    <>
      <Header query={query} setQuery={setQuery} />
      {me && !query.trim() ? <Tabs tabs={tabs} value={tab} onChange={(t) => router.setParams({ tab: t === 'suggested' ? undefined : t })} /> : null}
      <ErrorText message={error ?? followError} />
    </>
  );

  if (query.trim()) {
    const hits = others.filter((u) => personMatches(u, query)).sort((a, b) => popularity(b) - popularity(a));
    return (
      <Screen>
        {head}
        {hits.length ? (
          <View>
            {hits.map((p) => (
              <PersonRow key={p.id} person={p} onError={setFollowError} />
            ))}
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">No travellers match “{query.trim()}”.</ThemedText>
        )}
      </Screen>
    );
  }

  const people = (ids: string[]) => ids.map((id) => byId.get(id)).filter((p): p is User => !!p?.name);
  const sharedTrips = (id: string) => myTrips.filter((t) => t.ownerId === id || t.memberIds.includes(id)).length;
  const isFriend = new Set(friends);

  if (tab === 'following') {
    const list = people(graph.following).sort((a, b) => popularity(b) - popularity(a));
    return (
      <Screen>
        {head}
        {list.length ? (
          <Cards>{list.map((p) => card(p, isFriend.has(p.id) ? 'Travel friend' : graph.followers.includes(p.id) ? 'Follows you too' : (p.homeCity ?? 'Traveller')))}</Cards>
        ) : (
          <Empty text="You don't follow anyone yet. Follow travellers to see their trips on your home page." action="See suggestions" onPress={() => router.setParams({ tab: undefined })} />
        )}
      </Screen>
    );
  }

  if (tab === 'followers') {
    // People you haven't followed back come first.
    const list = people(graph.followers).sort((a, b) => Number(followingIds.includes(a.id)) - Number(followingIds.includes(b.id)) || popularity(b) - popularity(a));
    return (
      <Screen>
        {head}
        {list.length ? (
          <Cards>{list.map((p) => card(p, isFriend.has(p.id) ? 'Travel friend' : followingIds.includes(p.id) ? 'You follow each other' : (p.homeCity ?? 'Follows you')))}</Cards>
        ) : (
          <Empty text="Nobody follows you yet. Share a public trip to get noticed." action="Your trips" onPress={() => router.push('/trips')} />
        )}
      </Screen>
    );
  }

  if (tab === 'friends') {
    const list = people(friends).sort((a, b) => sharedTrips(b.id) - sharedTrips(a.id));
    return (
      <Screen>
        {head}
        <ThemedText type="small" themeColor="textSecondary">
          The people you actually travel with. Following each other isn&apos;t enough: travel friends say yes to a request, then you can add each other to trips in one tap.
        </ThemedText>
        {incoming.length ? (
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold" style={styles.sectionTitle}>
              Requests for you
            </ThemedText>
            {people(incoming).map((p) => (
              <PersonRow key={p.id} person={p} note="Wants to be travel friends" action={<FriendButton userId={p.id} onError={setFollowError} />} />
            ))}
          </View>
        ) : null}
        {list.length ? (
          <Cards>
            {list.map((p) => {
              const n = sharedTrips(p.id);
              return card(p, n ? `${n} ${n === 1 ? 'trip' : 'trips'} together` : (p.homeCity ?? 'Travel friend'));
            })}
          </Cards>
        ) : (
          <ThemedText themeColor="textSecondary">No travel friends yet. Tap &quot;+ Travel friend&quot; on someone&apos;s profile, or invite your crew.</ThemedText>
        )}
        {outgoing.length ? (
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold" style={styles.sectionTitle}>
              Waiting for an answer
            </ThemedText>
            {people(outgoing).map((p) => (
              <PersonRow key={p.id} person={p} note="Request sent" action={<FriendButton userId={p.id} onError={setFollowError} />} />
            ))}
          </View>
        ) : null}
        <Link href="/friends">
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            Invite travel friends by email or link →
          </ThemedText>
        </Link>
      </Screen>
    );
  }

  // Suggestions. Each person shows up once, in the first section that fits them.
  const fresh = others.filter((u) => !followingIds.includes(u.id));
  const used = new Set<string>();
  const take = (list: Suggestion[]) => {
    const out = list.filter((s) => !used.has(s.person.id));
    out.forEach((s) => used.add(s.person.id));
    return out;
  };
  const viaFollows = me
    ? take(
        fresh
          .map((person) => ({ person, by: statsOf(person).followedBy }))
          .filter((x) => x.by.length)
          .sort((a, b) => b.by.length - a.by.length || popularity(b.person) - popularity(a.person))
          // The card's footer already says who follows them.
          .map(({ person }) => ({ person, why: person.homeCity ?? 'Traveller' })),
      )
    : [];
  const home = me ? homeOf(me) : null;
  const myAirport = me?.homeAirport?.trim().toUpperCase();
  const near = home
    ? take(
        fresh
          .filter((u) => (myAirport && u.homeAirport?.trim().toUpperCase() === myAirport) || [u.homeCity, u.homeAirport].some((x) => x && home.places.has(x.trim().toLowerCase())))
          .map((person) => ({
            person,
            why: myAirport && person.homeAirport?.trim().toUpperCase() === myAirport ? `Also flies from ${myAirport}` : `Also near ${home.label}`,
          })),
      )
    : [];
  // Cities you've saved something in (a place, a city, an area or a sample day), and who has been there.
  const savedCities = new Map<string, string>();
  for (const h of hearts) {
    const key = h.kind === 'city' ? h.key : h.kind === 'place' ? h.key.split('/')[0] : h.kind === 'area' || h.kind === 'day' || h.kind === 'experience' ? h.key.split('|')[0] : null;
    if (key && !savedCities.has(key)) savedCities.set(key, cityName(key, h));
  }
  const beenThere = savedCities.size
    ? take(
        fresh
          .map((person) => {
            const city = (tripsBy.get(person.id) ?? []).map((t) => cityKeyOf(t.destination ?? '')).find((k) => k && savedCities.has(k));
            return { person, city };
          })
          .filter((x): x is { person: User; city: string } => !!x.city)
          .sort((a, b) => popularity(b.person) - popularity(a.person))
          .map(({ person, city }) => ({ person, why: `Been to ${savedCities.get(city)}, which you saved` })),
      )
    : [];
  const alike = me
    ? take(
        fresh
          .map((person) => ({ person, shared: sharedStyles(me.travelStyles, person.travelStyles) }))
          .filter((x) => x.shared.length)
          .sort((a, b) => b.shared.length - a.shared.length || popularity(b.person) - popularity(a.person))
          .map(({ person, shared }) => ({ person, why: `Also into ${shared.slice(0, 2).join(' & ').toLowerCase()}` })),
      )
    : [];
  const dreamers = me
    ? take(
        fresh
          .map((person) => ({ person, shared: sharedDreams(me.dreamDestinations, person.dreamDestinations) }))
          .filter((x) => x.shared.length)
          .map(({ person, shared }) => ({ person, why: `Also dreams of ${shared[0]}` })),
      )
    : [];
  const popular = take(
    [...fresh]
      .filter((u) => tripsBy.has(u.id))
      .sort((a, b) => popularity(b) - popularity(a))
      .map((person) => {
        const likes = (tripsBy.get(person.id) ?? []).reduce((n, t) => n + t.likes, 0);
        return { person, why: [person.homeCity, likes ? `${likes} likes on their trips` : ''].filter(Boolean).join(' · ') || 'Trip planner' };
      }),
  );
  const rest = take(fresh.map((person) => ({ person, why: person.homeCity ?? 'Traveller' })));
  const nothing = !used.size;

  return (
    <Screen>
      {head}
      {me && (!me.travelStyles?.length || !me.dreamDestinations?.length || !home) ? (
        <Link href="/profile/edit" asChild>
          <Pressable style={StyleSheet.flatten([styles.tip, { backgroundColor: theme.backgroundElement }])}>
            <ThemedText type="small" themeColor="textSecondary">
              Add your home city, travel style and dream destinations to your profile for better matches.
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
      <Section title="Followed by people you follow" list={viaFollows} card={card} />
      <Section title={home ? `Near ${home.label}` : 'Near you'} list={near} card={card} />
      <Section title="Been where you've saved" note="Travellers who went to cities you've saved places in" list={beenThere} card={card} />
      <Section title="Travel like you" list={alike} card={card} />
      <Section title="Dream of the same places" list={dreamers} card={card} />
      <Section title="Popular trip planners" note="The people behind the most liked and copied trips" list={popular} card={card} />
      <Section title="More travellers" list={rest} card={card} />
      {nothing ? (
        <ThemedText themeColor="textSecondary">
          {followingIds.length ? "You're following everyone here. Nice." : 'No other travellers yet.'}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const count = (label: string, n: number) => (n ? `${label} ${n}` : label);

/** "san diego" → "San Diego", from the heart's own location when it has one. */
function cityName(key: string, h: { kind: string; name: string; location?: string }) {
  if (h.kind === 'city' && h.name) return h.name;
  const fromLocation = h.location?.split(',')[0].trim();
  if (fromLocation && fromLocation.toLowerCase() === key) return fromLocation;
  return key.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** A titled group of people: one row of cards, the rest behind "View all". */
function Section({ title, note, list, card }: { title: string; note?: string; list: Suggestion[]; card: (p: User, why: string) => ReactNode }) {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  const cols = width >= 1000 ? 3 : width >= 640 ? 2 : 1;
  const first = cols === 1 ? 2 : cols;
  const shown = open ? list : list.slice(0, first);
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {title}
          </ThemedText>
          {note ? (
            <ThemedText type="small" themeColor="textSecondary">
              {note}
            </ThemedText>
          ) : null}
        </View>
        {list.length > first ? (
          <Pressable onPress={() => setOpen(!open)} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {open ? 'Show less' : `View all ${list.length}`}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      <Cards>{shown.map(({ person, why }) => card(person, why))}</Cards>
    </View>
  );
}

/** Calm text tabs with an accent underline, like the trip page's. */
function Tabs({ tabs, value, onChange }: { tabs: { value: Tab; label: string; dot?: boolean }[]; value: Tab; onChange: (t: Tab) => void }) {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
      <View style={[styles.tabs, { borderColor: theme.backgroundSelected }]}>
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <Pressable key={t.value} onPress={() => onChange(t.value)} accessibilityRole="tab" accessibilityState={{ selected: active }} style={[styles.tab, active && { borderColor: Accent }]}>
              <ThemedText type="smallBold" style={{ color: active ? Accent : theme.textSecondary }}>
                {t.label}
              </ThemedText>
              {t.dot ? <View style={styles.dot} /> : null}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function Empty({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText themeColor="textSecondary">{text}</ThemedText>
      <Pressable onPress={onPress} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          {action} →
        </ThemedText>
      </Pressable>
    </View>
  );
}

function Header({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle">People</ThemedText>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name, city, travel style or dream destination"
        placeholderTextColor={theme.textSecondary}
        style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
    </View>
  );
}

/** Responsive grid: 1 column on phones, 2 on tablets, 3 on wide screens. */
function Cards({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const cols = width >= 1000 ? 3 : width >= 640 ? 2 : 1;
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((c, i) => (
        <View key={i} style={{ width: cols === 3 ? '32%' : cols === 2 ? '49%' : '100%', marginRight: i % cols === cols - 1 ? 0 : '2%' }}>
          {c}
        </View>
      ))}
    </View>
  );
}

/** A traveller as a card: photos from their best trips, who they are, their numbers, and a quiet Follow. */
function PersonCard({
  person,
  why,
  trips,
  stats,
  onError,
}: {
  person: User;
  why: string;
  trips: Trip[];
  stats: PersonStats;
  onError: (m: string) => void;
}) {
  const theme = useTheme();
  const covers = [...trips]
    .filter((t) => t.coverUrl)
    .sort((a, b) => b.likes - a.likes)
    .map((t) => t.coverUrl!)
    .filter((u, i, all) => all.indexOf(u) === i)
    .slice(0, 3);
  const { countries } = travelStats(person);
  const numbers: [number, string, string][] = [
    [trips.length, 'trip', 'trips'],
    [countries, 'country', 'countries'],
    [stats.followers, 'follower', 'followers'],
    [stats.following, 'following', 'following'],
  ];
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <Link href={`/people/${person.id}`} asChild>
        <Pressable style={styles.cardLink}>
          <View style={styles.cover}>
            <LinearGradient colors={coverGradient(person.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {covers.length >= 3 ? (
              <View style={styles.mosaic}>
                <Image source={{ uri: covers[0] }} style={styles.mosaicMain} contentFit="cover" transition={200} />
                <View style={styles.mosaicSide}>
                  <Image source={{ uri: covers[1] }} style={styles.mosaicSmall} contentFit="cover" transition={200} />
                  <Image source={{ uri: covers[2] }} style={styles.mosaicSmall} contentFit="cover" transition={200} />
                </View>
              </View>
            ) : covers[0] ? (
              <Image source={{ uri: covers[0] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            ) : null}
          </View>
          <View style={styles.cardBody}>
            <View style={[styles.cardAvatar, { borderColor: theme.backgroundElement }]}>
              <Avatar user={person} size={56} />
            </View>
            <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16, paddingRight: 96 }}>
              {person.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {why}
            </ThemedText>
            {person.bio ? (
              <ThemedText type="small" numberOfLines={2} style={{ marginTop: Spacing.one }}>
                {person.bio}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.cardFoot}>
            <View style={styles.stats}>
              {numbers.map(([n, one, many]) => (
                <ThemedText key={many} type="small" themeColor="textSecondary">
                  <ThemedText type="smallBold">{n}</ThemedText> {n === 1 ? one : many}
                </ThemedText>
              ))}
            </View>
            {stats.followedBy.length ? <FollowedBy people={stats.followedBy} /> : null}
          </View>
        </Pressable>
      </Link>
      {/* Sits over the card, level with the name, so the whole card stays one link. */}
      <View style={styles.follow}>
        <FollowButton userId={person.id} onError={onError} variant="quiet" />
      </View>
    </View>
  );
}

/** "Followed by Ana and 2 others you follow", with their photos. */
function FollowedBy({ people }: { people: User[] }) {
  const theme = useTheme();
  const more = people.length - 1;
  const who = more ? `${people[0].name.split(' ')[0]} and ${more} ${more === 1 ? 'other' : 'others'} you follow` : people[0].name;
  return (
    <View style={styles.followedBy}>
      <View style={{ flexDirection: 'row' }}>
        {people.slice(0, 3).map((p, i) => (
          <View key={p.id} style={[styles.miniAvatar, { marginLeft: i ? -6 : 0, borderColor: theme.backgroundElement }]}>
            <Avatar user={p} size={18} />
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
        Followed by {who}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 2, fontSize: 16 },
  tip: { borderRadius: 14, padding: Spacing.three },
  section: { gap: Spacing.three },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  tabs: { flexDirection: 'row', gap: Spacing.three + 4, borderBottomWidth: 1 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: Spacing.two, borderBottomWidth: 2, borderColor: 'transparent', marginBottom: -1 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Accent },
  sectionTitle: { fontSize: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  card: { borderRadius: 18, overflow: 'hidden', flex: 1 },
  cardLink: { flex: 1 },
  cover: { height: 150, backgroundColor: '#1d2a30' },
  mosaic: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 2 },
  mosaicMain: { flex: 2 },
  mosaicSide: { flex: 1, gap: 2 },
  mosaicSmall: { flex: 1 },
  cardBody: { paddingHorizontal: Spacing.three, gap: 2 },
  cardAvatar: { marginTop: -30, borderWidth: 3, borderRadius: 999, alignSelf: 'flex-start', marginBottom: Spacing.one },
  follow: { position: 'absolute', top: 150 + Spacing.two + 2, right: Spacing.three },
  cardFoot: { marginTop: 'auto', padding: Spacing.three, paddingTop: Spacing.three, gap: Spacing.two },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 2 },
  followedBy: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  miniAvatar: { borderWidth: 2, borderRadius: 999 },
});
