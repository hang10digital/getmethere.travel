import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateField } from '@/components/date-field';
import { AdminEditButton, isChosenPhoto, PlaceBookingEditor, PlacePhotoEditor, PlaceVisibility, useAdmin } from '@/components/admin-edit';
import { staysHref, ThingCard, useCanonicalCity } from '@/components/city-ui';
import { DayTimeline } from '@/components/day-timeline';
import { ShowMore, usePaging } from '@/components/explore-ui';
import { areaHref } from '@/components/area-ui';
import { AddToList, InLists, ListsWithPlace } from '@/components/list-ui';
import { AddPlacePhoto } from '@/components/add-place-photo';
import { cityHref, Photo, standInFor } from '@/components/place-card';
import { PlaceMap } from '@/components/place-map';
import { HeartButton, useThingStats } from '@/components/heart-button';
import { Comments, commentsOf, VoteArrows } from '@/components/reviews';
import { PersonRow } from '@/components/person-row';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { ErrorText, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { placeTickets, stayBooking } from '@/lib/place-booking';
import { hotelStatus } from '@/lib/deals';
import { cityStays, PRICE_LEVELS, priceLabel, priceLevel, stayStyle, type StayStyle } from '@/lib/stays';
import { hotelProgramOf } from '@/lib/wallet';
import { isListedPlace } from '@/lib/travel-place';
import { deletePlaceRating, loadPlace, rememberPlace, savePlaceInfo, savePlacePhoto, votePlace, type PlaceToRemember } from '@/lib/api';
import { cityKeyFromParam, cityKeyOf, itemPlaceId, movedPlaceKey, placeFromTrips, placeKeyOf, timeLabel, type City, type Place, type SampleDay } from '@/lib/discover';
import { categoryOf, subtypeOf } from '@/lib/item-types';
import { sightLabel } from '@/lib/thing-kinds';
import { useCityAreas, type CityArea } from '@/lib/areas';
import { metresBetween } from '@/lib/geocode';
import { cleanWebsite } from '@/lib/google-places';
import { usePlaceInfo, type PlaceInfo, type StoredPlaceInfo } from '@/lib/place-info';
import { canUpgrade, goodLeadPhoto, ownArticleFits, photoIdentity, stayFits, usePlacePhotoFor, wikimediaUrl } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectMyWallet, selectPlaceReviews, selectPlaceRow, selectUser, useStore, type State } from '@/lib/store';
import type { Category, Trip } from '@/lib/types';

type ViewRef = React.ComponentRef<typeof View>;
const selectAllItems = (s: State) => s.items;
const CATS: Category[] = ['stay', 'activity'];

/**
 * A place's own page: a hotel, sight or restaurant. Built from three layers:
 * - Travellers (ours): trips that include it, who's been, their photos, and up/down votes with comments.
 * - Free facts, stored once found: Wikipedia's description and photo, OpenStreetMap's address, phone,
 *   website and hours, and a map pin.
 * - Google (free id and photo list only): a photo when there's no free one, and more on tap.
 *
 * Works for any stay or activity, even one only in a private trip: the item's link passes its name.
 */
