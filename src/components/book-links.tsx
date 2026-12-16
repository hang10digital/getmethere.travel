import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { flightSearchUrl, hasTickets, openPartner, type LinkSource } from '@/lib/affiliate';
import { placeKeyOf } from '@/lib/discover';
import { itemPlaceName } from '@/lib/plan-kind';
import { placeTickets, stayBooking } from '@/lib/place-booking';
import { originCode } from '@/lib/fares';
import { partnerFor } from '@/lib/partners';
import { carPricesUrl, isCarRental } from '@/lib/rental-cars';
import { isBooked } from '@/lib/trip-todos';
import type { ItineraryItem } from '@/lib/types';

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
 * The booking link for a plan that isn't booked yet: flights on Aviasales, stays through Stay22,
 * activities on Tiqets (or a joined tours partner, partners.ts), rental cars on EconomyBookings.
 * Nothing once it's booked (a confirmation number or ✓ Booked), or once its day has passed. Ideas with no day
 * still get stays, tickets and cars (without dates); flights need a day.
 */
export function itemBookLinks(item: ItineraryItem, today = new Date().toISOString().slice(0, 10)): BookLink[] {
  const d = item.details;
  if (isBooked(item) || (item.day && item.day < today)) return [];
  if (item.category === 'travel' && item.subtype === 'flight') {
    if (!item.day) return [];
    const from = d.fromCode || originCode(d.from);
    const to = d.toCode || originCode(d.to);
    return from && to && from !== to ? [{ label: 'Find flights', url: flightSearchUrl(from, to, item.day) }] : [];
  }
  // Trains, buses and ferries: no live timetables months out, so a route planner shows the real operators.
  if (item.category === 'travel' && ['train', 'bus', 'ferry'].includes(item.subtype) && d.from && d.to) {
    const slug = (s: string) => encodeURIComponent(s.replace(/\s*\([A-Z]{3}\)\s*/g, ' ').trim().replace(/\s+/g, '-'));
    return [{ label: 'Check times and tickets', url: `https://www.rome2rio.com/map/${slug(d.from)}/${slug(d.to)}`, info: true }];
  }
  if (item.category === 'stay') {
    const b = stayBooking({ name: item.title, where: d.location, placeKey: placeKeyOf(item.title, d.location), subtype: item.subtype, checkIn: item.day || undefined, checkOut: d.endDay });
    return b ? [{ label: b.label, url: b.url }] : [];
  }
  if (isCarRental(item)) {
    const code = originCode(d.location);
    return [{ label: 'Compare car prices', url: carPricesUrl({ code, city: d.location }) }];
  }
  if (item.category === 'activity') {
    const name = itemPlaceName(item) ?? item.title;
    const t = placeTickets({ placeKey: placeKeyOf(name, d.location) });
    if (t) return [{ label: t.label, url: t.url }];
    // No ticket page: a joined tours partner, for sights and tours only (never meals, beaches, nights out).
    const tours = hasTickets(item.subtype) ? partnerFor('tours') : undefined;
    return tours ? [{ label: tours.label, url: tours.url(name, d.location) }] : [];
  }
  return [];
}

/** The one booking link a plan's row may show before it's opened, or null. Partner links only. */
export function bookNudge(item: ItineraryItem): BookLink | null {
  return itemBookLinks(item).find((l) => !l.info) ?? null;
}

/**
 * The quiet link at the right of a plan's type line ("See prices ↗"), for plans that aren't booked yet.
 * Same small grey text as the type label, so it's there when you want it and easy to ignore when you don't.
 * Tapping it never opens or closes the plan.
 */
export function BookNudge({ item, light }: { item: ItineraryItem; /** On a photo's white tag. */ light?: boolean }) {
  const link = bookNudge(item);
  if (!link) return null;
  return (
    <Pressable
      onPress={(e) => {
        e?.stopPropagation?.();
        openPartner(link.url, 'trip');
      }}
      hitSlop={8}
      accessibilityRole="link"
      accessibilityLabel={`${link.label} for ${item.title.trim()}`}
      style={styles.nudge}>
      <ThemedText type="small" themeColor={light ? undefined : 'textSecondary'} numberOfLines={1} style={[styles.nudgeText, light && styles.nudgeLight]}>
        {link.label} ↗
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one },
  nudge: { flexShrink: 0, ...(Platform.OS === 'web' ? { cursor: 'pointer' } : null) } as object,
  nudgeText: { fontSize: 12, lineHeight: 16 },
  nudgeLight: { color: '#11181C', fontWeight: '600', lineHeight: 18 },
});
