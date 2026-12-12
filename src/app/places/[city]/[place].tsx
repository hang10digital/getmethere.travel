import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BookLinks } from '@/components/book-links';
import { AdminEditButton, isChosenPhoto, PlacePhotoEditor } from '@/components/admin-edit';
import { staysHref, useCanonicalCity } from '@/components/city-ui';
import { cityHref, Photo } from '@/components/place-card';
import { PlaceMap } from '@/components/place-map';
import { HeartButton, useThingStats } from '@/components/heart-button';
import { RateBox, ReviewRow } from '@/components/reviews';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { hasTickets, hotelSearchUrl, ticketsUrl } from '@/lib/affiliate';
import { deletePlaceRating, loadPlace, ratePlace, rememberPlace, type PlaceToRemember } from '@/lib/api';
import { cityKeyFromParam, cityKeyOf, placeFromTrips, placeKeyOf, timeLabel, type Place, type Tip } from '@/lib/discover';
import { categoryOf, subtypeOf } from '@/lib/item-types';
import { ratingSummary } from '@/lib/lounges';
import { usePlaceInfo } from '@/lib/place-info';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectPlaceReviews, selectPlaceRow, selectPublicTrips, selectUser, useStore, type State } from '@/lib/store';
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
  const { cities, loading, error } = useCities();
  const cityParam = cityKeyFromParam(params.city, cities, params.where);
  useCanonicalCity(params.city, cities.length || params.where ? cityParam : undefined);
  const trips = useStore(selectPublicTrips);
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
  const facts = [place?.dayTrip && city ? `Day trip from ${city.name}` : '', timeLabel(place?.timeOfDay), g?.priceLevel].filter(Boolean);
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
          {summary || n > 0 || hearts > 0 ? (
            <ThemedText style={styles.kicker}>
              {[
                summary ? `★ ${summary.average.toFixed(1)} from ${summary.count} ${summary.count === 1 ? 'rating' : 'ratings'}` : '',
                hearts > 0 ? `♥ ${hearts} ${hearts === 1 ? 'heart' : 'hearts'}` : '',
                n > 0 ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : '',
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </ThemedText>
          ) : null}
        </View>
        {category && CATS.includes(category) ? (
          <HeartButton thing={{ kind: 'place', key: placeKey, name, category, subtype, location: town, photoUrl: hero?.url }} />
        ) : null}
      </View>
      {hero?.credit ? <Credit photo={hero} /> : null}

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

      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          {facts.join(' · ')}
        </ThemedText>
        {category ? (
          <SaveToTrip
            place={{ title: name, category, subtype, location: town ?? '', photoUrl: place?.photoUrl }}
            tip={place?.tips[0]?.text}
            newTripTitle={town ? `${town} trip` : undefined}
          />
        ) : null}
      </View>

      <BookLinks
        source="place"
        style={{ marginTop: -Spacing.two }}
        links={
          category === 'stay'
            ? [{ label: 'See prices', url: hotelSearchUrl(name, town) }]
            : category === 'activity' && hasTickets(subtype)
              ? [{ label: 'Tickets', url: ticketsUrl([name, town].filter(Boolean).join(' ')) }]
              : []
        }
      />
      {category === 'stay' && city ? (
        <Link href={staysHref(city)} style={{ marginTop: -Spacing.two }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            Compare hotels in {city.name} →
          </ThemedText>
        </Link>
      ) : null}

      {info.wiki?.summary ? (
        <Section title="About">
          <ThemedText>{info.wiki.summary}</ThemedText>
          <Pressable onPress={() => Linking.openURL(info.wiki!.link)} hitSlop={6}>
            <ThemedText type="small" themeColor="textSecondary">
              From Wikipedia →
            </ThemedText>
          </Pressable>
        </Section>
      ) : null}

      {g ? <GoogleFacts g={g} /> : null}

      <PlaceMap googleId={info.googleId} at={info.at} name={name} />
      <Pressable onPress={() => Linking.openURL(mapsLink)} hitSlop={8} style={{ marginTop: -Spacing.two }}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          📍 Open in Google Maps
        </ThemedText>
      </Pressable>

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

/** Hours, address, phone and website from Google, with the attribution Google asks for. */
function GoogleFacts({ g }: { g: NonNullable<ReturnType<typeof usePlaceInfo>['google']> }) {
  const theme = useTheme();
  const rows: [string, string, string?][] = [];
  if (g.address) rows.push(['Address', g.address, g.mapsLink]);
  if (g.phone) rows.push(['Phone', g.phone, `tel:${g.phone.replace(/\s/g, '')}`]);
  if (g.website) rows.push(['Website', g.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), g.website]);
  if (g.rating) rows.push(['On Google', `★ ${g.rating.toFixed(1)}${g.ratingCount ? ` (${g.ratingCount.toLocaleString()})` : ''}`, g.mapsLink]);
  if (!rows.length && !g.hours?.length) return null;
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
      {g.hours?.length ? (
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
        Details from Google Maps
      </ThemedText>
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
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  facts: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  factRow: { flexDirection: 'row', gap: Spacing.three },
  factLabel: { width: 90 },
  tip: { borderLeftWidth: 3, paddingLeft: Spacing.three, gap: 2 },
});
