/**
 * How sure we are of each fact on the site, and what travellers see because of it.
 *
 * Every record (a lounge, an airport guide, a card guide, a place…) has a confidence level:
 *   verified   — every fact was read on the pages listed with it, on a recorded date, and at least one of
 *                those pages is official (tier 1): the Data health rewrites, entry rules, lounge rows, news;
 *   sourced    — a trusted link is saved (an official home page, an organiser's site, a reference page), or
 *                a file names the sources it was written from, but nobody read it fact by fact against them;
 *   unverified — written without a source we can point to. Unverified facts are not shown (HIDE_UNVERIFIED).
 * A home page link alone never makes a record verified: it shows the program or airport exists, not that our
 * fees, rules and numbers match it.
 * The tiers are in source-tiers.ts; every record in code is listed, with its level and source, by
 * data-ledger.ts. The database keeps the live side (data-health.sql): re-check results, records taken down
 * when their source stopped confirming them, and corrections travellers sent that a source confirmed.
 *
 * This file is light on purpose (pages import it): no data files are imported here.
 */
import { RECORD_SOURCES } from './data-sources';
import { confidenceOfTier, tierOf, type Confidence } from './source-tiers';

export type DataKind =
  | 'lounge'
  | 'airport'
  | 'airline'
  | 'hotel-brand'
  | 'hotel-sub-brand'
  | 'rewards'
  | 'card'
  | 'card-offer'
  | 'card-perk'
  | 'transfer-bonus'
  | 'sweet-spot'
  | 'howto'
  | 'points-howto'
  | 'compare'
  | 'entry-rule'
  | 'entry-matrix'
  | 'country'
  | 'country-guide'
  | 'news'
  | 'event'
  | 'place'
  | 'city'
  | 'city-guide';

export const KIND_LABEL: Record<DataKind, string> = {
  lounge: 'Lounges',
  airport: 'Airports',
  airline: 'Airlines',
  'hotel-brand': 'Hotel groups',
  'hotel-sub-brand': 'Hotel brands',
  rewards: 'Rewards programs',
  card: 'Card guides',
  'card-offer': 'Card welcome offers',
  'card-perk': 'Card trip perks',
  'transfer-bonus': 'Transfer bonuses',
  'sweet-spot': 'Sweet spots',
  howto: 'How-tos',
  'points-howto': 'Points how-tos',
  compare: 'Comparisons',
  'entry-rule': 'Entry rules (US passport)',
  'entry-matrix': 'Entry rules (all passports)',
  country: 'Country facts',
  'country-guide': 'Country guides',
  news: 'Travel news',
  event: 'City events',
  place: 'Places',
  city: 'Cities',
  'city-guide': 'City and area guides',
};

/**
 * Whether unverified records of a kind are kept off the site. On for every kind with checkable facts
 * (terminals, access rules, fees, dates). The fields that hold the site together (an airline's alliance and
 * hubs, a hotel group's name-matching words, an airport's name) stay; the written summary is what hides.
 * Places and cities are travellers' own content with their own checks (wikidata-catalog.md), so not here.
 */
export const HIDE_UNVERIFIED: Record<DataKind, boolean> = {
  lounge: true,
  airport: true,
  airline: true,
  'hotel-brand': true,
  'hotel-sub-brand': true,
  rewards: true,
  card: true,
  'card-offer': true,
  'card-perk': true,
  'transfer-bonus': true,
  'sweet-spot': true,
  // Articles: advice and comparisons stay up while the weekly re-check sources them, first in the queue.
  howto: false,
  'points-howto': false,
  compare: false,
  'entry-rule': true,
  'entry-matrix': true,
  country: true,
  'country-guide': true,
  // News is dated and always written from its sources; an unsourced post shows up in Admin to fix, not hidden.
  news: false,
  event: true,
  place: false,
  city: false,
  // Written guides stay up while they're sourced; unsourced ones are first in the weekly queue.
  'city-guide': false,
};