export default function PlaceScreen() {
  const params = useLocalSearchParams<{ city: string; place: string; name?: string; cat?: string; sub?: string; where?: string; gid?: string }>();
  const slug = params.place ?? '';
  const { trips, cities, loading, error } = useCityTrips(params.city);
  const cityParam = cityKeyFromParam(params.city, cities, params.where);
  useCanonicalCity(params.city, cities.length || params.where ? cityParam : undefined);
  const items = useStore(selectAllItems);
  const user = useStore(selectCurrentUser);

  // From public trips: the place in this city, or a day trip listed under this city.
  const place: Place | null = useMemo(() => {
    const direct = placeFromTrips(trips, items, cityParam, slug);
    if (direct) return direct;
    const c = cities.find((x) => x.key === cityParam);
    const dayTrip = c?.dayTrips.find((p) => p.key === slug);
    if (!dayTrip) return null;
    return placeFromTrips(trips, items, cityKeyOf(dayTrip.location) ?? cityParam, slug) ?? dayTrip;
  }, [trips, items, cities, cityParam, slug]);

  // Old links to a plan's own page ("sunset-at-sunset-cliffs") go to its place's page ("sunset-cliffs").
  const moved = useMemo(() => (place || !trips.length ? null : movedPlaceKey(items, cityParam, slug)), [place, trips, items, cityParam, slug]);
  useEffect(() => {
    if (moved) router.replace(`/places/${params.city}/${moved}` as Href);
  }, [moved, params.city]);

  const placeKey = `${place ? (cityKeyOf(place.location) ?? cityParam) : cityParam}/${slug}`;
  const row = useStore(selectPlaceRow(placeKey), placeKey);
  const reviews = useStore(selectPlaceReviews(placeKey), placeKey);
  const rowLoad = useLoad(() => loadPlace(placeKey), placeKey);
  const stats = useThingStats('place', placeKey);

  const name = place?.title ?? row?.name ?? params.name ?? '';
  const category = (place?.category ?? row?.category ?? params.cat) as Category | undefined;
  const subtype = place?.subtype ?? row?.subtype ?? params.sub ?? 'other';
  const town = place?.location || row?.location || params.where || undefined;
  const known = row?.googlePlaceId ?? params.gid ?? null;
  const toRemember: PlaceToRemember | null =
    name && category && CATS.includes(category) ? { placeKey, name, category, subtype, location: town } : null;

  // An id found by name is saved, so the next visitor doesn't look it up again (signed-in visitors only).
  const remembering = useRef(toRemember);
  useEffect(() => {
    remembering.current = toRemember;
  });
  const saveId = useCallback((googlePlaceId: string) => {
    const r = remembering.current;
    if (r && isListedPlace(r.placeKey, r.name)) void rememberPlace({ ...r, googlePlaceId }).catch(() => undefined);
  }, []);
  const storedPhoto = usePlacePhotoFor(name && category ? { title: name, location: town, category, subtype } : null);
  const saveInfo = useCallback((found: StoredPlaceInfo) => {
    const r = remembering.current;
    if (r && isListedPlace(r.placeKey, r.name)) void savePlaceInfo(r, found).catch(() => undefined);
  }, []);
  const info = usePlaceInfo(row === undefined && rowLoad.loading ? '' : name, town, known, saveId, (row?.info as StoredPlaceInfo | undefined) ?? null, saveInfo);
  const [editingPhoto, setEditingPhoto] = useState(false);
  // Hotel dates live here, so the floating bar on phones books the same dates as the box.
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const bookButton = useRef<ViewRef>(null);
  const viewTop = useRef<ViewRef>(null);
  const [pastBook, setPastBook] = useState(false);
  const wide = useWindowDimensions().width >= 900;
  const theme = useTheme();
  const admin = useAdmin();
  // The neighbourhood it's in, when the city has one that names it.
  const areaList = useCityAreas(cities.find((c) => c.key === (place?.cityKey ?? cityParam)));
  const inArea = areaList.find((a) => [...a.places, ...a.stays].some((p) => p.key === slug));

  const g = info.google;
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  // Wikipedia found by name can be the wrong article (the city's own, for "San Diego Zoo"). When Google
  // knows the place, an article pinned more than 2 km away from it is dropped, with its photo and pin.
  // Votes: one up or down per traveller, with an optional comment (our own data, no per-view cost).
  const comments = commentsOf(reviews);
  const near = (at: { lat: number; lng: number } | undefined, metres: number) => !at || !g?.location || metresBetween(at, g.location) <= metres;
  const wiki = info.wiki && near(info.wiki.at, 2000) ? info.wiki : null;
  const pin = [wiki?.at, info.osm?.at].find((at) => at && near(at, 600)) ?? null;
  // Every trip it's in (private ones counted, not shown), or at least the public ones we can see.
  const n = Math.max(place?.trips.length ?? 0, stats?.trips ?? 0);
  const hearts = stats?.hearts ?? 0;
  const rawSite = g?.website ?? info.osm?.website;
  const website = rawSite ? cleanWebsite(rawSite).url : undefined;

  // Photos: one an admin chose first, then travellers' own, then the lead photo of the place's own
  // Wikipedia article (it beats a Commons or Flickr photo found earlier, and replaces it in the database),
  // then whatever else was stored. No Google photos (paid per view): with none of these, the hero shows a
  // stock stand-in for its kind, tagged "Stock photo".
  const photos: { url: string; credit?: string; link?: string }[] = [];
  // The same picture is shown once: the hero is never repeated in the strip below, even at another size.
  const seen = new Set<string>();
  const addPhoto = (p: { url: string; credit?: string; link?: string }) => {
    const id = photoIdentity(p.url);
    if (seen.has(id)) return;
    seen.add(id);
    photos.push(p);
  };
  const chosen = storedPhoto && isChosenPhoto(storedPhoto.url) ? storedPhoto : null;
  const townName = town?.split(',')[0].trim();
  const wikiUrl = wikimediaUrl(wiki?.photo);
  // Hotels: only a Wikipedia photo of the hotel itself, never one of a namesake or the town.
  const wikiPhoto =
    wiki && wikiUrl && wikiUrl !== wikimediaUrl(storedPhoto?.url) && goodLeadPhoto({ source: wikiUrl }) && (category !== 'stay' || stayFits(name, townName, wiki.title))
      ? { url: wikiUrl, credit: `Wikipedia: ${wiki.title}`, link: wiki.link }
      : null;
  // The place's own article ("Balboa Park (San Diego)"), not one that only shares a word with it.
  const ownLead = wikiPhoto && ownArticleFits(name, townName, wiki!.title) && (!storedPhoto || canUpgrade(storedPhoto, name, townName)) ? wikiPhoto : null;
  if (chosen) addPhoto(chosen);
  if (place?.photoUrl) addPhoto({ url: place.photoUrl });
  if (ownLead) addPhoto(ownLead);
  if (!place?.photoUrl && storedPhoto && !chosen) addPhoto(storedPhoto);
  if (wikiPhoto && !ownLead) addPhoto(wikiPhoto);
  const [hero, ...more] = photos;
  // Store the better photo, so cards and the next visitor get it too (signed-in visitors only).
  const upgradeUrl = ownLead && storedPhoto && toRemember && isListedPlace(toRemember.placeKey, toRemember.name) ? ownLead.url : null;
  useEffect(() => {
    if (upgradeUrl && toRemember && ownLead) void savePlacePhoto(toRemember, ownLead, { upgrade: true }).catch(() => undefined);
    // Once per photo found for the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upgradeUrl, toRemember?.placeKey]);

  // Real days from travellers' trips that stop here, best-liked first (the city's sample days).
  const cityKeyHere = place?.cityKey ?? cityParam;
  const atPlace = useCallback((i: SampleDay['items'][number]) => itemPlaceId(i) === slug, [slug]);
  const daysHere = useMemo(
    () =>
      (cities.find((c) => c.key === cityKeyHere)?.days ?? [])
        .filter((d) => d.items.some(atPlace))
        .sort((a, b) => b.trip.likes + b.trip.copies * 3 - (a.trip.likes + a.trip.copies * 3)),
    [cities, cityKeyHere, atPlace],
  );
  const dayPages = usePaging(daysHere, placeKey, 3);

  // Phones: once the booking button has scrolled up out of view, a bar with the same button floats at the
  // bottom. Measured against a fixed marker at the top of the scrolling area (the site header sits above).
  const onScroll = useCallback(() => {
    const btn = bookButton.current;
    const top = viewTop.current;
    if (!btn || !top) return;
    top.measureInWindow((_x, topY) => {
      btn.measureInWindow((_bx, y, _w, h) => {
        const past = y + h < topY;
        setPastBook((was) => (was === past ? was : past));
      });
    });
  }, []);

  // Everyday stops (a barber, a friend's house) and places an admin hid have no public page; admins still
  // see it, to show it again.
  if (!name || (!admin && !isListedPlace(placeKey, name))) {
    return (
      <Screen>
        <ErrorText message={error} />
        {!loading && !rowLoad.loading && (
          <ThemedText themeColor="textSecondary">
            We couldn&apos;t find that place.{' '}
            <Link href="/cities">
              <ThemedText style={{ color: Accent }}>Explore cities</ThemedText>
            </Link>
          </ThemedText>
        )}
      </Screen>
    );
  }

  const city = cities.find((c) => c.key === (place?.cityKey ?? cityParam));
  const type = subtypeOf(category ?? 'activity', subtype);
  const typeLabel = (category === 'activity' ? sightLabel(name, subtype) : null) ?? (subtype === 'other' && category ? categoryOf(category).label : type.label);
  const save = toRemember ? (vote: 1 | -1 | null, note: string) => votePlace(toRemember, vote, note) : undefined;
  const remove = () => deletePlaceRating(placeKey);

  const book = bookingFor({ name, town, category, subtype, placeKey, checkIn, checkOut });
  const floatBar = !wide && !!book;

  // The hero already says the type and town.
  // A plain Google Maps link (free): with the place's id it opens the exact place.
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, town].filter(Boolean).join(', '))}${info.googleId ? `&query_place_id=${encodeURIComponent(info.googleId)}` : ''}`;

  return (
    <Screen
      onScroll={floatBar ? onScroll : undefined}
      overlay={
        floatBar ? (
          <>
            <View ref={viewTop} pointerEvents="none" style={styles.viewTop} />
            {pastBook ? <BookBar book={book!} name={name} /> : null}
          </>
        ) : undefined
      }>
      <View style={styles.top}>
        {city ? (
          <Link href={cityHref(city)}>
            <ThemedText type="small" themeColor="textSecondary">
              ← {city.name}
            </ThemedText>
          </Link>
        ) : (
          <Link href="/cities">
            <ThemedText type="small" themeColor="textSecondary">
              ← Explore cities
            </ThemedText>
          </Link>
        )}
        {admin ? (
          <View style={styles.adminRow}>
            <PlaceVisibility placeKey={placeKey} name={name} />
            {toRemember ? <AdminEditButton label="Edit photo" onPress={() => setEditingPhoto(true)} /> : null}
          </View>
        ) : null}
      </View>
      {editingPhoto && toRemember ? (
        <PlacePhotoEditor
          place={toRemember}
          current={storedPhoto ?? hero}
          cardKey={placeKeyOf(name, town)}
          onClose={() => setEditingPhoto(false)}
        />
      ) : null}

      <View>
        <Photo id={placeKey} url={hero?.url} icon={type.icon} height={360} standIn={category ? standInFor(category, subtype, name) : undefined} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>{[typeLabel, town].filter(Boolean).join(' · ')}</ThemedText>
          <ThemedText style={styles.heroTitle}>{name}</ThemedText>
          {save ? (
            <View style={{ marginVertical: 4 }}>
              <VoteArrows votes={reviews} mine={mine} signedIn={!!user} onSave={save} onRemove={remove} onPhoto />
            </View>
          ) : null}
          {n > 0 || hearts > 0 ? (
            <ThemedText style={styles.kicker}>
              {[
                hearts > 0 ? `♥ ${hearts} ${hearts === 1 ? 'heart' : 'hearts'}` : '',
                n > 0 ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : '',
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </ThemedText>
          ) : null}
          {place?.doing?.length ? (
            <ThemedText style={styles.kicker} numberOfLines={1}>
              Travellers come for {joinWords(place.doing.slice(0, 3).map((d) => d.toLowerCase()))}
            </ThemedText>
          ) : null}
        </View>
        {category && CATS.includes(category) ? (
          <HeartButton thing={{ kind: 'place', key: placeKey, name, category, subtype, location: town, photoUrl: hero?.url }} />
        ) : null}
      </View>
      {hero?.credit ? <Credit photo={hero} /> : null}
      {inArea || category ? (
        <View style={{ gap: 4, marginTop: hero?.credit ? 0 : -Spacing.two }}>
          {inArea ? (
            <ThemedText type="small" themeColor="textSecondary">
              In{' '}
              <Link href={areaHref(inArea)}>
                <ThemedText type="small" style={{ color: Accent }}>
                  {inArea.name}
                </ThemedText>
              </Link>
              {inArea.blurb ? ` · ${(inArea.blurb.match(/^[^.]*\.?/)?.[0] ?? '')}` : ''}
            </ThemedText>
          ) : null}
          <InLists placeKey={placeKey} />
        </View>
      ) : null}

      {more.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
          {more.map((p) => (
            <View key={p.url} style={{ gap: 4, width: 220 }}>
              <Image source={{ uri: p.url }} style={styles.thumb} contentFit="cover" transition={150} />
              {p.credit ? <Credit photo={p} /> : null}
            </View>
          ))}
        </ScrollView>
      ) : null}

      {toRemember ? <AddPlacePhoto place={toRemember} hasPhoto={!!hero} /> : null}

      <View style={wide ? styles.cols : styles.stack}>
        <View style={wide ? styles.side : undefined}>
          <BookingCard
            book={book}
            buttonRef={bookButton}
            dates={{ checkIn, checkOut, setCheckIn, setCheckOut }}
            name={name}
            town={town}
            category={category}
            subtype={subtype}
            placeKey={placeKey}
            website={website}
            compare={category === 'stay' && city ? { href: staysHref(city), label: `Compare hotels in ${city.name}` } : undefined}
            add={
              category ? (
                <View style={{ gap: Spacing.two }}>
                  <SaveToTrip
                    place={{ title: name, category, subtype, location: town ?? '', photoUrl: place?.photoUrl }}
                    newTripTitle={town ? `${town} trip` : undefined}
                  />
                  {CATS.includes(category) ? (
                    <AddToList
                      cityKey={placeKey.slice(0, placeKey.indexOf('/'))}
                      item={{ placeKey, name, category, subtype, location: town, photoUrl: place?.photoUrl }}
                    />
                  ) : null}
                </View>
              ) : null
            }
          />
        </View>
        <View style={styles.main}>
          <Section title="About">
            {wiki?.summary ? (
              <>
                <ThemedText>{wiki.summary}</ThemedText>
                <Pressable onPress={() => Linking.openURL(wiki.link)} hitSlop={6}>
                  <ThemedText type="small" themeColor="textSecondary">
                    From Wikipedia →
                  </ThemedText>
                </Pressable>
              </>
            ) : (
              <ThemedText>{glance({ name, town, category, subtype, typeLabel, osm: info.osm, trips: n, hearts, dayTrip: place?.dayTrip ? city?.name : undefined, time: timeLabel(place?.timeOfDay) })}</ThemedText>
            )}
          </Section>

          <PlaceFacts g={g} osm={info.osm} category={category} name={name} subtype={subtype} />

          <PlaceMap googleId={info.googleId} at={pin} googleAt={g?.location} name={name} />
          <Pressable onPress={() => Linking.openURL(mapsLink)} hitSlop={8} style={{ marginTop: -Spacing.two }}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              📍 Open in Google Maps
            </ThemedText>
          </Pressable>
        </View>
      </View>

      <View nativeID="comments" style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.panelHead}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            {comments.length ? `Comments (${comments.length})` : 'Comments'}
          </ThemedText>
          {save ? <VoteArrows votes={reviews} mine={mine} signedIn={!!user} onSave={save} onRemove={remove} /> : null}
        </View>
        <Comments votes={reviews} mine={mine} signedIn={!!user} onSave={save} onRemove={remove} />
      </View>

      {daysHere.length > 0 && city ? (
        <View style={{ gap: Spacing.three }}>
          <View style={{ gap: 4 }}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Days that include {name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Real days from travellers&apos; itineraries, hour by hour, with what they did before and after.
            </ThemedText>
          </View>
          <Grid minWidth={320} max={3} rowGap={Spacing.three}>
            {dayPages.page.map((d) => (
              <DayTimeline key={d.id} day={d} cityName={city.name} highlight={atPlace} />
            ))}
          </Grid>
          <ShowMore shown={dayPages.shown} total={dayPages.total} noun="days" onPress={dayPages.more} />
        </View>
      ) : null}

      {place && place.trips.length > 0 ? <TripsRow trips={place.trips} title={category === 'stay' ? 'Trips that stayed here' : 'Trips that include it'} /> : null}

      {place ? <PeopleHere trips={place.trips} stay={category === 'stay'} /> : null}

      <ListsWithPlace placeKey={placeKey} titleStyle={styles.sectionTitle} noun={category === 'stay' ? 'hotel' : 'place'} />

      {category === 'stay' && city ? <SimilarStays city={city} self={slug} name={name} subtype={subtype} areas={areaList} /> : null}
      {/* Room for the floating bar, so it never covers the end of the page. */}
      {floatBar ? <View style={{ height: 64 }} /> : null}
    </Screen>
  );
}

/** Trips that include it, in a sideways row (three show at a time on a wide screen), newest first. */
function TripsRow({ trips, title }: { trips: Trip[]; title: string }) {
  const theme = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const x = useRef(0);
  // Whole cards fit the row: three across on a wide screen, two on a tablet, one and a bit on a phone.
  const [rowWidth, setRowWidth] = useState(0);
  const across = rowWidth >= 840 ? 3 : rowWidth >= 560 ? 2 : 1.15;
  const cardWidth = rowWidth ? (rowWidth - Spacing.three * (Math.ceil(across) - 1)) / across : 300;
  const list = [...trips].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? '')).slice(0, 12);
  const step = (dir: 1 | -1) => {
    x.current = Math.max(0, x.current + dir * Math.floor(across) * (cardWidth + Spacing.three));
    ref.current?.scrollTo({ x: x.current, animated: true });
  };
  const arrow = (dir: 1 | -1) => (
    <Pressable
      onPress={() => step(dir)}
      accessibilityLabel={dir === 1 ? 'More trips' : 'Earlier trips'}
      hitSlop={6}
      style={({ pressed }) => [styles.scrollButton, { borderColor: theme.backgroundSelected }, pressed && { opacity: 0.7 }]}>
      <ThemedText type="smallBold">{dir === 1 ? '→' : '←'}</ThemedText>
    </Pressable>
  );
  return (
    <View style={{ gap: Spacing.three }} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
      <View style={styles.panelHead}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          {title}{trips.length > 1 ? ` (${trips.length})` : ''}
        </ThemedText>
        {list.length > Math.floor(across) ? (
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            {arrow(-1)}
            {arrow(1)}
          </View>
        ) : null}
      </View>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => {
          x.current = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={64}
        contentContainerStyle={{ gap: Spacing.three }}>
        {list.map((t) => (
          <View key={t.id} style={{ width: cardWidth }}>
            <TripCard trip={t} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/**
 * Travellers who shared a trip with it in (trip owners only: people added to someone's trip didn't choose
 * to be shown), most trips first. Like the city page's "People who've been".
 */
function PeopleHere({ trips, stay }: { trips: Trip[]; stay?: boolean }) {
  const byOwner = new Map<string, { trips: number; last?: string }>();
  for (const t of trips) {
    const o = byOwner.get(t.ownerId) ?? { trips: 0 };
    o.trips++;
    if (t.startDate && (!o.last || t.startDate > o.last)) o.last = t.startDate;
    byOwner.set(t.ownerId, o);
  }
  const ids = [...byOwner.keys()];
  const users = useStore((s) => ids.map((id) => selectUser(id)(s)).filter((u): u is NonNullable<typeof u> => !!u), ids.join('|'));
  if (!users.length) return null;
  const ranked = [...users].sort((a, b) => byOwner.get(b.id)!.trips - byOwner.get(a.id)!.trips || (byOwner.get(b.id)!.last ?? '').localeCompare(byOwner.get(a.id)!.last ?? ''));
  const shown = ranked.slice(0, PEOPLE);
  const note = (u: (typeof users)[number]) => {
    const o = byOwner.get(u.id)!;
    const when = o.last ? new Date(`${o.last}T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : undefined;
    return [u.homeCity ? `From ${u.homeCity}` : undefined, o.trips > 1 ? `${o.trips} trips` : when ? `Went ${when}` : undefined].filter(Boolean).join(' · ');
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>
        {stay ? 'Travellers who stayed here' : <>People who&apos;ve been here</>}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {stay ? 'Travellers who shared a trip with a stay here.' : 'Travellers who shared a trip with it in.'} Follow them to see where they go next.
      </ThemedText>
      <View style={styles.people}>
        {shown.map((u) => (
          <View key={u.id} style={styles.person}>
            <PersonRow person={u} note={note(u)} />
          </View>
        ))}
      </View>
      {ranked.length > PEOPLE ? (
        <ThemedText type="small" themeColor="textSecondary">
          And {ranked.length - PEOPLE} more {ranked.length - PEOPLE === 1 ? 'traveller' : 'travellers'}.
        </ThemedText>
      ) : null}
    </View>
  );
}

