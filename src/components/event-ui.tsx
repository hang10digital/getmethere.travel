import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { citySlug } from '@/lib/discover';
import { eventHeartKey, type Heartable } from '@/lib/hearts';
import {
  costLabel,
  eventKind,
  eventSlug,
  eventTown,
  nextDatesLabel,
  nextOccurrence,
  rangeLabel,
  isOn,
  bySoonest,
  MONTHS_SHORT,
  useCityEvents,
  type CityEvent,
  type Occurrence,
} from '@/lib/city-events';
import type { Saveable } from './save-to-trip';

import { CardStats } from './card-stats';
import { useThingStats } from './heart-button';
import { Photo, THING_PHOTO } from './place-card';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';

/** A city's events page, and one event's own page. */
export const eventsHref = (cityKey: string) => `/places/${citySlug(cityKey)}/events` as const;
export const eventHref = (e: Pick<CityEvent, 'id' | 'cityKey'>) => `/places/${citySlug(e.cityKey)}/events/${eventSlug(e)}` as const;

/** An event as a save (bookmark). */
export const eventHeart = (e: CityEvent, cityName: string): Heartable => ({
  kind: 'event',
  key: eventHeartKey(e.cityKey, eventSlug(e)),
  name: e.name,
  location: eventTown(e, cityName),
  photoUrl: e.photoUrl,
});

/** Activity subtypes (item-types.ts) an event goes into a trip as. */
const SUBTYPE: Record<CityEvent['kind'], string> = {
  festival: 'other',
  parade: 'other',
  holiday: 'other',
  sport: 'other',
  music: 'nightlife',
  arts: 'museum',
  food: 'food',
  nature: 'tour',
  show: 'other',
};

/** An event as a trip plan, with its dates as the plan's note. */
export function eventAsPlan(e: CityEvent, cityName: string, o?: Occurrence): { place: Saveable; tip: string } {
  const next = o ?? nextOccurrence(e);
  const dates = next ? `${rangeLabel(next)}${next.announced ? '' : ' (usual dates, check the official site)'}` : e.when;
  return {
    place: { title: e.name, category: 'activity', subtype: SUBTYPE[e.kind], location: eventTown(e, cityName), photoUrl: e.photoUrl },
    tip: [dates, e.venue].filter(Boolean).join('. '),
  };
}

/**
 * An event card: photo with the name over it, then when it's next on, free or paid, and its saves. The + adds
 * it to a trip like any other card.
 */
export function EventCard({ event: e, cityName, occurrence }: { event: CityEvent; cityName: string; occurrence?: Occurrence }) {
  const heart = eventHeart(e, cityName);
  const stats = useThingStats('event', heart.key);
  const plan = eventAsPlan(e, cityName, occurrence);
  const kind = eventKind(e.kind);
  const on = !occurrence && isOn(e);
  const dates = occurrence ? rangeLabel(occurrence) : nextDatesLabel(e);
  const cost = costLabel(e);
  return (
    <View style={styles.card}>
      <Link href={eventHref(e)} asChild>
        <Pressable accessibilityLabel={`${e.name}, ${dates}`}>
          <Photo id={e.id} url={e.photoUrl} icon={kind.icon} height={THING_PHOTO} now />
          {on ? (
            <View style={styles.onNow} pointerEvents="none">
              <ThemedText style={styles.onNowText}>On now</ThemedText>
            </View>
          ) : null}
          <View style={styles.overlay}>
            <ThemedText style={styles.kicker} numberOfLines={1}>
              {dates}
            </ThemedText>
            <ThemedText style={styles.title} numberOfLines={2}>
              {e.name}
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      <AddToTripButton place={plan.place} tip={plan.tip} />
      <CardStats stats={stats} save={heart}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {[kind.label, cost].filter(Boolean).join(' · ')}
        </ThemedText>
      </CardStats>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  title: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.92 },
  onNow: { position: 'absolute', top: 10, left: 10, backgroundColor: '#ffffff', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  onNowText: { color: '#1F2937', fontSize: 11, lineHeight: 16, fontWeight: '700' },
});

/**
 * A guide's "When to go": the city's bigger events by month, so the reader can line a trip up with one
 * (or steer clear of the crowds). Links to each event and to the full list.
 */
export function GuideEvents({ cityKey, cityName }: { cityKey: string; cityName: string }) {
  const { events } = useCityEvents(cityKey);
  const big = events.filter((e) => e.fame >= 2);
  if (!big.length) return null;
  // By the month each one starts, January first (it's a year-round view, not "what's next").
  const byMonth = new Map<number, CityEvent[]>();
  for (const e of bySoonest(big)) {
    const o = nextOccurrence(e);
    if (!o) continue;
    const m = Number(o.start.slice(5, 7));
    byMonth.set(m, [...(byMonth.get(m) ?? []), e]);
  }
  const months = [...byMonth.keys()].sort((a, b) => a - b);
  return (
    <View style={guideStyles.guide}>
      <ThemedText type="smallBold">Big events through the year</ThemedText>
      {months.map((m) => (
        <View key={m} style={guideStyles.guideRow}>
          <ThemedText type="small" themeColor="textSecondary" style={guideStyles.guideMonth}>
            {MONTHS_SHORT[m - 1]}
          </ThemedText>
          <ThemedText type="small" style={{ flex: 1 }}>
            {byMonth.get(m)!.map((e, i) => (
              <ThemedText key={e.id} type="small">
                {i > 0 ? ', ' : ''}
                <Link href={eventHref(e)}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    {e.name}
                  </ThemedText>
                </Link>
              </ThemedText>
            ))}
          </ThemedText>
        </View>
      ))}
      <Link href={eventsHref(cityKey)}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          All {events.length} events in {cityName} →
        </ThemedText>
      </Link>
    </View>
  );
}

const guideStyles = StyleSheet.create({
  guide: { gap: Spacing.two, marginTop: Spacing.two },
  guideRow: { flexDirection: 'row', gap: Spacing.three },
  guideMonth: { width: 36, fontWeight: '700' },
});
