import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { travelYears, defaultYear, yearInTravelSeason } from '@/lib/year-in-travel';
import type { Trip } from '@/lib/types';

import { ThemedText } from './themed-text';

/**
 * My travel in December and January: "Your 2026 in travel is ready", when that year has a trip that's over.
 * The rest of the year Year in travel stays a link on the profile.
 */
export function YearInTravelBanner({ trips }: { trips: Trip[] }) {
  if (!yearInTravelSeason()) return null;
  const year = defaultYear(trips);
  if (!travelYears(trips).includes(year)) return null;
  return (
    <Link href={`/year/${year}?play=1`} asChild>
      <Pressable accessibilityRole="link" style={styles.banner}>
        <ThemedText style={{ fontSize: 26 }}>✨</ThemedText>
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold" style={{ color: '#fff', fontSize: 17 }}>
            Your {year} in travel is ready
          </ThemedText>
          <ThemedText type="small" style={{ color: '#b9c8c4' }}>
            Every trip, country and mile of the year, with a picture to share.
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          See it →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.three, paddingHorizontal: Spacing.four, backgroundColor: '#0f1a1d' },
});