const PEOPLE = 6;

type Osm = PlaceInfo['osm'];
const ACTIVITY_NOUN: Record<string, string> = {
  museum: 'museum',
  tour: 'sight',
  food: 'place to eat and drink',
  beach: 'beach',
  hike: 'walk',
  nightlife: 'night spot',
};
type Google = PlaceInfo['google'];

/**
 * A few plain sentences when Wikipedia has nothing: only what we know for sure (its kind, stars,
 * neighbourhood, chain, and what travellers did with it). Never made up.
 */
function glance(o: {
  name: string;
  town?: string;
  category?: Category;
  subtype: string;
  typeLabel: string;
  osm: Osm;
  trips: number;
  hearts: number;
  dayTrip?: string;
  time?: string;
}): string {
  const out: string[] = [];
  const where = [o.osm?.area, o.town].filter((x, i, all) => x && all.indexOf(x) === i).join(', ');
  if (o.category === 'stay') {
    const style = stayStyle({ title: o.name, subtype: o.subtype });
    const kind = `${o.osm?.stars ? `${o.osm.stars}-star ` : ''}${style === 'Other' ? o.typeLabel.toLowerCase() : style === 'Luxury' ? 'luxury hotel' : style === 'Hotel' ? 'hotel' : style.toLowerCase()}`;
    const chain = hotelProgramOf(o.name);
    out.push(`${o.name} is ${/^[aeiou8]/i.test(kind) ? 'an' : 'a'} ${kind}${where ? ` in ${where}` : ''}${chain ? `, part of ${chain.name}` : ''}.`);
    if (o.osm?.rooms) out.push(`It has ${o.osm.rooms} rooms.`);
  } else {
    const kind = ACTIVITY_NOUN[o.subtype] ?? 'place to visit';
    out.push(`${o.name} is ${/^[aeiou]/i.test(kind) ? 'an' : 'a'} ${kind}${where ? ` in ${where}` : ''}${o.dayTrip ? `, done as a day trip from ${o.dayTrip}` : ''}.`);
    if (o.time) out.push(`Travellers ${o.time === 'Full day' ? 'give it a full day' : `usually go ${o.time.replace(/^Usually /, 'in ').replace(/^in an? /, 'in the ')}`}.`);
  }
  if (o.trips) out.push(`It's in ${o.trips} ${o.trips === 1 ? 'trip' : 'trips'} on getmethere${o.hearts ? ` and ${o.hearts} ${o.hearts === 1 ? 'traveller has' : 'travellers have'} hearted it` : ''}.`);
  else out.push('No one has added it to a trip yet. Be the first.');
  return out.join(' ');
}

