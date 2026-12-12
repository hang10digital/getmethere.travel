import { Link } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { areasHref, NeighbourhoodCard } from '@/components/area-ui';
import { AdminEditButton } from '@/components/admin-edit';
import { BookLinks } from '@/components/book-links';
import { CityCoverCredit, CityCoverEditor } from '@/components/city-cover';
import { ListCard, newListHref, useCityLists } from '@/components/list-ui';
import { HotelPriceMap } from '@/components/hotel-price-map';
import { CityMissing, CitySection, DayPreview, dayTripsHref, daysHref, HowPeoplePlan, listsHref, staysHref, thingsHref, tripsHref, useCity } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid, Photo, PlaceCard } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { audioToursUrl, cityStaysUrl, ticketsUrl } from '@/lib/affiliate';
import { placeTickets, ticketRank } from '@/lib/place-booking';
import { eventsFor, MONTHS_SHORT, type CityEvent } from '@/lib/city-events';
import { citySlug, INTERESTS, nightsRange, placeKeyOf, topMonths, type City, type Place } from '@/lib/discover';
import { MONTH_ORDER } from '@/lib/explore';
import { cityStays } from '@/lib/stays';
import { useCityAreas } from '@/lib/areas';
import { useCityCover } from '@/lib/city-photos';

