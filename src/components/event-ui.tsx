import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { flag } from '@/lib/countries';
import { citySlug } from '@/lib/discover';
import { MONTH_ORDER } from '@/lib/explore';
import { areaNamed, type CityArea } from '@/lib/areas';
import { eventHeartKey, type Heartable } from '@/lib/hearts';
import {
  costLabel,
  eventKind,
  eventIcon,
  eventSlug,
  eventTown,
  eventCityName,
  nextDatesLabel,
  nextOccurrence,
  rangeLabel,
  isOn,
  inMonth,
  bySoonest,
  todayIso,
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
import { LookLink } from './look-group';
import { Shelf } from './shelf';
import { ThemedText } from './themed-text';

/** A city's events page, and one event's own page. */
export const eventsHref = (cityKey: string) => `/places/${citySlug(cityKey)}/events` as const;
export const eventHref = (e: Pick<CityEvent, 'id' | 'cityKey'>) => `/places/${citySlug(e.cityKey)}/events/${eventSlug(e)}` as const;

/** An event as a save (bookmark). */
export const eventHeart = (e: CityEvent, cityName?: string): Heartable => ({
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
export function eventAsPlan(e: CityEvent, cityName?: string, o?: Occurrence): { place: Saveable; tip: string } {
  const next = o ?? nextOccurrence(e);
  const dates = next ? `${rangeLabel(next)}${next.announced ? '' : ' (usual dates, check the official site)'}` : e.when;
  return {
    place: { title: e.name, category: 'activity', subtype: SUBTYPE[e.kind], location: eventTown(e, cityName), photoUrl: e.photoUrl },
    tip: [dates, e.venue].filter(Boolean).join('. '),
  };
}

/** "🇧🇷 Rio de Janeiro", or "🇪🇸 Buñol, near Valencia" when it happens in another town. */
export function eventPlaceLabel(e: CityEvent) {
  const city = eventCityName(e);
  const where = e.location && e.location !== city ? `${e.location}, near ${city}` : city;
  return `${e.country ? `${flag(e.country)} ` : ''}${where}`;
}

/**
 * An event card: photo with the name over it, then when it's next on, free or paid, and its saves. The + adds
 * it to a trip like any other card. `showPlace` (world lists) puts the city and flag on the card.
 */
export function EventCard({ event: e, cityName, occurrence, showPlace, note }: { event: CityEvent; cityName?: string; occurrence?: Occurrence; showPlace?: boolean; /** ✨ why the AI picked it. */ note?: string }) {
  const heart = eventHeart(e, cityName);
  const stats = useThingStats('event', heart.key);
  const plan = eventAsPlan(e, cityName, occurrence);
  const kind = eventKind(e.kind);
  const on = !occurrence && isOn(e);
  const dates = occurrence ? rangeLabel(occurrence) : nextDatesLabel(e);
  const cost = costLabel(e);
  return (
    <View style={styles.card}>
      <LookLink
        href={eventHref(e)}
        look={{ kind: 'event', id: e.id, cityKey: e.cityKey, name: e.name, dates, place: eventPlaceLabel(e), eventKind: kind.label, summary: e.summary, photo: e.photoUrl, cost: cost || undefined, location: e.location }}>
        <Pressable accessibilityLabel={`${e.name}, ${dates}`}>
          <Photo id={e.id} url={e.photoUrl} icon={eventIcon(e)} height={THING_PHOTO} now alt={e.name} />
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
      </LookLink>
      <AddToTripButton place={plan.place} tip={plan.tip} />
      <CardStats stats={stats} save={heart}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {showPlace ? `${eventIcon(e)} ${eventPlaceLabel(e)}` : [kind.label, cost].filter(Boolean).join(' · ')}
        </ThemedText>
      </CardStats>
      {note ? (
        <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
          {note}
        </ThemedText>
      ) : null}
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

/** Days an edition runs, first and last included. */
const runDays = (o: Occurrence) => Math.round((Date.parse(o.end) - Date.parse(o.start)) / 86400000) + 1;

/**
 * One event a month for the coming twelve months, this month first: the best known that starts or runs
 * that month, preferring one that starts then over a long season already under way, and never the same
 * event twice (so whale season can be January's pick after December Nights takes December).
 */
export function eventPerMonth(events: CityEvent[], today = todayIso()) {
  const [y, m0] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  const used = new Set<string>();
  const out: { month: number; year: number; event: CityEvent; occurrence?: Occurrence; more: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const month = ((m0 - 1 + i) % 12) + 1;
    const year = y + Math.floor((m0 - 1 + i) / 12);
    const here = events.filter((e) => inMonth(e, month, today));
    const score = (e: CityEvent) => {
      const o = nextOccurrence(e, today);
      const starts = !!o && Number(o.start.slice(5, 7)) === month;
      return e.fame * 10 + (starts ? 3 : 0) + (e.photoUrl ? 1 : 0) - (o && runDays(o) > 45 ? 2 : 0);
    };
    const best = here.filter((e) => !used.has(e.id)).sort((a, b) => score(b) - score(a))[0];
    if (!best || best.fame < 2) continue;
    used.add(best.id);
    out.push({ month, year, event: best, occurrence: nextOccurrence(best, today), more: here.length - 1 });
  }
  return out;
}

/**
 * A guide's events: one big event a month as a sideways row of small photo cards, this month first.
 * Each card opens the event; "+N more" opens that month on the city's events page.
 */
export function GuideEvents({ cityKey, cityName }: { cityKey: string; cityName: string }) {
  const { events } = useCityEvents(cityKey);
  const picks = eventPerMonth(events);
  if (picks.length < 3) return null;
  return (
    <View style={guideStyles.guide}>
      <Shelf
        title="One big event a month"
        hint={`Starting with ${MONTH_ORDER[picks[0].month - 1]}`}
        itemWidth={196}
        more={{ href: eventsHref(cityKey), label: `All ${events.length} events` }}>
        {picks.map(({ month, event: e, occurrence, more }) => (
          <MonthEvent key={e.id} month={month} event={e} occurrence={occurrence} more={more} cityKey={cityKey} cityName={cityName} />
        ))}
      </Shelf>
    </View>
  );
}

/**
 * A neighbourhood guide's events: every event on our list held in that neighbourhood, soonest first, in the
 * same small cards as the city guide's month row. Nothing when it has fewer than two.
 */
export function AreaEvents({ city, area, areas }: { city: { key: string; name: string }; area: CityArea; areas: CityArea[] }) {
  const { events } = useCityEvents(city.key);
  const here = bySoonest(events.filter((e) => areaNamed(areas, e.area)?.key === area.key));
  if (here.length < 2) return null;
  return (
    <View style={guideStyles.guide}>
      <Shelf title={`Events in ${area.name}`} hint="Coming up, soonest first" itemWidth={196} more={{ href: eventsHref(city.key), label: `All events in ${city.name}` }}>
        {here.map((e) => {
          const o = nextOccurrence(e);
          return <MonthEvent key={e.id} month={o ? Number(o.start.slice(5, 7)) : 1} event={e} occurrence={o} more={0} cityKey={city.key} cityName={city.name} />;
        })}
      </Shelf>
    </View>
  );
}

function MonthEvent({
  month,
  event: e,
  occurrence,
  more,
  cityKey,
  cityName,
}: {
  month: number;
  event: CityEvent;
  occurrence?: Occurrence;
  more: number;
  cityKey: string;
  cityName: string;
}) {
  const kind = eventKind(e.kind);
  const dates = occurrence ? rangeLabel(occurrence) : e.when;
  return (
    <View style={guideStyles.month}>
      <Link href={eventHref(e)} asChild>
        <Pressable accessibilityLabel={`${MONTH_ORDER[month - 1]}: ${e.name}, ${dates}`} style={guideStyles.monthPhoto}>
          <Photo id={e.id} url={e.photoUrl} icon={eventIcon(e)} height={124} now alt={e.name} />
          <View style={guideStyles.monthTag} pointerEvents="none">
            <ThemedText style={guideStyles.monthTagText}>{MONTHS_SHORT[month - 1]}</ThemedText>
          </View>
          <View style={guideStyles.monthOverlay} pointerEvents="none">
            <ThemedText style={guideStyles.monthName} numberOfLines={2}>
              {e.name}
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      <View style={guideStyles.monthMeta}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {dates}
          {e.location && e.location !== cityName ? ` · ${e.location}` : ''}
        </ThemedText>
        {more > 0 ? (
          <Link href={`${eventsHref(cityKey)}?month=${month}` as Href}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              +{more}
            </ThemedText>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

const guideStyles = StyleSheet.create({
  guide: { marginTop: Spacing.two },
  month: { width: 196, gap: 6 },
  monthPhoto: { borderRadius: 12, overflow: 'hidden' },
  monthTag: { position: 'absolute', top: 8, left: 8, backgroundColor: '#ffffff', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1 },
  monthTagText: { color: '#1F2937', fontSize: 12, lineHeight: 18, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  monthOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.two + 2 },
  monthName: { color: '#ffffff', fontSize: 15, lineHeight: 19, fontWeight: '700' },
  monthMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
});
