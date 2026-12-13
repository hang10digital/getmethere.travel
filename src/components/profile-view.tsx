import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, coverGradient, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadItemsFor, loadProfileFriends } from '@/lib/api';
import { COUNTRIES, countryByCode, flag } from '@/lib/countries';
import { daysUntil, formatRange } from '@/lib/dates';
import type { Continent } from '@/lib/places';
import { usePlacePhoto } from '@/lib/place-photos';
import { citiesFromTrips, countdown, profilePath, travelStats, tripsByTime } from '@/lib/profile';
import { followGraph, selectFollowEdges, useStore, type State } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ListCard, useUserLists } from './list-ui';
import { CardGrid } from './place-card';
import { ThemedText } from './themed-text';
import { TripCard, TripGrid } from './trip-card';
import { TripCover } from './trip-cover';
import { Grid } from './ui';

const CONTINENT_ORDER: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'];
const COUNTRIES_IN = Object.fromEntries(
  CONTINENT_ORDER.map((c) => [c, COUNTRIES.filter((x) => x.continent === c).length]),
) as Record<Continent, number>;

const VISIBILITY: Record<Trip['visibility'], string> = { public: 'Public', unlisted: 'Link only', private: 'Private' };
/** Past trips shown before "Show all". */
const PAST_SHOWN = 6;

/**
 * A traveller's profile, made to be shared: a photo banner from their trips, who they are, their numbers
 * (countries, cities, trips, followers), where they are now and what's next, where they've been, their
 * lists, travel friends, countries by continent and dream destinations.
 *
 * `own` is your own profile: every trip you're on (private ones marked), and prompts to fill empty sections.
 * Others see public trips only, and upcoming ones only if the person allows it (showUpcomingTrips).
 */