/** The facts box: address, neighbourhood, stars, chain, price guide, website, phone, hours. */
function PlaceFacts({ g, osm, category, name, subtype }: { g: Google; osm: Osm; category?: Category; name: string; subtype: string }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const rows: [string, string, string?][] = [];
  const address = g?.address ?? osm?.address;
  if (address) rows.push(['Address', address, g?.mapsLink ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`]);
  if (osm?.area && !address?.includes(osm.area)) rows.push(['Area', osm.area]);
  if (category === 'stay') {
    if (osm?.stars) rows.push(['Class', `${'★'.repeat(osm.stars)} ${osm.stars}-star`]);
    const chain = hotelStatus(wallet, name);
    if (chain) rows.push(['Loyalty', chain.status ? `${chain.program.name}: your ${chain.status === 'member' ? 'membership' : `${chain.status} status`} earns points here` : `Earns ${chain.program.name} points`]);
    const level = priceLevel({ title: name, subtype });
    if (level) rows.push(['Price guide', `${priceLabel(level)} · ${PRICE_LEVELS[level - 1].hint.toLowerCase()} (rough guide)`]);
    if (osm?.rooms) rows.push(['Rooms', String(osm.rooms)]);
  }
  const amenities = [osm?.wifi ? 'Wi-Fi' : '', osm?.wheelchair ? 'Wheelchair access' : ''].filter(Boolean).join(' · ');
  if (amenities) rows.push(['Has', amenities]);
  const phone = g?.phone ?? osm?.phone;
  if (phone) rows.push(['Phone', phone, `tel:${phone.replace(/\s/g, '')}`]);
  const site = g?.website ?? osm?.website;
  if (site) {
    const clean = cleanWebsite(site);
    rows.push(['Website', clean.label, clean.url]);
  }
  if (!g?.hours?.length && osm?.hours && category !== 'stay') rows.push(['Hours', osm.hours.replace(/;\s*/g, ' · ')]);
  if (!rows.length && !g?.hours?.length) return null;
  return (
    <View style={[styles.facts, { backgroundColor: theme.backgroundElement }]}>
      {rows.map(([label, value, link]) => (
        <View key={label} style={styles.factRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
            {label}
          </ThemedText>
          {link ? (
            <Pressable onPress={() => Linking.openURL(link)} style={{ flex: 1 }}>
              <ThemedText type="small" style={{ color: Accent }}>
                {value}
              </ThemedText>
            </Pressable>
          ) : (
            <ThemedText type="small" style={{ flex: 1 }} selectable>
              {value}
            </ThemedText>
          )}
        </View>
      ))}
      {g?.hours?.length ? (
        <View style={styles.factRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
            Hours
          </ThemedText>
          <View style={{ flex: 1, gap: 1 }}>
            {g.openNow !== undefined ? (
              <ThemedText type="smallBold" style={{ color: g.openNow ? Accent : '#D93F3F' }}>
                {g.openNow ? 'Open now' : 'Closed now'}
              </ThemedText>
            ) : null}
            {g.hours.map((h) => (
              <ThemedText key={h} type="small">
                {h}
              </ThemedText>
            ))}
          </View>
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
        {g?.address || g?.phone || g?.hours?.length ? 'Details from Google Maps' : 'Details from OpenStreetMap contributors'}
      </ThemedText>
    </View>
  );
}

/**
 * The booking box: for a hotel, optional dates and a clear See prices button (Stay22 finds the hotel on
 * the big booking sites); for a sight with a real ticket page, Get tickets. Always Add to trip. Honest about the
 * commission, and about what happens when a booking site doesn't list the hotel.
 */
const SIMILAR = 3;
const baseName = (n: string) => n.split(/,| - | – /)[0].trim().toLowerCase().replace(/^the\s+/, '');

/**
 * Other hotels in town like this one: the same neighbourhood first, then a close price level ($–$$$$,
 * a rough guide from the brand) and the same style, bookable ones ahead. Rentals and campsites only
 * match their own kind.
 */
function SimilarStays({ city, self, name, subtype, areas }: { city: City; self: string; name: string; subtype: string; areas: CityArea[] }) {
  const picks = useMemo(() => {
    const me = { title: name, subtype };
    const style = stayStyle(me);
    const price = priceLevel(me);
    const areaOf = new Map<string, string>();
    for (const a of areas) for (const p of a.stays) if (!areaOf.has(p.key)) areaOf.set(p.key, a.name);
    const myArea = areaOf.get(self);
    const outdoorsy = (s: StayStyle) => s === 'Camping' || s === 'Other';
    return cityStays(city)
      // Not this hotel under a longer name ("Hotel del Coronado, Curio Collection by Hilton").
      .filter((p) => p.key !== self && baseName(p.title) !== baseName(name) && outdoorsy(stayStyle(p)) === outdoorsy(style))
      .map((p) => {
        const pStyle = stayStyle(p);
        const pPrice = priceLevel(p);
        const booking = stayBooking({ name: p.title, where: city.name, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });
        const area = areaOf.get(p.key);
        let score = 0;
        if (myArea && area === myArea) score += 3;
        if (price && pPrice) score += price === pPrice ? 2 : Math.abs(price - pPrice) === 1 ? 1 : -1;
        if (pStyle === style) score += 1;
        if (booking) score += 1;
        return { p, score, style: pStyle, price: pPrice, area, booking };
      })
      .sort((a, b) => b.score - a.score || b.p.trips.length - a.p.trips.length)
      .slice(0, SIMILAR);
  }, [city, self, name, subtype, areas]);
  if (!picks.length) return null;
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ gap: 4 }}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Similar hotels nearby
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Same part of town and a similar price level where we know it ($ levels are a rough guide from the brand).
        </ThemedText>
      </View>
      <Grid minWidth={230} max={3} rowGap={Spacing.four}>
        {picks.map(({ p, style, price, area, booking }) => (
          <ThingCard
            key={p.key}
            place={p}
            kicker={[p.pick ? 'Our pick' : null, style !== 'Other' ? style : null, price ? priceLabel(price) : null].filter(Boolean).join(' · ') || undefined}
            meta={area}
            book={booking ? { label: booking.label, url: booking.url, source: 'city' } : undefined}
          />
        ))}
      </Grid>
      <Link href={staysHref(city)}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          All hotels in {city.name} →
        </ThemedText>
      </Link>
    </View>
  );
}

type Book = { title: string; button: string; url: string; note: string; short: string };

/** What the booking box offers: a hotel search (with dates once picked) or a real ticket page. */
function bookingFor(p: { name: string; town?: string; category?: Category; subtype: string; placeKey: string; checkIn: string; checkOut: string }): Book | null {
  const { name, town, category, subtype, placeKey } = p;
  const tickets = category === 'activity' ? placeTickets({ placeKey }) : null;
  const stayLink =
    category === 'stay' ? stayBooking({ name, where: town, placeKey, subtype, checkIn: p.checkIn || undefined, checkOut: p.checkOut || undefined }) : null;
  return stayLink
    ? {
        title: 'Prices and availability',
        button: stayLink.label,
        url: stayLink.url,
        note:
          stayLink.kind === 'hotel'
            ? "Finds this hotel on Booking.com, Expedia or Hotels.com. If they don't list it, you'll see hotels nearby instead."
            : `Hotels and rentals around ${town || name} on Booking.com, Expedia and more.`,
        short: stayLink.kind === 'hotel' ? 'Booking.com, Expedia and more' : `Stays around ${town || name}`,
      }
    : tickets
      ? {
          title: 'Tickets',
          button: tickets.label,
          url: tickets.url,
          note: tickets.title ? `${tickets.title}, on Tiqets.` : 'Opens the ticket page on Tiqets.',
          short: 'On Tiqets',
        }
      : null;
}

/** Phones: the booking button again, floating at the bottom once the box has scrolled away. */
function BookBar({ book, name }: { book: Book; name: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, paddingBottom: Spacing.three + insets.bottom }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
          {book.short}
        </ThemedText>
      </View>
      <Pressable
        onPress={() => openPartner(book.url, 'place')}
        accessibilityRole="link"
        style={({ pressed }) => [styles.barButton, pressed && { opacity: 0.85 }]}>
        <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 15 }}>
          {book.button} ↗
        </ThemedText>
      </Pressable>
    </View>
  );
}

function BookingCard({
  book,
  buttonRef,
  dates,
  name,
  town,
  category,
  subtype,
  placeKey,
  website,
  compare,
  add,
}: {
  book: Book | null;
  buttonRef: React.RefObject<ViewRef | null>;
  dates: { checkIn: string; checkOut: string; setCheckIn: (v: string) => void; setCheckOut: (v: string) => void };
  name: string;
  town?: string;
  category?: Category;
  subtype: string;
  placeKey: string;
  website?: string;
  compare?: { href: Href; label: string };
  add: React.ReactNode;
}) {
  const theme = useTheme();
  const { checkIn, checkOut, setCheckIn, setCheckOut } = dates;
  const [editing, setEditing] = useState(false);
  const stay = category === 'stay';
  const activity = category === 'activity';
  const stayLink = stay ? stayBooking({ name, where: town, placeKey, subtype }) : null;
  // An admin said booking sites don't list it: point to the place itself instead of a search.
  const direct = stay && !stayLink;
  return (
    <View style={[styles.book, { borderColor: theme.backgroundSelected }]}>
      {book ? (
        <>
          <View style={styles.bookHead}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              {book.title}
            </ThemedText>
            <AdminEditButton label={stay ? 'Booking' : 'Tickets'} onPress={() => setEditing(true)} />
          </View>
          {stay ? (
            <View style={styles.dates}>
              <DateField label="Check in" value={checkIn} onChange={setCheckIn} />
              <DateField label="Check out" value={checkOut} onChange={setCheckOut} />
            </View>
          ) : null}
          <View ref={buttonRef} collapsable={false}>
            <Pressable
              onPress={() => openPartner(book.url, 'place')}
              accessibilityRole="link"
              style={({ pressed }) => [styles.bookButton, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 16 }}>
                {book.button} ↗
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {book.note} We may earn a small commission, at no cost to you.
          </ThemedText>
          <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
        </>
      ) : null}
      {direct ? (
        <>
          <View style={styles.bookHead}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              Booking
            </ThemedText>
            <AdminEditButton label="Booking" onPress={() => setEditing(true)} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            The big booking sites don&apos;t list this one, so book with them directly.
          </ThemedText>
          {website ? (
            <Pressable onPress={() => Linking.openURL(website)} accessibilityRole="link" hitSlop={6}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Their website ↗
              </ThemedText>
            </Pressable>
          ) : null}
          <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
        </>
      ) : null}
      <View style={styles.bookRow}>
        {add}
        {activity && !book ? <AdminEditButton label="Tickets" onPress={() => setEditing(true)} /> : null}
        {compare ? (
          <Link href={compare.href}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {compare.label} →
            </ThemedText>
          </Link>
        ) : null}
      </View>
      {editing ? <PlaceBookingEditor kind={stay ? 'stay' : 'tickets'} placeKey={placeKey} name={name} town={town} onClose={() => setEditing(false)} /> : null}
    </View>
  );
}

function Credit({ photo }: { photo: { credit?: string; link?: string } }) {
  const text = (
    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }} numberOfLines={1}>
      Photo: {photo.credit}
    </ThemedText>
  );
  return photo.link ? (
    <Pressable onPress={() => Linking.openURL(photo.link!)} style={{ marginTop: -Spacing.two }}>
      {text}
    </Pressable>
  ) : (
    <View style={{ marginTop: -Spacing.two }}>{text}</View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  adminRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  panel: { borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.four },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.three },
  scrollButton: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  person: { flexBasis: 280, flexGrow: 1, maxWidth: 420 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  heroTitle: { color: '#ffffff', fontSize: 36, lineHeight: 42, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  thumb: { width: 220, height: 150, borderRadius: 14 },
  cols: { flexDirection: 'row-reverse', gap: Spacing.five, alignItems: 'flex-start' },
  stack: { gap: Spacing.four },
  main: { flex: 1, minWidth: 0, gap: Spacing.four },
  side: { width: 340, position: 'sticky' as 'relative', top: Spacing.three } as object,
  bookHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  book: { borderWidth: 1, borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  dates: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  bookButton: { backgroundColor: Accent, borderRadius: 999, paddingVertical: Spacing.three, alignItems: 'center' },
  rule: { height: 1 },
  viewTop: { position: 'absolute', top: 0, left: 0, width: 0, height: 0 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    borderTopWidth: 1,
    boxShadow: '0 -4px 16px rgba(0,0,0,0.08)',
  } as object,
  barButton: { backgroundColor: Accent, borderRadius: 999, paddingVertical: 12, paddingHorizontal: Spacing.four },
  bookRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  facts: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  factRow: { flexDirection: 'row', gap: Spacing.three },
  factLabel: { width: 90 },
});

/** "a, b and c" */
function joinWords(words: string[]): string {
  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
