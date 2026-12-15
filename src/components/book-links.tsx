import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { flightSearchUrl, openPartner, type LinkSource } from '@/lib/affiliate';
import { placeKeyOf } from '@/lib/discover';
import { itemPlaceName } from '@/lib/plan-kind';
import { placeTickets, stayBooking } from '@/lib/place-booking';
import { originCode } from '@/lib/fares';
import { carPricesUrl, isCarRental } from '@/lib/rental-cars';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

export type BookLink = { label: string; url: string };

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
 * The booking link for a plan that isn't booked yet: flights on Aviasales, stays through Stay22,
 * activities on Tiqets, rental cars on EconomyBookings. Nothing once it has a confirmation number, or once its day has passed.
 */
export function itemBookLinks(item: ItineraryItem, today = new Date().toISOString().slice(0, 10)): BookLink[] {
  const d = item.details;
  if (d.confirmation?.trim() || !item.day || item.day < today) return [];
  if (item.category === 'travel' && item.subtype === 'flight') {
    const from = d.fromCode || originCode(d.from);
    const to = d.toCode || originCode(d.to);
    return from && to && from !== to ? [{ label: 'Find flights', url: flightSearchUrl(from, to, item.day) }] : [];
  }
  // Trains, buses and ferries: no live timetables months out, so a route planner shows the real operators.
  if (item.category === 'travel' && ['train', 'bus', 'ferry'].includes(item.subtype) && d.from && d.to) {
    const slug = (s: string) => encodeURIComponent(s.replace(/\s*\([A-Z]{3}\)\s*/g, ' ').trim().replace(/\s+/g, '-'));
    return [{ label: 'Check times and tickets', url: `https://www.rome2rio.com/map/${slug(d.from)}/${slug(d.to)}` }];
  }
  if (item.category === 'stay') {
    const b = stayBooking({ name: item.title, where: d.location, placeKey: placeKeyOf(item.title, d.location), subtype: item.subtype, checkIn: item.day, checkOut: d.endDay });
    return b ? [{ label: b.label, url: b.url }] : [];
  }
  if (isCarRental(item)) {
    const code = originCode(d.location);
    return [{ label: 'Compare car prices', url: carPricesUrl({ code, city: d.location }) }];
  }
  if (item.category === 'activity') {
    const name = itemPlaceName(item) ?? item.title;
    const t = placeTickets({ placeKey: placeKeyOf(name, d.location) });
    return t ? [{ label: t.label, url: t.url }] : [];
  }
  return [];
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one },
});
