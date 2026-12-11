import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { cityHref, Photo } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { timeLabel, type Tip } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { selectUser, useStore } from '@/lib/store';

export default function PlaceScreen() {
  const params = useLocalSearchParams<{ city: string; place: string }>();
  const cityKey = decodeURIComponent(params.city ?? '').toLowerCase();
  const { cities, loading, error } = useCities();
  const city = cities.find((c) => c.key === cityKey);
  const place = city && [...city.places, ...city.dayTrips].find((p) => p.key === params.place);

  if (!city || !place) {
    return (
      <Screen>
        <ErrorText message={error} />
        {!loading && (
          <ThemedText themeColor="textSecondary">
            We couldn&apos;t find that place.{' '}
            <Link href="/?view=places">
              <ThemedText style={{ color: Accent }}>Explore places</ThemedText>
            </Link>
          </ThemedText>
        )}
      </Screen>
    );
  }

  const n = place.trips.length;
  const type = subtypeOf(place.category, place.subtype);
  const facts = [
    type.label,
    place.dayTrip ? `Day trip from ${city.name}` : place.location,
    timeLabel(place.timeOfDay),
  ].filter(Boolean);

  return (
    <Screen>
      <Link href={cityHref(city)}>
        <ThemedText type="small" themeColor="textSecondary">
          ← {city.name}
        </ThemedText>
      </Link>

      <View>
        <Photo id={place.key} url={place.photoUrl} icon={type.icon} height={320} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            In {n} {n === 1 ? 'trip' : 'trips'} through {city.name}
          </ThemedText>
          <ThemedText style={styles.heroTitle}>{place.title}</ThemedText>
        </View>
      </View>

      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          {facts.join(' · ')}
        </ThemedText>
        <SaveToTrip place={place} tip={place.tips[0]?.text} />
      </View>

      {place.tips.length > 0 && (
        <View style={{ gap: Spacing.three }}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Tips from travellers
          </ThemedText>
          {place.tips.map((t, i) => (
            <TipRow key={i} tip={t} />
          ))}
        </View>
      )}

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Trips that include it
        </ThemedText>
        <TripGrid>
          {place.trips.map((t) => (
            <TripCard key={t.id} trip={t} />
          ))}
        </TripGrid>
      </View>
    </Screen>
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
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  heroTitle: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  tip: { borderLeftWidth: 3, paddingLeft: Spacing.three, gap: 2 },
});
