import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportHref, airportInfo, guideCodes, type AirportInfo } from '@/lib/airport-guide';
import { resolvePlace, sameCityAirports } from '@/lib/geo';

import { ThemedText } from './themed-text';

const rank = (code: string) => {
  const i = guideCodes().indexOf(code);
  return i < 0 ? 999 : i;
};

/** A city's airports as small links to their pages: "✈ SAN San Diego International". Hidden when it has none. */
export function CityAirports({ name, country }: { name: string; country?: string }) {
  const theme = useTheme();
  const place = resolvePlace(country ? `${name}, ${country}` : name, { gazetteer: false }) ?? resolvePlace(name, { gazetteer: false });
  const first = place?.kind === 'city' || place?.kind === 'airport' ? place.keys.find((k) => k.startsWith('a:'))?.slice(2) : undefined;
  const airports = (first ? sameCityAirports(first) : [])
    .map((c) => airportInfo(c))
    .filter((a): a is AirportInfo => !!a)
    // Guide airports first, busiest first; then the rest by size.
    .sort((a, b) => rank(a.code) - rank(b.code) || b.size - a.size)
    .slice(0, 4);
  if (!airports.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        ✈ {airports.length === 1 ? 'Airport' : 'Airports'}
      </ThemedText>
      {airports.map((a) => (
        <Link key={a.code} href={airportHref(a.code)} asChild>
          <Pressable style={StyleSheet.flatten([styles.pill, { borderColor: theme.backgroundSelected }])}>
            <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 0 }}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {a.code}
              </ThemedText>{' '}
              {a.name}
            </ThemedText>
          </Pressable>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: Spacing.two },
  label: { flexShrink: 0 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, flexShrink: 0 },
});
