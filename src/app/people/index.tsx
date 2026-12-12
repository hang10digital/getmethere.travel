import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Children, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { PersonRow } from '@/components/person-row';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllFollows, loadAllPeople, searchPublicTrips } from '@/lib/api';
import { EMPTY_FILTERS } from '@/lib/explore';
import { homeOf } from '@/lib/home';
import { personMatches, sharedDreams, sharedStyles, travelStats } from '@/lib/profile';
import { friendLists, selectCurrentUser, selectFriendships, selectFollowEdges, selectFollowingIds, selectPublicTrips, useStore, type State } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

const selectUsers = (s: State) => s.users;
const ROW_MAX = 6;

type Suggestion = { person: User; why: string };
type PersonStats = { followers: number; following: number; followedBy: User[] };

/**
 * Find travellers to follow: people near you, people who travel like you, people who dream of the
 * same places, and popular trip planners. Search covers names, home cities, styles and dreams.
 */
export default function PeopleScreen() {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const users = useStore(selectUsers);
  const publicTrips = useStore(selectPublicTrips);
  const followingIds = useStore(selectFollowingIds);
  const edges = useStore(selectFollowEdges);
  // The most popular public trips (not all of them), for travellers' cards and who's popular.
  const { error } = useLoad(
    () => Promise.all([loadAllPeople(), searchPublicTrips({ filters: EMPTY_FILTERS }, 0, 200), loadAllFollows()]),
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

  if (query.trim()) {
    const hits = others.filter((u) => personMatches(u, query)).sort((a, b) => popularity(b) - popularity(a));
    return (
      <Screen>
        <Header query={query} setQuery={setQuery} />
        <ErrorText message={error ?? followError} />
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

  // Each person shows up once, in the first section that fits them.
  const fresh = others.filter((u) => !followingIds.includes(u.id));
  const used = new Set<string>();
  const take = (list: Suggestion[]) => {
    const out = list.filter((s) => !used.has(s.person.id)).slice(0, ROW_MAX);
    out.forEach((s) => used.add(s.person.id));
    return out;
  };
  const home = me ? homeOf(me) : null;
  const near = home
    ? take(
        fresh
          .filter((u) => [u.homeCity, u.homeAirport].some((x) => x && home.places.has(x.trim().toLowerCase())))
          .map((person) => ({ person, why: `Also near ${home.label}` })),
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

  const section = (title: string, list: Suggestion[], note?: string) =>
    list.length > 0 && (
      <View style={styles.section}>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {title}
          </ThemedText>
          {note ? (
            <ThemedText type="small" themeColor="textSecondary">
              {note}
            </ThemedText>
          ) : null}
        </View>
        <Cards>
          {list.map(({ person, why }) => (
            <PersonCard
              key={person.id}
              person={person}
              why={why}
              trips={tripsBy.get(person.id) ?? []}
              stats={statsOf(person)}
              onError={setFollowError}
            />
          ))}
        </Cards>
      </View>
    );

  const nothing = !near.length && !alike.length && !dreamers.length && !popular.length && !rest.length;

  return (
    <Screen>
      <Header query={query} setQuery={setQuery} />
      <ErrorText message={error ?? followError} />
      {me && (!me.travelStyles?.length || !me.dreamDestinations?.length || !home) ? (
        <Link href="/profile/edit" asChild>
          <Pressable style={StyleSheet.flatten([styles.tip, { backgroundColor: theme.backgroundElement }])}>
            <ThemedText type="small" themeColor="textSecondary">
              Add your home city, travel style and dream destinations to your profile for better matches.
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
      {section(home ? `Near ${home.label}` : 'Near you', near)}
      {section('Travel like you', alike)}
      {section('Dream of the same places', dreamers)}
      {section('Popular trip planners', popular, 'The people behind the most liked and copied trips')}
      {section('More travellers', rest)}
      {nothing ? (
        <ThemedText themeColor="textSecondary">
          {followingIds.length ? "You're following everyone here. Nice." : 'No other travellers yet.'}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function Header({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const { friends, incoming } = friendLists(friendships, me?.id ?? null);
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three, flexWrap: 'wrap' }}>
        <ThemedText type="subtitle">Find travellers</ThemedText>
        {me ? (
          <Link href="/friends">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {incoming.length
                ? `${incoming.length} travel friend ${incoming.length === 1 ? 'request' : 'requests'} →`
                : `Travel friends${friends.length ? ` (${friends.length})` : ''} →`}
            </ThemedText>
          </Link>
        ) : null}
      </View>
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
