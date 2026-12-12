import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { AdminEditButton, isChosenPhoto, PlaceBookingEditor, PlacePhotoEditor } from '@/components/admin-edit';
import { staysHref, useCanonicalCity } from '@/components/city-ui';
import { areaHref } from '@/components/area-ui';
import { AddToList, InLists } from '@/components/list-ui';
import { cityHref, Photo } from '@/components/place-card';
import { PlaceMap } from '@/components/place-map';
import { HeartButton, useThingStats } from '@/components/heart-button';
import { RateBox, ReviewRow } from '@/components/reviews';
import { Stars } from '@/components/stars';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { placeTickets, stayBooking } from '@/lib/place-booking';
import { hotelStatus } from '@/lib/deals';
import { PRICE_LEVELS, priceLabel, priceLevel, stayStyle } from '@/lib/stays';
import { hotelProgramOf } from '@/lib/wallet';
import { deletePlaceRating, loadPlace, ratePlace, rememberPlace, type PlaceToRemember } from '@/lib/api';
import { cityKeyFromParam, cityKeyOf, movedPlaceKey, placeFromTrips, placeKeyOf, timeLabel, type Place, type Tip } from '@/lib/discover';
import { categoryOf, subtypeOf } from '@/lib/item-types';
import { ratingSummary } from '@/lib/lounges';
import { useCityAreas } from '@/lib/areas';
import { cleanWebsite, hasGoogle, type GoogleReview } from '@/lib/google-places';
import { usePlaceInfo, type PlaceInfo } from '@/lib/place-info';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectMyWallet, selectPlaceReviews, selectPlaceRow, selectUser, useStore, type State } from '@/lib/store';
import type { Category } from '@/lib/types';

const selectAllItems = (s: State) => s.items;
const CATS: Category[] = ['stay', 'activity'];

