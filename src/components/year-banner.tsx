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
        {/* Two columns, not three: the icon, then the words with the link under them, so the text gets the
            whole width on phones instead of being squeezed between the icon and a "See it" column. */}
        <View style={styles.icon}>
          <ThemedText style={{ fontSize: 20, lineHeight: 24 }}>✨</ThemedText>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="smallBold" style={{ color: '#fff', fontSize: 16, lineHeight: 21 }}>
            Your {year} in travel
          </ThemedText>
          <ThemedText type="small" style={{ color: '#b9c8c4' }} numberOfLines={2}>
            Every trip, country and mile, with a picture to share.
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: Accent, marginTop: 4 }}>
            See your year →
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, borderRadius: 16, padding: Spacing.three, backgroundColor: '#0f1a1d' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
});
