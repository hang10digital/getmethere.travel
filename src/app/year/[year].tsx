import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BadgeChip } from '@/components/badge-ui';
import { BackLink } from '@/components/hero-top';
import { Image } from '@/components/image';
import { StoryPlayer } from '@/components/photo-reel';
import { ShareCardSheet } from '@/components/share-card-sheet';
import { yearStorySlides } from '@/components/year-story';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Chip, ErrorText, Grid, Screen } from '@/components/ui';
import { WorldMap } from '@/components/world-map';
import { TravelLoading } from '@/components/travel-loading';
import { Accent, Spacing } from '@/constants/theme';
import { useBadgeReport } from '@/hooks/use-badge-report';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { usePageTitle } from '@/lib/nav-trail';
import { formatDistanceValue, formatShortDistance } from '@/lib/prefs';
import { canSeeProfile, profilePath } from '@/lib/profile';
import { siteUrl } from '@/lib/share';
import type { ShareCardInput } from '@/lib/share-image';
import { friendStatus, selectAuthReady, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';
import { travelYears, yearInTravel } from '@/lib/year-in-travel';

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const names = (codes: string[]) => {
  const list = codes.map((c) => countryByCode(c)?.name ?? c);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : (list[0] ?? '');
};

/**
 * Year in travel (/year/2026): a traveller's year as a page to scroll and a picture to share. Your own by
 * default; ?who=<id> shows someone else's from their public trips (the same ones their profile counts).
 * The numbers, a month-by-month strip, the map of the year, first-time countries, the year's highlights,
 * badges earned and every trip.
 */
export default function YearInTravelScreen() {
  const { year: yearParam, who, play } = useLocalSearchParams<{ year: string; who?: string; play?: string }>();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const me = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const friendships = useStore(selectFriendships);
  const id = who || me?.id;
  const { user, self, report, trips, items, error } = useBadgeReport(id);
  const [sharing, setSharing] = useState(false);
  // ?play=1 (the My travel banner, the profile link) opens straight into the story.
  const [playing, setPlaying] = useState(play === '1');
  const year = /^\d{4}$/.test(yearParam ?? '') ? yearParam! : new Date().getFullYear().toString();
  usePageTitle(`${year} in travel`);

  if (!id) {
    return (
      <Screen>
        {authReady ? (
          <View style={{ gap: Spacing.three, alignItems: 'flex-start' }}>
            <ThemedText type="subtitle">Your year in travel</ThemedText>
            <ThemedText themeColor="textSecondary">Sign in to see your trips, countries and miles for {year}, and make a picture to share.</ThemedText>
            <Button label="Sign in" onPress={() => router.push('/sign-in')} />
          </View>
        ) : (
          <TravelLoading />
        )}
      </Screen>
    );
  }
  if (!user || !report) return <Screen>{error ? <ErrorText message={error} /> : <TravelLoading />}</Screen>;
  const isFriend = friendStatus(friendships, me?.id ?? null, user.id) === 'friends';
  if (!self && !canSeeProfile(user, me?.id ?? null, isFriend)) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">{user.name.split(' ')[0]}’s travel is private.</ThemedText>
      </Screen>
    );
  }

  const first = user.name.split(' ')[0];
  const y = yearInTravel(user, trips, items, year, formatShortDistance, report);
  const years = [...new Set([year, ...travelYears(trips)])].sort().reverse();
  const s = y.summary;
  const km = formatDistanceValue(s.km);
  const narrow = width < 640;
  const owner = self ? 'Your' : `${first}’s`;
  const maxNights = Math.max(1, ...y.months.map((m) => m.nights));
  const busiest = [...y.months].sort((a, b) => b.nights - a.nights)[0];
  const covers = y.trips.map((t) => t.coverUrl).filter((u): u is string => !!u?.startsWith('http'));
  const link = siteUrl(`/year/${year}?who=${user.id}`);
  const shareLink = user.profileVisibility === 'private' ? null : link;

  const numbers = [
    { value: String(y.trips.length), label: y.trips.length === 1 ? 'Trip' : 'Trips' },
    { value: String(y.nights), label: y.nights === 1 ? 'Night away' : 'Nights away' },
    { value: String(s.unCountries), label: s.unCountries === 1 ? 'Country' : 'Countries' },
    { value: String(s.cities), label: s.cities === 1 ? 'City' : 'Cities' },
    ...(s.flights ? [{ value: String(s.flights), label: s.flights === 1 ? 'Flight' : 'Flights' }] : []),
    ...(s.km >= 50 ? [{ value: km.value, label: `${km.unit} flown` }] : []),
  ];
  const highlights = [
    ...(y.newCountries.length ? [{ key: 'new', label: y.newCountries.length === 1 ? 'First time in' : 'First times', value: `${y.newCountries.map(flag).join(' ')}`, sub: names(y.newCountries) }] : []),
    ...(busiest?.nights ? [{ key: 'month', label: 'Busiest month', value: MONTH_NAMES[busiest.month - 1], sub: `${plural(busiest.nights, 'night')} away` }] : []),
    ...(y.awayPercent >= 1 ? [{ key: 'away', label: 'Time away', value: `${y.awayPercent}%`, sub: `of ${year} on the road` }] : []),
    ...s.facts.filter((f) => f.key !== 'year' && f.key !== 'country').map((f) => ({ key: f.key, label: f.label, value: f.value, sub: f.sub, tripId: f.tripId })),
  ];

  const card: ShareCardInput = {
    kicker: `${self ? 'My' : `${first}’s`} ${year} in travel`,
    title: y.trips.length ? `${plural(y.trips.length, 'trip')}, ${plural(s.unCountries, 'country', 'countries')}` : `${year} in travel`,
    subtitle: user.username ? `@${user.username}` : user.name,
    stats: numbers.slice(1, 7),
    photos: covers.slice(0, 4),
    map: { visited: s.countries, pins: s.pins },
    note: y.newCountries.length ? `First time in ${names(y.newCountries)}` : y.longest ? `Longest trip: ${y.longest.title}` : undefined,
    footer: (user.username ? siteUrl(`/u/${user.username}`) : link).replace(/^https?:\/\//, ''),
  };

  return (
    <Screen>
      <BackLink parent={{ label: self ? 'Your profile' : `${first}’s profile`, href: self ? '/account' : `/people/${user.id}` }} same={[profilePath(user), '/account']} />

      {/* The year in big numbers, over the year's trip photos. */}
      <View style={[styles.hero, narrow && styles.heroNarrow]}>
        {covers.length ? (
          <View style={StyleSheet.absoluteFill}>
            <View style={{ flex: 1, flexDirection: 'row' }}>
              {covers.slice(0, narrow ? 2 : 4).map((c) => (
                <Image key={c} source={{ uri: c }} style={{ flex: 1 }} contentFit="cover" />
              ))}
            </View>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,26,29,0.72)' }]} />
          </View>
        ) : null}
        <ThemedText type="smallBold" style={styles.kicker}>
          {owner} year in travel
        </ThemedText>
        <ThemedText style={[styles.bigYear, narrow && { fontSize: 64, lineHeight: 68 }]}>{year}</ThemedText>
        {y.trips.length ? (
          <View style={styles.numbers}>
            {numbers.map((n) => (
              <View key={n.label} style={{ minWidth: narrow ? 96 : 120 }}>
                <ThemedText style={styles.number}>{n.value}</ThemedText>
                <ThemedText type="small" style={styles.numberLabel}>
                  {n.label}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : (
          <ThemedText style={{ color: '#e4ecea' }}>
            {self ? `No trips that have ended in ${year} yet.` : `${first} has no public trips in ${year}.`}
          </ThemedText>
        )}
        <View style={styles.heroActions}>
          {y.trips.length ? <Button label={self ? 'Play my year' : `Play ${first}’s year`} icon="▶" onPress={() => setPlaying(true)} /> : null}
          {y.trips.length ? (
            <Pressable onPress={() => setSharing(true)} accessibilityRole="button" style={styles.lightButton}>
              <ThemedText type="smallBold" style={{ color: '#0f1a1d' }}>
                {self ? 'Share my year' : 'Share'}
              </ThemedText>
            </Pressable>
          ) : null}
          {self && !y.trips.length ? <Button label="Plan a trip" onPress={() => router.push('/trips/new')} /> : null}
        </View>
      </View>

      {years.length > 1 ? (
        <View style={styles.years}>
          {years.map((yy) => (
            <Chip key={yy} label={yy} selected={yy === year} onPress={() => router.replace(`/year/${yy}${who ? `?who=${who}` : ''}`)} />
          ))}
        </View>
      ) : null}

      {y.trips.length ? (
        <>
          {/* Month by month: a bar of nights away and each trip's emoji. */}
          <Section title="Month by month">
            <View style={styles.monthsRow}>
              {y.months.map((m) => (
                <View key={m.month} style={styles.month} accessibilityLabel={`${MONTH_NAMES[m.month - 1]}: ${plural(m.nights, 'night')} away`}>
                  <ThemedText style={{ fontSize: 16, minHeight: 22 }}>{m.trips.map((t) => t.emoji || '✈️').slice(0, 2).join('')}</ThemedText>
                  <View style={[styles.barTrack, { backgroundColor: theme.backgroundElement }]}>
                    <View style={[styles.barFill, { height: `${Math.round((m.nights / maxNights) * 100)}%` }]} />
                  </View>
                  <ThemedText type="small" themeColor={m.nights ? 'text' : 'textSecondary'}>
                    {MONTHS[m.month - 1]}
                  </ThemedText>
                </View>
              ))}
            </View>
          </Section>

          {s.countries.length ? (
            <Section title={`Where ${self ? 'you' : first} went`} sub={`${s.countries.map(flag).join(' ')}  ${names(s.countries)}`}>
              <View style={{ width: '100%', maxWidth: 860, alignSelf: 'center' }}>
                <WorldMap visited={s.countries} pins={s.pins} countryTrips={s.countryTrips} />
              </View>
            </Section>
          ) : null}

          {highlights.length ? (
            <Section title="Highlights">
              <Grid minWidth={220} max={3} gap={Spacing.three} rowGap={Spacing.three}>
                {highlights.map((h) => {
                  const body = (
                    <View style={[styles.fact, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small" themeColor="textSecondary">
                        {h.label}
                      </ThemedText>
                      <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 26 }} numberOfLines={2}>
                        {h.value}
                      </ThemedText>
                      {h.sub ? (
                        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                          {h.sub}
                        </ThemedText>
                      ) : null}
                    </View>
                  );
                  return 'tripId' in h && h.tripId ? (
                    <Link key={h.key} href={`/trips/${h.tripId}?tab=recap`} asChild>
                      <Pressable accessibilityRole="link">{body}</Pressable>
                    </Link>
                  ) : (
                    <View key={h.key}>{body}</View>
                  );
                })}
              </Grid>
            </Section>
          ) : null}

          {y.badges.length ? (
            <Section title={`Badges earned in ${year}`} sub={plural(y.badges.length, 'level')} link={{ label: 'All badges', href: `/people/${user.id}/badges` }}>
              <Grid minWidth={104} max={6} min={3} gap={Spacing.two} rowGap={Spacing.three}>
                {y.badges.slice(0, 12).map((b) => (
                  <BadgeChip key={b.key} badge={b} />
                ))}
              </Grid>
            </Section>
          ) : null}

          <Section title={`The trips`} sub={self ? 'Open one for its recap: photo reel, numbers and journal.' : undefined}>
            <TripGrid>
              {y.trips.map((t) => (
                <TripCard key={t.id} trip={t} />
              ))}
            </TripGrid>
          </Section>
        </>
      ) : null}

      {playing && y.trips.length ? (
        <StoryPlayer
          frame
          title={`${owner} ${year} in travel`}
          slides={yearStorySlides({ y, user, self, items })}
          onClose={() => setPlaying(false)}
          end={
            <View style={styles.storyEnd}>
              <ThemedText style={[styles.kicker, { textAlign: 'center' }]}>That was {year}</ThemedText>
              <View style={[styles.numbers, { justifyContent: 'center' }]}>
                {numbers.map((x) => (
                  <View key={x.label} style={{ minWidth: 96, alignItems: 'center' }}>
                    <ThemedText style={styles.number}>{x.value}</ThemedText>
                    <ThemedText type="small" style={styles.numberLabel}>
                      {x.label}
                    </ThemedText>
                  </View>
                ))}
              </View>
              <Button
                label={self ? 'Share my year' : 'Share'}
                style={{ alignSelf: 'center' }}
                onPress={() => {
                  setPlaying(false);
                  setSharing(true);
                }}
              />
              <Pressable onPress={() => setPlaying(false)} hitSlop={8} accessibilityRole="button">
                <ThemedText type="smallBold" style={{ color: '#fff', textAlign: 'center' }}>
                  See the whole page
                </ThemedText>
              </Pressable>
            </View>
          }
        />
      ) : null}
      {sharing ? (
        <ShareCardSheet
          title={self ? `Share your ${year}` : `Share ${first}’s ${year}`}
          card={card}
          link={shareLink}
          linkNote={
            self && user.profileVisibility !== 'public'
              ? 'The link shows your public trips only, to people who can see your profile.'
              : self
                ? 'The link shows your public trips only.'
                : undefined
          }
          fileName={`${year}-in-travel`}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </Screen>
  );
}

function Section({ title, sub, link, children }: { title: string; sub?: string; link?: { label: string; href: string }; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three }}>
        <View style={{ flex: 1, gap: Spacing.half }}>
          <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 26 }}>
            {title}
          </ThemedText>
          {sub ? (
            <ThemedText type="small" themeColor="textSecondary">
              {sub}
            </ThemedText>
          ) : null}
        </View>
        {link ? (
          <Link href={link.href as never} asChild>
            <Pressable accessibilityRole="link" hitSlop={6}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {link.label} →
              </ThemedText>
            </Pressable>
          </Link>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: Spacing.five, gap: Spacing.three, backgroundColor: '#0f1a1d', overflow: 'hidden' },
  heroNarrow: { padding: Spacing.four },
  kicker: { color: Accent, textTransform: 'uppercase', letterSpacing: 2 },
  bigYear: { color: '#fff', fontSize: 96, lineHeight: 100, fontWeight: '800', letterSpacing: -2 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  number: { color: '#fff', fontSize: 36, lineHeight: 40, fontWeight: '800' },
  numberLabel: { color: '#b9c8c4', textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  lightButton: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, justifyContent: 'center' },
  storyEnd: { gap: Spacing.four, alignItems: 'center', maxWidth: 520 },
  heroActions: { flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap', alignItems: 'center' },
  years: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  monthsRow: { flexDirection: 'row', gap: Spacing.one, alignItems: 'flex-end' },
  month: { flex: 1, alignItems: 'center', gap: Spacing.one },
  barTrack: { width: '70%', maxWidth: 36, height: 90, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%', backgroundColor: Accent, borderRadius: 8 },
  fact: { borderRadius: 14, padding: Spacing.three, gap: Spacing.half, minHeight: 104 },
});