/**
 * A place's own page: a hotel, sight or restaurant. Built from three layers:
 * - Travellers (ours): trips that include it, their tips and photos, and star ratings.
 * - Free facts: Wikipedia's description and photo, and a map pin.
 * - Google, when a key is set: hours, phone, website, address and more photos, fetched live.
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
    if (remembering.current) void rememberPlace({ ...remembering.current, googlePlaceId }).catch(() => undefined);
  }, []);
  const storedPhoto = usePlacePhotoFor(name && category ? { title: name, location: town, category, subtype } : null);
  const info = usePlaceInfo(row === undefined && rowLoad.loading ? '' : name, town, known, saveId);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const wide = useWindowDimensions().width >= 900;
  // The neighbourhood it's in, when the city has one that names it.
  const areaList = useCityAreas(cities.find((c) => c.key === (place?.cityKey ?? cityParam)));
  const inArea = areaList.find((a) => [...a.places, ...a.stays].some((p) => p.key === slug));

  if (!name) {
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
  const typeLabel = subtype === 'other' && category ? categoryOf(category).label : type.label;
  const g = info.google;
  const summary = ratingSummary(reviews);
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  // Every trip it's in (private ones counted, not shown), or at least the public ones we can see.
  const n = Math.max(place?.trips.length ?? 0, stats?.trips ?? 0);
  const hearts = stats?.hearts ?? 0;
  // With Google's rating and reviews we show theirs (millions of reviews beat a handful of ours) and keep
  // our own numbers to hearts and trips. Our rating form stays for places Google doesn't know.
  const googleRated = !!g?.rating;
  const waitingForGoogle = hasGoogle && info.loading && !g;
  const rawSite = g?.website ?? info.osm?.website;
  const website = rawSite ? cleanWebsite(rawSite).url : undefined;

  // Photos: one an admin chose first, then travellers' own, then Wikipedia's, then Google's.
  const photos: { url: string; credit?: string; link?: string }[] = [];
  const chosen = storedPhoto && isChosenPhoto(storedPhoto.url) ? storedPhoto : null;
  if (chosen) photos.push(chosen);
  if (place?.photoUrl) photos.push({ url: place.photoUrl });
  else if (storedPhoto && !chosen) photos.push(storedPhoto);
  if (info.wiki?.photo && info.wiki.photo !== storedPhoto?.url) photos.push({ url: info.wiki.photo, credit: `Wikipedia: ${info.wiki.title}`, link: info.wiki.link });
  for (const p of g?.photos ?? []) photos.push({ url: p.url, credit: p.author ? `${p.author} on Google Maps` : 'Google Maps', link: p.authorLink });
  const [hero, ...more] = photos;

  // The hero already says the type and town.
  const mapsLink = g?.mapsLink ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, town].filter(Boolean).join(', '))}`;

  return (
    <Screen>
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
        {toRemember ? <AdminEditButton label="Edit photo" onPress={() => setEditingPhoto(true)} /> : null}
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
        <Photo id={placeKey} url={hero?.url} icon={type.icon} height={360} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>{[typeLabel, town].filter(Boolean).join(' · ')}</ThemedText>
          <ThemedText style={styles.heroTitle}>{name}</ThemedText>
          {googleRated || summary || n > 0 || hearts > 0 ? (
            <ThemedText style={styles.kicker}>
              {[
                googleRated
                  ? `★ ${g!.rating!.toFixed(1)} on Google`
                  : summary
                    ? `★ ${summary.average.toFixed(1)} from ${summary.count} ${summary.count === 1 ? 'rating' : 'ratings'}`
                    : '',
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }} style={{ marginTop: -Spacing.two }}>
          {more.map((p) => (
            <View key={p.url} style={{ gap: 4, width: 220 }}>
              <Image source={{ uri: p.url }} style={styles.thumb} contentFit="cover" transition={150} />
              {p.credit ? <Credit photo={p} /> : null}
            </View>
          ))}
        </ScrollView>
      ) : null}

      <View style={wide ? styles.cols : styles.stack}>
        <View style={wide ? styles.side : undefined}>
          <BookingCard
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
                    tip={place?.tips[0]?.text}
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
            {info.wiki?.summary ? (
              <>
                <ThemedText>{info.wiki.summary}</ThemedText>
                <Pressable onPress={() => Linking.openURL(info.wiki!.link)} hitSlop={6}>
                  <ThemedText type="small" themeColor="textSecondary">
                    From Wikipedia →
                  </ThemedText>
                </Pressable>
              </>
            ) : (
              <ThemedText>{glance({ name, town, category, subtype, typeLabel, osm: info.osm, trips: n, hearts, summary, dayTrip: place?.dayTrip ? city?.name : undefined, time: timeLabel(place?.timeOfDay) })}</ThemedText>
            )}
          </Section>

          <PlaceFacts g={g} osm={info.osm} category={category} name={name} subtype={subtype} />

          <PlaceMap googleId={info.googleId} at={info.at} name={name} />
          <Pressable onPress={() => Linking.openURL(mapsLink)} hitSlop={8} style={{ marginTop: -Spacing.two }}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              📍 Open in Google Maps
            </ThemedText>
          </Pressable>
        </View>
      </View>

      {googleRated ? (
        <GoogleReviews g={g!} mapsLink={mapsLink} ours={reviews} />
      ) : waitingForGoogle ? null : (
        <Section title="Traveller ratings">
          {user && toRemember ? (
            <RateBox
              mine={mine}
              onSave={(rating, note) => ratePlace(toRemember, rating, note)}
              onRemove={() => deletePlaceRating(placeKey)}
              placeholder={category === 'stay' ? 'Rooms, location, staff, the best time to go… (optional)' : 'When to go, what to order, how long it takes… (optional)'}
            />
          ) : !user ? (
            <Link href="/sign-in">
              <ThemedText type="small" style={{ color: Accent }}>
                Sign in to rate it →
              </ThemedText>
            </Link>
          ) : null}
          {reviews.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              No ratings yet. Been here? Tell other travellers what it&apos;s like.
            </ThemedText>
          ) : null}
          {reviews.map((r) => (
            <ReviewRow key={r.userId} review={r} />
          ))}
        </Section>
      )}

      {place && place.tips.length > 0 && (
        <Section title="Tips from travellers">
          {place.tips.map((t, i) => (
            <TipRow key={i} tip={t} />
          ))}
        </Section>
      )}

      {place && place.trips.length > 0 ? (
        <Section title="Trips that include it">
          <TripGrid>
            {place.trips.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </Section>
      ) : null}
    </Screen>
  );
}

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
  summary: ReturnType<typeof ratingSummary>;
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
  if (o.summary) out.push(`Travellers rate it ${o.summary.average.toFixed(1)} out of 5.`);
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
        {g ? 'Details from Google Maps' : 'Details from OpenStreetMap contributors'}
      </ThemedText>
    </View>
  );
}

/**
 * The booking box: for a hotel, optional dates and a clear See prices button (Stay22 finds the hotel on
 * the big booking sites); for a sight with tickets, Find tickets (or Get tickets for an exact page). Always Add to trip. Honest about the
 * commission, and about what happens when a booking site doesn't list the hotel.
 */
function BookingCard({
  name,
  town,
  category,
  subtype,
  placeKey,
  website,
  compare,
  add,
}: {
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
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [editing, setEditing] = useState(false);
  const stay = category === 'stay';
  const activity = category === 'activity';
  const tickets = activity ? placeTickets({ name, where: town, placeKey, subtype }) : null;
  const stayLink = stay ? stayBooking({ name, where: town, placeKey, subtype, checkIn: checkIn || undefined, checkOut: checkOut || undefined }) : null;
  const book = stayLink
    ? {
        title: 'Prices and availability',
        button: stayLink.label,
        url: stayLink.url,
        note:
          stayLink.kind === 'hotel'
            ? "Finds this hotel on Booking.com, Expedia or Hotels.com. If they don't list it, you'll see hotels nearby instead."
            : `Hotels and rentals around ${town || name} on Booking.com, Expedia and more.`,
      }
    : tickets
      ? {
          title: 'Tickets',
          button: tickets.label,
          url: tickets.url,
          note: tickets.exact ? 'Opens the ticket page on Tiqets.' : 'Searches Tiqets for tickets and tours here. What they offer varies.',
        }
      : null;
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
          <Pressable
            onPress={() => openPartner(book.url, 'place')}
            accessibilityRole="link"
            style={({ pressed }) => [styles.bookButton, pressed && { opacity: 0.85 }]}>
            <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 16 }}>
              {book.button} ↗
            </ThemedText>
          </Pressable>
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

