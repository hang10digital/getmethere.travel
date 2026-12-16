import type { Badge, BadgeReport } from './badges';
import { countryByCode } from './countries';
import { pastTrips, travelSummary, type TravelSummary } from './travel-stats';
import type { ItineraryItem, Trip, User } from './types';

/**
 * Someone's year in travel: the trips that ended that year (or are over and touched it), worked out with
 * the same rules as the profile's numbers (travel-stats.ts), plus what's special to a year: nights away in
 * that year only, each month's trips, countries visited for the first time and badges earned.
 */

export type YearMonth = { month: number; nights: number; trips: { id: string; title: string; emoji: string }[] };

export type YearInTravel = {
  year: string;
  trips: Trip[];
  summary: TravelSummary;
  /** Nights away inside the year (a trip over New Year counts its nights on each side). */
  nights: number;
  /** Share of the year spent away, 0–100. */
  awayPercent: number;
  months: YearMonth[];
  /** Countries (ISO) first visited this year: not on an earlier trip and not ticked on the profile. */
  newCountries: string[];
  badges: Badge[];
  /** The longest trip of the year. */
  longest?: Trip;
};

const DAY = 86_400_000;
const at = (d: string) => Date.parse(`${d}T00:00:00Z`);
const today = () => new Date().toISOString().slice(0, 10);

/** Years someone has trips that are over, newest first (for the year switcher). */
export function travelYears(trips: Trip[], on = today()): string[] {
  const years = new Set<string>();
  for (const t of pastTrips(trips, on)) {
    years.add(t.startDate!.slice(0, 4));
    years.add((t.endDate ?? t.startDate!).slice(0, 4));
  }
  return [...years].sort().reverse();
}

/**
 * The year that Year in travel opens on: this year from December, last year in January to November
 * (unless this year already has a trip and last year has none).
 */
export function defaultYear(trips: Trip[], on = today()): string {
  const year = on.slice(0, 4);
  const last = String(Number(year) - 1);
  if (on.slice(5, 7) === '12') return year;
  const years = travelYears(trips, on);
  return years.includes(last) || !years.includes(year) ? last : year;
}

/** Whether to put Year in travel in front of people now: December and January. */
export const yearInTravelSeason = (on = today()) => ['12', '01'].includes(on.slice(5, 7));

export function yearInTravel(
  user: User,
  trips: Trip[],
  items: ItineraryItem[],
  year: string,
  formatKm: (km: number) => string,
  report?: BadgeReport,
  on = today(),
): YearInTravel {
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  const past = pastTrips(trips, on);
  const inYear = past.filter((t) => t.startDate! <= end && (t.endDate ?? t.startDate!) >= start);
  const before = past.filter((t) => (t.endDate ?? t.startDate!) < start);
  const ids = new Set(inYear.map((t) => t.id));
  // Only countries from this year's trips: ticked profile countries have no date.
  const summary = travelSummary({ ...user, countriesVisited: [] }, inYear, items.filter((i) => ids.has(i.tripId)), formatKm, on);
  const earlier = travelSummary({ ...user, countriesVisited: [] }, before, items.filter((i) => before.some((t) => t.id === i.tripId)), formatKm, on);
  const known = new Set([...earlier.countries, ...(user.countriesVisited ?? []).map((c) => c.toUpperCase())]);
  const newCountries = summary.countries.filter((c) => !known.has(c) && countryByCode(c));

  // Nights by month, clipped to the year; overlapping trips count once.
  const nightSet = new Set<number>();
  const months: YearMonth[] = Array.from({ length: 12 }, (_, m) => ({ month: m + 1, nights: 0, trips: [] }));
  for (const t of inYear) {
    const from = Math.max(at(t.startDate!), at(start));
    const to = Math.min(at(t.endDate ?? t.startDate!), at(end) + DAY);
    for (let d = from; d < to; d += DAY) nightSet.add(d);
    const month = Math.max(0, Number((t.startDate! < start ? start : t.startDate!).slice(5, 7)) - 1);
    months[month].trips.push({ id: t.id, title: t.title, emoji: t.coverEmoji });
  }
  for (const d of nightSet) months[new Date(d).getUTCMonth()].nights++;
  const nights = nightSet.size;
  const daysInYear = (at(`${Number(year) + 1}-01-01`) - at(start)) / DAY;
  const length = (t: Trip) => at(t.endDate ?? t.startDate!) - at(t.startDate!);

  return {
    year,
    trips: [...inYear].sort((a, b) => a.startDate!.localeCompare(b.startDate!)),
    summary,
    nights,
    awayPercent: Math.round((nights / daysInYear) * 100),
    months,
    newCountries,
    badges: (report?.earned ?? []).filter((b) => b.earnedOn?.startsWith(year)),
    longest: [...inYear].sort((a, b) => length(b) - length(a))[0],
  };
}