/** What a traveller can say is wrong, per kind, for the correction form. "Something else" is always added. */
export const FIELDS: Record<DataKind, string[]> = {
  lounge: ['Name', 'Terminal', 'Where it is', 'Who gets in', 'Hours', 'It has closed'],
  airport: ['Terminals', 'Airlines', 'Getting into town', 'Hotels', 'Parking'],
  airline: ['Alliance', 'Hubs', 'Loyalty program', 'Bags and fares', 'Cabins'],
  'hotel-brand': ['Loyalty program', 'Brands', 'Status perks', 'Summary'],
  'hotel-sub-brand': ['Kind of hotel', 'Summary'],
  rewards: ['Status tiers', 'Earning', 'Transfer partners', 'Award prices'],
  card: ['Annual fee', 'Earning', 'Credits', 'Lounges', 'Welcome offer'],
  'card-offer': ['Bonus', 'Spend needed', 'End date'],
  'card-perk': ['Trip delay cover', 'Bags', 'Rental car cover', 'Foreign fees'],
  'transfer-bonus': ['Bonus size', 'End date'],
  'sweet-spot': ['Points price', 'Route or hotel'],
  howto: ['A step', 'A price', 'A link'],
  'points-howto': ['A rule', 'A fee', 'A link'],
  compare: ['A price', 'A fee', 'A rule'],
  'entry-rule': ['Visa needed', 'Length of stay', 'Fee', 'Official link'],
  'entry-matrix': ['Visa needed', 'Length of stay'],
  country: ['Capital', 'Language', 'Best time to go'],
  'country-guide': ['A place', 'A route', 'Seasons'],
  news: ['A date', 'A fact', 'A link'],
  event: ['Dates', 'Where', 'Cost', 'It has stopped'],
  place: ['Name', 'Address', 'Hours', 'Website', 'It has closed', 'Photo'],
  city: ['Name', 'Country', 'Photo'],
  'city-guide': ['A place', 'A fact', 'Getting around'],
};

export const recordId = (kind: DataKind, key: string) => `${kind}:${key}`;

/** What the page knows about the record a "Something wrong?" link is about. */
export type DataRef = { kind: DataKind; key: string; label: string };

// ---------- Live status: records taken down by the re-check, and confirmed corrections ----------
// Loaded in the app by data-status.ts (which needs Supabase); kept here as plain state so this file stays free
// of React Native and runs on the server too (api/ask.ts reads the guides through it).

export type DataFix = { field: string; value: string; source?: string; at: string };
export type LiveStatus = { removed: boolean; fixes: DataFix[] };

let live = new Map<string, LiveStatus>();

/** Replaces the live status (data-status.ts). Returns true when anything changed. */
export function setLiveStatus(next: Map<string, LiveStatus>): boolean {
  const same = JSON.stringify([...next]) === JSON.stringify([...live]);
  live = next;
  return !same;
}
export const liveStatusEntries = () => [...live];

/** True when the weekly re-check took this record down (its source no longer confirms it). */
export const isRemoved = (kind: DataKind, key: string) => !!live.get(recordId(kind, key))?.removed;

/** Corrections travellers sent that a trusted source confirmed, until they're folded into the data files. */
export const fixesFor = (kind: DataKind, key: string): DataFix[] => live.get(recordId(kind, key))?.fixes ?? [];

/**
 * Kinds whose unverified records stay up only until a date (Mark, 16 Dec 2026: keep how-tos and comparisons
 * up while the Friday re-check sources them first; any still unsourced after two weeks hides).
 */
/**
 * How often the daily server re-check looks at each kind again (Mark, 18 Dec 2026): weekly for things that change
 * all the time, monthly for prices, perks and rules, quarterly for guides, yearly for what describes a past
 * moment or rarely moves. Reported records are always checked first, whatever their interval.
 */
