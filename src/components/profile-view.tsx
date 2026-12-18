import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, coverGradient, Radius, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadItemsFor, loadProfileFriends } from '@/lib/api';
import { countryByCode, flag } from '@/lib/countries';
import { daysUntil, formatRange } from '@/lib/dates';
import { formatDistanceValue, formatShortDistance, usePrefs } from '@/lib/prefs';
import { usePlacePhoto } from '@/lib/place-photos';
import { countdown, profilePath, tripsByTime } from '@/lib/profile';
import { followGraph, selectFollowEdges, useStore, type State } from '@/lib/store';
import { badgeReport, nextUp, socialOf } from '@/lib/badges';
import { useSocialCounts } from '@/hooks/use-social-counts';
import { ALL_CONTINENTS, travelSummary, UN_COUNTRIES, type TravelSummary } from '@/lib/travel-stats';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { BadgeMedal, metalColor, ProfileBadges, RankEmblem, RankPill } from './badge-ui';
import { coverOf, pinStyleOf, shownTitle } from '@/lib/profile-style';
import { ListCard, newListHref, useUserLists } from './list-ui';
import { CardGrid } from './place-card';
import { ThemedText } from './themed-text';
import { TripCard, tripDays, TripGrid } from './trip-card';
import { TripCover } from './trip-cover';
import { Grid } from './ui';
import { WorldMap } from './world-map';
import { defaultYear, yearInTravelSeason } from '@/lib/year-in-travel';

