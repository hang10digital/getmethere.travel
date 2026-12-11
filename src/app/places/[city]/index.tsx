import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CardGrid, Photo, PlaceCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { planningNotes, type SampleDay } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { selectUser, useStore } from '@/lib/store';

export default function CityScreen() {
  const { city: raw } = useLocalSearchParams<{ city: string }>();
  const key = decodeURIComponent(raw ?? '').toLowerCase();
  const { cities, loading, error } = useCities();
  const city = cities.find((c) => c.key === key);

  if (!city) {
    return (
      <Screen>
        <ErrorText message={error} />
        {!loading && (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="subtitle">Nothing here yet</ThemedText>
            <ThemedText themeColor="textSecondary">
              No public trips go here yet.{' '}
              <Link href="/?view=places">
                <ThemedText style={{ color: Accent }}>Explore other places</ThemedText>
              </Link>
            </ThemedText>
          </View>
        )}
      </Screen>
    );
  }

  const notes = planningNotes(city);

  return (
    <Screen>
      <Link href="/?view=places">
        <ThemedText type="small" themeColor="textSecondary">
          ← All places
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

      {city.places.length > 0 && (
        <Section title={`Most added in ${city.name}`}>
          <CardGrid>
            {city.places.map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </Section>
      )}

      {city.dayTrips.length > 0 && (
        <Section title={`Day trips from ${city.name}`}>
          <CardGrid>
            {city.dayTrips.map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </Section>
      )}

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
});