export const RECHECK_DAYS: Record<DataKind, number> = {
  'transfer-bonus': 7,
  'card-offer': 7,
  card: 30,
  'card-perk': 30,
  rewards: 30,
  'sweet-spot': 30,
  'entry-rule': 30,
  lounge: 30,
  event: 30,
  howto: 90,
  'points-howto': 90,
  compare: 90,
  airline: 90,
  airport: 90,
  'hotel-brand': 90,
  'hotel-sub-brand': 90,
  country: 90,
  'country-guide': 90,
  news: 365,
  'entry-matrix': 365,
  'city-guide': 365,
  place: 365,
  city: 365,
};

/** True when a record checked on `checked` (ISO day) is due again under its kind's interval. */
export function recheckDue(kind: string, checked: string | null | undefined, now = Date.now()): boolean {
  if (!checked) return true;
  const days = RECHECK_DAYS[kind as DataKind] ?? 90;
  return now - Date.parse(`${checked.slice(0, 10)}T00:00:00Z`) >= days * 86_400_000;
}

export const HIDE_UNVERIFIED_FROM: Partial<Record<DataKind, string>> = { howto: '2026-12-31', compare: '2026-12-31' };

const hidesUnverified = (kind: DataKind, now = Date.now()) =>
  HIDE_UNVERIFIED[kind] || (!!HIDE_UNVERIFIED_FROM[kind] && now >= Date.parse(`${HIDE_UNVERIFIED_FROM[kind]}T00:00:00Z`));

/** Whether a record may be shown: not taken down, and not unverified where that kind hides unverified facts. */
export function isShown(kind: DataKind, key: string, confidence: Confidence): boolean {
  if (isRemoved(kind, key)) return false;
  return !(hidesUnverified(kind) && confidence === 'unverified');
}

// ---------- Confidence rules shared by the data modules and the ledger ----------

/** A source the weekly re-check saved for this record (data-sources.ts), as a confidence, or null. */
export function addedSource(kind: DataKind, key: string): { confidence: Confidence; url: string; checked: string } | null {
  const s = RECORD_SOURCES[recordId(kind, key)];
  if (!s) return null;
  const confidence = confidenceOfTier(tierOf(s.url));
  return confidence === 'unverified' ? null : { confidence, url: s.url, checked: s.checked };
}

/** The better of a record's own confidence and one from a source added later. */
/**
 * A written piece graded by the pages its facts were read on: `read` is the day they were read (ISO date).
 * Verified when they were read and at least one is official; sourced when only reference pages were read;
 * unverified with no read date or only tier 3 pages (blogs, forums), which never count on their own.
 */
export function readConfidence(sources: { url: string }[] | undefined, read: string | undefined): Confidence {
  const tiers = read ? (sources ?? []).map((s) => tierOf(s.url)) : [];
  if (!tiers.some((t) => t < 3)) return 'unverified';
  return tiers.includes(1) ? 'verified' : 'sourced';
}

export function withAddedSource(kind: DataKind, key: string, own: Confidence): Confidence {
  const added = addedSource(kind, key)?.confidence;
  if (!added) return own;
  return own === 'verified' || added === 'verified' ? 'verified' : own === 'sourced' || added === 'sourced' ? 'sourced' : 'unverified';
}

/**
 * A built-in lounge: rows checked one by one against official pages (they carry `checked`) are sourced, the
 * December 2026 starter list written from lounge guides without links is unverified, and an admin's
 * confirmed location counts as sourced. A saved official link makes it verified.
 */
export function loungeConfidence(l: { id: string; checked?: string; whereChecked?: boolean; sourceUrl?: string }): Confidence {
  const byLink = l.sourceUrl ? confidenceOfTier(tierOf(l.sourceUrl)) : 'unverified';
  const own = byLink !== 'unverified' ? byLink : l.checked || l.whereChecked ? 'sourced' : 'unverified';
  return withAddedSource('lounge', l.id, own);
}
