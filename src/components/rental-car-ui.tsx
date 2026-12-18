import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { airportHref } from '@/lib/airport-guide';
import { originCode } from '@/lib/fares';
import { ACCESS_LABEL, carPricesUrl, carsAtAirport, carsInCity, moreCarsAt, NEED_LABEL } from '@/lib/rental-cars';

/**
 * "Car rentals at SAN", the home for rental cars: how you get to the cars, which companies are at the
 * airport and which pick up from off it (where we've checked), whether visitors to the city need a car,
 * and prices with the airport filled in.
 */
export function AirportRentalCars({ code, city }: { code: string; city: string }) {
  const theme = useTheme();
  const at = carsAtAirport(code);
  const need = carsInCity(city);
  const border = { borderColor: theme.backgroundSelected };
  return (
    <View nativeID="car-rentals">
      <CitySection title={`Car rentals at ${code}`}>
        <View style={[styles.card, border]}>
          {at ? (
            <View style={{ gap: 2 }}>
              <ThemedText type="smallBold">{ACCESS_LABEL[at.access]}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {at.note}
              </ThemedText>
            </View>
          ) : null}
          {at?.companies.length ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">{at.access === 'walk' ? 'At the airport' : 'At the rental car center'}</ThemedText>
              <View style={styles.chips}>
                {at.companies.map((c) => (
                  <ThemedText key={c} type="small" style={[styles.chip, border]}>
                    {c}
                  </ThemedText>
                ))}
              </View>
            </View>
          ) : null}
          {at?.offsite.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              <ThemedText type="small" style={{ fontWeight: '700' }}>
                Off the airport, with their own pick-up:{' '}
              </ThemedText>
              {at.offsite.join(', ')}
            </ThemedText>
          ) : null}
          {need ? (
            <ThemedText type="small" themeColor="textSecondary">
              <ThemedText type="small" style={{ fontWeight: '700' }}>
                {city}: {NEED_LABEL[need.need].toLowerCase()}.{' '}
              </ThemedText>
              {need.note}
            </ThemedText>
          ) : null}
          <View style={styles.buttons}>
            <Button size="sm" variant="secondary" label={`Compare car prices at ${code} ↗`} onPress={() => openPartner(carPricesUrl({ code, city }), 'airport')} />
            {moreCarsAt(code)
              .slice(0, 3)
              .map((l) => (
                <Button key={l.partner} size="sm" variant="tertiary" label={`${l.label} ↗`} onPress={() => openPartner(l.url, 'airport')} />
              ))}
          </View>
        </View>
      </CitySection>
    </View>
  );
}

/**
 * One quiet line on city pages and guides: "🚙 You'll want a car in San Diego. … Car rentals at SAN →".
 * Only for cities we've written it for (rental-cars.ts); nothing otherwise. The airport page has the rest.
 */
export function CityCarLine({ cityKey, cityName, country }: { cityKey: string; cityName: string; country?: string }) {
  const need = carsInCity(cityKey);
  if (!need) return null;
  const code = need.need === 'no' ? undefined : (originCode(country ? `${cityName}, ${country}` : cityName) ?? originCode(cityName));
  const lead =
    need.need === 'yes' ? `You’ll want a car in ${cityName}.` : need.need === 'some' ? `In ${cityName}, a car is only for trips out of town.` : `You won’t need a car in ${cityName}.`;
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {need.need === 'no' ? '🚇' : '🚙'}{' '}
      <ThemedText type="small" style={{ fontWeight: '700' }}>
        {lead}
      </ThemedText>{' '}
      {need.note}
      {code ? (
        <>
          {' '}
          <Link href={airportHref(code)}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              Car rentals at {code} →
            </ThemedText>
          </Link>
        </>
      ) : null}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
