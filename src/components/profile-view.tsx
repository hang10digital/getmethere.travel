import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { COUNTRIES, countryByCode, flag } from '@/lib/countries';
import type { Continent } from '@/lib/places';
import { usePlacePhoto } from '@/lib/place-photos';
import { travelStats } from '@/lib/profile';
import { followGraph, selectFollowEdges, useStore, type State } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ListCard, useUserLists } from './list-ui';
import { CardGrid } from './place-card';
import { ThemedText } from './themed-text';
import { TripCard, TripGrid } from './trip-card';

const CONTINENT_ORDER: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'];
const COUNTRIES_IN = Object.fromEntries(
  CONTINENT_ORDER.map((c) => [c, COUNTRIES.filter((x) => x.continent === c).length]),
) as Record<Continent, number>;

const VISIBILITY: Record<Trip['visibility'], string> = { public: 'Public', unlisted: 'Unlisted', private: 'Private' };

/**
 * A traveller's profile: a cover photo from their trips, their photo and home base, stats and
 * followers, travel style, dream destinations as photos, countries by continent, and their trips.
 * `own` shows every trip with its visibility, and prompts to fill in empty sections.
 */
export function ProfileView({ user, trips, own, actions }: { user: User; trips: Trip[]; own?: boolean; actions?: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const edges = useStore(selectFollowEdges);
  const graph = followGraph(edges, user.id);
  const friends = useStore((s: State) => s.users.filter((u) => graph.friends.includes(u.id)), graph.friends.join(','));
  const { countries, continents } = travelStats(user);
  const styles_ = user.travelStyles ?? [];
  const dreams = user.dreamDestinations ?? [];
  const visited = (user.countriesVisited ?? []).map(countryByCode).filter((c) => !!c).map((c) => c!);
  const home = [user.homeCity, user.homeAirport ? `flies from ${user.homeAirport}` : ''].filter(Boolean).join(' · ');
  const publicTrips = trips.filter((t) => t.visibility === 'public');
  const cover = [...trips].filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes)[0];
  const narrow = width < 600;
  const avatarSize = narrow ? 96 : 124;
  const peopleHref = (tab: string) => `/people/${user.id}/follows?tab=${tab}` as const;

  return (
    <View style={styles.page}>
      <View>
        <View style={[styles.banner, { height: narrow ? 170 : 240 }]}>
          <LinearGradient colors={coverGradient(user.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {cover?.coverUrl ? (
            <Image source={{ uri: cover.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          ) : null}
          <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
        </View>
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
          {home ? (
            <ThemedText type="small" themeColor="textSecondary">
              📍 {home}
            </ThemedText>
          ) : null}
          {user.bio ? <ThemedText style={styles.bio}>{user.bio}</ThemedText> : own ? <Prompt text="Add a short bio" /> : null}
          {actions && narrow ? <View style={[styles.actions, styles.actionsNarrow]}>{actions}</View> : null}
        </View>
      </View>

      <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
        <Stat n={countries} label={countries === 1 ? 'Country' : 'Countries'} />
        <Stat n={continents} label={continents === 1 ? 'Continent' : 'Continents'} />
        <Stat n={publicTrips.length} label={publicTrips.length === 1 ? 'Trip' : 'Trips'} />
        <Stat n={graph.followers.length} label={graph.followers.length === 1 ? 'Follower' : 'Followers'} href={peopleHref('followers')} />
        <Stat n={graph.following.length} label="Following" href={peopleHref('following')} />
      </View>

      {friends.length > 0 && (
        <Link href={peopleHref('friends')} asChild>
          <Pressable style={styles.friends}>
            <View style={styles.stack}>
              {friends.slice(0, 5).map((f, i) => (
                <View key={f.id} style={[styles.stacked, { marginLeft: i ? -10 : 0, borderColor: theme.background }]}>
                  <Avatar user={f} size={32} />
                </View>
              ))}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Follow each other ·{' '}
              {friends
                .slice(0, 2)
                .map((f) => f.name.split(' ')[0])
                .join(', ')}
              {friends.length > 2 ? ' and more' : ''}
            </ThemedText>
          </Pressable>
        </Link>
      )}

      {(styles_.length > 0 || own) && (
        <Section title="Travel style">
          {styles_.length ? (
            <View style={styles.wrap}>
              {styles_.map((s) => (
                <View key={s} style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="small">{s}</ThemedText>
                </View>
              ))}
            </View>
          ) : (
            <Prompt text="Pick your travel style" />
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

      {trips.length > 0 ? (
        <Section title={own ? 'Your trips' : 'Trips'}>
          <TripGrid>
            {trips.map((t) => (
              <TripCard
                key={t.id}
                trip={t}
                note={[own ? VISIBILITY[t.visibility] : '', t.likes ? `${t.likes} likes` : '', t.copies ? `${t.copies} copies` : '']
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))}
          </TripGrid>
        </Section>
      ) : own ? (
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
    </View>
  );
}

function Stat({ n, label, href }: { n: number; label: string; href?: `/people/${string}` }) {
  const body = (
    <View style={styles.stat}>
      <ThemedText style={styles.statNum}>{n}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statLabel} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
  if (!href) return body;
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
        {title}
      </ThemedText>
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
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 13 },
  actionsNarrow: { justifyContent: 'flex-start', marginTop: Spacing.two },
  statNum: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  friends: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: -Spacing.two },
  stack: { flexDirection: 'row' },
  stacked: { borderWidth: 2, borderRadius: 999 },
  section: { gap: Spacing.two + 4 },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two + 4 },
  pill: { paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
  dream: { height: 150, borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#1d2a30' },
  dreamName: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700', padding: Spacing.three },
  continentHead: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: Accent },
  flags: { fontSize: 22, lineHeight: 30 },
});