const VISIBILITY: Record<Trip['visibility'], string> = { public: 'Public', unlisted: 'Link only', private: 'Private' };
/** Trips shown in each row before "View all": one row of cards on a computer. */
const ROW = 3;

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
  const [open, setOpen] = useState<Record<string, boolean>>({});
  usePrefs(); // miles or km

  const showUpcoming = own || user.showUpcomingTrips !== false;
  const byTime = tripsByTime(trips);
  // Archived trips still count in the numbers and badges; only past ones stay on show.
  const live = (list: Trip[]) => list.filter((t) => !t.archived);
  const upcoming = showUpcoming ? live(byTime.upcoming) : [];
  const now = showUpcoming ? live(byTime.now) : [];
  const summary = travelSummary(user, trips, items, formatShortDistance);
  const { lists: userLists } = useUserLists(user.id);
  const socialCounts = useSocialCounts(user.id);
  const badges = badgeReport(user, trips, items, formatShortDistance, socialOf(user.id, trips, socialCounts, userLists, items));
  const title = shownTitle(user.profileStyle, badges);
  // Trip stickers (Customize profile): a badge's earned date is the end of the trip that reached it.
  const stickersFor = (t: Trip) =>
    user.profileStyle?.stickers && t.endDate ? badges.earned.filter((b) => b.earnedOn === t.endDate) : undefined;
  const countries = summary.unCountries;
  const continents = summary.continents.length;
  const styles_ = user.travelStyles ?? [];
  const dreams = user.dreamDestinations ?? [];
  const home = [user.homeCity, user.homeAirport ? `flies from ${user.homeAirport}` : ''].filter(Boolean).join(' · ');
  const shownTrips = [...now, ...upcoming, ...byTime.past, ...live(byTime.undated)];
  const narrow = width < 600;
  const wide = width >= 900;
  const avatarSize = narrow ? 96 : 132;
  const peopleHref = (tab: string) => `/people/${user.id}/follows?tab=${tab}` as const;
  const first = user.name.split(' ')[0];
  const row = (key: string, list: Trip[]) => (open[key] ? list : list.slice(0, ROW));
  const viewAll = (key: string, n: number) =>
    n > ROW ? { label: open[key] ? 'Show fewer' : `View all ${n}`, onPress: () => setOpen((o) => ({ ...o, [key]: !o[key] })) } : undefined;
  const note = (t: Trip) =>
    [own && t.visibility !== 'public' ? VISIBILITY[t.visibility] : '', t.ownerId !== user.id ? 'Joined' : '', t.likes ? `${t.likes} likes` : '']
      .filter(Boolean)
      .join(' · ');

  // The opt-in rank shield on the corner of the picture, like a level badge in a game.
  const rankCorner = user.showRank ? (
    <View style={styles.rankCorner} pointerEvents="none">
      <RankEmblem level={badges.rank.level} tier={badges.rank.tier} size={narrow ? 28 : 34} />
    </View>
  ) : null;

  const statTiles = [
    <Stat key="c" n={countries} label={countries === 1 ? 'Country' : 'Countries'} sub={continents ? `${continents} ${continents === 1 ? 'continent' : 'continents'}` : undefined} />,
    <Stat key="t" n={shownTrips.length} label={shownTrips.length === 1 ? 'Trip' : 'Trips'} />,
    <Stat key="f" n={graph.followers.length} label={graph.followers.length === 1 ? 'Follower' : 'Followers'} href={peopleHref('followers')} />,
    <Stat key="g" n={graph.following.length} label="Following" href={peopleHref('following')} />,
  ];
  // The header's right-hand card: where they are now or off to next, and the last trip they took.
  const nextTrip = now[0] ?? upcoming[0];
  const lastTrip = live(byTime.past)[0];
  const glanceTrips: GlanceTripProps[] = [
    ...(nextTrip
      ? [
          {
            label: now[0] ? 'Travelling now' : 'Next trip',
            trip: nextTrip,
            when: now[0] ? 'Away right now' : (() => { const d = daysUntil(nextTrip.startDate!); return d !== null ? `Leaves ${countdown(d)}` : ''; })(),
          },
        ]
      : []),
    ...(lastTrip ? [{ label: 'Last trip', trip: lastTrip, when: monthYear(lastTrip.endDate ?? lastTrip.startDate!) }] : []),
  ];

  const styleChips = styles_.map((s) => (
    <View key={s} style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small">{s}</ThemedText>
    </View>
  ));

  const nameLines = (
    <>
      <ThemedText type="subtitle" style={styles.name}>
        {user.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[user.username ? `@${user.username}` : '', home ? `📍 ${home}` : ''].filter(Boolean).join('   ')}
      </ThemedText>
      {title ? (
        <View style={[styles.titleRow, { borderColor: metalColor(title.metal) }]}>
          <BadgeMedal icon={title.icon} metal={title.metal} size={20} />
          <ThemedText type="smallBold" style={{ color: metalColor(title.metal) }}>
            {title.name}
          </ThemedText>
        </View>
      ) : null}
      {user.showRank ? (
        <View style={{ marginTop: Spacing.one }}>
          <RankPill report={badges} href={`/people/${user.id}/badges`} />
        </View>
      ) : null}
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
        // Phones: one sideways row out to the screen edges, so the next chip peeks in. Wider: they wrap.
        narrow ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipRow}>
            {styleChips}
          </ScrollView>
        ) : (
          <View style={[styles.wrap, { marginTop: Spacing.two }]}>{styleChips}</View>
        )
      ) : own ? (
        <Prompt text="Pick your travel style" />
      ) : null}
    </>
  );

  return (
    <View style={[styles.page, narrow && { gap: Spacing.four }]}>
      <View>
        <Banner trips={shownTrips} cover={user.profileCoverUrl} art={coverOf(user.profileStyle)?.source} seed={user.id} narrow={narrow} />
        {narrow ? (
          <>
            <View style={[styles.identity, { marginTop: -avatarSize / 2 }]}>
              <View style={[styles.avatarRing, { borderColor: theme.background, borderRadius: avatarSize }]}>
                <Avatar user={user} size={avatarSize} />
                {rankCorner}
              </View>
            </View>
            <View style={styles.nameBlock}>
              {nameLines}
              {actions ? <View style={[styles.actions, styles.actionsNarrow]}>{actions}</View> : null}
            </View>
          </>
        ) : (
          // Wide screens: name and bio sit beside the avatar with the actions on the right, so there's no
          // empty band under the cover.
          <View style={[styles.identity, { marginTop: -avatarSize / 2 }]}>
            <View style={[styles.avatarRing, { borderColor: theme.background, borderRadius: avatarSize }]}>
              <Avatar user={user} size={avatarSize} />
              {rankCorner}
            </View>
            <View style={[styles.nameBlock, styles.nameBeside, { paddingTop: avatarSize / 2 + Spacing.two }]}>{nameLines}</View>
            {wide ? (
              // Big screens: the numbers and their latest/next trip fill the right of the header instead of
              // a band of white space (the full-width numbers row below is dropped).
              <View style={[styles.glanceCol, { paddingTop: avatarSize / 2 + Spacing.three }]}>
                {actions ? <View style={styles.actions}>{actions}</View> : null}
                <View style={[styles.glance, { backgroundColor: theme.backgroundElement }]}>
                  <View style={styles.glanceStats}>{statTiles}</View>
                  {glanceTrips.length ? (
                    <View style={[styles.glanceTrips, { borderColor: theme.backgroundSelected }]}>
                      {glanceTrips.map((g) => (
                        <GlanceTrip key={g.label} {...g} />
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            ) : actions ? (
              <View style={[styles.actions, { paddingTop: avatarSize / 2 + Spacing.three }]}>{actions}</View>
            ) : null}
          </View>
        )}
      </View>

      {wide ? null : <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>{statTiles}</View>}

      {now.length ? (
        <TripRow narrow={narrow} width={width}>
          {now.map((t) => (
            <NowCard key={t.id} trip={t} />
          ))}
        </TripRow>
      ) : null}

      <TravelSection summary={summary} own={own} first={first} userId={user.id} trips={trips} narrow={narrow} pinStyle={pinStyleOf(user.profileStyle)} />

      {badges.earned.length || own ? (
        <Section title={own ? 'Your badges' : `${first}’s badges`}>
          <ProfileBadges report={badges} own={own} almost={own ? nextUp(badges) : []} pinned={user.profileStyle?.showcase} href={`/people/${user.id}/badges`} />
        </Section>
      ) : null}

      {upcoming.length > 0 && (
        <Section title="Up next" more={narrow ? undefined : viewAll('next', upcoming.length)}>
          <TripRow narrow={narrow} width={width}>
            {(narrow ? upcoming : row('next', upcoming)).map((t) => {
              const d = daysUntil(t.startDate!);
              return <TripCard key={t.id} trip={t} note={[d !== null ? `Leaves ${countdown(d)}` : '', note(t)].filter(Boolean).join(' · ')} />;
            })}
          </TripRow>
        </Section>
      )}

      {byTime.past.length > 0 && (
        <Section title={own ? 'Where you’ve been' : `Where ${first}’s been`} more={narrow ? undefined : viewAll('past', byTime.past.length)}>
          <TripRow narrow={narrow} width={width}>
            {(narrow ? byTime.past : row('past', byTime.past)).map((t) => (
              <TripCard key={t.id} trip={t} note={note(t) || undefined} stickers={stickersFor(t)} />
            ))}
          </TripRow>
        </Section>
      )}

      {live(byTime.undated).length > 0 && (
        <Section title={own ? 'Still dreaming up' : 'Planning'} more={narrow ? undefined : viewAll('undated', live(byTime.undated).length)}>
          <TripRow narrow={narrow} width={width}>
            {(narrow ? live(byTime.undated) : row('undated', live(byTime.undated))).map((t) => (
              <TripCard key={t.id} trip={t} note={note(t) || undefined} stickers={stickersFor(t)} />
            ))}
          </TripRow>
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

      <UserLists userId={user.id} own={own} narrow={narrow} width={width} />

      {friends.length > 0 && (
        <Section title={own ? 'Your travel friends' : `${first}’s travel friends`} more={own ? { label: 'Manage', href: '/people?tab=friends' } : undefined}>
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

/** Up to three trip photos side by side (one, edge to edge, on phones), or a colour wash when there are none. */
function Banner({ trips, cover, art, seed, narrow }: { trips: Trip[]; cover?: string; art?: number; seed: string; narrow: boolean }) {
  // A cover photo picked in Edit profile wins; otherwise the best-liked trip covers.
  const photos = cover ? [{ id: 'cover', coverUrl: cover }] : [...trips].filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes);
  const shown = photos.slice(0, narrow ? 1 : 3);
  const height = narrow ? 170 : 280;
  return (
    <View style={[styles.banner, narrow && styles.bannerPhone, { height }]}>
      <LinearGradient colors={coverGradient(seed)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {art ? (
        // Cover art earned with a badge (Customize profile) wins over photos.
        <Image source={art} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      ) : shown.length > 0 ? (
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

/**
 * A trip happening today: the photo with a small "Travelling now" label, then the name and how far into
 * it they are ("Dec 11 to Dec 23 · Day 7 of 13") under the photo, so nothing big sits over the picture.
 */
function NowCard({ trip }: { trip: Trip }) {
  const theme = useTheme();
  const total = trip.startDate && trip.endDate ? tripDays(trip.startDate, trip.endDate) : 0;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const day = trip.startDate && total ? Math.min(total, Math.max(1, tripDays(trip.startDate, today))) : 0;
  const when = [trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : '', day ? `Day ${day} of ${total}` : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      {/* One flat style object: Link asChild hands it to the <a> on web, where an array crashes the page. */}
      <Pressable style={StyleSheet.flatten([styles.nowCard, { backgroundColor: theme.backgroundElement }])}>
        <TripCover trip={trip} height={150}>
          <View style={styles.nowPill}>
            <View style={styles.liveDot} />
            <ThemedText style={styles.nowPillText}>TRAVELLING NOW</ThemedText>
          </View>
        </TripCover>
        <View style={styles.nowBody}>
          <ThemedText type="smallBold" style={styles.nowTitle} numberOfLines={1}>
            {trip.title}
          </ThemedText>
          {when ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {when}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

type GlanceTripProps = { label: string; trip: Trip; when: string };

/** One trip line in the header card: small cover, "Next trip" label, title and when. */
function GlanceTrip({ label, trip, when }: GlanceTripProps) {
  return (
    <Link href={`/trips/${trip.id}`} asChild>
      {/* One flat style object: Link asChild hands it to the <a> on web, where an array crashes the page. */}
      <Pressable accessibilityRole="link" style={styles.glanceTrip}>
        <View style={styles.glanceThumb}>
          <TripCover trip={trip} height={44} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.glanceLabel} numberOfLines={1}>
            {label}
          </ThemedText>
          <ThemedText type="smallBold" numberOfLines={1}>
            {trip.title}
          </ThemedText>
          {when ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>
              {when}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const monthYear = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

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

/**
 * Where they've been, at a glance: a world map with visited countries filled in, the big numbers (countries
 * of the UN's 195, continents, distance flown, flights, nights away, trips, cities, places) and a few fun
 * facts. Only trips that have ended count. Others see numbers from public trips only.
 */
function TravelSection({
  summary,
  own,
  first,
  userId,
  trips,
  narrow,
  pinStyle,
}: {
  summary: TravelSummary;
  own?: boolean;
  first: string;
  userId: string;
  trips: Trip[];
  narrow: boolean;
  pinStyle?: string;
}) {
  const theme = useTheme();
  const s = summary;
  if (!s.countries.length && !s.past.length) {
    return own ? (
      <Section title="Your travels">
        <Prompt text="Add the countries you've been to" />
      </Section>
    ) : null;
  }
  const flown = formatDistanceValue(s.km);
  const tiles: { n: string; of?: string; label: string }[] = [
    { n: fmt(s.unCountries), of: `/${UN_COUNTRIES}`, label: s.unCountries === 1 ? 'country' : 'countries' },
    { n: fmt(s.continents.length), of: `/${ALL_CONTINENTS}`, label: s.continents.length === 1 ? 'continent' : 'continents' },
    ...(s.usStates ? [{ n: fmt(s.usStates), of: '/50', label: s.usStates === 1 ? 'US state' : 'US states' }] : []),
    ...(s.km >= 1 ? [{ n: flown.value, label: `${flown.unit} flown` }] : []),
    ...(s.flights ? [{ n: fmt(s.flights), label: s.flights === 1 ? 'flight' : 'flights' }] : []),
    ...(s.nights ? [{ n: fmt(s.nights), label: s.nights === 1 ? 'night away' : 'nights away' }] : []),
    ...(s.past.length ? [{ n: fmt(s.past.length), label: s.past.length === 1 ? 'trip taken' : 'trips taken' }] : []),
    ...(s.cities ? [{ n: fmt(s.cities), label: s.cities === 1 ? 'city' : 'cities' }] : []),
    ...(s.places ? [{ n: fmt(s.places), label: s.places === 1 ? 'place visited' : 'places visited' }] : []),
  ];
  const names = s.countries
    .map((c) => countryByCode(c))
    .filter((c) => !!c)
    .sort((a, b) => a!.name.localeCompare(b!.name));
  return (
    <Section title={own ? 'Your travels' : `${first}’s travels`} more={own ? { label: 'Edit countries', href: '/settings/profile' } : undefined}>
      <WorldMap visited={s.countries} pins={s.pins} countryTrips={s.countryTrips} pinStyle={pinStyle} />
      {names.length ? (
        <ThemedText style={styles.flags} accessibilityLabel={names.map((c) => c!.name).join(', ')}>
          {names.map((c) => flag(c!.code)).join(' ')}
        </ThemedText>
      ) : null}
      <Grid minWidth={150} max={4} min={2} gap={Spacing.three} rowGap={Spacing.three}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile}>
            <ThemedText style={styles.tileNum} numberOfLines={1}>
              {t.n}
              {t.of ? <ThemedText style={[styles.tileOf, { color: theme.textSecondary }]}>{t.of}</ThemedText> : null}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {t.label}
            </ThemedText>
          </View>
        ))}
      </Grid>
      {s.past.length ? <YearLink year={defaultYear(trips)} own={own} first={first} userId={userId} /> : null}
      {s.facts.length ? (
        <Grid minWidth={240} max={3} gap={Spacing.three} rowGap={Spacing.three}>
          {s.facts.map((f) => {
            const body = (
              <View style={[styles.fact, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel} numberOfLines={1}>
                  {f.label}
                </ThemedText>
                <ThemedText type="smallBold" style={styles.factValue} numberOfLines={1}>
                  {f.value}
                </ThemedText>
                {f.sub ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {f.sub}
                  </ThemedText>
                ) : null}
              </View>
            );
            return f.tripId ? (
              <Link key={f.key} href={`/trips/${f.tripId}`} asChild>
                <Pressable accessibilityRole="link">{body}</Pressable>
              </Link>
            ) : (
              <View key={f.key}>{body}</View>
            );
          })}
        </Grid>
      ) : null}
      {/* The fine print on how things are counted: computers only, phones keep to the numbers. */}
      {narrow ? null : (
        <ThemedText type="small" themeColor="textSecondary" style={styles.footnote}>
          {[
            'Counts trips that have ended, plus countries added to the profile.',
            `Out of the UN’s ${UN_COUNTRIES} countries; places like Puerto Rico or Hong Kong show on the map but not in the count.`,
            own ? 'Others see numbers from your public trips only.' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        </ThemedText>
      )}
    </Section>
  );
}

const fmt = (n: number) => n.toLocaleString('en-US');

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
function UserLists({ userId, own, narrow, width }: { userId: string; own?: boolean; narrow: boolean; width: number }) {
  const { lists } = useUserLists(userId);
  if (!lists.length && !own) return null;
  const cards = lists.map((l) => <ListCard key={l.id} list={l} showOwner={false} />);
  return (
    <Section title={own ? 'Your lists' : 'Lists'}>
      {own ? (
        <Link href={newListHref()}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            ＋ Make a list of cities, countries or places
          </ThemedText>
        </Link>
      ) : null}
      {narrow && cards.length > 1 ? <SwipeRow width={width}>{cards}</SwipeRow> : <CardGrid>{cards}</CardGrid>}
    </Section>
  );
}

/** Trip cards: a grid on wider screens, one sideways row on phones with the next card peeking in. */
function TripRow({ narrow, width, children }: { narrow: boolean; width: number; children: ReactNode[] }) {
  if (!narrow || children.length < 2) return <TripGrid>{children}</TripGrid>;
  return <SwipeRow width={width}>{children}</SwipeRow>;
}

/**
 * A phone row out to the screen edges that scrolls sideways. Each card is most of the screen wide so the
 * next one peeks in, and a swipe stops with a card's left edge on the page edge.
 */
function SwipeRow({ width, children }: { width: number; children: ReactNode[] }) {
  const card = Math.round((width - Spacing.four * 2) * 0.86);
  const gap = Spacing.three;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={card + gap}
      decelerationRate="fast"
      style={styles.swipe}
      contentContainerStyle={[styles.swipeRow, { gap }]}>
      {children.map((c, i) => (
        <View key={i} style={{ width: card }}>
          {c}
        </View>
      ))}
    </ScrollView>
  );
}

/** "Your 2026 in travel": the year's trips, map and a picture to share (bolder in December and January). */
function YearLink({ year, own, first, userId }: { year: string; own?: boolean; first: string; userId: string }) {
  const theme = useTheme();
  const season = yearInTravelSeason();
  return (
    <Link href={own ? `/year/${year}?play=1` : `/year/${year}?who=${userId}&play=1`} asChild>
      <Pressable
        accessibilityRole="link"
        // One flat style object: Link asChild hands the child's style to the <a> on web, and an array there crashes the page.
        style={StyleSheet.flatten([styles.yearLink, { backgroundColor: season ? '#0f1a1d' : theme.backgroundElement }])}>
        <ThemedText style={{ fontSize: 22 }}>✨</ThemedText>
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold" style={season ? { color: '#fff' } : undefined}>
            {own ? `Your ${year} in travel` : `${first}’s ${year} in travel`}
          </ThemedText>
          <ThemedText type="small" style={{ color: season ? '#b9c8c4' : theme.textSecondary }}>
            {own ? 'Trips, countries and miles of the year, and a picture to share' : 'Trips, countries and miles of the year'}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

type More = { label: string; href: '/people?tab=friends' | '/settings/profile' } | { label: string; onPress: () => void };

function Section({ title, children, more }: { title: string; children: ReactNode; more?: More }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
          {title}
        </ThemedText>
        {more && 'href' in more ? (
          <Link href={more.href} asChild>
            <Pressable hitSlop={6}>
              <ThemedText type="small" style={{ color: Accent }}>
                {more.label}
              </ThemedText>
            </Pressable>
          </Link>
        ) : more ? (
          <Pressable hitSlop={6} onPress={more.onPress} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent }}>
              {more.label}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A quiet link to the profile editor, shown in place of an empty section on your own profile. */
function Prompt({ text }: { text: string }) {
  return (
    <Link href="/settings/profile" asChild>
      <Pressable hitSlop={6} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent }}>
          + {text}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: Spacing.one, borderWidth: 1.5, borderRadius: 999, paddingVertical: 2, paddingLeft: 3, paddingRight: 10 },
  yearLink: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 14, padding: Spacing.three },
  page: { gap: Spacing.five },
  banner: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#1d2a30' },
  identity: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.four },
  avatarRing: { borderWidth: 4, alignSelf: 'flex-start' },
  rankCorner: { position: 'absolute', right: -2, bottom: -2 },
  actions: { flexDirection: 'row', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.one, flexWrap: 'wrap', justifyContent: 'flex-end', flexShrink: 1 },
  nameBlock: { gap: Spacing.one, marginTop: Spacing.two, paddingHorizontal: Spacing.two },
  nameBeside: { flex: 1, marginTop: 0, paddingHorizontal: Spacing.four, minWidth: 0 },
  name: { lineHeight: 40 },
  bio: { marginTop: Spacing.one },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: Spacing.three },
  stat: { alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 13 },
  statSub: { fontSize: 11, lineHeight: 14 },
  actionsNarrow: { justifyContent: 'flex-start', marginTop: Spacing.two },
  glanceCol: { width: 330, flexShrink: 0, gap: Spacing.three },
  glance: { borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  glanceStats: { flexDirection: 'row' },
  glanceTrips: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.three },
  glanceTrip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  glanceThumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden' },
  glanceLabel: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 11, lineHeight: 14 },
  statNum: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  section: { gap: Spacing.two + 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three, borderRadius: 999 },
  friend: { alignItems: 'center', gap: Spacing.one },
  dream: { height: 150, borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#1d2a30' },
  dreamName: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700', padding: Spacing.three },
  flags: { fontSize: 18, lineHeight: 26 },
  tile: { gap: 2 },
  tileNum: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  tileOf: { fontSize: 15, fontWeight: '500' },
  fact: { borderRadius: 14, padding: Spacing.three, gap: 2 },
  factLabel: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 11 },
  factValue: { fontSize: 16, lineHeight: 22 },
  footnote: { fontSize: 12, lineHeight: 17 },
  nowCard: { borderRadius: 16, overflow: 'hidden' },
  nowPill: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  nowPillText: { color: Accent, fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Accent },
  nowBody: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, gap: 2 },
  nowTitle: { fontSize: 16, lineHeight: 22 },
  bannerPhone: { borderRadius: 0, marginHorizontal: -Spacing.four, marginTop: -Spacing.four },
  chipScroll: { marginTop: Spacing.two, marginHorizontal: -(Spacing.four + Spacing.two), flexGrow: 0 },
  chipRow: { gap: Spacing.two, paddingHorizontal: Spacing.four + Spacing.two },
  swipe: { marginHorizontal: -Spacing.four, flexGrow: 0 },
  swipeRow: { paddingHorizontal: Spacing.four },
  teaser: { alignItems: 'center', gap: Spacing.two, padding: Spacing.six, borderRadius: 20 },
  teaserActions: { flexDirection: 'row', gap: Spacing.four, marginTop: Spacing.two },
  signIn: { backgroundColor: Accent, paddingVertical: Spacing.two, paddingHorizontal: Spacing.four, borderRadius: Radius.button, marginTop: Spacing.two },
});
