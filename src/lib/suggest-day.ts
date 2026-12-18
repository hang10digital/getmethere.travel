import { spanMarkers } from './essentials';
import { placeOf } from './geo';
import { addDays, dayDiff } from './idea-date';
import type { NewItem } from './store';
import type { ItineraryItem } from './types';
import './geo-now';

/** What a day of the trip already holds, for picking where an idea goes. */
export type DaySummary = {
  day: string;
  /** The towns the day's plans happen in (or where you sleep), each once, up to three. */
  places: string[];
  /** The day's own plans, not counting a stay's later nights. */
  count: number;
  /** A flight, train or drive starts that day. */
  travel: boolean;
};

const placeOf_ = (i: ItineraryItem) => (i.category === 'travel' ? i.details.to : i.details.location)?.trim();

/**
 * The town a typed place is in: "Liberty Public Market, San Diego", "Old Town, San Diego, CA" and
 * "San Diego (SAN)" are all San Diego; "Fushimi Inari Shrine, Kyoto" is Kyoto. The last comma part
 * that isn't a state, country or code; an airport code alone becomes its city.
 */
export function townOf(text: string | undefined): string | undefined {
  const raw = text?.trim().replace(/\s*\([A-Z]{3}\)\s*$/, '');
  if (!raw) return undefined;
  if (/^[A-Z]{3}$/.test(raw)) return placeOf(raw)?.name ?? raw;
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  const wider = (part: string) => /^[A-Z]{2}$|\d/.test(part) || ['country', 'region', 'continent'].includes(placeOf(part)?.kind ?? '');
  while (parts.length > 1 && wider(parts[parts.length - 1])) parts.pop();
  return parts[parts.length - 1];
}

export function summarizeDays(items: ItineraryItem[], days: string[]): DaySummary[] {
  return days.map((day) => {
    const own = items.filter((i) => i.day === day);
    const places: string[] = [];
    const add = (text: string | undefined) => {
      const t = townOf(text);
      if (t && !places.some((x) => x.toLowerCase() === t.toLowerCase())) places.push(t);
    };
    for (const i of own) add(placeOf_(i));
    if (!places.length) for (const n of spanMarkers(items, day).evening) add(n.item.details.location);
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
 * The days an idea most likely belongs on, best first: days already spent in the same area (its place,
 * or the neighbourhood in a title like "Dinner in Old Town"), else the lightest days, avoiding travel
 * days and the first and last day. A short trip gets one; a longer one up to three that score about as
 * well as the best. Empty when the trip has no days yet.
 */
export function suggestDays(idea: ItineraryItem, items: ItineraryItem[], days: string[]): string[] {
  const scored = scoreDays(idea, items, days);
  if (!scored.length) return [];
  const best = scored[0].score;
  const max = days.length > 5 ? 3 : 1;
  return scored.filter((d) => d.score >= best - 0.75).slice(0, max).map((d) => d.day);
}

/** The single best day (see suggestDays), or null when the trip has no days yet. */
export const suggestDay = (idea: ItineraryItem, items: ItineraryItem[], days: string[]): string | null => suggestDays(idea, items, days)[0] ?? null;

function scoreDays(idea: ItineraryItem, items: ItineraryItem[], days: string[]): { day: string; score: number }[] {
  if (!days.length) return [];
  const dated = items.filter((i) => i.day && i.id !== idea.id);
  const summaries = summarizeDays(dated, days);
  const ideaArea = area(idea.details.location);
  const inArea = / in ([^,]+)$/i.exec(idea.title)?.[1]?.trim().toLowerCase();
  const ideaWords = new Set([...words(idea.details.location), ...(inArea ? words(inArea) : [])]);
  const out: { day: string; score: number; index: number }[] = [];
  summaries.forEach((s, index) => {
    const dayText = [
      ...dated.filter((i) => i.day === s.day).flatMap((i) => [placeOf_(i), i.title]),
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
    out.push({ day: s.day, score, index });
  });
  // Best first; earlier days win ties.
  return out.sort((a, b) => b.score - a.score || a.index - b.index);
}

/** The idea as a plan on `day`: same time (if it had one) and details, now on the itinerary. */
export function scheduleOn(idea: ItineraryItem, day: string): NewItem {
  const d = idea.details;
  // A dated idea keeps its length: a stay for Mar 13 to 15 moved to Mar 14 checks out on the 16th.
  const endDay = d.ideaDay && d.ideaEndDay ? addDays(d.ideaEndDay, dayDiff(d.ideaDay, day)) : d.endDay;
  return {
    category: idea.category,
    subtype: idea.subtype,
    title: idea.title,
    day,
    time: idea.time,
    details: { ...d, endDay, ideaDay: undefined, ideaEndDay: undefined, sortAt: undefined },
  };
}
