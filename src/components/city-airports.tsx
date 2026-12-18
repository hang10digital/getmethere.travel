import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportHref, airportInfo, guideCodes, type AirportInfo } from '@/lib/airport-guide';
import { resolvePlace, sameCityAirports } from '@/lib/geo';

import { HoverHint } from './hover-hint';
import { ThemedText } from './themed-text';
import '@/lib/geo-now';

const rank = (code: string) => {
  const i = guideCodes().indexOf(code);
  return i < 0 ? 999 : i;
};

/**
 * A city's airports, compact enough to sit at the right end of the city's facts row (votes, saves,
 * trips) without ever wrapping: "✈ SAN San Diego International +1". The main airport shows its name
 * (cut short with … when space is tight); the others fold into "+N", which shows their names on hover
 * and opens them as code pills on tap. Hidden when the city has no airport.
 */
export function CityAirports({ name, country }: { name: string; country?: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const place = resolvePlace(country ? `${name}, ${country}` : name, { gazetteer: false }) ?? resolvePlace(name, { gazetteer: false });
  const first = place?.kind === 'city' || place?.kind === 'airport' ? place.keys.find((k) => k.startsWith('a:'))?.slice(2) : undefined;
  const airports = (first ? sameCityAirports(first) : [])
    .map((c) => airportInfo(c))
    .filter((a): a is AirportInfo => !!a)
    // Guide airports first, busiest first; then the rest by size.
    .sort((a, b) => rank(a.code) - rank(b.code) || b.size - a.size)
    .slice(0, 4);
  if (!airports.length) return null;
  const [main, ...rest] = airports;
  const pill = StyleSheet.flatten([styles.pill, { borderColor: theme.backgroundSelected }]);
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.fixed} accessibilityLabel={airports.length === 1 ? 'Airport' : 'Airports'}>
        ✈
      </ThemedText>
      <Link href={airportHref(main.code)} asChild>
        <Pressable style={StyleSheet.flatten([pill, styles.shrink])} accessibilityLabel={`${main.code} ${main.name}`}>
          <ThemedText type="small" numberOfLines={1}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {main.code}
            </ThemedText>
            {open ? '' : ` ${main.name}`}
          </ThemedText>
        </Pressable>
      </Link>
      {rest.length && open
        ? rest.map((a) => (
            <HoverHint key={a.code} label={a.name} below align="right" style={styles.fixed}>
              <Link href={airportHref(a.code)} asChild>
                <Pressable style={pill} accessibilityLabel={`${a.code} ${a.name}`}>
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    {a.code}
                  </ThemedText>
                </Pressable>
              </Link>
            </HoverHint>
          ))
        : rest.length ? (
            <HoverHint label={`Also ${rest.map((a) => `${a.code} ${a.name}`).join(', ')}`} below align="right" style={styles.fixed}>
              <Pressable
                onPress={() => setOpen(true)}
                style={pill}
                accessibilityRole="button"
                accessibilityLabel={`${rest.length} more ${rest.length === 1 ? 'airport' : 'airports'}: ${rest.map((a) => a.name).join(', ')}`}>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
                  +{rest.length}
                </ThemedText>
              </Pressable>
            </HoverHint>
          ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 6, minWidth: 0, flexShrink: 1 },
  fixed: { flexShrink: 0 },
  shrink: { flexShrink: 1, minWidth: 0 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
