import { StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner, type LinkSource } from '@/lib/affiliate';
import { originCode } from '@/lib/fares';
import { ACCESS_LABEL, carPricesUrl, carsAtAirport, carsInCity, discoverCarsUrl, NEED_LABEL } from '@/lib/rental-cars';

const NEED_ICON = { yes: '🚙', some: '🚙', no: '🚇' } as const;

/**
 * "Rental cars at SAN" on an airport's page: how you reach the cars (when we've written it down), whether
 * visitors to the city need one, and prices with the airport filled in.
 */
export function AirportRentalCars({ code, city }: { code: string; city: string }) {
  const theme = useTheme();
  const at = carsAtAirport(code);
  const need = carsInCity(city);
  return (
    <CitySection title={`Rental cars at ${code}`}>
      <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
        {at ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="smallBold">{ACCESS_LABEL[at.access]}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {at.note}
            </ThemedText>
          </View>
        ) : null}
        {need ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="smallBold">
              {city}: {NEED_LABEL[need.need].toLowerCase()}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {need.note}
            </ThemedText>
          </View>
        ) : null}
        <CarPriceButtons code={code} city={city} source="flights" />
      </View>
    </CitySection>
  );
}

/** Compare prices (EconomyBookings, airport filled in) and DiscoverCars. */
function CarPriceButtons({ code, city, source }: { code?: string; city: string; source: LinkSource }) {
  return (
    <View style={styles.buttons}>
      <Button
        size="sm"
        variant="secondary"
        label={code ? `Compare car prices at ${code} ↗` : `Compare car prices ↗`}
        onPress={() => openPartner(carPricesUrl({ code, city }), source)}
      />
      <Button size="sm" variant="tertiary" label="DiscoverCars ↗" onPress={() => openPartner(discoverCarsUrl, source)} />
    </View>
  );
}

/**
 * "Do you need a car here?" for a city, in one line with a quiet prices link where a car helps. Only
 * for cities we've written it for (rental-cars.ts); nothing otherwise.
 */
export function CityCarNeed({ cityKey, cityName, country }: { cityKey: string; cityName: string; country?: string }) {
  const theme = useTheme();
  const need = carsInCity(cityKey);
  if (!need) return null;
  const code = originCode(country ? `${cityName}, ${country}` : cityName) ?? originCode(cityName);
  return (
    <View style={[styles.need, { borderColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 24 }}>{NEED_ICON[need.need]}</ThemedText>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <ThemedText type="smallBold">Do you need a car in {cityName}? {NEED_LABEL[need.need]}.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {need.note}
        </ThemedText>
        {need.need !== 'no' ? <CarPriceButtons code={code} city={cityName} source="city" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
  need: { flexDirection: 'row', gap: Spacing.three, borderRadius: 16, borderWidth: 1, padding: Spacing.three },
});