export function ProfileView({ user, trips, own, actions }: { user: User; trips: Trip[]; own?: boolean; actions?: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const edges = useStore(selectFollowEdges);
  const graph = followGraph(edges, user.id);
  const tripIds = trips.map((t) => t.id).join(',');
  const items = useStore((s: State) => s.items.filter((i) => tripIds.includes(i.tripId)), tripIds);
  useLoad(() => loadItemsFor(trips.map((t) => t.id)), tripIds);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  useLoad(() => loadProfileFriends(user.id).then(setFriendIds), user.id);
  const friends = useStore((s: State) => s.users.filter((u) => friendIds.includes(u.id)), friendIds.join(','));
  const [showAllPast, setShowAllPast] = useState(false);

  const showUpcoming = own || user.showUpcomingTrips !== false;
  const byTime = tripsByTime(trips);
  const upcoming = showUpcoming ? byTime.upcoming : [];
  const now = showUpcoming ? byTime.now : [];
  const cities = citiesFromTrips(trips, items);
  const { countries, continents } = travelStats(user);
  const styles_ = user.travelStyles ?? [];
  const dreams = user.dreamDestinations ?? [];
  const visited = (user.countriesVisited ?? []).map(countryByCode).filter((c) => !!c).map((c) => c!);
  const home = [user.homeCity, user.homeAirport ? `flies from ${user.homeAirport}` : ''].filter(Boolean).join(' · ');
  const shownTrips = [...now, ...upcoming, ...byTime.past, ...byTime.undated];
  const narrow = width < 600;
  const avatarSize = narrow ? 96 : 132;
  const peopleHref = (tab: string) => `/people/${user.id}/follows?tab=${tab}` as const;
  const first = user.name.split(' ')[0];
  const note = (t: Trip) =>
    [own && t.visibility !== 'public' ? VISIBILITY[t.visibility] : '', t.ownerId !== user.id ? 'Joined' : '', t.likes ? `${t.likes} likes` : '']
      .filter(Boolean)
      .join(' · ');

  return (
    <View style={styles.page}>
      <View>
        <Banner trips={shownTrips} cover={user.profileCoverUrl} seed={user.id} narrow={narrow} />
        <View style={[styles.identity, { marginTop: -avatarSize / 2 }]}>
          <View style={[styles.avatarRing, { borderColor: theme.background, borderRadius: avatarSize }]}>
            <Avatar user={user} size={avatarSize} />
          </View>
          {actions && !narrow ? <View style={[styles.actions, { paddingTop: avatarSize / 2 + Spacing.two }]}>{actions}</View> : null}
        </View>
        <View style={styles.nameBlock}>
          <ThemedText type="subtitle" style={styles.name}>
            {user.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[user.username ? `@${user.username}` : '', home ? `📍 ${home}` : ''].filter(Boolean).join('   ')}
          </ThemedText>
          {user.bio ? <ThemedText style={styles.bio}>{user.bio}</ThemedText> : own ? <Prompt text="Add a short bio" /> : null}
          {user.instagram ? (
            <ThemedText
              type="small"
              style={{ color: Accent }}
              onPress={() => Linking.openURL(`https://instagram.com/${user.instagram}`)}
              accessibilityRole="link">
              Instagram @{user.instagram}
            </ThemedText>
          ) : null}
          {styles_.length ? (
            <View style={[styles.wrap, { marginTop: Spacing.two }]}>
              {styles_.map((s) => (
                <View key={s} style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="small">{s}</ThemedText>
                </View>
              ))}
            </View>
          ) : own ? (
            <Prompt text="Pick your travel style" />
          ) : null}
          {actions && narrow ? <View style={[styles.actions, styles.actionsNarrow]}>{actions}</View> : null}
        </View>
      </View>

      <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
        <Stat n={countries} label={countries === 1 ? 'Country' : 'Countries'} sub={continents ? `${continents} ${continents === 1 ? 'continent' : 'continents'}` : undefined} />
        {cities.length > 0 ? <Stat n={cities.length} label={cities.length === 1 ? 'City' : 'Cities'} /> : null}
        <Stat n={shownTrips.length} label={shownTrips.length === 1 ? 'Trip' : 'Trips'} />
        <Stat n={graph.followers.length} label={graph.followers.length === 1 ? 'Follower' : 'Followers'} href={peopleHref('followers')} />
        <Stat n={graph.following.length} label="Following" href={peopleHref('following')} />
      </View>

      {now.map((t) => (
        <NowCard key={t.id} trip={t} who={own ? 'You’re' : `${first}’s`} />
      ))}

      {upcoming.length > 0 && (
        <Section title="Up next">
          <TripGrid>
            {upcoming.map((t) => {
              const d = daysUntil(t.startDate!);
              return <TripCard key={t.id} trip={t} note={[d !== null ? `Leaves ${countdown(d)}` : '', note(t)].filter(Boolean).join(' · ')} />;
            })}
          </TripGrid>
        </Section>
      )}

      {byTime.past.length > 0 && (
        <Section title={own ? 'Where you’ve been' : `Where ${first}’s been`}>
          <TripGrid>
            {(showAllPast ? byTime.past : byTime.past.slice(0, PAST_SHOWN)).map((t) => (
              <TripCard key={t.id} trip={t} note={note(t) || undefined} />
            ))}
          </TripGrid>
          {byTime.past.length > PAST_SHOWN && (
            <Pressable onPress={() => setShowAllPast((v) => !v)} hitSlop={6} style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="small" style={{ color: Accent }}>
                {showAllPast ? 'Show fewer' : `Show all ${byTime.past.length} trips`}
              </ThemedText>
            </Pressable>
          )}
        </Section>
      )}

      {byTime.undated.length > 0 && (
        <Section title={own ? 'Still dreaming up' : 'Planning'}>
          <TripGrid>
            {byTime.undated.map((t) => (
              <TripCard key={t.id} trip={t} note={note(t) || undefined} />
            ))}
          </TripGrid>
        </Section>
      )}

      {shownTrips.length === 0 && own ? (
        <Section title="Your trips">
          <Link href="/trips/new" asChild>
            <Pressable style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="small" style={{ color: Accent }}>
                + Plan your first trip
              </ThemedText>
            </Pressable>
          </Link>
        </Section>
      ) : null}

      <UserLists userId={user.id} own={own} />

      {friends.length > 0 && (
        <Section title={own ? 'Your travel friends' : `${first}’s travel friends`} more={own ? { label: 'Manage', href: '/friends' } : undefined}>
          <Grid minWidth={92} max={8} gap={Spacing.two} rowGap={Spacing.three}>
            {friends.slice(0, 16).map((f) => (
              <Link key={f.id} href={profilePath(f)} asChild>
                <Pressable style={styles.friend}>
                  <Avatar user={f} size={64} />
                  <ThemedText type="small" numberOfLines={1} style={{ textAlign: 'center' }}>
                    {f.name.split(' ')[0]}
                  </ThemedText>
                </Pressable>
              </Link>
            ))}
          </Grid>
        </Section>
      )}

      {(visited.length > 0 || own) && (
        <Section title={visited.length ? `Been to ${visited.length} ${visited.length === 1 ? 'country' : 'countries'}` : 'Countries visited'}>
          {visited.length ? (
            <View style={{ gap: Spacing.three }}>
              {CONTINENT_ORDER.map((c) => {
                const here = visited.filter((v) => v.continent === c);
                if (!here.length) return null;
                const share = here.length / COUNTRIES_IN[c];
                return (
                  <View key={c} style={{ gap: Spacing.one + 2 }}>
                    <View style={styles.continentHead}>
                      <ThemedText type="smallBold">{c}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {here.length} of {COUNTRIES_IN[c]}
                      </ThemedText>
                    </View>
                    <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
                      <View style={[styles.barFill, { width: `${Math.max(3, share * 100)}%` }]} />
                    </View>
                    <ThemedText style={styles.flags}>
                      {here.map((v) => (
                        <ThemedText key={v.code} accessibilityLabel={v.name} style={styles.flags}>
                          {flag(v.code)}{' '}
                        </ThemedText>
                      ))}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          ) : (
            <Prompt text="Add the countries you've been to" />
          )}
        </Section>
      )}

      {(dreams.length > 0 || own) && (
        <Section title="Dream destinations">
          {dreams.length ? (
            <View style={styles.wrap}>
              {dreams.map((d) => (
                <DreamTile key={d} place={d} width={narrow ? '48%' : '31.5%'} />
              ))}
            </View>
          ) : (
            <Prompt text="Add places you dream of going" />
          )}
        </Section>
      )}
    </View>
  );
}

/**
 * The profile header when you can't see the rest: their picture and name, and why the rest is hidden
 * (sign in, or travel friends only).
 */
export function ProfileTeaser({ user, signedIn, actions }: { user: User; signedIn: boolean; actions?: ReactNode }) {
  const theme = useTheme();
  const first = user.name.split(' ')[0];
  return (
    <View style={[styles.teaser, { backgroundColor: theme.backgroundElement }]}>
      <Avatar user={user} size={112} />
      <ThemedText type="subtitle" style={[styles.name, { textAlign: 'center' }]}>
        {user.name}
      </ThemedText>
      {user.username ? (
        <ThemedText type="small" themeColor="textSecondary">
          @{user.username}
        </ThemedText>
      ) : null}
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', maxWidth: 420 }}>
        {signedIn
          ? `${first} shares their trips, lists and travel map with travel friends only.`
          : `Sign in to see ${first}’s trips, lists and travel map.`}
      </ThemedText>
      {signedIn ? (
        actions ? <View style={styles.teaserActions}>{actions}</View> : null
      ) : (
        <Pressable onPress={() => router.push('/sign-in')} style={styles.signIn} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            Sign in or join free
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

/** Up to three trip photos side by side (one on phones), or a colour wash when there are none. */
function Banner({ trips, cover, seed, narrow }: { trips: Trip[]; cover?: string; seed: string; narrow: boolean }) {
  // A cover photo picked in Edit profile wins; otherwise the best-liked trip covers.
  const photos = cover ? [{ id: 'cover', coverUrl: cover }] : [...trips].filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes);
  const shown = photos.slice(0, narrow ? 1 : 3);
  const height = narrow ? 180 : 280;
  return (
    <View style={[styles.banner, { height }]}>
      <LinearGradient colors={coverGradient(seed)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {shown.length > 0 ? (
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', gap: 3 }]}>
          <Image source={{ uri: shown[0].coverUrl }} style={{ flex: 2 }} contentFit="cover" transition={200} />
          {shown.length > 1 ? (
            <View style={{ flex: 1, gap: 3 }}>
              {shown.slice(1).map((t) => (
                <Image key={t.id} source={{ uri: t.coverUrl }} style={{ flex: 1 }} contentFit="cover" transition={200} />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.3)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
    </View>
  );
}

/** "Mark's in Lisbon right now": a trip happening today, big. */
function NowCard({ trip, who }: { trip: Trip; who: string }) {
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      <Pressable>
        <TripCover trip={trip} height={200}>
          <View style={styles.nowOverlay}>
            <View style={styles.nowBadge}>
              <View style={styles.liveDot} />
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {who} travelling now
              </ThemedText>
            </View>
            <ThemedText style={styles.nowTitle}>{trip.title}</ThemedText>
            {trip.startDate && trip.endDate ? (
              <ThemedText style={styles.nowDates}>{formatRange(trip.startDate, trip.endDate)}</ThemedText>
            ) : null}
          </View>
        </TripCover>
      </Pressable>
    </Link>
  );
}

function Stat({ n, label, sub, href }: { n: number; label: string; sub?: string; href?: `/people/${string}` }) {
  const body = (
    <View style={styles.stat}>
      <ThemedText style={styles.statNum}>{n}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statLabel} numberOfLines={1}>
        {label}
      </ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.statSub} numberOfLines={1}>
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
  if (!href) return <View style={{ flex: 1 }}>{body}</View>;
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={{ flex: 1 }}>
        {body}
      </Pressable>
    </Link>
  );
}

/** A dream destination as a photo with its name over it. */
function DreamTile({ place, width }: { place: string; width: `${number}%` }) {
  const photo = usePlacePhoto(place);
  return (
    <View style={[styles.dream, { width }]}>
      <LinearGradient colors={coverGradient(place)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']}
        locations={[0.4, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <ThemedText style={styles.dreamName} numberOfLines={2}>
        {place.charAt(0).toUpperCase() + place.slice(1)}
      </ThemedText>
    </View>
  );
}

/** Their lists ("Top 10 breakfast spots in San Diego"). Yours include private ones. */
function UserLists({ userId, own }: { userId: string; own?: boolean }) {
  const { lists } = useUserLists(userId);
  if (!lists.length) return null;
  return (
    <Section title={own ? 'Your lists' : 'Lists'}>
      <CardGrid>
        {lists.map((l) => (
          <ListCard key={l.id} list={l} showOwner={false} />
        ))}
      </CardGrid>
    </Section>
  );
}

function Section({ title, children, more }: { title: string; children: ReactNode; more?: { label: string; href: '/friends' } }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
          {title}
        </ThemedText>
        {more ? (
          <Link href={more.href} asChild>
            <Pressable hitSlop={6}>
              <ThemedText type="small" style={{ color: Accent }}>
                {more.label}
              </ThemedText>
            </Pressable>
          </Link>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A quiet link to the profile editor, shown in place of an empty section on your own profile. */
function Prompt({ text }: { text: string }) {
  return (
    <Link href="/profile/edit" asChild>
      <Pressable hitSlop={6} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent }}>
          + {text}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  page: { gap: Spacing.five },
  banner: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#1d2a30' },
  identity: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.four },
  avatarRing: { borderWidth: 4, alignSelf: 'flex-start' },
  actions: { flexDirection: 'row', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.one, flexWrap: 'wrap', justifyContent: 'flex-end', flexShrink: 1 },
  nameBlock: { gap: Spacing.one, marginTop: Spacing.two, paddingHorizontal: Spacing.two },
  name: { lineHeight: 40 },
  bio: { maxWidth: 560, marginTop: Spacing.one },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: Spacing.three },
  stat: { alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 13 },
  statSub: { fontSize: 11, lineHeight: 14 },
  actionsNarrow: { justifyContent: 'flex-start', marginTop: Spacing.two },
  statNum: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  section: { gap: Spacing.two + 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three, borderRadius: 999 },
  friend: { alignItems: 'center', gap: Spacing.one },
  dream: { height: 150, borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#1d2a30' },
  dreamName: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700', padding: Spacing.three },
  continentHead: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: Accent },
  flags: { fontSize: 22, lineHeight: 30 },
  nowOverlay: { flex: 1, justifyContent: 'flex-end', padding: Spacing.four, gap: Spacing.one },
  nowBadge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', backgroundColor: AccentTint, borderRadius: 999, paddingVertical: 4, paddingHorizontal: Spacing.three },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent },
  nowTitle: { color: '#ffffff', fontSize: 26, lineHeight: 32, fontWeight: '700' },
  nowDates: { color: '#ffffff', opacity: 0.9 },
  teaser: { alignItems: 'center', gap: Spacing.two, padding: Spacing.six, borderRadius: 20 },
  teaserActions: { flexDirection: 'row', gap: Spacing.four, marginTop: Spacing.two },
  signIn: { backgroundColor: Accent, paddingVertical: Spacing.two, paddingHorizontal: Spacing.four, borderRadius: 999, marginTop: Spacing.two },
});
