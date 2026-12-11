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
import { coverGradient, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllPeople, loadPublicTrips } from '@/lib/api';
import { homeOf } from '@/lib/home';
import { personMatches, sharedDreams, sharedStyles, travelStats } from '@/lib/profile';
import { selectCurrentUser, selectFollowingIds, selectPublicTrips, useStore, type State } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

const selectUsers = (s: State) => s.users;
const ROW_MAX = 6;

type Suggestion = { person: User; why: string };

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
  const { error } = useLoad(() => Promise.all([loadAllPeople(), loadPublicTrips()]), me?.id ?? 'guest');
  const [query, setQuery] = useState('');
  const [followError, setFollowError] = useState<string | null>(null);

  const tripsBy = new Map<string, Trip[]>();
  for (const t of publicTrips) tripsBy.set(t.ownerId, [...(tripsBy.get(t.ownerId) ?? []), t]);
  const popularity = (u: User) => (tripsBy.get(u.id) ?? []).reduce((n, t) => n + t.likes + t.copies * 3, 0);
  const others = users.filter((u) => u.id !== me?.id && u.name);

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
        const n = tripsBy.get(person.id)!.length;
        return { person, why: `${n} public ${n === 1 ? 'trip' : 'trips'}` };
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
            <PersonCard key={person.id} person={person} why={why} trips={tripsBy.get(person.id) ?? []} onError={setFollowError} />
          ))}
        </Cards>
      </View>
    );

  const nothing = !near.length && !alike.length && !dreamers.length && !popular.length && !rest.length;

  return (
    <Screen wide>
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
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle">Find travellers</ThemedText>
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

/** A traveller as a card: cover photo from their best trip, their photo, why they're suggested, Follow. */
function PersonCard({ person, why, trips, onError }: { person: User; why: string; trips: Trip[]; onError: (m: string) => void }) {
  const theme = useTheme();
  const cover = [...trips].filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes)[0];
  const { countries } = travelStats(person);
  const meta = [why, countries ? `${countries} countries` : ''].filter(Boolean).join(' · ');
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <Link href={`/people/${person.id}`} asChild>
        <Pressable>
          <View style={styles.cover}>
            <LinearGradient colors={coverGradient(person.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {cover?.coverUrl ? <Image source={{ uri: cover.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
          </View>
          <View style={styles.cardBody}>
            <View style={[styles.cardAvatar, { borderColor: theme.backgroundElement }]}>
              <Avatar user={person} size={56} />
            </View>
            <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
              {person.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {meta}
            </ThemedText>
            {person.bio ? (
              <ThemedText type="small" numberOfLines={2} style={{ marginTop: Spacing.one }}>
                {person.bio}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
      </Link>
      <View style={styles.cardFoot}>
        <FollowButton userId={person.id} onError={onError} />
      </View>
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
  cover: { height: 110, backgroundColor: '#1d2a30' },
  cardBody: { paddingHorizontal: Spacing.three, gap: 2 },
  cardAvatar: { marginTop: -30, borderWidth: 3, borderRadius: 999, alignSelf: 'flex-start', marginBottom: Spacing.one },
  cardFoot: { padding: Spacing.three, paddingTop: Spacing.two },
});
