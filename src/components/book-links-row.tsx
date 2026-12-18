// The row of booking links on its own, so pages that only show links (city pages) don't load the plan-link
// rules in book-links.tsx and the airport lookups behind them.
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { compareFlightLinks, openPartner, type LinkSource } from '@/lib/affiliate';

import { ThemedText } from './themed-text';

export type BookLink = {
  label: string;
  url: string;
  /** A route planner we don't earn from (Rome2Rio): shown on the opened plan only, never as the row's nudge. */
  info?: boolean;
};

/**
 * Quiet grey booking links ("Hotels on Booking.com ↗ · Tours on GetYourGuide ↗"). They earn a
 * commission through our Travelpayouts partner links, so they stay small and never shout.
 */
export function BookLinks({ links, source, style }: { links: BookLink[]; source: LinkSource; style?: object }) {
  if (!links.length) return null;
  return (
    <View style={[styles.row, style]}>
      {links.map((l) => (
        <Pressable key={l.url} onPress={() => openPartner(l.url, source)} hitSlop={6} accessibilityRole="link">
          <ThemedText type="small" themeColor="textSecondary">
            {l.label} ↗
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * "Compare on Kiwi.com ↗" under a fare: the same route and dates on our other flight partners
 * (src/lib/affiliate.ts compareFlightLinks). Quiet grey, so the main See flights button still leads.
 */
export function CompareFlights({ from, to, depart, ret, adults, cabin, style }: { from: string; to: string; depart: string; ret?: string; adults?: number; cabin?: string; style?: object }) {
  const links = compareFlightLinks(from, to, depart, ret, { adults, cabin });
  if (!links.length) return null;
  return (
    <View style={[styles.row, { alignItems: 'center', columnGap: Spacing.two }, style]}>
      {links.map((l, i) => (
        <Pressable key={l.url} onPress={() => openPartner(l.url, 'flights')} hitSlop={6} accessibilityRole="link" accessibilityLabel={`Compare this fare on ${l.label}`}>
          <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
            {`${i ? '' : 'Compare on '}${l.label} ↗`}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one },
});