export default function CityScreen() {
  const { city, loading, error } = useCity();
  const theme = useTheme();
  const [month, setMonth] = useState<number>();
  const areas = useCityAreas(city);
  const { lists } = useCityLists(city?.key);
  const cover = useCityCover(city);
  const [editingPhoto, setEditingPhoto] = useState(false);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const things = city.places.length;
  const hotels = cityStays(city);
  const stats = [
    { icon: '🛏️', value: nightsRange(city.nights), label: 'Typical stay' },
    { icon: '📅', value: topMonths(city), label: 'When people go' },
    { icon: '📍', value: `${things} ${things === 1 ? 'thing' : 'things'}`, label: 'To do in the city' },
    city.dayTrips.length ? { icon: '🚆', value: `${city.dayTrips.length} day ${city.dayTrips.length === 1 ? 'trip' : 'trips'}`, label: `Out of ${city.name}` } : null,
  ].filter((s): s is { icon: string; value: string; label: string } => !!s?.value);

  return (
    <Screen>
      <View style={styles.top}>
        <Link href="/cities">
          <ThemedText type="small" themeColor="textSecondary">
            ← All cities
          </ThemedText>
        </Link>
        <AdminEditButton label="Edit photo" onPress={() => setEditingPhoto(true)} />
      </View>
      {editingPhoto ? <CityCoverEditor city={city} current={cover} onClose={() => setEditingPhoto(false)} /> : null}

      <View>
        <Photo id={city.key} url={cover?.url} icon="📍" height={300} />
        <View style={styles.heroText}>
          {city.country ? <ThemedText style={styles.kicker}>{city.country}</ThemedText> : null}
          <ThemedText style={styles.heroTitle}>{city.name}</ThemedText>
          <ThemedText style={styles.kicker}>
            From {city.trips.length} {city.trips.length === 1 ? 'trip' : 'trips'} by travellers
          </ThemedText>
        </View>
      </View>
      <CityCoverCredit cover={cover} />
      <BookLinks
        source="city"
        style={{ marginTop: -Spacing.two }}
        links={[
          { label: `Hotels in ${city.name}`, url: cityStaysUrl(city.country ? `${city.name}, ${city.country}` : city.name) },
          { label: 'Tickets and attractions', url: ticketsUrl(city.name) },
          { label: 'Audio tours', url: audioToursUrl(city.name) },
        ]}
      />

      <CitySection title="How people plan it">
        <HowPeoplePlan city={city} stats={stats} />
      </CitySection>

      {areas.length > 0 && (
        <CitySection
          title={`Neighbourhoods of ${city.name}`}
          note="What each part of town is like, so you can pick where to spend your days and where to stay."
          more={{ href: areasHref(city.key), label: areas.length > PREVIEW ? `View all ${areas.length}` : 'Compare them' }}>
          <CardGrid>
            {areas.slice(0, PREVIEW).map((a) => (
              <NeighbourhoodCard key={a.key} area={a} cityName={city.name} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {things + city.experiences.length + city.ideas.length > 0 && (
        <CitySection
          title={`Things to do in ${city.name}`}
          note="Ones you can book tickets for first, then by how many trips include them."
          more={things > PREVIEW ? { href: thingsHref(city), label: `View all ${things}` } : { href: thingsHref(city), label: 'Filter' }}>
          <FilterRow>
            {INTERESTS.filter((i) => city.places.some((p) => i.subtypes.includes(p.subtype))).map((i) => (
              <Link key={i.label} href={{ pathname: '/places/[city]/things-to-do', params: { city: citySlug(city.key), interest: i.label } }} asChild>
                <Pressable style={StyleSheet.flatten([styles.chip, { borderColor: theme.backgroundSelected }])}>
                  <ThemedText type="small">{i.label}</ThemedText>
                </Pressable>
              </Link>
            ))}
          </FilterRow>
          <CardGrid>
            {[...city.places].sort((a, b) => ticketRank(ticketsOfPlace(b)) - ticketRank(ticketsOfPlace(a))).slice(0, PREVIEW).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
          <MoreKinds city={city} />
        </CitySection>
      )}

      <CitySection
        title="Lists by travellers"
        note={lists.length ? 'Favourite spots, ranked and explained by people who went.' : undefined}
        more={lists.length ? { href: listsHref(city), label: `View all ${lists.length}` } : { href: newListHref(city.key) as never, label: 'Make a list' }}>
        {lists.length ? (
          <>
            <CardGrid>
              {lists.slice(0, PREVIEW).map((l) => (
                <ListCard key={l.id} list={l} />
              ))}
            </CardGrid>
            <Link href={newListHref(city.key)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                ＋ Make your own list
              </ThemedText>
            </Link>
          </>
        ) : (
          <ThemedText themeColor="textSecondary">
            No lists for {city.name} yet. Make the first one: your top 10 breakfast spots, the best sunset views, or a full guide.
          </ThemedText>
        )}
      </CitySection>

      {city.dayTrips.length > 0 && (
        <CitySection
          title={`Day trips from ${city.name}`}
          more={{ href: dayTripsHref(city), label: city.dayTrips.length > 3 ? `View all ${city.dayTrips.length}` : 'More detail' }}>
          <CardGrid>
            {city.dayTrips.slice(0, 3).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <CitySection
        title={`Where to stay in ${city.name}`}
        note={hotels.length ? 'Hotels travellers stayed at and our picks. View all to compare them on a map, or see live prices for every hotel.' : 'Live prices from the big booking sites. Pick your dates on the map.'}
        more={{ href: staysHref(city), label: hotels.length > PREVIEW ? `View all ${hotels.length} and live prices` : hotels.length ? 'Map and live prices' : 'Open full page' }}>
        {hotels.length > 0 ? (
          <CardGrid>
            {hotels.slice(0, PREVIEW).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        ) : Platform.OS === 'web' ? (
          <HotelPriceMap place={city.country ? `${city.name}, ${city.country}` : city.name} />
        ) : null}
      </CitySection>

      <WhenSection city={city.key} name={city.name} month={month} onMonth={setMonth} />

      {city.sampleDays.length > 0 && (
        <CitySection
          title="Sample days"
          note="Real days from travellers' itineraries. Open one to see it hour by hour."
          more={{ href: daysHref(city), label: city.days.length > city.sampleDays.length ? `View all ${city.days.length}` : 'Compare them' }}>
          <CardGrid>
            {city.sampleDays.map((d) => (
              <DayPreview key={d.id} day={d} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <CitySection
        title={`Trips through ${city.name}`}
        note="Copy any of them and make it yours."
        more={city.trips.length > PREVIEW ? { href: tripsHref(city), label: `View all ${city.trips.length}` } : { href: tripsHref(city), label: 'Filter' }}>
        <TripGrid>
          {city.trips.slice(0, PREVIEW).map((t) => (
            <TripCard key={t.id} trip={t} />
          ))}
        </TripGrid>
      </CitySection>
    </Screen>
  );
}

const PREVIEW = 6;

/** Festivals, events and seasons, with a month picker so people can see what's on when they go. */
function WhenSection({ city, name, month, onMonth }: { city: string; name: string; month?: number; onMonth: (m?: number) => void }) {
  const all = eventsFor(city);
  if (!all.length) return null;
  const events = eventsFor(city, month);
  const monthName = month ? MONTH_ORDER[month - 1] : undefined;
  return (
    <CitySection title={monthName ? `Happening in ${monthName}` : 'Festivals and seasons'} note="When are you going?">
      <FilterRow>
        <Pill label="Any time" selected={!month} onPress={() => onMonth(undefined)} />
        {MONTHS_SHORT.map((m, i) => (
          <Pill key={m} label={m} selected={month === i + 1} onPress={() => onMonth(month === i + 1 ? undefined : i + 1)} />
        ))}
      </FilterRow>
      {events.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Nothing seasonal we know of in {monthName}. The things to do below are good any time.
        </ThemedText>
      ) : (
        <CardGrid wide={3}>
          {events.map((e) => (
            <EventCard key={e.id} event={e} location={name} />
          ))}
        </CardGrid>
      )}
    </CitySection>
  );
}

function EventCard({ event, location }: { event: CityEvent; location: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.event, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.eventHead}>
        <View style={[styles.eventIcon, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{event.icon}</ThemedText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">{event.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {event.kind} · {event.when}
          </ThemedText>
        </View>
      </View>
      <ThemedText type="small">{event.blurb}</ThemedText>
      <SaveToTrip
        label="+ Add to trip"
        tip={`${event.when}. Check this year's dates.`}
        place={{ title: event.title, category: event.category, subtype: event.subtype, location }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  event: { flex: 1, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  eventHead: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  eventIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

/** A thing to do's tickets link, with any admin fix applied (for ordering the preview). */
const ticketsOfPlace = (p: Place) => placeTickets({ name: p.title, where: p.location, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });

/** "Also 12 experiences, like Whale watching, and 23 loose ideas, like Dinner in Old Town." */
function MoreKinds({ city }: { city: City }) {
  const ideas = city.ideas.reduce((n, a) => n + a.ideas.length, 0);
  const firstIdea = city.ideas.find((a) => a.name)?.ideas[0];
  const ideaArea = city.ideas.find((a) => a.name);
  const links = [
    city.experiences.length
      ? { view: 'experiences', text: `${city.experiences.length} ${city.experiences.length === 1 ? 'experience' : 'experiences'}, like ${city.experiences[0].name.toLowerCase()}` }
      : null,
    ideas
      ? { view: 'ideas', text: `${ideas} loose ${ideas === 1 ? 'idea' : 'ideas'}${firstIdea && ideaArea ? `, like ${firstIdea.title.toLowerCase()} in ${ideaArea.name}` : ''}` }
      : null,
  ].filter((x): x is { view: string; text: string } => !!x);
  if (!links.length) return null;
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Also{' '}
      {links.map((l, n) => (
        <ThemedText key={l.view} type="small" themeColor="textSecondary">
          {n > 0 ? ' and ' : ''}
          <Link href={{ pathname: '/places/[city]/things-to-do', params: { city: citySlug(city.key), view: l.view } }}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {l.text}
            </ThemedText>
          </Link>
        </ThemedText>
      ))}
      .
    </ThemedText>
  );
}
