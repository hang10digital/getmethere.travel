import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid, Photo, PlaceCard } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { eventsFor, MONTHS_SHORT, type CityEvent } from '@/lib/city-events';
import { filterPlaces, INTERESTS, PLACE_SORTS, planningNotes, type PlaceSort, type SampleDay } from '@/lib/discover';
import { MONTH_ORDER } from '@/lib/explore';
import { subtypeOf } from '@/lib/item-types';
import { selectUser, useStore } from '@/lib/store';

export default function CityScreen() {
  const { city: raw } = useLocalSearchParams<{ city: string }>();
  const key = decodeURIComponent(raw ?? '').toLowerCase();
  const { cities, loading, error } = useCities();
  const city = cities.find((c) => c.key === key);
  const [interest, setInterest] = useState<string>();
  const [sort, setSort] = useState<PlaceSort>('added');
  const [month, setMonth] = useState<number>();

  if (!city) {
    return (
      <Screen>
        <ErrorText message={error} />
        {!loading && (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="subtitle">Nothing here yet</ThemedText>
            <ThemedText themeColor="textSecondary">
              No public trips go here yet.{' '}
              <Link href="/cities">
                <ThemedText style={{ color: Accent }}>Explore other cities</ThemedText>
              </Link>
            </ThemedText>
          </View>
        )}
      </Screen>
    );
  }

  const notes = planningNotes(city);
  const all = [...city.places, ...city.dayTrips];
  const interests = INTERESTS.filter((i) => all.some((p) => i.subtypes.includes(p.subtype))).map((i) => i.label);
  const places = filterPlaces(city.places, interest, sort);
  const dayTrips = filterPlaces(city.dayTrips, interest, sort);

  return (
    <Screen>
      <Link href="/cities">
        <ThemedText type="small" themeColor="textSecondary">
          ← All cities
        </ThemedText>
      </Link>

      <View>
        <Photo id={city.key} url={city.photoUrl} icon="📍" height={300} />
        <View style={styles.heroText}>
          {city.country ? <ThemedText style={styles.kicker}>{city.country}</ThemedText> : null}
          <ThemedText style={styles.heroTitle}>{city.name}</ThemedText>
          <ThemedText style={styles.kicker}>
            From {city.trips.length} {city.trips.length === 1 ? 'trip' : 'trips'} by travellers
          </ThemedText>
        </View>
      </View>

      {notes.length > 0 && (
        <Section title="How people plan it">
          <View style={{ gap: Spacing.two }}>
            {notes.map((n) => (
              <ThemedText key={n}>· {n}</ThemedText>
            ))}
          </View>
        </Section>
      )}

      {city.places.length + city.dayTrips.length > 0 && (
        <Section title={`Things to do in ${city.name}`} note="Ranked by how many trips include them.">
          <View style={{ gap: Spacing.three }}>
            <FilterRow>
              <Pill label="Everything" selected={!interest} onPress={() => setInterest(undefined)} />
              {interests.map((i) => (
                <Pill key={i} label={i} selected={interest === i} onPress={() => setInterest(interest === i ? undefined : i)} />
              ))}
            </FilterRow>
            <View style={styles.sorts}>
              {PLACE_SORTS.map((o) => (
                <Pressable key={o.value} onPress={() => setSort(o.value)} hitSlop={6}>
                  <ThemedText type="small" themeColor={sort === o.value ? 'text' : 'textSecondary'} style={sort === o.value ? { fontWeight: '600' } : undefined}>
                    {o.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
          {places.length > 0 && (
            <CardGrid>
              {places.map((p) => (
                <PlaceCard key={p.key} place={p} />
              ))}
            </CardGrid>
          )}
          {places.length === 0 && dayTrips.length === 0 && (
            <ThemedText themeColor="textSecondary">Nothing like that in {city.name} trips yet.</ThemedText>
          )}
        </Section>
      )}

      {dayTrips.length > 0 && (
        <Section title={`Day trips from ${city.name}`}>
          <CardGrid>
            {dayTrips.map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </Section>
      )}

      <WhenSection city={city.key} name={city.name} month={month} onMonth={setMonth} />

      {city.sampleDays.length > 0 && (
        <Section title="Sample days" note="Real days from travellers' itineraries.">
          <View style={{ gap: Spacing.three }}>
            {city.sampleDays.map((d) => (
              <DayCard key={`${d.trip.id}-${d.day}`} day={d} />
            ))}
          </View>
        </Section>
      )}

      <Section title={`Trips through ${city.name}`} note="Copy any of them and make it yours.">
        <TripGrid>
          {city.trips.map((t) => (
            <TripCard key={t.id} trip={t} />
          ))}
        </TripGrid>
      </Section>
    </Screen>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.three, marginTop: Spacing.two }}>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          {title}
        </ThemedText>
        {note ? <ThemedText themeColor="textSecondary">{note}</ThemedText> : null}
      </View>
      {children}
    </View>
  );
}

/** Festivals, events and seasons, with a month picker so people can see what's on when they go. */
function WhenSection({ city, name, month, onMonth }: { city: string; name: string; month?: number; onMonth: (m?: number) => void }) {
  const all = eventsFor(city);
  if (!all.length) return null;
  const events = eventsFor(city, month);
  const monthName = month ? MONTH_ORDER[month - 1] : undefined;
  return (
    <Section title={monthName ? `Happening in ${monthName}` : 'Festivals and seasons'} note="When are you going?">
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
        <CardGrid wide={2}>
          {events.map((e) => (
            <EventCard key={e.id} event={e} location={name} />
          ))}
        </CardGrid>
      )}
    </Section>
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
        label="+ Save idea"
        tip={`${event.when}. Check this year's dates.`}
        place={{ title: event.title, category: event.category, subtype: event.subtype, location }}
      />
    </View>
  );
}

function DayCard({ day }: { day: SampleDay }) {
  const theme = useTheme();
  const owner = useStore(selectUser(day.trip.ownerId), day.trip.ownerId);
  return (
    <View style={[styles.day, { borderColor: theme.backgroundSelected }]}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold">{day.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatDay(day.day)} ·{' '}
          <Link href={`/trips/${day.trip.id}`}>
            <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
              {day.trip.title}
            </ThemedText>
          </Link>
          {owner ? ` by ${owner.name.split(' ')[0]}` : ''}
        </ThemedText>
      </View>
      {day.items.map((i) => (
        <View key={i.id} style={styles.dayRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
            {i.time ?? ''}
          </ThemedText>
          <ThemedText type="small" style={{ flexShrink: 1 }}>
            {subtypeOf(i.category, i.subtype).icon} {i.title}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  day: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  dayRow: { flexDirection: 'row', gap: Spacing.three },
  time: { width: 44 },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  event: { flex: 1, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  eventHead: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  eventIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
