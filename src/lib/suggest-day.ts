import { spanMarkers } from './essentials';
import type { NewItem } from './store';
import type { ItineraryItem } from './types';

/** What a day of the trip already holds, for picking where an idea goes. */
export type DaySummary = {
  day: string;
  /** Places the day's plans happen in (or where you sleep), up to three. */
  places: string[];
  /** The day's own plans, not counting a stay's later nights. */
  count: number;
  /** A flight, train or drive starts that day. */
  travel: boolean;
};

const placeOf = (i: ItineraryItem) => (i.category === 'travel' ? i.details.to : i.details.location)?.trim();

export function summarizeDays(items: ItineraryItem[], days: string[]): DaySummary[] {
  return days.map((day) => {
    const own = items.filter((i) => i.day === day);
    const places: string[] = [];
    for (const i of own) {
      const p = placeOf(i);
      if (p && !places.includes(p)) places.push(p);
    }
    if (!places.length) {
      for (const n of spanMarkers(items, day).evening) {
        const p = n.item.details.location?.trim();
        if (p && !places.includes(p)) places.push(p);
      }
    }
    return { day, places: places.slice(0, 3), count: own.length, travel: own.some((i) => i.category === 'travel') };
  });
}

const words = (s: string | undefined) =>
  (s ?? '')
    .toLowerCase()
    .split(/[^a-z0-9à-ÿ]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
const STOP = new Set(['the', 'and', 'for', 'with', 'near', 'usa', 'dinner', 'lunch', 'breakfast', 'drinks', 'coffee', 'walk', 'visit', 'day', 'trip']);

/** The first part of a place ("Old Town" from "Old Town, San Diego, CA"), lower-cased. */
const area = (s: string | undefined) => (s ?? '').split(',')[0].trim().toLowerCase();

/**
 * The day an idea most likely belongs on: a day already spent in the same area (its place, or the
 * neighbourhood in a title like "Dinner in Old Town"), else the lightest day, avoiding travel days and
 * the first and last day. Earlier days win ties. Null when the trip has no days yet.
 */
export function suggestDay(idea: ItineraryItem, items: ItineraryItem[], days: string[]): string | null {
  if (!days.length) return null;
  const dated = items.filter((i) => i.day && i.id !== idea.id);
  const summaries = summarizeDays(dated, days);
  const ideaArea = area(idea.details.location);
  const inArea = / in ([^,]+)$/i.exec(idea.title)?.[1]?.trim().toLowerCase();
  const ideaWords = new Set([...words(idea.details.location), ...(inArea ? words(inArea) : [])]);
  let best: { day: string; score: number } | null = null;
  summaries.forEach((s, index) => {
    const dayText = [
      ...dated.filter((i) => i.day === s.day).flatMap((i) => [placeOf(i), i.title]),
      ...s.places,
    ]
      .filter(Boolean)
      .join(' | ')
      .toLowerCase();
    let score = 0;
    if ((ideaArea && dayText.includes(ideaArea)) || (inArea && dayText.includes(inArea))) score += 6;
    else if ([...ideaWords].some((w) => words(dayText).includes(w))) score += 2;
    score -= s.count * 0.75;
    if (s.travel) score -= 2;
    if (days.length > 2 && (index === 0 || index === days.length - 1)) score -= 1;
    if (!best || score > best.score) best = { day: s.day, score };
  });
  return (best as { day: string } | null)?.day ?? null;
}

/** The idea as a plan on `day`: same time (if it had one) and details, now on the itinerary. */
export function scheduleOn(idea: ItineraryItem, day: string): NewItem {
  return {
    category: idea.category,
    subtype: idea.subtype,
    title: idea.title,
    day,
    time: idea.time,
    details: { ...idea.details, sortAt: undefined },
  };
}