/**
 * Google's rating and the reviews it picks (up to five), shown live as Google's terms ask: each with its
 * author's name linking to their Google profile, and a link to read the rest on Google Maps. Any ratings
 * travellers left here before are still shown underneath, read-only.
 */
function GoogleReviews({ g, mapsLink, ours }: { g: NonNullable<Google>; mapsLink: string; ours: React.ComponentProps<typeof ReviewRow>['review'][] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const list = g.reviews.filter((r) => r.text);
  const shown = open ? list : list.slice(0, 3);
  return (
    <Section title="Reviews">
      <View style={styles.googleHead}>
        <ThemedText style={styles.bigRating}>{g.rating!.toFixed(1)}</ThemedText>
        <View style={{ gap: 2 }}>
          <Stars value={Math.floor(g.rating! + 0.25)} size={16} />
          <ThemedText type="small" themeColor="textSecondary">
            {g.ratingCount ? `${g.ratingCount.toLocaleString()} reviews on Google` : 'On Google'}
          </ThemedText>
        </View>
      </View>
      {shown.length ? (
        <View style={styles.reviewGrid}>
          {shown.map((r, i) => (
            <GoogleReviewCard key={`${r.author}-${i}`} review={r} border={theme.backgroundSelected} />
          ))}
        </View>
      ) : null}
      <View style={styles.reviewLinks}>
        {list.length > 3 && !open ? (
          <Pressable onPress={() => setOpen(true)} hitSlop={6}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Show {list.length - 3} more
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable onPress={() => Linking.openURL(mapsLink)} hitSlop={6}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Read all reviews on Google ↗
          </ThemedText>
        </Pressable>
      </View>
      {ours.length ? (
        <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
          <ThemedText type="smallBold">From getmethere travellers</ThemedText>
          {ours.map((r) => (
            <ReviewRow key={r.userId} review={r} />
          ))}
        </View>
      ) : null}
    </Section>
  );
}

function GoogleReviewCard({ review, border }: { review: GoogleReview; border: string }) {
  const [more, setMore] = useState(false);
  const long = review.text.length > 280;
  const author = (
    <ThemedText type="smallBold" style={review.authorLink ? { color: Accent } : undefined}>
      {review.author}
    </ThemedText>
  );
  return (
    <View style={[styles.reviewCard, { borderColor: border }]}>
      <View style={styles.reviewTop}>
        {review.authorPhoto ? <Image source={{ uri: review.authorPhoto }} style={styles.reviewPhoto} /> : null}
        <View style={{ flex: 1, gap: 1 }}>
          {review.authorLink ? (
            <Pressable onPress={() => Linking.openURL(review.authorLink!)} accessibilityRole="link">
              {author}
            </Pressable>
          ) : (
            author
          )}
          <View style={styles.reviewMeta}>
            <Stars value={review.rating} size={12} />
            {review.when ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {review.when}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </View>
      <ThemedText type="small" numberOfLines={more ? undefined : 6}>
        {review.text}
      </ThemedText>
      {long && !more ? (
        <Pressable onPress={() => setMore(true)} hitSlop={6}>
          <ThemedText type="small" themeColor="textSecondary">
            Read more
          </ThemedText>
        </Pressable>
      ) : null}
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

function TipRow({ tip }: { tip: Tip }) {
  const theme = useTheme();
  const user = useStore(selectUser(tip.userId), tip.userId);
  return (
    <View style={[styles.tip, { borderLeftColor: theme.backgroundSelected }]}>
      <ThemedText>“{tip.text}”</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {user ? user.name.split(' ')[0] : 'A traveller'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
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
  bookRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  facts: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  factRow: { flexDirection: 'row', gap: Spacing.three },
  factLabel: { width: 90 },
  googleHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: -Spacing.one },
  bigRating: { fontSize: 40, lineHeight: 44, fontWeight: '700' },
  reviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  reviewCard: { flexGrow: 1, flexBasis: 300, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  reviewTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reviewPhoto: { width: 32, height: 32, borderRadius: 16 },
  reviewMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reviewLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  tip: { borderLeftWidth: 3, paddingLeft: Spacing.three, gap: 2 },
});

/** "a, b and c" */
function joinWords(words: string[]): string {
  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
